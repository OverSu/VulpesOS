#!/usr/bin/env python3
# SPDX-License-Identifier: MPL-2.0
"""Relay the Sargo uplink and its DNS answers to the vendor GNSS assistant."""
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile

ENDPOINT = '/dev/socket/location/xtra/socket_xtra'
HOSTS = Path('/android/system/etc/hosts')
SERVERS = ('xtrapath1.izatcloud.net', 'xtrapath2.izatcloud.net',
           'xtrapath3.izatcloud.net', 'time.google.com')
MARKER = '# Tundra GNSS'


def uplink():
    # A local routing lookup selects the preferred bearer without sending a packet.
    result = subprocess.run(['/usr/sbin/ip', '-j', 'route', 'get', '192.0.2.1'],
                            capture_output=True, text=True)
    if result.returncode:
        return 0
    routes = json.loads(result.stdout)
    interface = routes[0].get('dev', '') if routes else ''
    if interface.startswith('rmnet'):
        return 1
    if interface.startswith('wlan'):
        return 2
    return 0


def update_hosts():
    original = HOSTS.read_text()
    lines = [line for line in original.splitlines() if not line.endswith(MARKER)]
    for name in SERVERS:
        try:
            addresses = socket.gethostbyname_ex(name)[2]
        except socket.gaierror:
            continue
        lines.extend(f'{addr} {name} {MARKER}' for addr in sorted(set(addresses)))
    content = '\n'.join(lines) + '\n'
    if content != original:
        with tempfile.NamedTemporaryFile(mode='w', dir=HOSTS.parent, delete=False) as tmp:
            try:
                tmp.write(content)
                tmp.flush()
                os.fchmod(tmp.fileno(), HOSTS.stat().st_mode & 0o777)
                os.replace(tmp.name, HOSTS)
            finally:
                Path(tmp.name).unlink(missing_ok=True)


def main():
    if not Path(ENDPOINT).is_socket():
        return
    bearer = uplink()
    if bearer:
        update_hosts()
    with socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM) as channel:
        channel.settimeout(2)
        channel.sendto(f'connection {bearer}'.encode('ascii'), ENDPOINT)


if __name__ == '__main__':
    main()
