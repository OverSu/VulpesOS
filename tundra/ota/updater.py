#!/usr/bin/env python3
# SPDX-License-Identifier: MPL-2.0
"""Sargo preview OTA. Only a signed boot image for the installed engine/base is accepted."""
import base64
import ctypes as C
import errno
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import shutil
import socket
import stat
import subprocess
import sys
import tempfile
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler

TRUST = Path('/run/tundra-ota-trust')
CACHE = Path('/var/lib/tundra-ota')
CONTROL = '/usr/libexec/tundra-qbootctl'
PARTS = Path('/dev/disk/by-partlabel')
LIMIT = 64 * 1024**2
RESERVE = 8 * 1024**2
CHUNK = 256 * 1024


class Failure(Exception):
    pass


def syncdir(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def atomic(path, value):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        try:
            f.write(json.dumps(value).encode())
            f.flush()
            os.fsync(f.fileno())
            os.replace(f.name, path)
            syncdir(path.parent)
        finally:
            Path(f.name).unlink(missing_ok=True)


def signature_ok(key, message, signature):
    # Ed25519 through the same OpenSSL 3 library as Python's TLS module on Sargo.
    lib = C.CDLL('libcrypto.so.3')
    ptr, size = C.c_void_p, C.c_size_t
    def function(name, result, *args):
        fn = getattr(lib, name)
        fn.restype, fn.argtypes = result, args
        return fn
    make_key = function('EVP_PKEY_new_raw_public_key_ex', ptr, ptr, C.c_char_p, ptr, ptr, size)
    pkey = make_key(None, b'ED25519', None, key, len(key))
    ctx = function('EVP_MD_CTX_new', ptr)()
    try:
        init = function('EVP_DigestVerifyInit', C.c_int, ptr, ptr, ptr, ptr, ptr)
        verify = function('EVP_DigestVerify', C.c_int, ptr, ptr, size, ptr, size)
        return bool(ctx and pkey and len(signature) == 64 and
                    init(ctx, None, None, None, pkey) == 1 and
                    verify(ctx, signature, len(signature), message, len(message)) == 1)
    finally:
        function('EVP_MD_CTX_free', None, ptr)(ctx)
        function('EVP_PKEY_free', None, ptr)(pkey)


class HTTPSOnly(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, url):
        if urlsplit(url).scheme != 'https':
            raise Failure('invalid-feed')
        return super().redirect_request(req, fp, code, msg, headers, url)


def fetch(url):
    if urlsplit(url).scheme != 'https':
        raise Failure('invalid-feed')
    return build_opener(HTTPSOnly()).open(url, timeout=30)


def verify_feed(envelope, policy):
    try:
        record = json.loads(envelope)
        msg, sig = (base64.b64decode(record[k], validate=True) for k in ('message', 'signature'))
        if not signature_ok(bytes.fromhex(policy['key']), msg, sig):
            raise Failure('invalid-signature')
        m = json.loads(msg)
        if m == {'format': 1, 'device': 'sargo', 'channel': policy['channel'], 'updates': []}:
            return None
        # Older clients see a signed empty channel. Only a RAM trial unwraps the demo.
        demo = m.get('ramDemo')
        if demo is not None:
            if {k:v for k,v in m.items() if k != 'ramDemo'} != {
                    'format':1, 'device':'sargo', 'channel':policy['channel'],
                    'version':'ram-demo', 'sequence':1}:
                raise Failure('invalid-feed')
            # Some P27 public images carried the trial policy even though their
            # writable data volume was mounted. Never offer a RAM demo there.
            if policy.get('installed') is not False or os.path.ismount('/run/tundra-state'):
                return None
            if not isinstance(demo, dict) or demo.get('format') not in ('ram-demo-1','ram-wallpaper-1'):
                raise Failure('invalid-feed')
            m = demo
        if (m['format'] != (demo['format'] if demo is not None else 1) or m['device'] != 'sargo' or m['channel'] != policy['channel']
                or type(m['sequence']) is not int or m['sequence'] < 1
                or not re.fullmatch(r'[A-Za-z0-9._-]{1,60}', m['version'])):
            raise Failure('incompatible')
        if m['sequence'] <= policy['sequence']:
            return None
        if (m['base'] != policy['base'] or type(m['bytes']) is not int or not 0 < m['bytes'] <= LIMIT
                or not re.fullmatch('[a-f0-9]{64}', m['sha256']) or urlsplit(m['url']).scheme != 'https'):
            raise Failure('incompatible')
        if m['format'] == 'ram-wallpaper-1' and m['bytes'] > 1024:
            raise Failure('invalid-feed')
        return m
    except (ValueError, KeyError, TypeError) as e:
        raise Failure('invalid-feed') from e


def digest(stream, count):
    h = hashlib.sha256()
    while count:
        block = stream.read(min(count, CHUNK))
        if not block:
            raise Failure('short-read')
        h.update(block)
        count -= len(block)
    return h.hexdigest()


class Slots:
    def __init__(self, policy):
        self.policy = policy

    def control(self, *args):
        return subprocess.check_output([CONTROL, *args], text=True, timeout=20).strip()

    def current(self):
        match = re.fullmatch(r'Current slot: _([ab])', self.control('-c'))
        if not match:
            raise Failure('unsafe-slot')
        return match[1]

    def eligible(self):
        slot = self.current()
        if self.policy.get('installed') is not True:
            raise Failure('unsafe-slot')
        cmdline = Path('/proc/cmdline').read_text().split()
        mount = subprocess.check_output(['findmnt','-n','-o','SOURCE,FSTYPE','--mountpoint',
                                         '/reference/tundra-volume'], text=True).split()
        if (mount != ['/dev/mmcblk0p72','ext4'] or 'androidboot.slot_suffix=_' + slot not in cmdline or
                self.control('-a') != 'Active slot: _' + slot or
                self.control('-n', slot) != f'SLOT _{slot}: is marked successful'):
            raise Failure('unsafe-slot')
        return slot, 'b' if slot == 'a' else 'a'

    def battery(self):
        return int(Path('/sys/class/power_supply/battery/capacity').read_text())

    def prepare(self, slot, target, amount):
        # Firmware, verified-boot metadata and DTBO must match the running slot.
        # An independently flashed/incompatible B slot needs separate qualification.
        names = {p.name[:-2] for p in PARTS.glob('*_' + slot)}
        if not {'dtbo','vbmeta','boot'}.issubset(names) or names != {p.name[:-2] for p in PARTS.glob('*_' + target)}:
            raise Failure('incompatible-slot')
        for other in sorted(PARTS.glob('*_' + target)):
            name = other.name[:-2]
            if name == 'boot':
                continue
            peer = PARTS / (name + '_' + slot)
            with other.open('rb') as a, peer.open('rb') as b:
                length = a.seek(0, 2)
                if length != b.seek(0, 2):
                    raise Failure('incompatible-slot')
                a.seek(0); b.seek(0)
                if digest(a, length) != digest(b, length):
                    raise Failure('incompatible-slot')
        part = PARTS / ('boot_' + target)
        current = PARTS / ('boot_' + slot)
        if not stat.S_ISBLK(part.stat().st_mode) or part.samefile(current):
            raise Failure('unsafe-slot')
        with part.open('rb') as f:
            if f.seek(0, 2) != amount:
                raise Failure('install-space')
        return part

    def activate(self, slot):
        self.control('-s', slot)


class Updater:
    def __init__(self, directory, policy, slots, opener=fetch):
        self.dir, self.policy, self.slots, self.open = directory, policy, slots, opener
        self.policy = dict(policy) if policy.get('channels') else policy
        self.channels = policy.get('channels', {})
        self.channel_file = directory / 'channel.json'
        if self.channels and self.channel_file.exists():
            channel = json.loads(self.channel_file.read_text())
            if channel in self.channels:
                self.policy.update(channel=channel, feed=self.channels[channel])
        self.lock = threading.RLock()
        self.cancel = threading.Event()
        self.busy = False
        self.content_file = directory / 'content-release.json'
        self.content = json.loads(self.content_file.read_text()) if self.content_file.exists() else {}
        self.statefile = directory / 'status.json'
        self.reserve = directory / 'journal.reserve'
        self.reserve_space()
        self.state = json.loads(self.statefile.read_text()) if self.statefile.exists() else {'status':'idle'}
        if self.state['status'] in ('downloading', 'checking', 'installing'):
            self.set('interrupted' if self.state['status'] == 'downloading' else 'retry')

    def reserve_space(self):
        # A full cache must still be able to commit the failure/rollback record.
        try:
            with self.reserve.open('ab') as stream:
                os.posix_fallocate(stream.fileno(), 0, 64 * 1024)
        except OSError as error:
            if error.errno != errno.ENOSPC:
                raise

    def set(self, status, **extra):
        with self.lock:
            state = {'status':status, **extra}
            try:
                atomic(self.statefile, state)
            except OSError as error:
                if error.errno != errno.ENOSPC:
                    raise
                self.reserve.unlink(missing_ok=True)
                atomic(self.statefile, state)
            self.state = state

    def snapshot(self):
        extra = {'channel': self.policy['channel']} if self.channels else {}
        if self.content.get('sequence', 0) > self.policy['sequence']:
            return {**self.state, **extra, 'installedVersion':self.content['version']}
        return {**self.state, **extra}

    def already_applied(self, manifest):
        return manifest['sequence'] <= self.content.get('sequence', 0)

    def manifest(self):
        m = verify_feed((self.dir/'feed.json').read_bytes(), self.policy)
        if not m or self.already_applied(m):
            raise Failure('up-to-date')
        return m

    def check(self):
        try:
            with self.open(self.policy['feed']) as f:
                data = f.read(32769)
        except (URLError, OSError, http.client.HTTPException):
            raise Failure('unreachable')
        if len(data) > 32768:
            raise Failure('invalid-feed')
        m = verify_feed(data, self.policy)
        if m and self.already_applied(m):
            m = None
        if m and m['format'] in ('ram-demo-1','ram-wallpaper-1'):
            marker = self.dir/'ram-demo-receipt.json'
            if marker.exists() and json.loads(marker.read_text()) == m['sha256']:
                m = None
        atomic(self.dir/'feed.json', json.loads(data))
        self.set('available' if m else 'up-to-date', **({'version':m['version'], 'bytes':m['bytes']} if m else {}))

    def download(self):
        self.reserve_space()
        m = self.manifest()
        tmp = self.dir/'boot.part'
        tmp.unlink(missing_ok=True)
        if shutil.disk_usage(self.dir).free < m['bytes'] + RESERVE:
            raise Failure('download-space')
        with self.lock:
            self.state.update(received=0, bytes=m['bytes'])
        try:
            with self.open(m['url']) as src, tmp.open('xb') as dst:
                read = getattr(src, 'read1', src.read)
                count = 0
                while count < m['bytes']:
                    if self.cancel.is_set():
                        raise Failure('interrupted')
                    b = read(min(CHUNK, m['bytes'] - count))
                    if not b:
                        raise Failure('interrupted')
                    dst.write(b)
                    count += len(b)
                    with self.lock:
                        self.state.update(received=count, bytes=m['bytes'])
                if src.read(1):
                    raise Failure('invalid-image')
                dst.flush()
                os.fsync(dst.fileno())
            with tmp.open('rb') as f:
                if digest(f, count) != m['sha256']:
                    raise Failure('invalid-image')
            if self.cancel.is_set():
                raise Failure('interrupted')
            tmp.replace(self.dir/'boot.img')
            syncdir(self.dir)
            self.set('downloaded', version=m['version'])
        except HTTPError as e:
            e.close()
            raise Failure('download-failed') from e
        except (URLError, TimeoutError, ConnectionError, http.client.HTTPException) as e:
            raise Failure('interrupted') from e
        finally:
            tmp.unlink(missing_ok=True)

    def install(self):
        m = self.manifest()
        if m['format'] == 'ram-wallpaper-1':
            payload = (self.dir/'boot.img').read_bytes()
            if len(payload) != m['bytes'] or hashlib.sha256(payload).hexdigest() != m['sha256']:
                raise Failure('invalid-image')
            preset = json.loads(payload)
            if (not isinstance(preset, dict) or set(preset) != {'file','sha256'}
                    or not re.fullmatch(r'[A-Za-z0-9_-]{1,80}\.jpg', str(preset['file']))
                    or not re.fullmatch('[a-f0-9]{64}', str(preset['sha256']))):
                raise Failure('invalid-image')
            self.set('wallpaper-ready', version=m['version'], sequence=m['sequence'], preset=preset, receipt=m['sha256'])
            return
        if m['format'] == 'ram-demo-1':
            if self.policy.get('installed') is not False:
                raise Failure('unsafe-slot')
            if shutil.disk_usage(self.dir).free < RESERVE + m['bytes']:
                raise Failure('install-space')
            with (self.dir/'boot.img').open('rb') as src, tempfile.NamedTemporaryFile(dir=self.dir) as trial:
                shutil.copyfileobj(src, trial)
                trial.flush()
                os.fsync(trial.fileno())
                trial.seek(0)
                if digest(trial, m['bytes']) != m['sha256'] or trial.read(1):
                    raise Failure('invalid-image')
                atomic(self.dir/'ram-demo-receipt.json', m['sha256'])
            self.set('demo-installed', version=m['version'])
            return
        source, target = self.slots.eligible()
        if shutil.disk_usage(self.dir).free < RESERVE:
            raise Failure('install-space')
        if self.slots.battery() < 40:
            raise Failure('battery-low')
        with (self.dir/'boot.img').open('rb') as image:
            if image.seek(0, 2) != m['bytes']:
                raise Failure('invalid-image')
            image.seek(0)
            if digest(image, m['bytes']) != m['sha256']:
                raise Failure('invalid-image')
            part = self.slots.prepare(source, target, m['bytes'])
            if self.slots.battery() < 40:
                raise Failure('battery-low')
            image.seek(0)
            self.slots.control('-u', target)
            with part.open('r+b', buffering=0) as dest:
                while block := image.read(CHUNK):
                    if dest.write(block) != len(block):
                        raise Failure('install-failed')
                os.fsync(dest.fileno())
                dest.seek(0)
                if digest(dest, m['bytes']) != m['sha256']:
                    raise Failure('install-failed')
        # Persist intent before the only operation that changes the next boot.
        self.set('pending', source=source, target=target, version=m['version'],
                 sequence=m['sequence'], bootId=boot_id())
        try:
            self.slots.activate(target)
        except (OSError, subprocess.SubprocessError):
            pass  # The bootloader may already have committed the selection.
        try:
            active = self.slots.control('-a')
        except (OSError, subprocess.SubprocessError):
            return  # Keep the durable intent for reconciliation on reboot.
        if active == 'Active slot: _' + source:
            raise Failure('install-failed')

    def run(self, action):
        try:
            getattr(self, action)()
        except Failure as e:
            self.set(str(e))
        except OSError as e:
            if e.errno == errno.ENOSPC:
                self.set('install-space' if action == 'install' else 'download-space')
            else:
                self.set({'check':'unreachable','install':'install-failed','download':'download-failed'}[action])
        except (ValueError, subprocess.SubprocessError) as e:
            self.set('install-failed' if action == 'install' else 'invalid-feed')
        finally:
            with self.lock:
                self.busy = False

    def request(self, action):
        with self.lock:
            if action.startswith('channel-'):
                channel = action.removeprefix('channel-')
                if (channel in self.channels and channel != self.policy['channel'] and not self.busy
                        and self.state['status'] not in ('pending', 'validating', 'wallpaper-ready')):
                    self.set('idle')
                    for name in ('feed.json', 'boot.img', 'boot.part'):
                        (self.dir / name).unlink(missing_ok=True)
                    atomic(self.channel_file, channel)
                    self.policy.update(channel=channel, feed=self.channels[channel])
                return self.snapshot()
            if self.state['status'] == 'wallpaper-ready':
                if action == 'install' and not self.busy:
                    if 'sequence' in self.state:
                        release = {'sequence':self.state['sequence'], 'version':self.state['version']}
                        atomic(self.content_file, release)
                        self.content = release
                    atomic(self.dir/'ram-demo-receipt.json', self.state['receipt'])
                    self.set('wallpaper-installed', version=self.state['version'])
                return self.snapshot()
            if action == 'scheduled-check':
                if self.busy or self.state['status'] not in (
                    'idle', 'up-to-date', 'available', 'unreachable', 'invalid-feed',
                    'invalid-signature', 'incompatible', 'demo-installed', 'wallpaper-installed', 'installed', 'rolled-back', 'retry'
                ):
                    return self.snapshot()
                action = 'check'
            if action == 'cancel' and self.state['status'] == 'downloading':
                self.cancel.set()
            if action in ('check','download','install') and not self.busy and self.state['status'] not in ('pending','validating'):
                if action == 'install' and self.state['status'] not in ('downloaded','battery-low','install-space','install-failed','unsafe-slot','incompatible-slot'):
                    return self.snapshot()
                self.cancel.clear()
                self.set({'check':'checking','download':'downloading','install':'installing'}[action])
                self.busy = True
                threading.Thread(target=self.run, args=(action,)).start()
            return self.snapshot()


def boot_id():
    return Path('/proc/sys/kernel/random/boot_id').read_text().strip()


def health(updater, report_path=Path('/opt/vulpes/logs/test.json')):
    s = dict(updater.state)
    if s['status'] not in ('pending','validating') or s['bootId'] == boot_id():
        return
    slot = updater.slots.current()
    if slot == s['source']:
        updater.set('rolled-back', bootId=boot_id(), version=s['version'], reason=s.get('reason','boot-not-confirmed'))
        return
    if slot != s['target'] or not updater.policy['installed']:
        return
    info = {k:v for k,v in s.items() if k != 'status'}
    updater.set('validating', **info)
    if updater.policy['sequence'] == s['sequence']:
        for _ in range(90):
            try:
                report = json.loads(report_path.read_text())
                if (report.get('capabilities', {}).get('version') == s['version'] and
                    report['bootId'] == boot_id() and report['passed'] is True and
                    report['checks']['home'] and report['checks']['visible'] and
                    subprocess.run(['systemctl','is-active','--quiet','tundra-display','tundra-hal','tundra-radio']).returncode == 0):
                    updater.slots.control('-m', slot)
                    if updater.slots.control('-n', slot) != f'SLOT _{slot}: is marked successful':
                        break
                    updater.set('installed', bootId=boot_id(), version=s['version'])
                    return
            except (OSError, ValueError, KeyError, subprocess.SubprocessError):
                pass
            time.sleep(2)
    updater.set('validating', **{**info, 'reason':'startup-failed'})
    updater.slots.activate(s['source'])
    subprocess.run(['systemctl','reboot'], check=True)


def main():
    cfg = json.loads((TRUST/'policy.json').read_text())
    directory = Path('/reference/tundra-volume/tundra/ota') if cfg['installed'] else CACHE
    directory.mkdir(mode=0o700, exist_ok=True)
    info = directory.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o077:
        raise PermissionError('Unsafe OTA state directory')
    updater = Updater(directory, cfg, Slots(cfg))
    # systemd creates the protected listening socket and passes fd 3.
    listener = socket.socket(fileno=3)
    def reconcile():
        try:
            health(updater)
        except Exception as error:
            print(f'OTA boot reconciliation failed: {error}', file=sys.stderr, flush=True)
            os._exit(1)  # systemd retries, keeping the pending journal intact
    threading.Thread(target=reconcile, daemon=True).start()
    while True:
        stream, _ = listener.accept()
        with stream:
            stream.settimeout(3)
            try:
                cmd = json.loads(stream.makefile('rb').readline(257))['action']
                if cmd not in ('status','scheduled-check','check','download','install','cancel','channel-stable','channel-preview','channel-arctic'):
                    raise ValueError()
                result = updater.request(cmd)
                stream.sendall(json.dumps(result).encode()+b'\n')
            except (OSError, ValueError, KeyError, TypeError):
                pass


if __name__ == '__main__':
    main()
