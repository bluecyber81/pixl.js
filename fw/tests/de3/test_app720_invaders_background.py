"""Verify the stored Tiny Invaders background and every displayed scroll position."""

import hashlib
import re
import subprocess
import tempfile
import unittest
from pathlib import Path


PORT = Path(__file__).resolve().parents[2] / "application/src/app/game/port/tiny_invaders"
REFERENCE = "26edbb4f25b3260a05b30fec28028ec471c7f4aaae120d25bb9d672fef2e1fce"


class InvadersBackground(unittest.TestCase):
    def test_pixels_for_both_boards(self):
        source = (PORT / "tiny_invaders.c").read_text()
        body = re.search(r"^uint8_t background\([^;\n]+?\) \{.*?^}", source, re.M | re.S)
        self.assertIsNotNone(body)
        harness = '''#include <stdint.h>
#include <stdio.h>
#include "spritebank.h"
''' + body[0] + '''
int main(void) {
    SPACE game = {0};
    for (unsigned i = 0; i < 1024; ++i)
        putchar(invaders_background_byte(i));
    for (unsigned scroll = 0; scroll < 128; ++scroll) {
        game.ScrBackV = scroll;
        for (unsigned row = 0; row < 8; ++row)
            for (unsigned x = 0; x < 128; ++x)
                putchar(background(x, row, &game));
    }
    return ferror(stdout);
}
'''
        with tempfile.TemporaryDirectory() as tmp:
            program = Path(tmp) / "game"
            for board in ("OLED", "LCD"):
                with self.subTest(board=board):
                    subprocess.run(["cc", "-std=c99", "-O2", "-D" + "BOARD_" + board,
                                    "-I", str(PORT), "-x", "c", "-", "-o", str(program)],
                                   input=harness.encode(), check=True)
                    result = subprocess.check_output([program])
                    raw = result[:1024]
                    self.assertEqual(hashlib.sha256(raw).hexdigest(), REFERENCE)
                    expected = bytes(255 - raw[row * 128 + (x + scroll) % 128]
                                     for scroll in range(128) for row in range(8)
                                     for x in range(128))
                    self.assertEqual(result[1024:], expected)


if __name__ == "__main__":
    unittest.main()
