# SPDX-License-Identifier: MPL-2.0
import base64
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import URLError

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'ota'))
import updater as ota


class TestPublicPolicy(unittest.TestCase):
    def test_sargo_bootstrap_matches_release_and_preview_key(self):
        tundra = Path(__file__).resolve().parents[1]
        policy = json.loads((tundra / 'devices/sargo/ota-preview.json').read_text())
        release = json.loads((tundra.parent / 'release.json').read_text())
        key = subprocess.check_output(['openssl', 'pkey', '-pubin', '-in',
                                       tundra / 'ota/sargo-preview.pub', '-outform', 'DER'])
        self.assertIs(policy['installed'], True)
        self.assertEqual(policy['sequence'] // 100, release['revision'])
        self.assertEqual(policy['key'], key[-32:].hex())
        self.assertEqual(policy['feed'], 'https://update.vulpes-os.org/sargo/preview.json')


class FakeSlots:
    def __init__(self, path):
        self.target = path
        self.slot = self.active = 'a'
        self.percent = 75
        self.marked = []
    def eligible(self): return self.slot, 'b'
    def battery(self): return self.percent
    def current(self): return self.slot
    def prepare(self, source, target, amount): return self.target
    def activate(self, slot): self.active = slot
    def control(self, op, *args):
        self.marked.append((op,*args))
        if op == '-n': return f'SLOT _{args[0]}: is marked successful'
        return 'Active slot: _' + self.active


class TestUpdate(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.d = Path(self.tmp.name)
        self.image = b'verified system image'
        self.key = self.d/'key'
        subprocess.run(['openssl','genpkey','-algorithm','ED25519','-out',self.key],check=True)
        pub=subprocess.check_output(['openssl','pkey','-in',self.key,'-pubout','-outform','DER'])
        self.policy=dict(key=pub[-32:].hex(),sequence=2700,channel='preview',base='base',installed=True,feed='https://test/feed')
        self.m=dict(format=1,channel='preview',base='base',sequence=2701,device='sargo',version='test.1',
                    bytes=len(self.image),url='https://test/boot.img',sha256=hashlib.sha256(self.image).hexdigest())
        self.sign()
        self.slots=FakeSlots(self.d/'slot-b')
        self.slots.target.write_bytes(b'old standby image')
        self.u=ota.Updater(self.d,self.policy,self.slots,self.fetch)
    def test_channel_switch_resets_cached_update_and_persists(self):
        channels = {name: 'https://test/' + name for name in ('stable', 'preview', 'arctic')}
        policy = dict(self.policy, channels=channels)
        client = ota.Updater(self.d, policy, self.slots, self.fetch)
        (self.d/'boot.img').write_bytes(b'old')
        client.set('downloaded')
        self.assertEqual(client.request('channel-arctic'), {'status':'idle','channel':'arctic'})
        self.assertFalse((self.d/'boot.img').exists())
        restored = ota.Updater(self.d, policy, self.slots, self.fetch)
        self.assertEqual(restored.policy['feed'], channels['arctic'])
        with self.assertRaises(ota.Failure):
            ota.verify_feed(self.fetch(self.policy['feed']).read(), restored.policy)
        restored.set('pending')
        self.assertEqual(restored.request('channel-stable')['channel'], 'arctic')

    def sign(self):
        m=json.dumps(self.m).encode()
        (self.d/'msg').write_bytes(m)
        sig=subprocess.check_output(['openssl','pkeyutl','-sign','-inkey',self.key,'-rawin','-in',self.d/'msg'])
        self.feed=json.dumps({k:base64.b64encode(v).decode() for k,v in [('message',m),('signature',sig)]}).encode()
    def fetch(self,url):
        return io.BytesIO(self.feed if url == self.policy['feed'] else self.image)
    def run_step(self,op,want):
        self.u.run(op)
        self.assertEqual(self.u.state['status'],want)
    def download(self):
        self.run_step('check','available')
        self.run_step('download','downloaded')
    def pending(self):
        self.download()
        self.run_step('install','pending')
        self.assertEqual(self.image,self.slots.target.read_bytes())
        self.assertEqual(self.slots.active,'b')
    def test_scheduled_check_preserves_pending_work(self):
        for state in ('downloading', 'downloaded', 'battery-low', 'pending', 'validating', 'interrupted'):
            with self.subTest(state=state):
                self.u.set(state)
                self.assertEqual(self.u.request('scheduled-check'), {'status':state})
                self.assertFalse(self.u.busy)

    def test_live_ram_demo(self):
        self.m = dict(format=1, device='sargo', channel='preview', version='ram-demo',
                      sequence=1, ramDemo={**self.m,'format':'ram-demo-1'})
        self.sign()
        self.run_step('check','up-to-date')
        self.policy['installed'] = False
        with patch.object(self.slots, 'eligible', side_effect=AssertionError('physical slot access')):
            self.download()
            self.run_step('install','demo-installed')
            self.run_step('check','up-to-date')
        self.assertEqual(self.slots.target.read_bytes(),b'old standby image')

    def test_persistent_boot_with_trial_policy_ignores_demo(self):
        self.policy['installed'] = False
        self.m = dict(format=1, device='sargo', channel='preview', sequence=1,
                      version='ram-demo', ramDemo={})
        self.sign()
        with patch.object(ota.os.path, 'ismount', return_value=True):
            self.run_step('check', 'up-to-date')

    def test_wallpaper_waits_for_gaia(self):
        preset = {'file':'Illus_Flow2_Purple.jpg', 'sha256':'a' * 64}
        self.image = json.dumps(preset).encode()
        demo = {**self.m, 'format':'ram-wallpaper-1', 'bytes':len(self.image),
                'sha256':hashlib.sha256(self.image).hexdigest()}
        self.m = dict(format=1, device='sargo', channel='preview', version='ram-demo',
                      sequence=1, ramDemo=demo)
        self.sign()
        self.run_step('check','up-to-date')
        self.policy['installed'] = False
        with patch.object(self.slots, 'eligible', side_effect=AssertionError('physical slot access')):
            self.download()
            self.run_step('install','wallpaper-ready')
            self.assertEqual(self.u.request('scheduled-check')['preset'],preset)
            self.assertFalse((self.d/'ram-demo-receipt.json').exists())
            self.assertNotIn('installedVersion', self.u.snapshot())
            self.assertEqual(self.u.request('install')['installedVersion'],demo['version'])
            self.u = ota.Updater(self.d,self.policy,self.slots,self.fetch)
            self.assertEqual(self.u.request('status')['installedVersion'],demo['version'])
            self.m['ramDemo'] = {**demo,'sha256':'b'*64}
            self.sign()
            self.run_step('check','up-to-date')

    def test_empty_signed_channel(self):
        self.m = dict(format=1, device='sargo', channel='preview', updates=[])
        self.sign()
        self.run_step('check','up-to-date')
        self.m['device'] = 'another-phone'
        self.sign()
        self.u.run('check')
        self.assertNotEqual(self.u.state['status'],'up-to-date')

    def test_available_then_current(self):
        self.run_step('check','available')
        self.m['sequence']=2700
        self.sign()
        self.run_step('check','up-to-date')
    def test_network_offline(self):
        self.u.open=lambda url: (_ for _ in ()).throw(URLError('offline'))
        self.run_step('check','unreachable')
    def test_signature(self):
        record=json.loads(self.feed);record['signature']=base64.b64encode(bytes(64)).decode()
        self.feed=json.dumps(record).encode()
        self.run_step('check','invalid-signature')
    def test_wrong_device(self):
        self.m['device']='other';self.sign()
        self.run_step('check','incompatible')
    def test_download_interrupted_then_retry(self):
        self.run_step('check','available')
        self.u.open=lambda _:io.BytesIO(self.image[:-1])
        self.run_step('download','interrupted')
        self.assertFalse((self.d/'boot.part').exists())
        self.u.open=self.fetch
        self.run_step('download','downloaded')
    def test_user_cancel(self):
        self.run_step('check','available')
        self.u.set('downloading')
        self.u.request('cancel')
        self.run_step('download','interrupted')
        self.assertFalse((self.d/'boot.part').exists())
    def test_wrong_image_after_download(self):
        self.download()
        image=self.d/'boot.img'
        image.write_bytes(bytes(len(self.image)))
        self.run_step('install','invalid-image')
        self.assertEqual(self.slots.target.read_bytes(),b'old standby image')
    def test_failure_after_writing_inactive_slot(self):
        self.download()
        with patch.object(self.slots,'activate',side_effect=OSError('I/O')):
            self.run_step('install','install-failed')
        self.assertEqual(self.slots.active,'a')
    def test_release_disk_reserve(self):
        real=ota.atomic
        def full(path,value):
            if self.u.reserve.exists():
                raise OSError(ota.errno.ENOSPC,'No space')
            real(path,value)
        with patch.object(ota,'atomic',side_effect=full):
            self.u.set('download-space')
        self.assertEqual(json.loads(self.u.statefile.read_text())['status'],'download-space')
    def test_bad_download(self):
        self.run_step('check','available')
        self.u.open=lambda _:io.BytesIO(bytes(len(self.image)))
        self.run_step('download','invalid-image')
    def test_http_failure(self):
        self.run_step('check','available')
        self.u.open=lambda _: (_ for _ in ()).throw(ota.HTTPError('https://test',503,'offline',{},None))
        self.run_step('download','download-failed')
    def test_space(self):
        self.download()
        with patch.object(ota.shutil,'disk_usage') as space:
            space.return_value.free=0
            self.run_step('install','install-space')
            self.run_step('download','download-space')
        self.assertEqual(self.slots.active,'a')
    def test_low_battery(self):
        self.download();self.slots.percent=12
        self.run_step('install','battery-low')
        self.assertEqual(self.slots.active,'a')
    def test_install_failed(self):
        self.download()
        with patch.object(self.slots,'prepare',side_effect=OSError('I/O')):
            self.run_step('install','install-failed')
        self.assertEqual(self.slots.active,'a')
    def test_installed(self):
        self.pending();self.slots.slot='b'; self.policy['sequence']=2701
        report=self.d/'report'
        report.write_text(json.dumps(dict(bootId='new',passed=True,checks=dict(home=True,visible=True),capabilities=dict(version='test.1'))))
        with patch.object(ota,'boot_id',return_value='new'), patch.object(ota.subprocess,'run') as run:
            run.return_value.returncode=0
            ota.health(self.u,report)
        self.assertEqual(self.u.state['status'],'installed')
        self.assertIn(('-m','b'),self.slots.marked)
    def test_rollback(self):
        self.pending();self.slots.slot='b'
        with patch.object(ota,'boot_id',return_value='failed'), patch.object(ota.subprocess,'run'):
            ota.health(self.u)
        self.assertEqual(self.slots.active,'a')
        self.slots.slot='a'
        with patch.object(ota,'boot_id',return_value='recovery'):
            ota.health(self.u)
        self.assertEqual(self.u.state['status'],'rolled-back')
        self.assertEqual(self.u.state['reason'],'startup-failed')
    def test_bootloader_fallback(self):
        self.pending()
        with patch.object(ota,'boot_id',return_value='other'):
            ota.health(self.u)
        self.assertEqual(self.u.state['reason'],'boot-not-confirmed')
    def test_service_restart(self):
        self.u.set('downloading')
        again=ota.Updater(self.d,self.policy,self.slots)
        self.assertEqual(again.state['status'],'interrupted')


if __name__=='__main__':
    unittest.main()
