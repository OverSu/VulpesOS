import importlib.util
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('wifi', Path(__file__).resolve().parents[1]/'runtime/wifi-control.py')
wifi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wifi)


class UsbTether(unittest.TestCase):
    def exercise(self, fail):
        active = False
        calls = []
        def nm(*args):
            nonlocal active
            calls.append(args)
            code = 0
            if args[:2] == ('con', 'up'):
                active = not fail
                code = int(fail)
            elif args[:2] == ('con','delete'):
                active = False
            return SimpleNamespace(returncode=code, stdout=wifi.USB_PROFILE+':rndis0' if active else '')
        with patch.object(Path,'exists',return_value=True), patch.object(wifi,'nm',side_effect=nm), patch.object(wifi.subprocess,'run') as ip:
            if fail:
                with self.assertRaises(wifi.WifiError):
                    wifi.dispatch({'operation':'usbPower','enabled':True})
            else:
                self.assertTrue(wifi.dispatch({'operation':'usbPower','enabled':True})['enabled'])
                self.assertTrue(wifi.dispatch({'operation':'usbStatus'})['enabled'])
                self.assertFalse(wifi.dispatch({'operation':'usbPower','enabled':False})['enabled'])
            self.assertIn(('device','set','rndis0','managed','no'), calls)
            self.assertEqual(ip.call_args.args[0], ['ip','address','replace','10.15.19.82/24','dev','rndis0'])

    def test_enable_and_restore(self):
        self.exercise(False)

    def test_failed_activation_restores_maintenance(self):
        self.exercise(True)
