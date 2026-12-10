"""Build and validate the optional App722 PXC0 figure catalogue."""

import argparse
import contextlib
import hashlib
import io
import json
import struct
import sys
import zlib
from pathlib import Path

FW = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FW / "scripts"))
import amiibo_db_gen as database


HEADER = struct.Struct("<4s32sHHHI")
OFFSET = struct.Struct("<H")
CHECKSUM = struct.Struct("<I")


def source_tables(data_dir=None, firmware_dir=None):
    data = Path(data_dir) if data_dir else FW / "data"
    firmware = Path(firmware_dir) if firmware_dir else FW / "application/src/amiidb"
    figures, games, links = database.read_catalog(data)
    figures.sort(key=lambda figure: figure.id.lower())
    with contextlib.redirect_stdout(io.StringIO()):
        database.gen_other_link(figures, links)

    translation_file = data / "usage-translations.de.json"
    translations = json.loads(translation_file.read_text(encoding="utf-8"))
    if translations["schemaVersion"] != 1:
        raise ValueError("Unexpected translation schema")

    # Bind positional references to the exact tables the firmware generator emits.
    inputs = {
        "db_amiibo.c": database.render_amiibo_data(figures),
        "db_game.c": database.render_amiibo_games(games, links),
        "db_link.c": database.render_amiibo_links(links, figures),
    }
    revision = hashlib.sha256()
    for filename, generated in inputs.items():
        shipped = (firmware / filename).read_text(encoding="utf-8")
        if shipped != generated:
            raise ValueError(f"{filename} differs from the checked-in firmware table")
        revision.update(hashlib.sha256(generated.encode("utf-8")).digest())
    revision.update(hashlib.sha256(translation_file.read_text(encoding="utf-8").encode("utf-8")).digest())

    names = [entry.name_cn for entry in figures] + [entry.name_cn for entry in games]
    notes = database.note_indices(links)
    entries = names.copy()
    for en, cn, it in notes:
        entries.extend((en, cn, it, translations["texts"].get(en, "")))
    return revision.digest(), (len(figures), len(games), len(notes)), entries


def encode(revision, counts, entries):
    pool, offsets = database.build_name_pool(entries)
    index = b"".join(OFFSET.pack(offsets[text]) for text in entries)
    content = HEADER.pack(b"PXC0", revision, *counts, len(pool)) + index + pool
    return content + CHECKSUM.pack(zlib.crc32(content))


def decode(data, expected_revision):
    if len(data) < HEADER.size + CHECKSUM.size:
        raise ValueError("Incomplete header")
    content = data[:-CHECKSUM.size]
    if zlib.crc32(content) != CHECKSUM.unpack_from(data, len(content))[0]:
        raise ValueError("Wrong checksum")
    magic, revision, figures, games, notes, pool_size = HEADER.unpack_from(content)
    if magic != b"PXC0" or revision != expected_revision:
        raise ValueError("Unknown format or catalogue revision")
    index_end = HEADER.size + OFFSET.size * (figures + games + 4 * notes)
    if index_end + pool_size != len(content) or not 1 <= pool_size <= 65536:
        raise ValueError("Invalid catalogue length")
    pool = content[index_end:]
    if pool[0] != 0 or pool[-1] != 0:
        raise ValueError("Missing string terminator")
    entries = []
    for (offset,) in OFFSET.iter_unpack(content[HEADER.size:index_end]):
        end = pool.find(b"\0", offset)
        if end < 0:
            raise ValueError("Invalid text offset")
        entries.append(pool[offset:end].decode("utf-8"))
    return entries


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("resource", type=Path)
    parser.add_argument("--check", action="store_true", help="verify an existing resource")
    parser.add_argument("--data-dir", type=Path, help="catalog CSV directory (default: fw/data)")
    parser.add_argument("--firmware-dir", type=Path,
                        help="checked-in generated tables (default: fw/application/src/amiidb)")
    args = parser.parse_args()
    revision, counts, entries = source_tables(args.data_dir, args.firmware_dir)
    encoded = encode(revision, counts, entries)
    if args.check and args.resource.read_bytes() != encoded:
        raise SystemExit("Resource differs from the current input tables")
    if decode(encoded, revision) != entries:
        raise SystemExit("Catalogue text did not round-trip")
    if not args.check:
        args.resource.write_bytes(encoded)
    print(json.dumps(dict(figures=counts[0], gamesAndGroups=counts[1], noteRecords=counts[2],
                          stringsChecked=len(entries), bytes=len(encoded), revision=revision.hex(),
                          sha256=hashlib.sha256(encoded).hexdigest())))


if __name__ == "__main__":
    main()
