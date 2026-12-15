"""Real TLSF thresholds plus a mixed Raw128 folder-save, publish and remount run."""
from pathlib import Path
import tempfile
import unittest
from test_packed_vfs_persistence_de344 import FW, HERE, run_packed_harness


class Storage732(unittest.TestCase):
    def test_tlsf(self):
        tlsf = FW / 'components/tlsf'
        with tempfile.TemporaryDirectory() as work:
            result = run_packed_harness(
                self, Path(work), HERE/'app732_tlsf.c',
                sources=[tlsf/'tlsf.c'], include_dirs=[tlsf],
                flags=['-Wno-unused-variable'])
        self.assertIn('PASS TLSF', result.stdout)
        print(result.stdout)

    def test_raw128_folders(self):
        with tempfile.TemporaryDirectory() as work:
            result = run_packed_harness(self, Path(work), HERE/'app732_metadata.c')
        self.assertIn('PASS 1081 files in 53 folders', result.stdout)
        print(result.stdout)


if __name__ == '__main__':
    unittest.main()
