"""Host-side checks for the optional PXC0 figure catalogue generator."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import zlib

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]
SRC = FW / "application/src/amiidb"
SCRIPT = FW / "scripts/catalog_sidecar_resource.py"
EXAMPLE = HERE / "catalog_sidecar_example"
EXAMPLE_DATA = EXAMPLE / "data"
EXAMPLE_FIRMWARE = EXAMPLE / "application/src/amiidb"

spec = importlib.util.spec_from_file_location("catalog_sidecar_resource", SCRIPT)
resource = importlib.util.module_from_spec(spec)
spec.loader.exec_module(resource)

FULL_BYTES = 32096
FULL_SHA256 = "98f51f95711c9c8ff237f501e83ccc77d0c9788e87ace671760f3a0c4fe8d193"
FULL_REVISION = "f3fe578d40141535e09ab3a33d7d08cdad72ebff4a16772d8c3544ee344d1001"
EXAMPLE_BYTES = 284
EXAMPLE_SHA256 = "68a861de56938d60eceb9048b2752fe3485cdfd9a9cdea6288ac0a3a66ac6459"
EXAMPLE_REVISION = "701b4cedf9f8da61ecec1d2636c4a9275f703bd85b507980fbaa3b06d544a2aa"


def run_generator(*arguments):
    command = [sys.executable, "-B", str(SCRIPT), *map(str, arguments)]
    return subprocess.run(command, capture_output=True, text=True, timeout=120)


def with_checksum(content):
    return content + resource.CHECKSUM.pack(zlib.crc32(content))


class CatalogSidecarTests(unittest.TestCase):
    def test_full_catalog_matches_app722_resource(self):
        revision, counts, entries = resource.source_tables()
        self.assertEqual(counts, (956, 83, 111))
        self.assertEqual(len(entries), 1483)
        self.assertEqual(revision.hex(), FULL_REVISION)
        data = resource.encode(revision, counts, entries)
        self.assertEqual(len(data), FULL_BYTES)
        self.assertEqual(hashlib.sha256(data).hexdigest(), FULL_SHA256)
        self.assertEqual(resource.decode(data, revision), entries)

    def test_example_reproduces_checked_in_tables_and_resource(self):
        revision, counts, entries = resource.source_tables(EXAMPLE_DATA, EXAMPLE_FIRMWARE)
        self.assertEqual(counts, (3, 3, 3))
        self.assertEqual(revision.hex(), EXAMPLE_REVISION)
        self.assertEqual(entries[:6], ["示例林克", "示例塞尔达", "示例马力欧",
                                      "示例任务", "示例试炼", "其他"])
        self.assertEqual(entries[6:], [
            "Restores health", "恢复体力", "Ripristina salute", "Stellt Gesundheit wieder her",
            "Opens a path", "打开道路", "Apre un percorso", "",
            "", "", "", "",
        ])
        data = resource.encode(revision, counts, entries)
        self.assertEqual(data, (EXAMPLE / "amiidb.pxc").read_bytes())
        self.assertEqual(len(data), EXAMPLE_BYTES)
        self.assertEqual(hashlib.sha256(data).hexdigest(), EXAMPLE_SHA256)
        self.assertEqual(resource.decode(data, revision), entries)

    def test_example_rejects_a_stale_firmware_table(self):
        with tempfile.TemporaryDirectory(prefix="pixl-sidecar-tables-") as temp:
            firmware = Path(temp)
            for table in EXAMPLE_FIRMWARE.iterdir():
                shutil.copy2(table, firmware)
            stale = firmware / "db_game.c"
            stale.write_text(stale.read_text(encoding="utf-8") + "\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "db_game.c differs"):
                resource.source_tables(EXAMPLE_DATA, firmware)

    def test_entries_match_compiled_catalog_semantics(self):
        compiler = shutil.which("gcc")
        self.assertIsNotNone(compiler)
        with tempfile.TemporaryDirectory(prefix="pixl-sidecar-dump-") as temp:
            binary = Path(temp) / "catalog.exe"
            command = [compiler, "-std=c11", "-Wall", "-Wextra", "-Werror",
                       "-Wno-missing-field-initializers", "-I", str(SRC)]
            if os.environ.get("PIXL_SANITIZE") == "1":
                command += ["-O1", "-g", "-fsanitize=address,undefined", "-fno-omit-frame-pointer"]
            command += [str(HERE / "catalog_name_pool_dump.c"), "-o", str(binary)]
            built = subprocess.run(command, capture_output=True, text=True, timeout=60)
            self.assertEqual(built.returncode, 0, built.stdout + built.stderr)
            ran = subprocess.run([str(binary)], capture_output=True, timeout=60)
            self.assertEqual(ran.returncode, 0, ran.stderr.decode(errors="replace"))

        figures = []
        games = []
        notes = {}
        for line in ran.stdout.decode("utf-8").splitlines():
            fields = line.split(" ")
            if fields and fields[-1] == "":
                fields.pop()
            if fields[0] == "A":
                figures.append(bytes.fromhex(fields[3]).decode("utf-8"))
            elif fields[0] == "G":
                games.append(bytes.fromhex(fields[6]).decode("utf-8"))
            elif fields[0] == "L":
                triple = tuple(bytes.fromhex(fields[index]).decode("utf-8") for index in (3, 4, 5))
                notes.setdefault(triple, None)
        self.assertEqual(len(figures), 956)
        self.assertEqual(len(games), 83)
        self.assertEqual(len(notes), 111)

        translations = json.loads((FW / "data/usage-translations.de.json")
                                  .read_text(encoding="utf-8"))["texts"]
        expected = figures + games
        for triple in notes:
            expected.extend((*triple, translations.get(triple[0], "")))
        self.assertEqual(resource.source_tables()[2], expected)

    def test_cli_writes_example_and_rejects_a_corrupted_copy(self):
        with tempfile.TemporaryDirectory(prefix="pixl-sidecar-cli-") as temp:
            output = Path(temp) / "amiidb.pxc"
            ran = run_generator("--data-dir", EXAMPLE_DATA, "--firmware-dir", EXAMPLE_FIRMWARE, output)
            self.assertEqual(ran.returncode, 0, ran.stderr)
            stats = json.loads(ran.stdout)
            self.assertEqual(stats, {
                "figures": 3, "gamesAndGroups": 3, "noteRecords": 3, "stringsChecked": 18,
                "bytes": EXAMPLE_BYTES, "revision": EXAMPLE_REVISION, "sha256": EXAMPLE_SHA256,
            })
            self.assertEqual(output.read_bytes(), (EXAMPLE / "amiidb.pxc").read_bytes())
            checked = run_generator("--data-dir", EXAMPLE_DATA, "--firmware-dir", EXAMPLE_FIRMWARE,
                                    "--check", output)
            self.assertEqual(checked.returncode, 0, checked.stderr)

            corrupted = bytearray(output.read_bytes())
            corrupted[-1] ^= 0xFF
            output.write_bytes(corrupted)
            rejected = run_generator("--data-dir", EXAMPLE_DATA, "--firmware-dir", EXAMPLE_FIRMWARE,
                                     "--check", output)
            self.assertNotEqual(rejected.returncode, 0)
            self.assertIn("differs from the current input tables", rejected.stderr)

    def test_decode_rejects_corruption(self):
        revision = bytes.fromhex(EXAMPLE_REVISION)
        data = (EXAMPLE / "amiidb.pxc").read_bytes()
        entries = resource.decode(data, revision)

        with self.assertRaisesRegex(ValueError, "Incomplete header"):
            resource.decode(data[:resource.HEADER.size], revision)
        with self.assertRaisesRegex(ValueError, "Wrong checksum"):
            resource.decode(data[:-1] + bytes([data[-1] ^ 1]), revision)
        with self.assertRaisesRegex(ValueError, "Unknown format or catalogue revision"):
            resource.decode(with_checksum(b"PXC1" + data[4:-resource.CHECKSUM.size]), revision)
        with self.assertRaisesRegex(ValueError, "Unknown format or catalogue revision"):
            resource.decode(data, bytes(32))

        magic, _, figures, games, notes, pool_size = resource.HEADER.unpack_from(data)
        index_end = resource.HEADER.size + resource.OFFSET.size * (figures + games + 4 * notes)
        pool = data[index_end:-resource.CHECKSUM.size]

        header = resource.HEADER.pack(magic, revision, figures, games, notes, pool_size + 1)
        content = header + data[resource.HEADER.size:-resource.CHECKSUM.size]
        with self.assertRaisesRegex(ValueError, "Invalid catalogue length"):
            resource.decode(with_checksum(content), revision)

        index = bytearray(data[resource.HEADER.size:index_end])
        index[0:2] = resource.OFFSET.pack(len(pool) + 1)
        content = (resource.HEADER.pack(magic, revision, figures, games, notes, pool_size)
                   + bytes(index) + pool)
        with self.assertRaisesRegex(ValueError, "Invalid text offset"):
            resource.decode(with_checksum(content), revision)

        content = (resource.HEADER.pack(magic, revision, figures, games, notes, pool_size)
                   + data[resource.HEADER.size:index_end] + pool[:-1] + b"x")
        with self.assertRaisesRegex(ValueError, "Missing string terminator"):
            resource.decode(with_checksum(content), revision)

        self.assertEqual(resource.decode(data, revision), entries)


if __name__ == "__main__":
    unittest.main()
