from test_packed_vfs_persistence_de344 import FW, HERE, run_packed_harness
from pathlib import Path
import tempfile
import unittest


class StageLargeTest(unittest.TestCase):
    def test_wire_and_storage(self):
        mod = FW/'application/src/mod'
        with tempfile.TemporaryDirectory() as tmp:
            result = run_packed_harness(self, Path(tmp), HERE/'app733_stage.c',
                flags=['-DPIXL_SMALL_CREATE_ENABLE', '-DPIXL_GROUP_CREATE_ENABLE'],
                include_dirs=[mod/'df'],
                sources=[mod/'vfs/vfs_meta.c', mod/'vfs/pfs_guard_new.c', mod/'df/bulk_wire.c'])
        self.assertIn('PASS PXSL', result.stdout)
        print(result.stdout)


if __name__ == '__main__':
    unittest.main()
