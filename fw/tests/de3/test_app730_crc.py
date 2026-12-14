"""Verify the exact LCD CRC against an independent reflected bitwise reference."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]


class App730CRCTests(unittest.TestCase):
    def test_slices_pairs_and_unaligned_tails(self):
        arm = os.getenv("PIXL_ARM32") == "1"
        cc = shutil.which("arm-linux-gnueabihf-gcc" if arm else "gcc")
        self.assertIsNotNone(cc)
        with tempfile.TemporaryDirectory(prefix="app730-crc-") as scratch:
            program = str(Path(scratch) / "crc.exe")
            command = [cc, "-std=c11", "-Os", "-ffunction-sections", "-fdata-sections",
                       "-Wl,--gc-sections", "-Wall", "-Wextra", "-Werror",
                       "-Wno-sign-compare", "-Wno-misleading-indentation",
                       "-DLFS_NO_MALLOC", "-DLFS_NO_DEBUG", "-DLFS_NO_WARN", "-DLFS_NO_ERROR",
                       "-DPIXL_PACKED_LFS_CRC=1", "-I", str(FW / "application/src/mod/vfs"),
                       "-I", str(FW / "components/littlefs"), str(HERE / "app730_crc.c"), "-o", program]
            if arm:
                command += ["-static"]
            elif os.getenv("PIXL_SANITIZE") == "1":
                command += ["-fsanitize=address,undefined", "-fno-sanitize-recover=all",
                            "-fno-omit-frame-pointer", "-fno-pie", "-no-pie"]
            subprocess.run(command, check=True, timeout=60)
            run = subprocess.run((["qemu-arm"] if arm else []) + [program],
                                 check=True, capture_output=True, text=True, timeout=60)
            self.assertIn("PASS CRC slices", run.stdout)
            print(run.stdout.strip())


if __name__ == "__main__":
    unittest.main()
