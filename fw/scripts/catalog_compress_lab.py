#!/usr/bin/env python3
"""Offline, opt-in compact catalogue from the verified generated tables.
Raw generator output is the source of truth. Do not ship a compressed profile
unless --check passes and ARM budget/UI tests pass. No media access.
"""
import argparse
import ast
import collections
import hashlib
import json
import re
from pathlib import Path

DB = Path(__file__).resolve().parents[1] / 'application/src/amiidb'

def read_table(path, figure):
    text = path.read_text(encoding='utf-8')
    pool = re.search(r'const char (\w+)\[(\d+)\] =\s*(.*?)\n;', text, re.S)
    assert pool, path
    raw = b''.join(ast.literal_eval(m.group()).encode('utf-8') for m in re.finditer(r'"(?:\\.|[^"\\])*"', pool[3]))
    if len(raw) != int(pool[2]):
        raise ValueError('name pool size differs')
    table = re.search(r'const db_(?:amiibo|game)_t \w+\[\] = \{\n(.*?)\n\};', text, re.S)
    rows = []
    for line in table[1].splitlines():
        line = line.strip().rstrip(',')
        if not re.fullmatch(r'\{[0-9a-fA-Fx, ]+\}', line):
            raise ValueError('unexpected generated record')
        values = [int(v.strip(), 0) for v in line[1:-1].split(',')]
        if len(values) != (4 if figure else 6) and not (not figure and len(values)==5 and not any(values)):
            raise ValueError('unexpected record width')
        rows.append(values)
    if any(rows[-1]): raise ValueError('sentinel absent')
    names = []
    for row in rows:
        for off in row[2:4]:
            if not 0 <= off < len(raw): raise ValueError('bad name offset')
            name = raw[off:raw.index(0, off)]
            name.decode('utf-8', errors='strict')
            if any(b < 32 for b in name): raise ValueError('dictionary tokens overlap raw control characters')
            names.append(name)
    return raw, rows, names

def pool_of(names):
    pool = bytearray(b'\0'); offsets = {b'':0}
    for name in sorted(set(names), key=lambda n:(-len(n), n)):
        at = pool.find(name + b'\0')
        if at < 0: at = len(pool); pool.extend(name+b'\0')
        offsets[name] = at
    if len(pool)>65536: raise ValueError('pool exceeds 16-bit offsets')
    return bytes(pool), offsets

def c_array(name, data, storage='const char'):
    # Octal escapes avoid ambiguous adjacent hexadecimal escapes and preserve bytes.
    return f'{storage} {name}[{len(data)}] =\n' + '\n'.join('    "'+''.join('\\%03o'%b for b in data[i:i+32])+'"' for i in range(0,len(data),32))+'\n;\n'

DECODER = r'''/* All output storage belongs to the caller. On bad input, no partial name
 * is exposed. Dictionary entries contain only literal bytes, never tokens. */
const char *db_catalog_decode(const char *pool, size_t pool_size, uint16_t offset,
                              char *out, size_t capacity) {
    if (!out || !capacity) return "";
    out[0] = 0;
    if (!pool || offset >= pool_size) return out;
    size_t used = 0;
    for (size_t at = offset; at < pool_size; ++at) {
        unsigned token = (unsigned char)pool[at];
        if (!token) { out[used] = 0; return out; }
        /* FF cannot occur in a valid UTF-8 literal. The following nonzero
         * byte selects an extended dictionary entry. */
        unsigned index = dict_index[token];
        if (token == 255) {
            if (++at >= pool_size || !pool[at]) break;
            index = DB_CATALOG_DIRECT_TOKENS + (unsigned char)pool[at];
        }
        if (index) {
            if (index > DB_CATALOG_TOKEN_COUNT) break;
            unsigned first = dict_offsets[index-1], end = dict_offsets[index];
            if (first >= end || end > sizeof(dict_bytes) || end-first >= capacity-used) break;
            for (; first < end; ++first) out[used++] = dict_bytes[first];
        } else {
            if (used + 1 >= capacity) break;
            out[used++] = (char)token;
        }
    }
    out[0] = 0;
    return out;
}
'''

def generate(sidecar=False):
    originals = [DB/'db_amiibo.c', DB/'db_game.c']
    tables = [read_table(p,i==0) for i,p in enumerate(originals)]
    all_names = tables[0][2] + tables[1][2]
    capacity = max(map(len, all_names)) + 1
    if sidecar:
        import catalog_sidecar_resource as resource
        revision, field_counts, entries = resource.source_tables()
        artifact = resource.encode(revision, field_counts, entries)
        if resource.decode(artifact, revision) != entries:
            raise ValueError('catalogue resource mismatch')
        _, side_offsets = resource.database.build_name_pool(entries)
        aliases = []
        for raw, rows, refs in tables:
            # Empty and English-identical aliases need no external read.
            aliases.append([side_offsets[cn.decode()] if cn != en else 0
                            for en, cn in zip(refs[0::2], refs[1::2])])
            refs[1::2] = refs[0::2]
    names = sorted(set(tables[0][2]+tables[1][2]))
    encoded = {n:n for n in names}; dictionary=[]
    for token in range(1,32):
        counts = collections.Counter()
        for value in encoded.values():
            for start in range(len(value)):
                for length in range(3,min(14,len(value)-start)+1):
                    part=value[start:start+length]
                    if any(b<32 for b in part): break
                    counts[part]+=1
        best = max(counts, key=lambda p:((len(p)-1)*counts[p]-len(p)-3, p), default=None)
        if not best or (len(best)-1)*counts[best]-len(best)-3 <= 0: break
        dictionary.append(best)
        encoded={k:v.replace(best,bytes([token])) for k,v in encoded.items()}
    # Any byte absent from *all* raw UTF-8 names can encode a dictionary
    # entry directly. Recompute this alphabet for each generated catalogue.
    literal_bytes = set(b''.join(names))
    direct = [i for i in range(1,255) if i not in literal_bytes]
    assert direct[:31] == list(range(1,32)) and 255 not in literal_bytes
    direct_index = {byte: index+1 for index,byte in enumerate(direct)}
    token_re = re.compile(b'([\\xff].|[' + re.escape(bytes(direct)) + b'])', re.DOTALL)
    def literals(value):
        return token_re.split(value)[::2]
    def candidates(token_width):
        counts = collections.Counter()
        for value in encoded.values():
            for literal in literals(value):
                for size in range(3, min(len(literal), 14) + 1):
                    counts.update(literal[i:i+size] for i in range(len(literal)-size+1))
        def benefit(item):
            part, count = item
            return (len(part)-token_width)*count - len(part)-2
        return sorted((part for part, count in counts.items() if benefit((part,count)) > 1),
                      key=lambda part: (-benefit((part,counts[part])), part))[:256]
    while len(dictionary) < 255:
        added = 0
        for part in candidates(1 if len(dictionary) < len(direct) else 2):
            # Token storage and the two-byte offset table must pay for themselves.
            count = sum(piece.count(part) for value in encoded.values() for piece in literals(value))
            direct_token = len(dictionary) < len(direct)
            if (len(part)-(1 if direct_token else 2))*count <= len(part)+2:
                continue
            token = bytes([direct[len(dictionary)]]) if direct_token else bytes([255,len(dictionary)-len(direct)+1])
            dictionary.append(part)
            for name, value in encoded.items():
                pieces = token_re.split(value)
                pieces[::2] = [piece.replace(part, token) for piece in pieces[::2]]
                encoded[name] = b''.join(pieces)
            added += 1
            if added == 16 or len(dictionary) == 255:
                break
        if not added:
            break

    def decode(value):
        parts = token_re.split(value)
        for i in range(1,len(parts),2):
            token = parts[i]
            parts[i] = dictionary[direct_index[token[0]]-1 if len(token)==1 else len(direct)+token[1]-1]
        return b''.join(parts)
    data=b''.join(dictionary); bounds=[0]
    for token in dictionary: bounds.append(bounds[-1]+len(token))
    outputs={}; summary=[]
    header='/* Generated by catalog_compress_lab.py; only for opt-in LCD lab. */\n#ifndef DB_COMPRESSED_LAYOUT_H\n#define DB_COMPRESSED_LAYOUT_H\n'
    header+=f'#define DB_CATALOG_NAME_CAPACITY {capacity}u\n#define DB_CATALOG_TOKEN_COUNT {len(dictionary)}u\n'
    if sidecar:
        header += f'#define DB_SIDECAR_SIZE {len(artifact)}u\n'
        header += f'#define DB_SIDECAR_NOTES {field_counts[2]}u\n'
        header += f'#define DB_SIDECAR_NOTE_INDEX {resource.HEADER.size + 2 * sum(field_counts[:2])}u\n'
        header += f'#define DB_SIDECAR_POOL {resource.HEADER.size + 2 * len(entries)}u\n'
        header += '#define DB_SIDECAR_SHA256 {' + ','.join(f'0x{v:02x}' for v in hashlib.sha256(artifact).digest()) + '}\n'
    header += f'#define DB_CATALOG_DIRECT_TOKENS {len(direct)}u\n'
    for index,(raw,rows,refs) in enumerate(tables):
        symbol = 'db_amiibo_name_pool' if index==0 else 'db_game_name_pool'
        pool,offsets=pool_of([encoded[n] for n in refs])
        for name in refs:
            pos=offsets[encoded[name]]
            if decode(pool[pos:pool.index(0,pos)])!=name: raise ValueError('roundtrip mismatch')
        header+=f'#define {symbol.upper()}_SIZE {len(pool)}u\n'
        generated='/* Generated by catalog_compress_lab.py. Do not edit. */\n#include "db_header.h"\n#ifndef PIXL_CATALOG_COMPRESSED\n#error "compressed data requires its matching accessor profile"\n#endif\n'
        generated+=c_array(symbol,pool)
        if index==0:
            generated+=c_array('dict_index', bytes(direct_index.get(i,0) for i in range(256)), 'static const unsigned char')
            generated+=c_array('dict_bytes',data,'static const char')
            generated+=f'static const uint16_t dict_offsets[{len(bounds)}] = {{'+','.join(map(str,bounds))+'};\n'+DECODER
        generated+= 'const db_'+('amiibo_t amiibo_list' if index==0 else 'game_t game_list')+'[] = {\n'
        for j,row in enumerate(rows):
            updated=row[:]; updated[2:4]=[offsets[encoded[n]] for n in refs[2*j:2*j+2]]
            if sidecar:
                updated[3] = aliases[index][j]
                if index == 1 and len(updated) == 5:
                    updated.append(0)  # spell out the game sentinel's link count
            if index==0: generated+='{'+f'0x{updated[0]:08x}, 0x{updated[1]:08x}, '+', '.join(map(str,updated[2:]))+'},\n'
            else: generated+='{'+', '.join(map(str,updated))+'},\n'
        generated+='};\n'
        if index==0: generated+='const size_t amiibo_list_size = sizeof(amiibo_list)/sizeof(*amiibo_list)-1;\n'
        suffix = 'sidecar' if sidecar else 'compressed'
        outputs[DB/f"db_{'amiibo' if index==0 else 'game'}_{suffix}.c"]=generated
        summary.append(dict(raw=len(raw),encoded=len(pool),references=len(refs),records=len(rows)))
    for p in originals: header+=f'/* {p.name} SHA256 {hashlib.sha256(p.read_bytes()).hexdigest()} */\n'
    header+='#endif\n'
    outputs[DB/('db_sidecar_layout.h' if sidecar else 'db_compressed_layout.h')]=header
    old=sum(s['raw'] for s in summary); new=sum(s['encoded'] for s in summary)+len(data)+2*len(bounds)+256
    report=dict(tables=summary,token_count=len(dictionary),dictionary_bytes=len(data)+2*len(bounds)+256,old_data=old,new_data=new,data_saving=old-new,buffer_capacity=capacity)
    return outputs,report

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');parser.add_argument('--sidecar', action='store_true');args=parser.parse_args()
    outputs,report=generate(args.sidecar)
    for p,s in outputs.items():
        if args.check:
            if not p.is_file() or p.read_bytes()!=s.encode('utf-8'): raise SystemExit('stale generated file: '+str(p))
        else: p.write_bytes(s.encode('utf-8'))
    print(json.dumps(report,indent=2))
