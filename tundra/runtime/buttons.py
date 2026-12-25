#!/usr/bin/env python3
# SPDX-License-Identifier: MPL-2.0
"""Sargo key events and fixed backlight/volume controls; no general command API."""
import errno
import json
import os
from pathlib import Path
import selectors
import socket
import struct
import subprocess
import sys
import time
import uuid

SOCKET = Path('/run/tundra-buttons/control.sock')
EVENTS = SOCKET.with_name('events.json')
BACKLIGHT = Path('/sys/class/backlight/panel0-backlight')
KEYS = {116: 'sleep', 115: 'volume-up', 114: 'volume-down'}
INPUT = struct.Struct('@llHHi')

def key_event(kind, code, value):
    if kind != 1 or code not in KEYS or value not in (0, 1):
        return None
    return KEYS[code] + '-button-' + ('press' if value else 'release')

VIBRATOR = Path('/sys/class/leds/vibrator')

# This kernel routes DRV2624 start/stop through LED brightness. The legacy
# activate/duration attributes do not reliably stop the physical motor.
class Vibration:
    def __init__(self):
        self.steps = []
        self.deadline = None

    def start(self, pattern):
        if (not isinstance(pattern, list) or len(pattern) > 32 or
            any(type(n) is not int or not 0 <= n <= 10000 for n in pattern) or
            sum(pattern) > 10000):
            raise ValueError('INVALID_VIBRATION')
        self.steps = list(enumerate(pattern))
        self.deadline = None
        trigger = VIBRATOR/'trigger'
        if trigger.exists():
            trigger.write_text('none')
        (VIBRATOR/'brightness').write_text('0')
        self.advance(time.monotonic())

    def advance(self, now):
        if self.deadline is not None and now < self.deadline:
            return
        self.deadline = None
        while self.steps:
            index, duration = self.steps.pop(0)
            if not duration:
                continue
            if index % 2 == 0:
                (VIBRATOR/'brightness').write_text('255')
            else:
                (VIBRATOR/'brightness').write_text('0')
            self.deadline = now + duration / 1000
            return
        (VIBRATOR/'brightness').write_text('0')

vibration = Vibration()

class WakeRecovery:
    def __init__(self):
        self.deadline = None

    def arm(self, now):
        self.deadline = now + 1.5

    def advance(self, now):
        if self.deadline is not None and now >= self.deadline:
            self.deadline = None
            if int((BACKLIGHT/'brightness').read_text()) == 0:
                control({'operation':'screen', 'enabled':True, 'level':0.5})
                return True
        return False

wake_recovery = WakeRecovery()

session_idle = None

def control(p):
    global session_idle
    if p.get('operation') == 'screen':
        enabled, level = p.get('enabled'), p.get('level')
        if type(enabled) is not bool or type(level) not in (int, float) or not 0 <= level <= 1:
            raise ValueError('INVALID_SCREEN')
        wake_recovery.deadline = None
        maximum = int((BACKLIGHT/'max_brightness').read_text())
        (BACKLIGHT/'brightness').write_text(str(max(1, round(maximum * level)) if enabled else 0))
        if session_idle != (not enabled) and set_session_idle(not enabled):
            session_idle = not enabled
    elif p.get('operation') == 'vibrate':
        vibration.start(p.get('pattern'))
    elif p.get('operation') == 'volume':
        level = p.get('level')
        if type(level) not in (int, float) or not 0 <= level <= 1:
            raise ValueError('INVALID_VOLUME')
        env = {**os.environ, 'XDG_RUNTIME_DIR': '/run/user/32011',
               'PULSE_SERVER': 'unix:/run/user/32011/pulse/native'}
        subprocess.run(['/usr/bin/pactl',
                        'set-sink-volume', '@DEFAULT_SINK@', str(round(level*100))+'%'],
                       env=env, user=32011, group=32011, extra_groups=[], check=True, timeout=3, capture_output=True)
    elif p.get('operation') == 'power' and p.get('action') in ('reboot', 'poweroff'):
        subprocess.run(['/usr/bin/systemctl', '--no-block', p['action']], check=True, timeout=3, capture_output=True)
    else:
        raise ValueError('NOT_SUPPORTED')
    return True

def set_session_idle(idle):
    """Tell logind that Gaia has switched the display between active and idle."""
    try:
        bus = ['/usr/bin/busctl', '--system']
        service = 'org.freedesktop.login1'
        result = subprocess.run([*bus, '--json=short', 'call', service, '/org/freedesktop/login1',
                                 service + '.Manager', 'ListSessions'],
                                capture_output=True, text=True, timeout=3, check=True)
        rows, = json.loads(result.stdout)['data']
        sessions = [path for _, uid, _, _, path in rows if uid == 32011]
        if not sessions:
            raise RuntimeError('No Tundra logind sessions found')
        value = 'true' if idle else 'false'
        failures = []
        for path in sessions:
            reply = subprocess.run([*bus, 'call', service, path, service + '.Session',
                                    'SetIdleHint', 'b', value], capture_output=True, text=True, timeout=3)
            if reply.returncode:
                failures.append(path + ' ' + reply.stderr.strip())
        if failures:
            raise RuntimeError(', '.join(failures))
        return True
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        print('TUNDRA_LOGIND_IDLE_FAILED '+str(error), file=sys.stderr, flush=True)
        return False

def supply_state(root=Path('/sys/class/power_supply')):
    try:
        present = (root/'usb/present').read_text().strip()
        status = (root/'battery/status').read_text().strip()
    except OSError:
        return None
    if present not in ('0', '1'):
        return None
    return present == '1', status


def serve():
    SOCKET.parent.mkdir(parents=True, exist_ok=True)
    SOCKET.unlink(missing_ok=True)
    state = {'session': str(uuid.uuid4()), 'sequence': 0, 'events': []}
    def append_event(kind, **values):
        state['sequence'] += 1
        state['events'].append(dict(id=state['sequence'], type=kind, **values))
        state['events'] = state['events'][-64:]

    def publish():
        state['recordedAt'] = time.time()
        temporary = EVENTS.with_suffix('.tmp')
        temporary.write_text(json.dumps(state))
        temporary.chmod(0o644)
        temporary.replace(EVENTS)
    publish()
    with selectors.DefaultSelector() as selector, socket.socket(socket.AF_UNIX) as server:
        server.bind(str(SOCKET)); SOCKET.chmod(0o660)
        import grp
        os.chown(SOCKET, 0, grp.getgrnam('droidian').gr_gid)
        server.listen(8); selector.register(server, selectors.EVENT_READ)
        # NETLINK_KOBJECT_UEVENT, kernel multicast group 1.
        supply = None
        try:
            supply = socket.socket(socket.AF_NETLINK, socket.SOCK_DGRAM, 15)
            supply.bind((0, 1))
            selector.register(supply, selectors.EVENT_READ)
        except OSError as error:
            if supply is not None:
                supply.close()
            print(f'Power-supply events unavailable: {error}', flush=True)
        wake_keys = set()
        last_supply = supply_state()
        for device in Path('/sys/class/input').glob('event*'):
            if (device/'device/name').read_text().strip() not in ('qpnp_pon', 'gpio-keys'):
                continue
            fd = os.open('/dev/input/'+device.name, os.O_RDONLY | os.O_NONBLOCK)
            selector.register(fd, selectors.EVENT_READ)
        while True:
            timers = [t for t in (vibration.deadline, wake_recovery.deadline) if t is not None]
            timeout = max(0, min(timers) - time.monotonic()) if timers else None
            previous_sequence = state['sequence']
            for key, _ in selector.select(timeout):
                if key.fileobj is server:
                    conn, _ = server.accept()
                    with conn:
                        conn.settimeout(2)
                        try:
                            raw = conn.makefile('rb').readline(1024)
                            result = control(json.loads(raw))
                            reply = {'ok': True, 'result': result}
                        except Exception:
                            reply = {'ok': False, 'error': 'HARDWARE_REQUEST_FAILED'}
                        try:
                            conn.sendall((json.dumps(reply)+'\n').encode())
                        except (BrokenPipeError, ConnectionResetError):
                            pass  # The Gecko request may have timed out during resume.
                elif key.fileobj is supply:
                    try:
                        message, sender = supply.recvfrom(16384)
                        if sender[0] != 0 or b'SUBSYSTEM=power_supply' not in message.split(b'\0'):
                            continue
                    except OSError as error:
                        if error.errno != errno.ENOBUFS:
                            raise
                    current = supply_state()
                    if current is not None and current != last_supply:
                        attached = last_supply is not None and current[0] and not last_supply[0]
                        append_event('power-supply', attached=attached, at=time.time())
                        last_supply = current
                else:
                    data = os.read(key.fd, INPUT.size*64)
                    for offset in range(0, len(data), INPUT.size):
                        _, _, kind, code, value = INPUT.unpack_from(data, offset)
                        event = key_event(kind, code, value)
                        if event:
                            # Let Gaia restore the lock screen before lighting it.
                            # Recover independently only if its screen command never arrives.
                            if code == 116 and value == 1 and int((BACKLIGHT/'brightness').read_text()) == 0:
                                wake_recovery.arm(time.monotonic())
                                wake_keys.add(key.fd)
                                append_event('screen-wake-request', at=time.time())
                            elif code == 116 and value == 0 and key.fd in wake_keys:
                                wake_keys.discard(key.fd)
                            else:
                                append_event(event)
            if vibration.deadline is not None:
                vibration.advance(time.monotonic())
            if wake_recovery.advance(time.monotonic()):
                append_event('screen-wake-recovered', at=time.time())
            if previous_sequence != state['sequence']:
                publish()

def client():
    raw = sys.stdin.read(1024)
    with socket.socket(socket.AF_UNIX) as sock:
        sock.settimeout(5); sock.connect(str(SOCKET))
        sock.sendall(raw.encode()+b'\n')
        print(sock.makefile('r').readline(2048).strip())

if __name__ == '__main__':
    if '--stop-vibration' in sys.argv:
        (VIBRATOR/'brightness').write_text('0')
    elif '--client' in sys.argv:
        client()
    else:
        try:
            (VIBRATOR/'brightness').write_text('0')
            serve()
        finally:
            (VIBRATOR/'brightness').write_text('0')
