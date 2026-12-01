import sys
import unittest
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from application_budget import check_budget


class LinkerBudgetTest(unittest.TestCase):
    MAP = """FLASH 0x19000 0x5b000 xr
RAM 0x20003600 0xca00 xrw
  0x59000 TotalFlashUsed = (CodeFlashUsed + DataInitFlashUsed)
  0x20010000 __StackTop = (ORIGIN (RAM) + LENGTH (RAM))
  0x2000e000 __StackLimit = (__StackTop - SIZEOF (.stack_dummy))
  0x2000da00 __HeapLimit = .
"""

    def test_inclusive_minima(self):
        result = check_budget(self.MAP, 0x58ff8)
        self.assertEqual(result["minimum"], result["observed"])

    def test_oversized_images_and_missing_reserves(self):
        for original, changed in (("0x59000", "0x59001"), ("0x2000da00", "0x2000da01"),
                                  ("0x2000e000", "0x2000e004"), ("__HeapLimit", "missing"),
                                  ("0x5b000", "0x5d000")):
            with self.subTest(changed=changed), self.assertRaises(ValueError):
                check_budget(self.MAP.replace(original, changed), 0x58ff8)
        for length in (0, 0x59001):
            with self.assertRaises(ValueError):
                check_budget(self.MAP, length)

    def test_development_floor_uses_linker_occupancy_not_binary_length(self):
        exact = self.MAP.replace("0x59000", "0x58000")
        result = check_budget(exact, 0x57ff8, min_flash_reserve=12288)
        self.assertEqual(result["observed"]["flash_reserve_bytes"], 12288)
        self.assertEqual(result["minimum"]["flash_reserve_bytes"], 12288)
        # The BIN still fits, but the linker's initialized section needs one
        # byte more. This must fail the stricter development gate.
        with self.assertRaisesRegex(ValueError, "12287 bytes, need at least 12288"):
            check_budget(exact.replace("0x58000", "0x58001"), 0x57ff8,
                         min_flash_reserve=12288)
        with self.assertRaisesRegex(ValueError, "8192 bytes, need at least 12288"):
            check_budget(self.MAP, 0x58ff8, min_flash_reserve=12288)

    def test_stricter_floor_cannot_relax_ram_or_stack(self):
        exact = self.MAP.replace("0x59000", "0x58000")
        for before, after in (("0x2000da00", "0x2000da01"),
                              ("0x2000e000", "0x2000e004")):
            with self.subTest(after=after), self.assertRaises(ValueError):
                check_budget(exact.replace(before, after), 0x57ff8,
                             min_flash_reserve=12288)

    def test_no_weaker_or_ambiguous_floor(self):
        for floor in (None, True, 8191, 0x5B000, 12288.0, "12288"):
            with self.subTest(floor=floor), self.assertRaises(ValueError):
                check_budget(self.MAP, 0x58ff8, min_flash_reserve=floor)

    def test_failed_build_preserves_diagnostics_without_binary_or_hex(self):
        sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "tools"))
        from build_lcd import checked_budget
        with tempfile.TemporaryDirectory() as name:
            root = Path(name); export = root / "input"; output = root / "output"
            export.mkdir(); output.mkdir()
            (export / "pixljs.map").write_text(self.MAP)
            (export / "pixljs.out").write_bytes(b"diagnostic ELF")
            (export / "pixljs.bin").write_bytes(b"must not be exported")
            (export / "pixljs.hex").write_bytes(b"must not be exported")
            record = {}
            with self.assertRaisesRegex(ValueError, "need at least 12288"):
                checked_budget(export, output, 0x58ff8, 12288, record)
            expected = {"FAILED_LINKER.map", "FAILED_LINKER.out"}
            self.assertEqual({p.name for p in output.iterdir()}, expected)
            self.assertEqual(set(record["failed_link_diagnostics_only"]), expected)
            self.assertNotIn("linker_budget", record)


if __name__ == "__main__":
    unittest.main()
