#!/usr/bin/env python3
"""Read-only catalog format/capacity report. No network, hardware or generated edits.

Remaining counts are encoding limits, never a firmware-flash growth guarantee.
Builds must also retain their independent flash/RAM/stack budgets.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re

import catalog_compress_lab as names
import catalog_link_pack as links


def analyze(db):
    raw = (db / 'db_link.c').read_bytes()
    generated, packed = links.generate(raw)
    if (db / 'db_link_compact.c').read_bytes() != generated:
        raise ValueError('stale derived compact links/notes')
    figures_pool, figures, figure_names = names.read_table(db / 'db_amiibo.c', True)
    games_pool, games, game_names = names.read_table(db / 'db_game.c', False)
    count = len(figures) - 1
    game_ids = [row[0] for row in games[:-1]]
    if len(set(game_ids)) != len(game_ids) or any(not 1 <= v <= 255 for v in game_ids):
        raise ValueError('duplicate or invalid raw game ID')
    text = raw.decode().replace('\r\n', '\n').split(links.LINK_DECLARATION)[1]
    for row in re.findall(r'\{(\d+),\s*(\d+),\s*(\d+)\}', text):
        figure, game, _ = map(int, row)
        if figure >= count or game not in game_ids:
            raise ValueError('link references an absent figure/game')
    if packed['note_count'] > 128:
        raise ValueError('LCD note count exceeds the 7-bit index format')
    capacity_text = (db / 'db_compressed_layout.h').read_text()
    capacity = int(re.search(r'#define DB_CATALOG_NAME_CAPACITY (\d+)u', capacity_text)[1])
    maximum_name = max(map(len, figure_names + game_names))
    if capacity < maximum_name + 1:
        raise ValueError('decoded-name buffer is too small')
    fields = {}
    for key, maximum, width in zip(('linked_figure_index', 'linked_game_id', 'linked_note_index'),
                                   packed['field_maxima'], (10, 7, 7)):
        limit = (1 << width) - 1
        fields[key] = dict(bits=width, maximum_observed=maximum,
                           maximum_encoded=limit, numeric_headroom=limit - maximum)
    return dict(schema=1, board_profile='LCD/compact links; EN-only note pointers',
                figures=count, games=len(game_ids), links=packed['links'], notes=packed['note_count'],
                fields=fields, remaining_note_entries=128-packed['note_count'],
                raw_name_pool_bytes=dict(figures=len(figures_pool), games=len(games_pool)),
                name_offset_bits=16, max_decoded_name_utf8_bytes=maximum_name,
                decoded_buffer_bytes=capacity,
                note_pointer_bytes_arm=packed['note_pointer_bytes_arm'],
                source_sha256={p.name: hashlib.sha256(p.read_bytes()).hexdigest()
                               for p in (db/'db_amiibo.c', db/'db_game.c', db/'db_link.c')},
                interpretation='Encoding headroom only; flash and UI limits require separate qualification.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate without editing any input (also the default)')
    parser.add_argument('--catalog', type=Path, default=names.DB)
    args = parser.parse_args()
    print(json.dumps(analyze(args.catalog), indent=2))


if __name__ == '__main__':
    main()
