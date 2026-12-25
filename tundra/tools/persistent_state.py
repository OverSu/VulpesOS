# SPDX-License-Identifier: MPL-2.0
"""Describe the dedicated ext4 data file used by a private Sargo installation."""
import hashlib
import json
import re
import subprocess
import uuid
from pathlib import Path

# MiB rounded down from the inventoried Sargo userdata partition (53,648,801,280 bytes).
SARGO_VOLUME_MIB = 51163
# Leave space for the read-only system, vendor, modem and both ext4 filesystems.
SARGO_DATA_MIB = 43 * 1024

FEATURES = 'none,has_journal,ext_attr,dir_index,filetype,extent,sparse_super,large_file,uninit_bg,dir_nlink,extra_isize'


def embedded_system_sha(image):
    """Read the immutable-system binding stored inside a Tundra data image."""
    try:
        result = subprocess.run(
            ['debugfs', '-R', 'cat /system.sha256', str(image)],
            check=True, capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError) as error:
        raise ValueError('Cannot inspect the data image system binding') from error
    value = result.stdout.strip()
    if not re.fullmatch(r'[a-f0-9]{64}', value):
        raise ValueError('Data image has no valid embedded system binding')
    return value


def digest(path):
    with Path(path).open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def validate_manifest(path):
    path = Path(path).resolve()
    value = json.loads(path.read_text())
    if value.get('schema') != 1 or value.get('device') != 'sargo':
        raise ValueError('Expected a Sargo data-image manifest')
    identifier = value.get('uuid')
    if not isinstance(identifier, str) or str(uuid.UUID(identifier)) != identifier:
        raise ValueError('Invalid data filesystem UUID')
    if value.get('image') != identifier+'.ext4':
        raise ValueError('Data image filename does not match its UUID')
    size = value.get('bytes')
    if type(size) is not int or not 512*1024**2 <= size <= SARGO_DATA_MIB*1024**2 or size % 4096:
        raise ValueError('Invalid data image size')
    for name in ('imageSha256', 'systemImageSha256'):
        if not re.fullmatch('[a-f0-9]{64}', str(value.get(name, ''))):
            raise ValueError('Invalid '+name)
    image = path.parent/value['image']
    if image.is_symlink() or image.stat().st_size != size or digest(image) != value['imageSha256']:
        raise ValueError('Initial data image changed')
    if embedded_system_sha(image) != value['systemImageSha256']:
        raise ValueError('Data image is bound to a different system image')
    if value.get('filesystemCheckPassed') is not True:
        raise ValueError('Data filesystem has not passed verification')
    return value
