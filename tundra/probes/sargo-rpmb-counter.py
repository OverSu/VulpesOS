"""Check the Sargo kernel's RPMB counter protocol without changing stored data."""
import ctypes
import fcntl
import os
import secrets
import struct
from pathlib import Path


def main():
    if Path('/sys/class/block/mmcblk0rpmb/dev').read_text().strip() != '179:32':
        raise SystemExit('Unexpected RPMB device')

    # Android's 4.9 MMC_IOC_RPMB_CMD accepts three mmc_ioc_cmd records.
    # The third is a zero terminator. CMD25 submits a counter query;
    # CMD18 receives the answer. Neither frame contains a storage write.
    commands = bytearray(3 * 72)
    request = bytearray(512)
    reply = bytearray(512)
    nonce = secrets.token_bytes(16)
    request[484:500] = nonce
    request[510:512] = (2).to_bytes(2, 'big')
    for offset, direction, opcode, frame in ((0, 1, 25, request), (72, 0, 18, reply)):
        struct.pack_into('=III', commands, offset, direction, 0, opcode)
        struct.pack_into('=III', commands, offset + 32, 0x35, 512, 1)
        address = ctypes.addressof(ctypes.c_char.from_buffer(frame))
        struct.pack_into('=Q', commands, offset + 64, address)

    fd = os.open('/dev/mmcblk0rpmb', os.O_RDONLY)
    try:
        fcntl.ioctl(fd, 0xc0d8b300, commands)
    finally:
        os.close(fd)

    status, response_type = struct.unpack_from('>HH', reply, 508)
    if response_type != 0x0200 or status or reply[484:500] != nonce:
        raise SystemExit(f'Invalid counter response (type={response_type:#06x}, status={status})')
    print('RPMB counter query succeeded, response nonce matched.')


if __name__ == '__main__':
    main()
