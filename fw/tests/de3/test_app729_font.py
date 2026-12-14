"""Compile the real LCD font, canvas, u8g2 rasterizer and compressed ROM names."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]
U8 = FW / "components/u8g2/csrc"
APP = FW / "application/src"
MUI = APP / "mui"
DB = APP / "amiidb"


def build(exe, mui=MUI):
    flags = ["-DMUI_COMMON_H", "-DMUI_U8G2_H", "-include", "stdbool.h",
             "-include", "string.h", "-include", "u8g2.h",
             "-DPIXL_CATALOG_COMPRESSED", "-DPIXL_CATALOG_SIDECAR",
             "-I", U8, "-I", mui, "-I", DB]
    if os.environ.get("PIXL_SANITIZE") == "1":
        flags += ["-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-no-pie"]
    sources = [U8 / (name + ".c") for name in (
        "u8g2_font", "u8g2_setup", "u8g2_hvline", "u8g2_ll_hvline",
        "u8g2_intersection", "u8x8_8x8")]
    sources += [mui / "mui_canvas.c", mui / "u8g2_font_profont12_tf.c",
                DB / "db_amiibo_sidecar.c", DB / "db_game_sidecar.c",
                HERE / "lcd_font_app729.c"]
    subprocess.run(["gcc", "-std=c11", "-O1", "-fdata-sections", "-ffunction-sections",
                    *flags, *sources, "-Wl,--gc-sections", "-o", exe], check=True)


class LcdFont(unittest.TestCase):
    def test_compressed_catalog_glyphs_and_scrolling(self):
        with tempfile.TemporaryDirectory() as tmp:
            exe = Path(tmp) / "lcd_font"
            build(exe)
            subprocess.run([exe], check=True)


if __name__ == "__main__":
    unittest.main()
