import importlib.util
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch


class FingerprintResultTests(unittest.TestCase):
    def setUp(self):
        path = Path(__file__).resolve().parents[1] / 'runtime/fingerprint-control.py'
        spec = importlib.util.spec_from_file_location('fingerprint_control', path)
        self.broker = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.broker)
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.broker.RUN = self.broker.STORE = Path(work.name)
        (self.broker.RUN / 'enabled').touch()
        self.broker.current.update(kind='verify', token='trial', state='starting')

    def test_lock_policy_does_not_consume_a_scan(self):
        self.broker.current.update(state='matched')
        policy = {'action': 'status'}
        self.assertEqual(self.broker.request(policy), {'enabled': True})
        self.assertEqual(self.broker.current['state'], 'matched')
        (self.broker.RUN / 'enabled').unlink()
        self.assertEqual(self.broker.request(policy), {'enabled': False})

    def test_authentication_and_client_exit_are_both_required(self):
        for lines in (['VERIFIED'], ['VERIFY_CLIENT_OK'], ['VERIFY_CLIENT_OK', 'VERIFIED']):
            with self.subTest(lines=lines), patch.object(self.broker.subprocess, 'Popen') as launch:
                self.broker.current['state'] = 'starting'
                launch.return_value.__enter__.return_value.stdout = lines
                self.broker.verify('trial', [])
                self.assertEqual(self.broker.current['state'], 'rejected')

    def test_result_is_single_use_and_cleanup_still_owns_reader(self):
        cleanup = threading.Event()
        release = threading.Event()

        def output():
            yield 'VERIFIED'
            yield 'VERIFY_CLIENT_OK'
            cleanup.set()
            release.wait(5)

        with patch.object(self.broker.subprocess, 'Popen') as launch:
            launch.return_value.__enter__.return_value.stdout = output()
            worker = threading.Thread(target=self.broker.verify, args=('trial', []))
            self.broker.verification_worker = worker
            worker.start()
            try:
                self.assertTrue(cleanup.wait(2))
                query = {'action': 'status', 'token': 'trial'}
                self.assertEqual(self.broker.request(query)['state'], 'matched')
                self.assertEqual(self.broker.request(query)['error'], 'UNKNOWN_SESSION')
                self.assertEqual(self.broker.request({'action': 'start', 'name': 'demo'})['error'], 'BUSY')
            finally:
                release.set()
                worker.join(2)
            self.assertFalse(worker.is_alive())
            self.assertFalse(self.broker.current)
