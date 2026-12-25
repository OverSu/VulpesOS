#!/usr/bin/env python3
# SPDX-License-Identifier: MPL-2.0
"""Create bootstrap trust policy or sign a Sargo preview update."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent/'tools'))
from ramdisk_reference import read_newc
from tundra import checked_source

LIMIT = 64 * 1024**2


def trust(key, seq, base, feed, installed, channel='preview'):
    der = subprocess.check_output(['openssl','pkey','-pubin','-in',key,'-outform','DER'])
    if len(der) != 44 or der[:12] != bytes.fromhex('302a300506032b6570032100'):
        raise ValueError('Expected an Ed25519 public key')
    if seq < 1 or not base or urlsplit(feed).scheme != 'https':
        raise ValueError('Invalid policy')
    policy = dict(key=der[12:].hex(), sequence=seq, channel=channel, base=base, feed=feed, installed=installed)
    feeds = {name: f'https://update.vulpes-os.org/sargo/{name}.json' for name in ('stable', 'preview', 'arctic')}
    if feed == feeds[channel]:
        policy['channels'] = feeds
    return policy


def add_client(files, policy):
    files['ota-policy.json'] = {'mode':0o100644,'data':json.dumps(policy).encode()}
    for name in ('updater.py','tundra-ota.socket','tundra-ota.service'):
        files[name] = {'mode':0o100644,'data':(HERE/name).read_bytes()}
    setup = b'''mkdir -m 0755 /run/tundra-ota-trust
cp /ota-policy.json /run/tundra-ota-trust/policy.json
cp /updater.py /run/tundra-ota-trust/updater.py
for unit in tundra-ota.socket tundra-ota.service; do
    cp "/$unit" "/newroot/etc/systemd/system/$unit"
    ln -sf "../$unit" "/newroot/etc/systemd/system/tundra.target.wants/$unit"
done
'''
    needle = b'for fs in dev proc sys run;'
    script = files['native-root.sh']['data']
    if script.count(needle) != 1:
        raise ValueError('Unknown boot layout')
    # The host launcher installs chrome modules into the engine tree. Keep
    # those per-boot writes out of the known-good engine used for fallback.
    bind = b'mount --bind "$ENGINE/firefox" /newroot/opt/vulpes/engines/'
    if bind in script:
        line = next(line for line in script.splitlines() if line.startswith(bind))
        destination = line.split()[-1]
        script = script.replace(line, b'mkdir -p /run/ota-engine-upper /run/ota-engine-work\n'
                                b'mount -t overlay overlay -o "lowerdir=$ENGINE/firefox,upperdir=/run/ota-engine-upper,workdir=/run/ota-engine-work" ' + destination)
    files['native-root.sh']['data'] = script.replace(needle, setup + needle)


def signed_catalog(manifest, key):
    message = json.dumps(manifest, sort_keys=True, separators=(',', ':')).encode()
    with tempfile.TemporaryDirectory() as work:
        source = Path(work) / 'manifest'
        source.write_bytes(message)
        signature = subprocess.check_output(['openssl', 'pkeyutl', '-sign', '-rawin',
                                             '-inkey', key, '-in', source])
    return json.dumps({k: base64.b64encode(v).decode() for k, v in
                       [('message', message), ('signature', signature)]}) + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command',required=True)
    p = sub.add_parser('policy')
    p.add_argument('--public-key',type=Path,default=HERE/'sargo-preview.pub')
    p.add_argument('--sequence',type=int,required=True)
    p.add_argument('--base',required=True,help='Immutable rootfs/engine compatibility identifier')
    p.add_argument('--feed')
    p.add_argument('--channel', choices=('stable','preview','arctic'), default='preview')
    p.add_argument('--ram-trial',action='store_true')
    empty = sub.add_parser('empty', help='Sign a catalog with no available update')
    empty.add_argument('--channel', choices=('stable','preview','arctic'), default='preview')
    empty.add_argument('--key', type=Path, required=True)
    q = sub.add_parser('sign')
    for arg in ('image','key','output'):
        q.add_argument('--'+arg,type=Path,required=True)
    q.add_argument('--url',required=True)
    q.add_argument('--version',required=True)
    args = parser.parse_args()
    if args.command == 'empty':
        print(signed_catalog(dict(format=1, device='sargo', channel=args.channel, updates=[]), args.key), end='')
        return
    if args.command == 'policy':
        print(json.dumps(trust(args.public_key,args.sequence,args.base,args.feed or f'https://update.vulpes-os.org/sargo/{args.channel}.json',not args.ram_trial,args.channel),indent=2))
        return
    if urlsplit(args.url).scheme != 'https' or not 0 < args.image.stat().st_size <= LIMIT:
        raise ValueError('Invalid image or download URL')
    with tempfile.TemporaryDirectory() as work:
        d=Path(work)
        subprocess.run([sys.executable,str(checked_source('aosp-mkbootimg')/'unpack_bootimg.py'),
                        '--boot_img',str(args.image),'--out',str(d)],check=True,stdout=subprocess.DEVNULL)
        files=read_newc((d/'ramdisk').read_bytes())
        cfg=json.loads(files['ota-policy.json']['data'])
        if not cfg['installed'] or any(p in files for p in ('etc/tundra-hostkey','root/.ssh/authorized_keys','sbin/dropbear')):
            raise ValueError('Refusing to publish a maintenance or RAM image')
        pub=subprocess.check_output(['openssl','pkey','-in',args.key,'-pubout','-outform','DER'])
        if pub[12:].hex() != cfg['key']:
            raise ValueError('Signing key does not match the bootstrap')
        img=args.image.read_bytes().ljust(LIMIT,b'\0')
        data=dict(format=1,device='sargo',channel=cfg['channel'],base=cfg['base'],sequence=cfg['sequence'],
                  version=args.version,url=args.url,bytes=len(img),sha256=hashlib.sha256(img).hexdigest())
        catalog = signed_catalog(data, args.key)
        args.output.mkdir(parents=True,exist_ok=False)
        (args.output/'boot.img').write_bytes(img)
        (args.output/(cfg['channel'] + '.json')).write_text(catalog)


if __name__ == '__main__':
    main()
