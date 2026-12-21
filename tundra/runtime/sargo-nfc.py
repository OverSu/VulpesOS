"""Power the Pixel 3a NFC controller while Gaia requests polling."""
import fcntl
import json
import os
import signal
import socket
import time
import sys

NQ_SET_PWR = 0x4004E901


def read_packet_part(fd, length, deadline):
    while time.monotonic() < deadline:
        try:
            data = os.read(fd, length)
        except BlockingIOError:
            time.sleep(0.01)
            continue
        if len(data) != length:
            raise OSError('Incomplete NCI packet')
        return data
    raise TimeoutError('NFC controller response timed out')


def command(fd, packet):
    if os.write(fd, packet) != len(packet):
        raise OSError('Incomplete NCI command')
    deadline = time.monotonic() + 0.8
    while True:
        header = read_packet_part(fd, 3, deadline)
        payload = read_packet_part(fd, header[2], deadline) if header[2] else b''
        if header[:2] == bytes((packet[0] + 0x20, packet[1])):
            if payload[:1] != b'\x00':
                raise OSError('NFC controller rejected command')
            return


DISCOVER = bytes.fromhex('21030703000101010201')


def vibrate():
    try:
        with socket.socket(socket.AF_UNIX) as control:
            control.settimeout(1)
            control.connect('/run/tundra-buttons/control.sock')
            control.sendall(b'{"operation":"vibrate","pattern":[60]}\n')
            with control.makefile('rb') as reply:
                if not json.loads(reply.readline(1024)).get('ok'):
                    raise OSError('Vibration request rejected')
    except (OSError, ValueError) as error:
        print(f'NFC vibration unavailable: {error}', file=sys.stderr, flush=True)


def monitor(fd):
    # Passive tags need not announce removal. Re-enter discovery after activation
    # and keep the same contact while the controller promptly finds it again.
    contact = False
    candidate = None
    phase = 'discovering'
    deadline = None
    while True:
        os.set_blocking(fd, deadline is None)
        try:
            header = os.read(fd, 3)
        except BlockingIOError:
            if time.monotonic() < deadline:
                time.sleep(0.04)
                continue
            if phase == 'active':
                os.write(fd, bytes.fromhex('21060103'))  # RF_DEACTIVATE to discovery
                phase = 'deactivating'
                deadline = time.monotonic() + 1
            elif phase == 'deactivating':
                raise TimeoutError('No NFC deactivation notification')
            else:
                contact = False
                deadline = None  # Sleep on the driver's IRQ until the next contact.
            continue
        if len(header) != 3:
            raise OSError('Incomplete NCI header')
        payload = read_packet_part(fd, header[2], time.monotonic() + 0.8) if header[2] else b''
        if len(payload) != header[2]:
            raise OSError('Incomplete NCI payload')
        event = header[:2]
        if event == b'\x61\x03' and len(payload) >= 5:
            # Several targets require the host to select one before activation.
            if candidate is None:
                target, protocol = payload[:2]
                interface = {4: 2, 5: 3}.get(protocol, 1)
                candidate = bytes((0x21, 0x04, 3, target, protocol, interface))
            if payload[-1] != 2:
                os.write(fd, candidate)
                candidate = None
        elif event == b'\x61\x05' and len(payload) >= 11:
            if not contact:
                vibrate()
                print('NFC contact detected', flush=True)
            contact = True
            phase = 'active'
            deadline = time.monotonic() + 0.35
        elif event == b'\x61\x06' and len(payload) >= 2:
            candidate = None
            if payload[0] in (0, 3):
                phase = 'discovering'
                deadline = time.monotonic() + 0.65 if contact else None
            if payload[0] == 0:
                os.write(fd, DISCOVER)


def stop(signum, frame):
    raise SystemExit(0)


def main():
    signal.signal(signal.SIGTERM, stop)
    fd = os.open('/dev/nq-nci', os.O_RDWR | os.O_NONBLOCK)
    try:
        fcntl.ioctl(fd, NQ_SET_PWR, 0)
        fcntl.ioctl(fd, NQ_SET_PWR, 1)
        time.sleep(0.05)
        for packet in (bytes.fromhex('20000100'), bytes.fromhex('200100'), DISCOVER):
            command(fd, packet)  # Reset, initialize, poll NFC-A/B/F.
        address = os.environ['NOTIFY_SOCKET']
        with socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM) as notify:
            notify.sendto(b'READY=1', '\x00' + address[1:] if address.startswith('@') else address)
        monitor(fd)
    finally:
        try:
            fcntl.ioctl(fd, NQ_SET_PWR, 0)
        finally:
            os.close(fd)


if __name__ == '__main__':
    main()
