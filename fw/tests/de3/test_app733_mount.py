"""LCD mount regression, including mixed metadata, failed reads and CRC faults."""
from pathlib import Path
import tempfile
import unittest

from test_packed_vfs_persistence_de344 import HERE, run_packed_harness


class Storage733Mount(unittest.TestCase):
    def test_seek_bounds_hashes_crc_readonly_and_faults(self):
        with tempfile.TemporaryDirectory(prefix="app733-mount-") as work:
            result = run_packed_harness(
                self, Path(work), HERE / "app733_mount.c",
                flags=["-DPIXL_PACKED_LFS_CRC=1", "-Wl,--wrap=lfs_crc",
                       "-Wl,--wrap=lfs_file_read", "-Wl,--wrap=lfs_file_seek"])
        self.assertIn("PASS mount reads=", result.stdout)
        print(result.stdout)


if __name__ == "__main__":
    unittest.main()
