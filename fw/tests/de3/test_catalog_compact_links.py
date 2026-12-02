"""LCD 3-byte ROM links: complete catalog/query equivalence and fail-closed bounds."""
import hashlib
import importlib.util
import itertools
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

FW = Path(__file__).resolve().parents[2]
SRC = FW / "application/src"
DB = SRC / "amiidb"
spec = importlib.util.spec_from_file_location("compact_links", FW / "scripts/catalog_link_pack.py")
packer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(packer)
APP672_CONTENT_SHA256 = "dfd75d895550fa1de930d18de0584b1b31a53fe1ab49460f572b9bf585bf0008"


class CompactLinkTests(unittest.TestCase):
    def compile_run(self, sources, definitions=(), extra_includes=()):
        with tempfile.TemporaryDirectory(prefix="compact-link-host-") as temp:
            binary = Path(temp) / "check"
            command = ["gcc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
                       "-Wno-missing-field-initializers", "-Wno-unused-parameter", "-I", str(DB), "-I", str(SRC),
                       "-I", str(SRC / "app/amiidb/api")]
            if os.environ.get("PIXL_SANITIZE") == "1":
                command += ["-g", "-fsanitize=address,undefined", "-fno-omit-frame-pointer"]
            for path in extra_includes:
                command += ["-I", str(path)]
            command += ["-D" + name for name in definitions]
            command += [str(path) for path in sources] + ["-o", str(binary)]
            built = subprocess.run(command, capture_output=True, timeout=60)
            self.assertEqual(built.returncode, 0, built.stderr.decode(errors="replace"))
            result = subprocess.run([str(binary)], capture_output=True, timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr.decode(errors="replace"))
            return result.stdout

    def test_derivative_and_all_original_record_values_are_exact(self):
        generated, report = packer.generate((DB / "db_link.c").read_bytes())
        self.assertEqual((DB / "db_link_compact.c").read_bytes(), generated)
        self.assertEqual(report["records_including_sentinel"], 1349)
        self.assertEqual(report["field_maxima"], [955, 82, 110])
        self.assertEqual(report["note_count"], 111)
        self.assertEqual(report["table_bytes"], 4047)
        for triple in itertools.product((0, 1, 255, 256, 511, 512, 1023),
                                        (0, 1, 63, 64, 127), (0, 1, 63, 64, 127)):
            expected = (triple[0] + triple[1] * 1024 + triple[2] * 131072).to_bytes(3, "little")
            self.assertEqual(packer.pack_record(*triple), expected)
            self.assertEqual(packer.unpack_record(expected), triple)
        self.assertEqual(packer.pack_record(1023, 127, 127), b"\xff\xff\xff")
        self.assertEqual(packer.pack_record(0, 0, 0), b"\0\0\0")

    def test_overflow_malformed_and_stale_input_never_publish_truncation(self):
        for triple in ((1024, 1, 0), (-1, 1, 0), (0, 128, 0), (0, 255, 0),
                       (0, -1, 0), (0, 1, 128), (0, 1, -1), (False, 1, 0),
                       (0, "1", 0), (0, 1, 1.0)):
            with self.subTest(triple=triple), self.assertRaises(ValueError):
                packer.pack_record(*triple)
        raw = (DB / "db_link.c").read_bytes()
        declaration = packer.LINK_DECLARATION.encode()
        prefix, table = raw.split(declaration)
        first = table.splitlines()[0] + b"\n"
        bad_rows = (b"    {1024, 1, 0},\n", b"    {0, 128, 0},\n", b"    {0, 1, 128},\n",
                    b"    {0, 0, 0},\n", b"    {0, 1, 111},\n", b"    {-1, 1, 0},\n")
        with tempfile.TemporaryDirectory() as temp:
            source, output = Path(temp) / "raw.c", Path(temp) / "compact.c"
            preserved = b"preceding valid compact table"
            output.write_bytes(preserved)
            for bad in bad_rows:
                source.write_bytes(prefix + declaration + table.replace(first, bad, 1))
                result = subprocess.run([sys.executable, str(FW / "scripts/catalog_link_pack.py"),
                                         "--source", str(source), "--output", str(output)],
                                        capture_output=True, timeout=10)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(output.read_bytes(), preserved)
            source.write_bytes(raw)
            checked = subprocess.run([sys.executable, str(FW / "scripts/catalog_link_pack.py"),
                                      "--check", "--source", str(source), "--output", str(output)],
                                     capture_output=True, timeout=10)
            self.assertNotEqual(checked.returncode, 0)
            self.assertIn(b"Stale compact link table", checked.stderr)
            self.assertEqual(output.read_bytes(), preserved)

    def test_complete_names_ids_links_and_three_note_languages_match_original_digest(self):
        dump = Path(__file__).with_name("catalog_name_pool_dump.c")
        for definitions in ((), ("PIXL_CATALOG_PACKED_LINKS",),
                            ("PIXL_CATALOG_COMPRESSED",),
                            ("PIXL_CATALOG_COMPRESSED", "PIXL_CATALOG_PACKED_LINKS")):
            with self.subTest(definitions=definitions):
                content = self.compile_run([dump], definitions)
                self.assertEqual(len(content), 157131)
                self.assertEqual(hashlib.sha256(content).hexdigest(), APP672_CONTENT_SHA256)

    def test_all_24_bit_records_use_byte_accessors_and_keep_the_sentinel(self):
        code = r'''#include <assert.h>
#include <stdio.h>
#include "db_header.h"
int main(void) {
    _Static_assert(sizeof(db_link_t)==3, "compact stride");
    _Static_assert(_Alignof(db_link_t)==1, "byte alignment");
    for (uint32_t value=0; value<16777216u; value++) {
        db_link_t link={{(uint8_t)value, (uint8_t)(value/256u), (uint8_t)(value/65536u)}};
        assert(db_link_amiibo_index(&link)==value%1024u);
        assert(db_link_game_id(&link)==(value/1024u)%128u);
        assert(db_link_note_index(&link)==value/131072u);
    }
    puts("PASS 16777216 exact byte-accessor records");
}'''
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "accessors.c"
            path.write_text(code)
            self.assertIn(b"16777216", self.compile_run([path], ("PIXL_CATALOG_PACKED_LINKS",)))

    def test_actual_search_windows_ids_names_and_empty_results_match_raw_profile(self):
        # Only the settings declaration is replaced: the complete production
        # search functions, data, ordering and per-language dispatch are used.
        with tempfile.TemporaryDirectory() as temp:
            search = Path(temp) / "db_search_host.c"
            search.write_text((DB / "db_search.c").read_text().replace(
                '#include "settings.h"', '#include "i18n/language.h"'))
            query = Path(temp) / "query.c"
            query_source = Path(__file__).with_name("catalog_search_lab.c").read_text()
            anchor = '    printf("windows=%u hash=%016llx\\n",windows,(unsigned long long)hash);'
            self.assertIn(anchor, query_source)
            query_source = query_source.replace(anchor, r'''
    unsigned links=0;
    for (const db_link_t *row=link_list; db_link_game_id(row); ++row) {
        const db_amiibo_t *figure=&amiibo_list[db_link_amiibo_index(row)];
        const db_link_t *first=link_list;
        while (db_link_game_id(first)!=db_link_game_id(row) ||
               db_link_amiibo_index(first)!=db_link_amiibo_index(row)) ++first;
        assert(get_link_by_id(db_link_game_id(row),figure->head,figure->tail)==first);
        add((uint32_t)(first-link_list));
        ++links;
    }
    assert(links==1348);
    for (size_t i=0; i<amiibo_list_size; ++i) {
        assert(!get_link_by_id(0,amiibo_list[i].head,amiibo_list[i].tail));
        assert(!get_link_by_id(255,amiibo_list[i].head,amiibo_list[i].tail));
    }
''' + anchor)
            query.write_text(query_source)
            common = [query, search,
                      SRC / "app/amiidb/api/amiidb_api_db.c",
                      DB / "db_amiibo_compressed.c", DB / "db_game_compressed.c"]
            raw = self.compile_run(common + [DB / "db_link.c"], ("PIXL_CATALOG_COMPRESSED",))
            compact = self.compile_run(common + [DB / "db_link_compact.c"],
                                       ("PIXL_CATALOG_COMPRESSED", "PIXL_CATALOG_PACKED_LINKS"))
            self.assertEqual(compact, raw)
            self.assertIn(b"windows=8864", compact)
            print(compact.decode().strip())


if __name__ == "__main__":
    unittest.main()
