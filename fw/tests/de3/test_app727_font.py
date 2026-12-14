"""App727 host checks: the GB2312 body font was replaced by the local,
Latin-1 u8g2_font_6x12_tf (App727). No device access, no compiler needed.

App728 later moved MUI_FONT_NORMAL on from u8g2_font_6x12_tf to
u8g2_font_profont12_tf (see test_app728_font.py), so the checks below cover
only what is still true after that: the App727 font file itself remains
byte-identical to upstream and present, and the removed GB2312 font is still
gone from mui_conf.h/the Makefile/application sources (just unreferenced,
never deleted from disk, per project hard rule).

Checks:
  * the App727 font file (u8g2_font_6x12_tf.c) is byte-identical to the
    upstream u8g2 definition of the same font (catches any transcription
    mistake in the copy) and is still present on disk,
  * mui_conf.h no longer names the GB2312 font,
  * no application source file still names the removed GB2312 font,
  * the Makefile no longer builds the two GB2312 font files,
  * both original GB2312 font files are still present on disk (nothing deleted,
    project hard rule)."""

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APP_SRC = ROOT / "application/src"
MUI_DIR = APP_SRC / "mui"
MAKEFILE = ROOT / "application/Makefile"
U8G2_FONTS_UPSTREAM = ROOT / "components/u8g2/csrc/u8g2_fonts.c"
U8G2_HEADER = ROOT / "components/u8g2/csrc/u8g2.h"

OLD_SYMBOL = "u8g2_font_wqy12_t_gb2312a"
NEW_SYMBOL = "u8g2_font_6x12_tf"
NEW_SIZE = 1989


def decode_c_octal_string(literal_body):
    """Decode the body of one or more adjacent C string literals (already
    stripped of their surrounding double quotes and concatenated) using the
    octal-escape convention the u8g2 font generator uses: backslash followed
    by up to three octal digits is one byte; anything else is a literal byte."""
    out = bytearray()
    i, n = 0, len(literal_body)
    while i < n:
        ch = literal_body[i]
        if ch == "\\":
            j = i + 1
            digits = ""
            while j < n and literal_body[j] in "01234567" and len(digits) < 3:
                digits += literal_body[j]
                j += 1
            if digits:
                out.append(int(digits, 8) & 0xFF)
                i = j
                continue
            simple = {"\\": 0x5C, '"': 0x22, "'": 0x27, "n": 0x0A, "t": 0x09, "r": 0x0D, "0": 0x00}
            out.append(simple.get(literal_body[i + 1], ord(literal_body[i + 1])))
            i += 2
            continue
        out.append(ord(ch) & 0xFF)
        i += 1
    return bytes(out)


def extract_font_bytes(path, symbol, size):
    """Scan a C source file line by line for `const uint8_t {symbol}[{size}] ... =`
    and decode the quoted initializer that follows, stopping at the terminating ';'.
    Line-by-line on purpose: the upstream u8g2 file is ~30 MB with one font per
    array, so this avoids holding the whole file as one Python string."""
    needle = re.compile(r"const\s+uint8_t\s+" + re.escape(symbol) + r"\[" + str(size) + r"\]")
    quoted = re.compile(r'"((?:[^"\\]|\\.)*)"')
    with path.open("r", encoding="utf-8") as handle:
        collecting = False
        pieces = []
        for line in handle:
            if not collecting:
                if needle.search(line):
                    collecting = True
                # The declaration line's only quoted text is the SECTION name
                # ("...") passed to U8G2_FONT_SECTION, not font data: skip it.
                continue
            pieces.extend(quoted.findall(line))
            # A ';' *inside* the quoted font data (e.g. the ';' glyph's own
            # byte) is legitimate; only a ';' left after removing every
            # quoted span on the line marks the real end of the statement.
            if ";" in quoted.sub("", line):
                break
        else:
            if not pieces:
                raise AssertionError(f"{symbol}[{size}] not found in {path}")
    return decode_c_octal_string("".join(pieces))


class App727Font(unittest.TestCase):
    def test_new_font_matches_upstream_u8g2_byte_for_byte(self):
        local_path = MUI_DIR / f"{NEW_SYMBOL}.c"
        self.assertTrue(local_path.is_file(), f"missing {local_path}")
        local_bytes = extract_font_bytes(local_path, NEW_SYMBOL, NEW_SIZE)
        upstream_bytes = extract_font_bytes(U8G2_FONTS_UPSTREAM, NEW_SYMBOL, NEW_SIZE)
        # The string literal itself holds one byte fewer than the declared array
        # size: C zero-fills the remainder of a too-short string initializer,
        # so the compiler supplies the final 0x00 implicitly. Both files rely
        # on that, consistently, which this also confirms.
        self.assertEqual(len(local_bytes), NEW_SIZE - 1)
        self.assertEqual(local_bytes, upstream_bytes)

    def test_u8g2_header_already_declares_the_new_symbol(self):
        header_text = U8G2_HEADER.read_text(encoding="utf-8")
        self.assertIn(f'extern const uint8_t {NEW_SYMBOL}[]', header_text)

    def test_mui_conf_no_longer_names_the_old_font(self):
        conf_text = (MUI_DIR / "mui_conf.h").read_text(encoding="utf-8")
        self.assertNotIn(OLD_SYMBOL, conf_text)

    def test_no_application_source_still_names_the_old_font(self):
        offenders = []
        for path in APP_SRC.rglob("*"):
            if path.suffix not in (".c", ".h") or path.name.startswith(OLD_SYMBOL):
                continue
            if OLD_SYMBOL in path.read_text(encoding="utf-8", errors="ignore"):
                offenders.append(str(path.relative_to(APP_SRC)))
        self.assertEqual(offenders, [])

    def test_makefile_no_longer_builds_the_old_font(self):
        make_text = MAKEFILE.read_text(encoding="utf-8")
        self.assertNotIn(f"{OLD_SYMBOL}.c", make_text)
        self.assertNotIn(f"{OLD_SYMBOL}_lite.c", make_text)

    def test_original_gb2312_font_files_were_not_deleted(self):
        # Hard rule: nothing gets deleted, only unreferenced from the build.
        self.assertTrue((MUI_DIR / f"{OLD_SYMBOL}.c").is_file())
        self.assertTrue((MUI_DIR / f"{OLD_SYMBOL}_lite.c").is_file())


if __name__ == "__main__":
    unittest.main()
