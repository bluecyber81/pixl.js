"""Lossless LCD-only Recovery/UID i18n regeneration and board compile checks.

The original App703 IDs 0..284 remain pinned; App705 appends two LCD IDs. Tests generate only temporary
trees, compile the actual generated DE/EN tables for both board macros and
optionally ARM Cortex-M4, and never access a device or produce an OTA package.
"""
import argparse
import csv
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

FW = Path(__file__).resolve().parents[2]
SRC = FW / "application/src"
BASE_GOLDEN = {
    "string_id.h": "a1f1de523797666d5418c6e120b2060ce542bacececa33167419c374ba945104",
    "language_list.h": "c05571904ffefb3b1f93af1160a857773d69e198d0fa1bd06f66c5b9967bbeff",
    "de_DE.c": "590750ba20abd0ed6f4fbb858e8d9d903f01e9556f22563c0f499a23a6195bf8",
    "en_US.c": "e91e6221299b88f0d2234593ea03367a1cd4e8e117661094f5187fc24664ab0f",
}
GOLDEN = {'string_id.h': '5e88fb3ad2982afc6820ffcd0ee8b00ff5764e44453e3265cdc719014c4200f6', 'language_list.h': 'c05571904ffefb3b1f93af1160a857773d69e198d0fa1bd06f66c5b9967bbeff', 'de_DE.c': 'c061cc3ab9cdeb681ba989f5c5455064a4d0ac6ea730fce1bf7999910f57828a', 'en_US.c': '9f26426222be45651e33f321138efead1c2fe33df62b275e5381b781d4c86a49'}
LCD_TEXTS = (
    ("_L_RECOVERY_READ_ONLY", "Recovery: Read only", "Recovery: Nur lesen"),
    ("_L_RECOVERY_BACKUP_ONLY", "Backup only, no write", "Nur sichern, nie schr."),
    ("_L_RECOVERY_EXIT_HINT", "Hold left: Exit", "Links lang: Beenden"),
    ("_L_RECOVERY_EXIT_ASK", "Restart normal mode?", "Normal neu starten?"),
    ("_L_RECOVERY_EXIT_WRITES", "Write lock will end", "Schreibschutz endet"),
    ("_L_RECOVERY_EXIT_CANCEL", "Left/Right: Cancel", "Links/Rechts: Nein"),
    ("_L_RECOVERY_EXIT_BUSY", "Busy / restart failed", "Belegt/Neustartfehler"),
    ("_L_UID_UPDATE_FAILED", "UID update failed", "UID nicht erneuert"),
    ("_L_UID_OLD_TAG_KEPT", "Previous tag kept", "Alte Figur bleibt"),
    ("_L_UID_RETRY", "Center: retry", "Mitte: erneut"),
    ("_L_UID_KEEP", "Left: keep tag", "Links: behalten"),
    ("_L_RECOVERY_ENTER_ACTION", "Restart in read-only mode", "Im Lesemodus neu starten"),
    ("_L_RECOVERY_ENTER_ASK", "Restart without saving?", "Start ohne Speichern?"),
)
BATTERY_FILES = (
    "app/settings/scene/settings_scene_main.c",
    "app/settings/scene/settings_scene_version.c",
)
ARGS = None
DETAILS = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def source_hashes():
    paths = [FW / "scripts/i18n_gen.py", FW / "data/i18n.csv", FW / "data/i18n_languages.txt"]
    paths += [SRC / "i18n" / name for name in GOLDEN]
    paths += [SRC / name for name in BATTERY_FILES]
    return {str(p.relative_to(FW)): sha(p.read_bytes()) for p in paths}


def prepare(folder, rows=None, config=True):
    (folder / "scripts").mkdir()
    (folder / "data").mkdir()
    out = folder / "application/src/i18n"
    out.mkdir(parents=True)
    shutil.copyfile(FW / "scripts/i18n_gen.py", folder / "scripts/i18n_gen.py")
    if rows is None:
        shutil.copyfile(FW / "data/i18n.csv", folder / "data/i18n.csv")
    else:
        with (folder / "data/i18n.csv").open("w", encoding="utf-8", newline="") as handle:
            csv.writer(handle).writerows(rows)
    if config:
        shutil.copyfile(FW / "data/i18n_languages.txt", folder / "data/i18n_languages.txt")
    for name in GOLDEN:
        (out / name).write_bytes(b"SENTINEL")
    for name in BATTERY_FILES:
        target = folder / "application/src" / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(SRC / name, target)
    return out


def generate(folder):
    env = os.environ.copy()
    env.pop("I18N_LANGS", None)
    return subprocess.run([sys.executable, str(folder / "scripts/i18n_gen.py")],
                          env=env, capture_output=True, text=True, timeout=30)


def csv_rows():
    return list(csv.reader(io.StringIO((FW / "data/i18n.csv").read_text(encoding="utf-8"))))


def ids_source(board):
    # Pin all 274 pre-existing common numeric IDs, then the 13 LCD-only IDs.
    header = (SRC / "i18n/string_id.h").read_text()
    common = [line.strip().removesuffix(",") for line in header.split("#ifdef BOARD_LCD")[0].splitlines()
              if line.strip().startswith("_L_")]
    assert len(common) == 274
    lines = ['#include "string_id.h"', '#include <assert.h>', '#include <string.h>',
             'extern const char * const lang_de_DE[_L_COUNT];',
             'extern const char * const lang_en_US[_L_COUNT];']
    names = common + ([row[0] for row in LCD_TEXTS] if board == "LCD" else [])
    lines += ['_Static_assert(%s == %d, "%s ID shifted");' % (name, value, name)
              for value, name in enumerate(names)]
    lines += ['_Static_assert(_L_COUNT == %d, "board string count changed");' % len(names), 'int main(void) {']
    lines += ['assert(!strcmp(lang_de_DE[_L_PLAYER_COUNTER], "Bildzähler"));',
              'assert(!strcmp(lang_en_US[_L_PLAYER_COUNTER], "Frame counter"));']
    if board == "LCD":
        for name, en, de in LCD_TEXTS:
            lines += ['assert(!strcmp(lang_en_US[%s], %s));' % (name, json.dumps(en)),
                      'assert(!strcmp(lang_de_DE[%s], %s));' % (name, json.dumps(de))]
    lines += ['return 0;', '}']
    return "\n".join(lines) + "\n"


class I18nScopeTests(unittest.TestCase):
    def assert_golden(self, out):
        for name, expected in GOLDEN.items():
            self.assertEqual(sha((out / name).read_bytes()), expected, name)

    def test_original_285_ids_and_texts_remain_byte_identical(self):
        for name, expected in BASE_GOLDEN.items():
            lines = (SRC / "i18n" / name).read_text().splitlines(keepends=True)
            if name == "string_id.h":
                lines = [line for line in lines if "_L_RECOVERY_ENTER_" not in line]
            elif name in ("de_DE.c", "en_US.c"):
                lines = [line for line in lines if not any(text in line for text in
                    ("Im Lesemodus neu starten", "Start ohne Speichern?", "Restart in read-only mode", "Restart without saving?"))]
            self.assertEqual(sha("".join(lines).encode()), expected, name)

    def test_csv_has_all_thirteen_exact_lcd_rows(self):
        rows = csv_rows()
        self.assertEqual(rows[0][-1], "BOARD")
        scoped = [row for row in rows[1:] if len(row) == len(rows[0]) and row[-1]]
        self.assertEqual([row[0] for row in scoped], [row[0] for row in LCD_TEXTS])
        for row, (name, en, de) in zip(scoped, LCD_TEXTS):
            self.assertEqual((row[0], row[1], row[6], row[-1]), (name, en, de, "LCD"))

    def test_regeneration_twice_is_byte_identical_and_keeps_battery_sources(self):
        with tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
            folder = Path(temp)
            out = prepare(folder)
            self.assert_golden(SRC / "i18n")
            for attempt in (1, 2):
                result = generate(folder)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assert_golden(out)
                for name in BATTERY_FILES:
                    self.assertEqual((folder / "application/src" / name).read_bytes(), (SRC / name).read_bytes())
                DETAILS.append({"regeneration": attempt, "output_sha256": {name: sha((out / name).read_bytes()) for name in GOLDEN}})

    def test_metadata_never_becomes_a_language_without_config(self):
        with tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
            folder = Path(temp)
            out = prepare(folder, config=False)
            result = generate(folder)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertFalse((out / "BOARD.c").exists())
            self.assertNotIn("LANGUAGE_HAS_BOARD", (out / "language_list.h").read_text())
            self.assertEqual(len(list(out.glob("*.c"))), 15)

    def test_legacy_csv_without_scope_metadata_remains_supported(self):
        rows = [csv_rows()[0][:-1]] + [row[:16] for row in csv_rows()[1:] if not row[0].startswith(("_L_RECOVERY_", "_L_UID_"))]
        with tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
            folder = Path(temp)
            out = prepare(folder, rows)
            result = generate(folder)
            self.assertEqual(result.returncode, 0, result.stderr)
            header = (out / "string_id.h").read_text()
            self.assertIn("_L_PLAYER_COUNTER", header)
            self.assertNotIn("BOARD_", header)

    def test_invalid_scope_metadata_fails_before_output_mutation(self):
        for defect in ("unknown_board", "scope_not_final", "duplicate_id"):
            with self.subTest(defect=defect), tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
                rows = csv_rows()
                if defect == "unknown_board":
                    rows[-1][-1] = "LCD || 1"
                elif defect == "scope_not_final":
                    rows[0][-1], rows[0][-2] = rows[0][-2], rows[0][-1]
                else:
                    rows.append(rows[-1][:])
                folder = Path(temp)
                out = prepare(folder, rows)
                result = generate(folder)
                self.assertNotEqual(result.returncode, 0)
                for name in GOLDEN:
                    self.assertEqual((out / name).read_bytes(), b"SENTINEL")

    def test_host_compiles_and_checks_all_ids_and_de_en_tables_on_both_boards(self):
        for board in ("LCD", "OLED"):
            with self.subTest(board=board), tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
                folder = Path(temp)
                out = prepare(folder)
                self.assertEqual(generate(folder).returncode, 0)
                harness = out / "ids.c"
                harness.write_text(ids_source(board))
                binary = out / "ids"
                cmd = ["gcc", "-std=c11", "-Wall", "-Wextra", "-Werror", "-DBOARD_" + board,
                       str(harness), str(out / "de_DE.c"), str(out / "en_US.c"), "-o", str(binary)]
                result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
                self.assertEqual(result.returncode, 0, result.stderr)
                result = subprocess.run([str(binary)], capture_output=True, text=True, timeout=20)
                self.assertEqual(result.returncode, 0, result.stderr)
                DETAILS.append({"host_board": board, "numeric_ids": 287 if board == "LCD" else 274,
                                "de_en_table_assertions": 28 if board == "LCD" else 2, "exit_code": result.returncode})

    def test_oled_cannot_reference_lcd_only_id(self):
        with tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
            folder = Path(temp)
            out = prepare(folder)
            self.assertEqual(generate(folder).returncode, 0)
            harness = out / "forbidden.c"
            harness.write_text('#include "string_id.h"\nint forbidden(void) {return _L_UID_KEEP;}\n')
            result = subprocess.run(["gcc", "-std=c11", "-Werror", "-DBOARD_OLED", "-c", str(harness),
                                     "-o", str(out / "forbidden.o")], capture_output=True, text=True, timeout=30)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("_L_UID_KEEP", result.stderr)

    def test_deleted_or_unscoped_row_negative_controls(self):
        for defect in ("deleted_recovery_row", "lcd_row_unscoped"):
            with self.subTest(defect=defect), tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
                rows = csv_rows()
                if defect == "deleted_recovery_row":
                    rows = [row for row in rows if row[0] != "_L_RECOVERY_EXIT_CANCEL"]
                else:
                    rows[-1][-1] = ""
                folder = Path(temp)
                out = prepare(folder, rows)
                self.assertEqual(generate(folder).returncode, 0)
                self.assertNotEqual(sha((out / "string_id.h").read_bytes()), GOLDEN["string_id.h"])
                board = "LCD" if defect == "deleted_recovery_row" else "OLED"
                harness = out / "ids.c"
                harness.write_text(ids_source(board))
                result = subprocess.run(["gcc", "-std=c11", "-Werror", "-DBOARD_" + board, "-c",
                                         str(harness), "-o", str(out / "ids.o")], capture_output=True, text=True, timeout=30)
                self.assertNotEqual(result.returncode, 0)
                DETAILS.append({"negative_control": defect, "board": board, "compile_failed_as_expected": True,
                                "stderr": result.stderr})

    def test_arm_cortex_m4_translation_units_and_ids_compile_for_lcd_and_oled(self):
        if ARGS is None or ARGS.arm_gcc is None:
            self.skipTest("--arm-gcc not supplied; host checks do not imply an ARM build")
        for board in ("LCD", "OLED"):
            with self.subTest(board=board), tempfile.TemporaryDirectory(prefix="app704-i18n-") as temp:
                folder = Path(temp)
                out = prepare(folder)
                self.assertEqual(generate(folder).returncode, 0)
                (out / "ids.c").write_text(ids_source(board))
                for filename in ("ids.c", "de_DE.c", "en_US.c"):
                    obj = out / (filename + ".o")
                    cmd = [str(ARGS.arm_gcc), "-std=c11", "-Wall", "-Wextra", "-Werror", "-Os",
                           "-mcpu=cortex-m4", "-mthumb", "-mfloat-abi=hard", "-mfpu=fpv4-sp-d16",
                           "-DBOARD_" + board, "-c", str(out / filename), "-o", str(obj)]
                    result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
                    self.assertEqual(result.returncode, 0, result.stderr)
                    DETAILS.append({"arm_board": board, "translation_unit": filename,
                                    "object_sha256": sha(obj.read_bytes()), "stderr": result.stderr})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--arm-gcc", type=Path)
    ARGS = parser.parse_args()
    before = source_hashes()
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(I18nScopeTests))
    after = source_hashes()
    report = {"passed": result.wasSuccessful() and before == after, "tests_run": result.testsRun,
              "failures": [str(case) for case, _ in result.failures], "errors": [str(case) for case, _ in result.errors],
              "skipped": [(str(case), reason) for case, reason in result.skipped],
              "source_sha256": before, "source_sha256_after": after, "details": DETAILS,
              "arm_compiler": str(ARGS.arm_gcc) if ARGS.arm_gcc else None,
              "test_sha256": sha(Path(__file__).read_bytes()), "device_access": False,
              "scope": "Actual CSV/generator and generated tables; C host assertions and optional ARM translation-unit compile. No OLED linked release or hardware acceptance."}
    if ARGS.arm_gcc:
        report["arm_compiler_sha256"] = sha(ARGS.arm_gcc.read_bytes())
        report["arm_compiler_version"] = subprocess.check_output([str(ARGS.arm_gcc), "--version"], text=True).splitlines()[0]
    if ARGS.report:
        ARGS.report.parent.mkdir(parents=True, exist_ok=True)
        ARGS.report.write_text(json.dumps(report, indent=2) + "\n")
    raise SystemExit(0 if report["passed"] else 1)
