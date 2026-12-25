import importlib.util
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest


TOOLS = Path(__file__).resolve().parents[1] / 'tools'
sys.path.insert(0, str(TOOLS))
spec = importlib.util.spec_from_file_location('grow_sargo', TOOLS / 'grow-sargo-backup.py')
grow = importlib.util.module_from_spec(spec)
spec.loader.exec_module(grow)


class FlashImageTests(unittest.TestCase):
    def test_raw_and_fill_blocks_match_the_reference_decoder(self):
        with tempfile.TemporaryDirectory() as folder:
            volume = Path(folder) / 'volume'
            image = Path(folder) / 'sparse'
            decoded = Path(folder) / 'decoded'
            volume.write_bytes(bytes(range(256)) * 16 + bytes(3 * 4096) + b'1234' * 1024)
            subprocess.run(['img2simg', volume, image], check=True)
            subprocess.run(['simg2img', image, decoded], check=True)
            self.assertEqual(decoded.read_bytes(), volume.read_bytes())
            grow.verify_flash_image(image, volume)
            with volume.open('r+b') as out:
                out.seek(4096)
                out.write(b'X')
            with self.assertRaises(ValueError):
                grow.verify_flash_image(image, volume)

    def test_skip_cannot_verify_zeroes_on_existing_userdata(self):
        with tempfile.TemporaryDirectory() as folder:
            volume = Path(folder) / 'volume'
            image = Path(folder) / 'sparse'
            volume.write_bytes(bytes(4096))
            image.write_bytes(struct.pack('<I4H4I', 0xed26ff3a, 1, 0, 28, 12, 4096, 1, 1, 0)
                              + struct.pack('<HHII', 0xcac3, 0, 1, 12))
            with self.assertRaises(ValueError):
                grow.verify_flash_image(image, volume)
