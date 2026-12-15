# Optional figure catalogue `PXC0` (generator prototype)

Generator, examples and regression tests by ckyOL, [PR 33](https://github.com/bluecyber81/pixl.js/pull/33), revision 177500db. Integrated for App733 with the existing LCD reader.

This is the host-side generator for the optional `E:/amiidb.pxc` catalogue
introduced with LCD App722. It is board-independent: the same file is intended
for LCD and OLED once the firmware-side read path exists. This prototype does
not change any firmware source, Makefile or default build.

## Format

`amiidb.pxc` is a single binary file:

| Part | Size | Content |
| --- | ---: | --- |
| Header | 46 B | `PXC0`, 32 B revision (SHA-256), figures, games/groups, note records, pool size (`<4s32sHHHI`) |
| Index | 2 B per string | Unsigned 16-bit little-endian offset into the string pool |
| Pool | variable | Deduplicated NUL-terminated UTF-8 strings |
| Checksum | 4 B | CRC32 over header, index and pool |

Strings are stored in this order: Chinese figure names (956), Chinese
game/group names (83), then 4 strings per unique usage-note record
(EN, CN, IT, DE).

The revision field binds the file to the exact generated firmware tables: the
generator hashes the three checked-in generated files (`db_amiibo.c`,
`db_game.c`, `db_link.c`) plus `usage-translations.de.json`. It refuses to
produce or verify a file when the checked-in tables differ from a fresh render,
so a stale table can never silently ship with a mismatched revision.

## Reproduce the full catalogue

```sh
python3 -B fw/scripts/catalog_sidecar_resource.py /tmp/amiidb.pxc
python3 -B fw/scripts/catalog_sidecar_resource.py --check /tmp/amiidb.pxc
```

The command prints a JSON summary and writes the file unless `--check` is
given. Current input tables produce:

```json
{"figures": 956, "gamesAndGroups": 83, "noteRecords": 111, "stringsChecked": 1483,
 "bytes": 32096, "revision": "f3fe578d40141535e09ab3a33d7d08cdad72ebff4a16772d8c3544ee344d1001",
 "sha256": "98f51f95711c9c8ff237f501e83ccc77d0c9788e87ace671760f3a0c4fe8d193"}
```

The SHA-256 matches the `amiidb.pxc` shipped with App722.

## Reproduce the small example

`fw/tests/de3/catalog_sidecar_example/` contains a trimmed CSV data set, its
generated tables and the resulting `amiidb.pxc` (284 B). It exercises
shared note records, an empty German translation, Chinese text and an
uncategorized figure routed to group 255.

```sh
python3 -B fw/scripts/catalog_sidecar_resource.py \
  --data-dir fw/tests/de3/catalog_sidecar_example/data \
  --firmware-dir fw/tests/de3/catalog_sidecar_example/application/src/amiidb \
  --check fw/tests/de3/catalog_sidecar_example/amiidb.pxc
```

Expected summary: 3 figures, 3 games/groups, 3 note records, 18 strings,
284 bytes, SHA-256 `68a861de56938d60eceb9048b2752fe3485cdfd9a9cdea6288ac0a3a66ac6459`.

## Tests

```sh
python3 -B fw/tests/de3/test_catalog_sidecar_resource.py
```

The host test regenerates both catalogues, cross-checks the PXC0 strings
against the semantic output of the compiled C tables (`catalog_name_pool_dump.c`),
runs the CLI, and covers truncated, corrupted, size-mismatched and
terminator-mismatched files.

## Firmware contract (unchanged here)

The catalogue is optional. English figure names, German special names, game
links and the built-in EN/DE usage notes stay in firmware flash, so a missing,
corrupted or revision-mismatched `amiidb.pxc` falls back without data loss.
Reading the file through PFS1, SPIFFS or LittleFS, UI caching and the web
installer are separate follow-up work.
