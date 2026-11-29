"""Packed CRC table preserves bitwise and pinned-LittleFS CRC semantics.

PIXL_SANITIZE=1 enables Linux ASan/UBSan; PIXL_ARM32=1 uses ARM32/QEMU.
Neither mode measures physical Cortex-M4 latency or accesses hardware.
"""
from pathlib import Path
import json
import unittest
from root_host import SRC
from packed_crc_source import crc_declarations, run_harness


class PackedCrcTests(unittest.TestCase):
    def test_crc_seeds_lengths_alignment_and_streaming_match_independent_oracles(self):
        production=crc_declarations((SRC/'mod/vfs/packed_fs.c').read_text(encoding='utf8'), 'crc')
        harness=Path(__file__).with_name('packed_crc_de345.c.in').read_text().replace('@PRODUCTION@',production)
        for shared in (False, True):
            with self.subTest(shared_littlefs_crc=shared):
                run = run_harness(harness, shared_crc=shared)
                self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
                self.assertIn('PASS', run.stdout)
                result = json.loads(run.stdout.splitlines()[0])
                self.assertTrue(result['passed'])
                self.assertEqual(result['cases'], 6281)
                print('shared_littlefs_crc=' + str(shared) + ' ' + run.stdout.strip())


if __name__=='__main__':unittest.main()
