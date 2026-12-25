#!/usr/bin/env python3
# SPDX-License-Identifier: MPL-2.0
"""Expand a private, offline raw Sargo userdata backup into a new Android sparse image."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import struct
import subprocess
import tempfile
from persistent_state import SARGO_DATA_MIB, SARGO_VOLUME_MIB, embedded_system_sha

MIB = 1024**2


def check(image):
    subprocess.run(['e2fsck', '-f', '-n', image], check=True)


def recover_copy(image):
    # A cold boot can leave an ext4 journal pending. Replay it only on our copy,
    # before debugfs reads directory entries or extracts the nested filesystem.
    result = subprocess.run(['e2fsck', '-f', '-p', image])
    if result.returncode not in (0, 1):
        raise ValueError(f'Filesystem recovery needs manual review: {result.returncode}')
    check(image)


def inspect(image, command):
    return subprocess.check_output(['debugfs', '-R', command, image], text=True)


def verify_state(volume, state_path, state):
    with state.open('rb') as stream:
        expected = hashlib.file_digest(stream, 'sha256').digest()
    with subprocess.Popen(['debugfs','-R','cat '+state_path,volume], stdout=subprocess.PIPE) as dump:
        actual = hashlib.file_digest(dump.stdout, 'sha256').digest()
        if dump.wait() or actual != expected:
            raise ValueError('Expanded volume does not contain an identical copy of the user data')


def verify_flash_image(image, volume):
    # img2simg emits raw blocks or four-byte fills. Reject skipped blocks:
    # their contents on an already-used phone are not guaranteed to be zero.
    with image.open('rb') as packed, volume.open('rb') as plain:
        header = struct.unpack('<I4H4I', packed.read(28))
        magic, major, _, header_size, chunk_size, block, blocks, chunks, _ = header
        if ((magic, major, header_size, chunk_size, block) != (0xed26ff3a, 1, 28, 12, 4096)
                or blocks * block != volume.stat().st_size or not chunks):
            raise ValueError('Unexpected sparse geometry')
        for _ in range(chunks):
            kind, _, count, size = struct.unpack('<HHII', packed.read(12))
            length = count * block
            if (not count or kind not in (0xcac1, 0xcac2)
                    or size != 12 + (length if kind == 0xcac1 else 4)
                    or plain.tell() + length > blocks * block):
                raise ValueError('Unexpected sparse chunk')
            fill = packed.read(4) * (MIB // 4) if kind == 0xcac2 else None
            while length:
                n = min(length, MIB)
                expected = packed.read(n) if fill is None else fill[:n]
                if len(expected) != n or plain.read(n) != expected:
                    raise ValueError('Sparse image differs from the expanded filesystem')
                length -= n
        if plain.tell() != blocks * block or packed.read(1):
            raise ValueError('Incomplete or trailing sparse data')


def expand(source, output, workspace):
    if not source.is_file() or source.is_symlink() or source.stat().st_size < 5*1024**3:
        raise ValueError('Expected a regular raw Sargo userdata backup')
    if source.stat().st_size > 53648801280:
        raise ValueError('Image exceeds inventoried Sargo userdata geometry')
    label = subprocess.check_output(['blkid','-p','-s','LABEL','-o','value',source],text=True).strip()
    if label != 'TUNDRA_VOLUME':
        raise ValueError('Not a Tundra userdata backup')
    volume = workspace/'volume.ext4'
    subprocess.run(['cp','--sparse=always','--reflink=auto',source,volume],check=True)
    recover_copy(volume)
    entries = inspect(volume, 'ls -p /tundra/data')
    names = re.findall(r'/([a-f0-9-]{36}\.ext4)/[0-9]+/', entries)
    if len(names) != 1:
        raise ValueError('Expected exactly one private Tundra data image')
    name = names[0]
    state_path = '/tundra/data/' + name
    # debugfs takes its own command syntax. Use fixed temporary basenames.
    def debug(image, command, write=False):
        return subprocess.run(['debugfs', *(['-w'] if write else []), '-R', command, image],
                              cwd=workspace, check=True, capture_output=True, text=True)
    state = workspace/'state.ext4'
    debug(volume, 'dump ' + state_path + ' state.ext4')
    recover_copy(state)
    identifier = subprocess.check_output(['blkid','-p','-s','UUID','-o','value',state],text=True).strip()
    if identifier+'.ext4' != name or state.stat().st_size > SARGO_DATA_MIB*MIB:
        raise ValueError('Unexpected state image geometry or identity')
    binding = embedded_system_sha(state)
    subprocess.run(['resize2fs', state, str(SARGO_DATA_MIB)+'M'], check=True)
    check(state)
    if embedded_system_sha(state) != binding:
        raise ValueError('System binding changed')
    # A full partition dump may include trailing unused sectors.
    subprocess.run(['resize2fs', volume, str(SARGO_VOLUME_MIB)+'M'],check=True)
    debug(volume, 'rm ' + state_path, True)
    debug(volume, 'write state.ext4 ' + state_path, True)
    for field, value in (('uid', '0'), ('gid','0'), ('mode','0100600')):
        debug(volume, f'set_inode_field {state_path} {field} {value}', True)
    info = inspect(volume, 'stat ' + state_path)
    if not re.search(r'\bSize: '+str(SARGO_DATA_MIB*MIB)+r'\b', info):
        raise ValueError('Expanded state image was not stored')
    check(volume)
    verify_state(volume, state_path, state)
    sparse = workspace/'userdata.img'
    subprocess.run(['img2simg', volume, sparse],check=True)
    verify_flash_image(sparse, volume)
    os.link(sparse,output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('backup', type=Path)
    parser.add_argument('output', type=Path, help='New private image. Requires a boot image accepting expanded state.')
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists():
        parser.error('Output already exists')
    os.umask(0o077)
    with tempfile.TemporaryDirectory(dir=output.parent) as folder:
        expand(args.backup.resolve(), output, Path(folder))


if __name__ == '__main__':
    main()
