"""Verify the shipped sidecar, normal database API and PackedFS read lifecycle."""
import os
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path

from test_packed_vfs_persistence_de344 import run_packed_harness

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]
SRC = FW / "application/src"
DB = SRC / "amiidb"
sys.path.insert(0, str(FW / "scripts"))
import catalog_sidecar_resource as resource


def c_strings(symbol, entries):
    def literal(text):
        return '"' + "".join("\\%03o" % byte for byte in text.encode()) + '"'
    return "static const char *const " + symbol + "[] = {\n" + ",\n".join(map(literal, entries)) + "\n};\n"


class CatalogTests(unittest.TestCase):
    def test_packed_search_and_fallback(self):
        rev, counts, entries = resource.source_tables()
        data = resource.encode(rev, counts, entries)
        self.assertEqual(entries, resource.decode(data, rev))
        self.assertEqual(counts, (956, 83, 111))
        figures, games, _ = resource.database.read_catalog(FW / "data")
        figures.sort(key=lambda f: f.id.lower())
        fixture = "static const unsigned char catalog_bytes[] = {" + ",".join(map(str, data)) + "};\n"
        for name, rows in (("figure", figures), ("game", games)):
            for lang in ("en", "cn"):
                fixture += c_strings(name + "_" + lang, [getattr(row, "name_" + lang) for row in rows])
        fixture += c_strings("notes", entries[counts[0] + counts[1]:])
        i = next(i for i, f in enumerate(figures) if f.name_cn and all(ord(c) > 127 for c in f.name_cn))
        fixture += f"#define CATALOG_TEST_ALIAS_INDEX {i}\n"

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            sdk = os.environ.get("NRF5_SDK_ROOT")
            if sdk:
                ssl = Path(sdk) / "external/mbedtls"
            elif os.environ.get("PIXL_SDK_ARCHIVE"):
                ssl = root / "external/mbedtls"
                with tarfile.open(os.environ["PIXL_SDK_ARCHIVE"]) as archive:
                    for m in archive:
                        if m.isfile() and (m.name.startswith("external/mbedtls/include/mbedtls/")
                                          or m.name in {"external/mbedtls/library/" + n for n in
                                                        ("common.h", "sha256.c", "platform_util.c")}):
                            dest = root / m.name
                            assert dest.resolve().is_relative_to(root)
                            dest.parent.mkdir(parents=True, exist_ok=True)
                            dest.write_bytes(archive.extractfile(m).read())
            else:
                self.skipTest("Set NRF5_SDK_ROOT or PIXL_SDK_ARCHIVE to the Nordic SDK used to build the LCD")
            sources = [DB / name for name in ("db_sidecar.c", "db_search.c", "db_amiibo_sidecar.c",
                                               "db_game_sidecar.c", "db_link.c")]
            sources.extend((SRC / "app/amiidb/api/amiidb_api_db.c", ssl / "library/sha256.c", ssl / "library/platform_util.c"))
            ran = run_packed_harness(self, root, HERE / "catalog_sidecar_app722.c", sources=sources,
                include_dirs=[DB, SRC / "app/amiidb/api", ssl / "include"],
                flags=["-DPIXL_CATALOG_SIDECAR", "-DPIXL_CATALOG_COMPRESSED"],
                headers={"catalog_fixture.h": fixture, "settings.h":
                    "#include <stdbool.h>\n#define LANGUAGE_DE_DE 1\nbool isChineseLanguage(void);\nint getLanguage(void);\n"})
            print(ran.stdout.strip())


if __name__ == "__main__":
    unittest.main()
