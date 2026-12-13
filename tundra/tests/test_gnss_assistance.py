import importlib.util
from pathlib import Path
import socket
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('xtra', Path(__file__).parents[1]/'runtime/sargo-xtra-network.py')
xtra = importlib.util.module_from_spec(spec)
spec.loader.exec_module(xtra)


class AssistanceTests(unittest.TestCase):
    def test_refresh_replaces_only_managed_addresses(self):
        def resolve(name):
            if name != xtra.SERVERS[0]:
                raise socket.gaierror()
            return name, [], ['192.0.2.2']

        with tempfile.TemporaryDirectory() as folder:
            hosts = Path(folder)/'hosts'
            hosts.write_text('127.0.0.1 localhost\n192.0.2.1 old # Tundra GNSS\n')
            with patch.object(xtra, 'HOSTS', hosts), patch.object(socket, 'gethostbyname_ex', resolve):
                xtra.update_hosts()
                xtra.update_hosts()
            self.assertEqual(hosts.read_text(), '127.0.0.1 localhost\n192.0.2.2 '+xtra.SERVERS[0]+' # Tundra GNSS\n')

    def test_offline_notifies_without_resolving(self):
        with patch.object(Path, 'is_socket', return_value=True), patch.object(xtra, 'uplink', return_value=0), \
             patch.object(xtra, 'update_hosts') as resolve, patch.object(socket, 'socket') as channel:
            xtra.main()
            resolve.assert_not_called()
            channel.return_value.__enter__.return_value.sendto.assert_called_once_with(b'connection 0', xtra.ENDPOINT)
