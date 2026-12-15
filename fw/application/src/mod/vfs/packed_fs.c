/* SPDX-License-Identifier: GPL-2.0-only
 * Immutable packed records on the pinned littlefs 2.11. No device-specific IO.
 * All publication is through one atomic replacement of the small manifest.
 */
#include "packed_fs.h"
#if (defined(BOARD_LCD) && defined(PIXL_TEST_DIAGNOSTICS)) || defined(PIXL_SAVE_PHASES)
#include "../runtime_diag.h"
#endif
#include <limits.h>
#include <string.h>

#define M_MAGIC 0x314d4650u
#define S_MAGIC 0x31534650u
#define R_MAGIC 0x31524650u
#define MH 64u
#define SH 24u
#define RH 16u
#define MAX_RECORDS 384u
#define IX 12u
#define CATALOG_SLOTS 32u
/* Canonical portable-engine defaults. Firmware and WASM consume these exact
 * source-bound choices; only isolated qualification probes override them. */
#ifndef PIXL_PUBLISH_COALESCE
#define PIXL_PUBLISH_COALESCE 1
#endif
#ifndef PIXL_SLACK_BUDGET
#define PIXL_SLACK_BUDGET 1
#endif
#define MANIFEST "/.pfs_manifest"
#define NEXT "/.pfs_next"
#define STAGE "/.pfs_stage"
#define BUSY LFS_ERR_BADF
#define DISK (PFS_BLOCK_COUNT * PFS_BLOCK_SIZE)

/* PINNED is a completed scan whose only remaining garbage is still owned by
 * old readers. It uses the existing state byte and remains pending on wire. */
enum { GC_CLEAN, GC_PENDING, GC_UNKNOWN, GC_PINNED };

typedef struct {
  uint32_t generation, next_id, count, objects, pending, bound;
  uint8_t archive[32];
  uint32_t ids[PFS_MAX_SHARDS];
} manifest_t;
typedef struct handle {
  struct handle *next;
  struct pfs *fs;
  uint8_t kind;
} handle_t;
typedef struct {
  lfs_file_t f;
  struct lfs_file_config cfg;
  uint8_t cache[PFS_CACHE_SIZE];
  bool open;
} io_t;
typedef struct {
  uint32_t shard, offset, data, size;
} location_t;
typedef struct {
  uint32_t hash, offset;
} index_t;
typedef struct {
  uint32_t id, filter[8];
} catalog_t;
/* Separate exact-ID parent filters survive collisions in the 32-slot index cache. */
/* Put the validated shape with the full table of immutable IDs, instead of
 * evicting it together with one of 32 name filters. 64 x 4 bytes replace
 * 32 x 8 bytes. No change to a record, flash geometry or the heap budget. */
enum { COUNT_BITS = 9, COUNT_MASK = (1u << COUNT_BITS) - 1u };
_Static_assert(MAX_RECORDS <= COUNT_MASK && DISK <= (UINT32_MAX >> COUNT_BITS),
               "validated shard shape must fit");
static uint32_t shard_shape(uint32_t count, uint32_t body) {
  return (body << COUNT_BITS) | count;
}
typedef struct { uint32_t id, parents[2], subtrees, shape; } parent_catalog_t;
typedef struct { catalog_t index; uint32_t parents[2], subtrees, shape; } built_catalog_t;
typedef struct {
  uint32_t shard, index, offset, count, body;
  io_t io;
} cursor_t;
struct pfs {
  lfs_t lfs;
  struct lfs_config cfg;
  manifest_t current;
  uint32_t sealed_slack, slack_generation; /* exact current manifest, zero = unknown */
  catalog_t catalog[CATALOG_SLOTS];
  parent_catalog_t parent_catalog[PFS_MAX_SHARDS];
  pfs_alloc_fn alloc;
  pfs_free_fn release;
  handle_t *handles;
  struct pfs_file *writer;
  uint8_t handle_count;
  bool mounted, poisoned, transaction;
  uint8_t read_cache[PFS_CACHE_SIZE], prog_cache[PFS_CACHE_SIZE], lookahead[64],
      copy[PFS_CACHE_SIZE];
  uint8_t gc_state;
  bool read_only; /* Existing tail padding; preserve cache alignment and object size. */
#if defined(BOARD_LCD) && (defined(PIXL_RUNTIME_DIAGNOSTICS) || defined(PIXL_TEST_DIAGNOSTICS))
  bool gc_result_known;
  int32_t gc_last_result;
#endif
};
struct pfs_file {
  handle_t h;
  io_t io;
  pfs_info_t info;
  location_t loc;
  uint32_t pos;
  int flags;
  bool writing, commit_started, clean_stage;
};
struct pfs_dir {
  handle_t h;
  manifest_t snapshot;
  cursor_t cursor;
  char path[PFS_PATH_MAX];
};
typedef enum { PUT, ATTR, RENAME, REMOVE, COMPACT } op_t;
typedef struct {
  op_t op;
  const char *path, *target;
  pfs_info_t info;
  pfs_file_t *stage;
  const uint8_t *memory; /* Borrowed only during a synchronous create-only PUT. */
  bool subtree, exists, directory_publish;
} change_t;

  static const uint32_t table[256] = {
    0x00000000u, 0x77073096u, 0xee0e612cu, 0x990951bau, 0x076dc419u, 0x706af48fu, 0xe963a535u, 0x9e6495a3u,
    0x0edb8832u, 0x79dcb8a4u, 0xe0d5e91eu, 0x97d2d988u, 0x09b64c2bu, 0x7eb17cbdu, 0xe7b82d07u, 0x90bf1d91u,
    0x1db71064u, 0x6ab020f2u, 0xf3b97148u, 0x84be41deu, 0x1adad47du, 0x6ddde4ebu, 0xf4d4b551u, 0x83d385c7u,
    0x136c9856u, 0x646ba8c0u, 0xfd62f97au, 0x8a65c9ecu, 0x14015c4fu, 0x63066cd9u, 0xfa0f3d63u, 0x8d080df5u,
    0x3b6e20c8u, 0x4c69105eu, 0xd56041e4u, 0xa2677172u, 0x3c03e4d1u, 0x4b04d447u, 0xd20d85fdu, 0xa50ab56bu,
    0x35b5a8fau, 0x42b2986cu, 0xdbbbc9d6u, 0xacbcf940u, 0x32d86ce3u, 0x45df5c75u, 0xdcd60dcfu, 0xabd13d59u,
    0x26d930acu, 0x51de003au, 0xc8d75180u, 0xbfd06116u, 0x21b4f4b5u, 0x56b3c423u, 0xcfba9599u, 0xb8bda50fu,
    0x2802b89eu, 0x5f058808u, 0xc60cd9b2u, 0xb10be924u, 0x2f6f7c87u, 0x58684c11u, 0xc1611dabu, 0xb6662d3du,
    0x76dc4190u, 0x01db7106u, 0x98d220bcu, 0xefd5102au, 0x71b18589u, 0x06b6b51fu, 0x9fbfe4a5u, 0xe8b8d433u,
    0x7807c9a2u, 0x0f00f934u, 0x9609a88eu, 0xe10e9818u, 0x7f6a0dbbu, 0x086d3d2du, 0x91646c97u, 0xe6635c01u,
    0x6b6b51f4u, 0x1c6c6162u, 0x856530d8u, 0xf262004eu, 0x6c0695edu, 0x1b01a57bu, 0x8208f4c1u, 0xf50fc457u,
    0x65b0d9c6u, 0x12b7e950u, 0x8bbeb8eau, 0xfcb9887cu, 0x62dd1ddfu, 0x15da2d49u, 0x8cd37cf3u, 0xfbd44c65u,
    0x4db26158u, 0x3ab551ceu, 0xa3bc0074u, 0xd4bb30e2u, 0x4adfa541u, 0x3dd895d7u, 0xa4d1c46du, 0xd3d6f4fbu,
    0x4369e96au, 0x346ed9fcu, 0xad678846u, 0xda60b8d0u, 0x44042d73u, 0x33031de5u, 0xaa0a4c5fu, 0xdd0d7cc9u,
    0x5005713cu, 0x270241aau, 0xbe0b1010u, 0xc90c2086u, 0x5768b525u, 0x206f85b3u, 0xb966d409u, 0xce61e49fu,
    0x5edef90eu, 0x29d9c998u, 0xb0d09822u, 0xc7d7a8b4u, 0x59b33d17u, 0x2eb40d81u, 0xb7bd5c3bu, 0xc0ba6cadu,
    0xedb88320u, 0x9abfb3b6u, 0x03b6e20cu, 0x74b1d29au, 0xead54739u, 0x9dd277afu, 0x04db2615u, 0x73dc1683u,
    0xe3630b12u, 0x94643b84u, 0x0d6d6a3eu, 0x7a6a5aa8u, 0xe40ecf0bu, 0x9309ff9du, 0x0a00ae27u, 0x7d079eb1u,
    0xf00f9344u, 0x8708a3d2u, 0x1e01f268u, 0x6906c2feu, 0xf762575du, 0x806567cbu, 0x196c3671u, 0x6e6b06e7u,
    0xfed41b76u, 0x89d32be0u, 0x10da7a5au, 0x67dd4accu, 0xf9b9df6fu, 0x8ebeeff9u, 0x17b7be43u, 0x60b08ed5u,
    0xd6d6a3e8u, 0xa1d1937eu, 0x38d8c2c4u, 0x4fdff252u, 0xd1bb67f1u, 0xa6bc5767u, 0x3fb506ddu, 0x48b2364bu,
    0xd80d2bdau, 0xaf0a1b4cu, 0x36034af6u, 0x41047a60u, 0xdf60efc3u, 0xa867df55u, 0x316e8eefu, 0x4669be79u,
    0xcb61b38cu, 0xbc66831au, 0x256fd2a0u, 0x5268e236u, 0xcc0c7795u, 0xbb0b4703u, 0x220216b9u, 0x5505262fu,
    0xc5ba3bbeu, 0xb2bd0b28u, 0x2bb45a92u, 0x5cb36a04u, 0xc2d7ffa7u, 0xb5d0cf31u, 0x2cd99e8bu, 0x5bdeae1du,
    0x9b64c2b0u, 0xec63f226u, 0x756aa39cu, 0x026d930au, 0x9c0906a9u, 0xeb0e363fu, 0x72076785u, 0x05005713u,
    0x95bf4a82u, 0xe2b87a14u, 0x7bb12baeu, 0x0cb61b38u, 0x92d28e9bu, 0xe5d5be0du, 0x7cdcefb7u, 0x0bdbdf21u,
    0x86d3d2d4u, 0xf1d4e242u, 0x68ddb3f8u, 0x1fda836eu, 0x81be16cdu, 0xf6b9265bu, 0x6fb077e1u, 0x18b74777u,
    0x88085ae6u, 0xff0f6a70u, 0x66063bcau, 0x11010b5cu, 0x8f659effu, 0xf862ae69u, 0x616bffd3u, 0x166ccf45u,
    0xa00ae278u, 0xd70dd2eeu, 0x4e048354u, 0x3903b3c2u, 0xa7672661u, 0xd06016f7u, 0x4969474du, 0x3e6e77dbu,
    0xaed16a4au, 0xd9d65adcu, 0x40df0b66u, 0x37d83bf0u, 0xa9bcae53u, 0xdebb9ec5u, 0x47b2cf7fu, 0x30b5ffe9u,
    0xbdbdf21cu, 0xcabac28au, 0x53b39330u, 0x24b4a3a6u, 0xbad03605u, 0xcdd70693u, 0x54de5729u, 0x23d967bfu,
    0xb3667a2eu, 0xc4614ab8u, 0x5d681b02u, 0x2a6f2b94u, 0xb40bbe37u, 0xc30c8ea1u, 0x5a05df1bu, 0x2d02ef8du,
  };
/* IEEE reflected CRC32, slicing by four. The eight seeds in row k are the
 * individual bits of a byte advanced k+1 bytes with polynomial 0xedb88320.
 * XOR expands the linear map at compile time. No mutable table, RAM buffer,
 * alignment assumption or new state survives between calls. The original
 * table above consumes one byte, the three below consume two to four. */
#define PFS_ROW1(v,b0) (v), ((v)^b0)
#define PFS_ROW2(v,b0,b1) PFS_ROW1(v,b0), PFS_ROW1((v)^b1,b0)
#define PFS_ROW3(v,b0,b1,b2) PFS_ROW2(v,b0,b1), PFS_ROW2((v)^b2,b0,b1)
#define PFS_ROW4(v,b0,b1,b2,b3) PFS_ROW3(v,b0,b1,b2), PFS_ROW3((v)^b3,b0,b1,b2)
#define PFS_ROW5(v,b0,b1,b2,b3,b4) PFS_ROW4(v,b0,b1,b2,b3), PFS_ROW4((v)^b4,b0,b1,b2,b3)
#define PFS_ROW6(v,b0,b1,b2,b3,b4,b5) PFS_ROW5(v,b0,b1,b2,b3,b4), PFS_ROW5((v)^b5,b0,b1,b2,b3,b4)
#define PFS_ROW7(v,b0,b1,b2,b3,b4,b5,b6) PFS_ROW6(v,b0,b1,b2,b3,b4,b5), PFS_ROW6((v)^b6,b0,b1,b2,b3,b4,b5)
#define PFS_ROW8(v,b0,b1,b2,b3,b4,b5,b6,b7) PFS_ROW7(v,b0,b1,b2,b3,b4,b5,b6), PFS_ROW7((v)^b7,b0,b1,b2,b3,b4,b5,b6)
static const uint32_t slices[3][256] = {
  { PFS_ROW8(0u, 0x191b3141u, 0x32366282u, 0x646cc504u, 0xc8d98a08u, 0x4ac21251u, 0x958424a2u, 0xf0794f05u, 0x3b83984bu) },
  { PFS_ROW8(0u, 0x01c26a37u, 0x0384d46eu, 0x0709a8dcu, 0x0e1351b8u, 0x1c26a370u, 0x384d46e0u, 0x709a8dc0u, 0xe1351b80u) },
  { PFS_ROW8(0u, 0xb8bc6765u, 0xaa09c88bu, 0x8f629757u, 0xc5b428efu, 0x5019579fu, 0xa032af3eu, 0x9b14583du, 0xed59b63bu) },
};
/* Most records span whole pages plus a short tail. Four-bit slices
 * also advance the difference of the two CRCs by 128/256 zero bytes
 * without 32 serial multiply steps per block. The entries below are
 * advance(1 << bit, length) for bit=0..31, grouped in fours. */
static const uint32_t zero_blocks[2][8][16] = {
  {
    { PFS_ROW4(0u, 0x33fff533u, 0x67ffea66u, 0xcfffd4ccu, 0x448eafd9u) },
    { PFS_ROW4(0u, 0x891d5fb2u, 0xc94bb925u, 0x49e6740bu, 0x93cce816u) },
    { PFS_ROW4(0u, 0xfce8d66du, 0x22a0aa9bu, 0x45415536u, 0x8a82aa6cu) },
    { PFS_ROW4(0u, 0xce745299u, 0x4799a373u, 0x8f3346e6u, 0xc5178b8du) },
    { PFS_ROW4(0u, 0x515e115bu, 0xa2bc22b6u, 0x9e09432du, 0xe763801bu) },
    { PFS_ROW4(0u, 0x15b60677u, 0x2b6c0ceeu, 0x56d819dcu, 0xadb033b8u) },
    { PFS_ROW4(0u, 0x80116131u, 0xdb53c423u, 0x6dd68e07u, 0xdbad1c0eu) },
    { PFS_ROW4(0u, 0x6c2b3e5du, 0xd8567cbau, 0x6bddff35u, 0xd7bbfe6au) },
  },
  {
    { PFS_ROW4(0u, 0xce3371cbu, 0x4717e5d7u, 0x8e2fcbaeu, 0xc72e911du) },
    { PFS_ROW4(0u, 0x552c247bu, 0xaa5848f6u, 0x8fc197adu, 0xc4f2291bu) },
    { PFS_ROW4(0u, 0x52955477u, 0xa52aa8eeu, 0x9124579du, 0xf939a97bu) },
    { PFS_ROW4(0u, 0x290254b7u, 0x5204a96eu, 0xa40952dcu, 0x9363a3f9u) },
    { PFS_ROW4(0u, 0xfdb641b3u, 0x201d8527u, 0x403b0a4eu, 0x8076149cu) },
    { PFS_ROW4(0u, 0xdb9d2f79u, 0x6c4b58b3u, 0xd896b166u, 0x6a5c648du) },
    { PFS_ROW4(0u, 0xd4b8c91au, 0x72009475u, 0xe40128eau, 0x13735795u) },
    { PFS_ROW4(0u, 0x26e6af2au, 0x4dcd5e54u, 0x9b9abca8u, 0xec447f11u) },
  },
};
#undef PFS_ROW8
#undef PFS_ROW7
#undef PFS_ROW6
#undef PFS_ROW5
#undef PFS_ROW4
#undef PFS_ROW3
#undef PFS_ROW2
#undef PFS_ROW1

/* GCC -Os otherwise emits an out-of-line call for every word. */
#if defined(__GNUC__)
__attribute__((always_inline))
#endif
static inline uint32_t crc_four(uint32_t v) {
  return slices[2][v & 255u] ^ slices[1][(v >> 8) & 255u] ^
         slices[0][(v >> 16) & 255u] ^ table[v >> 24];
}

static inline uint32_t crc_word(const uint8_t *p) {
#if defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
  uint32_t value;
  __builtin_memcpy(&value, p, sizeof(value));
  return value;
#else
  return (uint32_t)p[0] | ((uint32_t)p[1] << 8) | ((uint32_t)p[2] << 16) |
         ((uint32_t)p[3] << 24);
#endif
}

/* The LittleFS and PackedFS callers retain their own seed and finalization.
 * No aligned prefix or speculative read beyond the final byte is required. */
static uint32_t crc_bytes(uint32_t c, const void *data, size_t n) {
  const uint8_t *p = data;
  size_t words = n / 4;
  if (words) {
    do {
      c = crc_four(c ^ crc_word(p));
      p += 4;
    } while (--words);
  }
  n &= 3;
  while (n--) c = (c >> 8) ^ table[(c ^ *p++) & 255u];
  return c;
}

#if defined(PIXL_PACKED_LFS_CRC)
uint32_t lfs_crc(uint32_t c, const void *data, size_t n) {
  return crc_bytes(c, data, n);
}
#endif

static uint32_t crc(uint32_t c, const void *data, size_t n) {
#if defined(BOARD_LCD) && defined(PIXL_TEST_DIAGNOSTICS)
  uint32_t profile = runtime_diag_profile_begin();
#endif
  c = crc_bytes(c, data, n);
#if defined(BOARD_LCD) && defined(PIXL_TEST_DIAGNOSTICS)
  runtime_diag_profile_end(MOUNT_PROFILE_CRC, profile);
#endif
  return c;
}
static uint32_t crc_pair(uint32_t c, uint32_t *second, const void *data, size_t n) {
#if defined(BOARD_LCD) && defined(PIXL_TEST_DIAGNOSTICS)
  uint32_t profile = runtime_diag_profile_begin();
#endif
  /* The difference between two states fed the same bytes advances as if
   * fed zeros. Keep both record and shard validation at every boundary. */
  uint32_t d = c ^ *second;
  c = crc_bytes(c, data, n);
  while (n >= 128) {
    size_t block = n >= 256 ? 256 : 128;
    const uint32_t (*advance)[16] = zero_blocks[block == 256];
    uint32_t shifted = 0;
    for (unsigned i = 0; i < 8; ++i) {
      shifted ^= advance[i][d & 15u];
      d >>= 4;
    }
    d = shifted;
    n -= block;
  }
  while (n >= 4) {
    d = crc_four(d);
    n -= 4;
  }
  while (n--) d = (d >> 8) ^ table[d & 255u];
  *second = c ^ d;
#if defined(BOARD_LCD) && defined(PIXL_TEST_DIAGNOSTICS)
  runtime_diag_profile_end(MOUNT_PROFILE_CRC, profile);
#endif
  return c;
}

static void catalog_add(catalog_t *c, uint32_t hash) {
  for (unsigned i = 0; i < 2; i++, hash >>= 16) {
    unsigned bit = hash & 255u;
    c->filter[bit >> 5] |= 1u << (bit & 31);
  }
}
static uint32_t path_hash(const char *path) {
  uint32_t h = 2166136261u;
  for (; *path; path++)
    h = (h ^ (uint8_t)*path) * 16777619u;
  return h;
}
static unsigned catalog_parent_bit(const char *path) {
  const char *end = strrchr(path, '/');
  if (end == path)
    end++;
  uint32_t hash = 2166136261u;
  while (path < end)
    hash = (hash ^ (uint8_t)*path++) * 16777619u;
  return hash & 63u;
}
/* Only validated absolute record paths reach this pass. The root parent
 * hashes "/" including the slash. Deeper parents use the prefix just before
 * the last slash. Subtree bits include all non-root ancestors and a directory
 * itself. Keeping these three FNV results together avoids two extra walks
 * per record at mount and when rebuilding an immutable shard. */
typedef struct {
  uint32_t hash, parent_bit, subtrees;
} path_summary_t;
static path_summary_t summarize_path(const pfs_info_t *info) {
  uint32_t hash = (2166136261u ^ '/') * 16777619u;
  uint32_t parent = hash, bits = 0;
  for (const char *p = info->path + 1; *p; ++p) {
    if (*p == '/') {
      parent = hash;
      bits |= 1u << (hash & 31u);
    }
    hash = (hash ^ (uint8_t)*p) * 16777619u;
  }
  if (info->type == PFS_DIR)
    bits |= 1u << (hash & 31u);
  return (path_summary_t){hash, parent & 63u, bits};
}
static void catalog_include(uint32_t parents[2], uint32_t *subtrees,
                            const path_summary_t *path) {
  unsigned bit = path->parent_bit;
  parents[bit >> 5] |= 1u << (bit & 31u);
  *subtrees |= path->subtrees;
}
enum { SUBTREE_FILTER = 64, NO_FILTER = 96 };
static bool parent_excluded(const pfs_t *fs, unsigned slot, uint32_t id, unsigned bit) {
  const parent_catalog_t *cat = &fs->parent_catalog[slot];
  if (cat->id != id || bit >= NO_FILTER)
    return false;
  if (bit >= SUBTREE_FILTER)
    return !(cat->subtrees & (1u << (bit - SUBTREE_FILTER)));
  return !(cat->parents[bit >> 5] & (1u << (bit & 31)));
}
static void index_add(index_t *index, unsigned count, uint32_t hash,
                      uint32_t offset) {
  unsigned i = count;
  while (i && (index[i - 1].hash > hash ||
               (index[i - 1].hash == hash && index[i - 1].offset > offset))) {
    index[i] = index[i - 1];
    i--;
  }
  index[i].hash = hash;
  index[i].offset = offset;
}
static uint32_t u32(const uint8_t *p) {
  return (uint32_t)p[0] | ((uint32_t)p[1] << 8) | ((uint32_t)p[2] << 16) |
         ((uint32_t)p[3] << 24);
}
static void put32(uint8_t *p, uint32_t n) {
#if defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
  /* Byte-copy semantics preserve aliasing/alignment safety; the configured
   * compiler selects accesses valid for its target, as it does for u32. */
  __builtin_memcpy(p, &n, sizeof(n));
#else
  for (unsigned i = 0; i < 4; i++)
    p[i] = (uint8_t)(n >> (8 * i));
#endif
}
/* The same full CRC check at each existing validation boundary. */
static bool checked_crc(const uint8_t *bytes, size_t length) {
  return u32(bytes + length) == ~crc(~0u, bytes, length);
}
static void shard_name(uint32_t id, char name[16]) {
  static const char hex[] = "0123456789abcdef";
  name[0] = '/';
  name[1] = 'p';
  for (unsigned i = 0; i < 8; i++)
    name[2 + i] = hex[(id >> (28 - 4 * i)) & 15u];
  name[10] = 0;
}
static bool shard_id(const char *name, uint32_t *id) {
  if (name[0] != 'p' || strlen(name) != 9)
    return false;
  uint32_t value = 0;
  for (unsigned i = 1; i < 9; i++) {
    char c = name[i];
    unsigned n = c >= '0' && c <= '9'   ? (unsigned)(c - '0')
                 : c >= 'a' && c <= 'f' ? (unsigned)(c - 'a' + 10)
                                        : 16;
    if (n > 15)
      return false;
    value = (value << 4) | n;
  }
  *id = value;
  return value != 0;
}
static int valid_path(const char *p, bool root) {
  if (!p || p[0] != '/')
    return LFS_ERR_INVAL;
  size_t n = 0;
  while (n < PFS_PATH_MAX && p[n])
    n++;
  if (n >= PFS_PATH_MAX)
    return LFS_ERR_NAMETOOLONG;
  if (n == 1)
    return root ? 0 : LFS_ERR_INVAL;
  const char *start = p + 1;
  for (const char *s = start;; s++)
    if (!*s || *s == '/') {
      size_t len = (size_t)(s - start);
      if (!len || (len == 1 && start[0] == '.') ||
          (len == 2 && start[0] == '.' && start[1] == '.'))
        return LFS_ERR_INVAL;
      if (len >= PFS_NAME_MAX)
        return LFS_ERR_NAMETOOLONG;
      if (!*s)
        return 0;
      start = s + 1;
    }
}
static bool descendant(const char *path, const char *parent) {
  size_t n = strlen(parent);
  return !strncmp(path, parent, n) && path[n] == '/';
}
static int ready(pfs_t *fs, bool write) {
  if (!fs || !fs->mounted)
    return LFS_ERR_BADF;
  if (write && fs->read_only)
    return PFS_ERR_READ_ONLY;
  if (write && (fs->poisoned || fs->transaction))
    return LFS_ERR_IO;
  return 0;
}
__attribute__((noinline,noclone))
static int io_error(pfs_t *fs, int result) {
  if (result == LFS_ERR_IO || result == LFS_ERR_CORRUPT)
    fs->poisoned = true;
  return result;
}
int pfs_guard_read_result(pfs_t *fs, int result) {
  return io_error(fs, result);
}
static int io_open(pfs_t *fs, io_t *io, const char *path, int flags) {
  memset(io, 0, sizeof(*io));
  io->cfg.buffer = io->cache;
  int r = lfs_file_opencfg(&fs->lfs, &io->f, path, flags, &io->cfg);
  io->open = r == 0;
  return r;
}
/* Name formatting and opening are common; each caller retains its original
 * missing-file mapping and closes a successfully opened handle as before. */
static int open_shard(pfs_t *fs, io_t *io, uint32_t id, int flags) {
  char path[16];
  shard_name(id, path);
  return io_open(fs, io, path, flags);
}
static int io_close(pfs_t *fs, io_t *io, int status) {
  if (!io->open)
    return status;
  if (status < 0)
    io->f.flags |= LFS_F_ERRED;
  int r = lfs_file_close(&fs->lfs, &io->f);
  io->open = false;
  return status < 0 ? status : r;
}
static int read_at(pfs_t *fs, io_t *io, uint32_t pos, void *buffer,
                   uint32_t n) {
  /* The pinned LittleFS seek is a no-op at the same valid position. Skip
   * only that call during the exclusive, read-only mount walk. Low-memory
   * index lookups that move the cursor still go through LittleFS. */
  if (fs->mounted || !io->open || (io->f.flags & LFS_O_RDWR) != LFS_O_RDONLY ||
      io->f.pos != pos || pos > fs->lfs.file_max) {
    lfs_soff_t r = lfs_file_seek(&fs->lfs, &io->f, (lfs_soff_t)pos, LFS_SEEK_SET);
    if (r < 0)
      return (int)r;
  }
  lfs_ssize_t got = lfs_file_read(&fs->lfs, &io->f, buffer, n);
  return got == (lfs_ssize_t)n ? 0 : got < 0 ? (int)got : LFS_ERR_CORRUPT;
}
/* Preserve read errors before comparing the full stored checksum. */
static int verify_tail(pfs_t *fs, io_t *io, uint32_t offset, uint8_t stored[4],
                       uint32_t sum) {
  int r = read_at(fs, io, offset, stored, 4);
  return r ? r : u32(stored) == ~sum ? 0 : LFS_ERR_CORRUPT;
}
static int emit(pfs_t *fs, io_t *io, const void *data, uint32_t n, uint32_t *rc,
                uint32_t *sc) {
  lfs_ssize_t r = lfs_file_write(&fs->lfs, &io->f, data, n);
  if (r != (lfs_ssize_t)n)
    return r < 0 ? (int)r : LFS_ERR_IO;
  if (rc && sc && rc != sc) {
    *rc = crc_pair(*rc, sc, data, n);
  } else {
    if (rc)
      *rc = crc(*rc, data, n);
    if (sc)
      *sc = crc(*sc, data, n);
  }
  return 0;
}
static int shard_header(pfs_t *fs, io_t *io, uint32_t id, uint32_t *count,
                        uint32_t *body) {
  uint8_t b[SH];
  int r = read_at(fs, io, 0, b, sizeof(b));
  if (r)
    return r;
  lfs_soff_t size = lfs_file_size(&fs->lfs, &io->f);
  if (size < 0)
    return (int)size;
  if (u32(b) != S_MAGIC || u32(b + 4) != PFS_FORMAT_VERSION ||
      u32(b + 8) != id || !checked_crc(b, 20) ||
      u32(b + 12) > MAX_RECORDS ||
      u32(b + 16) > DISK - SH - 4 - u32(b + 12) * IX ||
      size != (lfs_soff_t)(SH + u32(b + 16) + u32(b + 12) * IX + 4))
    return LFS_ERR_CORRUPT;
  *count = u32(b + 12);
  *body = u32(b + 16);
  return 0;
}
static uint32_t record_size(const pfs_info_t *info) {
  return RH + (uint32_t)strlen(info->path) + PFS_META_SIZE + info->size + 4;
}
static int read_record_prefix(pfs_t *fs, io_t *io, uint32_t offset, uint32_t limit,
                              pfs_info_t *info, location_t *loc, bool want_meta,
                              uint32_t *record_crc, uint32_t *body_crc) {
  /* Leave the checked raw header in the shared copy page. A consecutive
   * shard rewrite can stream it together with the path already read below. */
  uint8_t *b = fs->copy;
  if (offset > limit || RH > limit - offset)
    return LFS_ERR_CORRUPT;
  int r = read_at(fs, io, offset, b, RH);
  if (r)
    return r;
  unsigned n = (unsigned)b[8] | ((unsigned)b[9] << 8);
  uint32_t size = u32(b + 4);
  if (u32(b) != R_MAGIC || b[11] || !checked_crc(b, 12) || !n ||
      n >= PFS_PATH_MAX || (b[10] != PFS_FILE && b[10] != PFS_DIR) ||
      size > DISK || (b[10] == PFS_DIR && size) ||
      RH + n + PFS_META_SIZE + 4 > limit - offset ||
      size > limit - offset - (RH + n + PFS_META_SIZE + 4))
    return LFS_ERR_CORRUPT;
  if (record_crc)
    *record_crc = body_crc ? crc_pair(~0u, body_crc, b, RH) : crc(~0u, b, RH);
  memset(info, 0, sizeof(*info));
  info->size = size;
  info->type = b[10];
  r = read_at(fs, io, offset + RH, info->path, n);
  if (r)
    return r;
  if (memchr(info->path, 0, n) || valid_path(info->path, false))
    return LFS_ERR_CORRUPT;
  if (record_crc)
    *record_crc = body_crc ? crc_pair(*record_crc, body_crc, info->path, n) : crc(*record_crc, info->path, n);
  if (want_meta) {
    r = read_at(fs, io, offset + RH + n, info->meta, PFS_META_SIZE);
    if (r)
      return r;
  }
  loc->offset = offset;
  loc->data = offset + RH + n + PFS_META_SIZE;
  loc->size = RH + n + PFS_META_SIZE + size + 4;
  return 0;
}
static int read_record(pfs_t *fs, io_t *io, uint32_t offset, uint32_t limit,
                       pfs_info_t *info, location_t *loc, bool want_meta) {
  return read_record_prefix(fs, io, offset, limit, info, loc, want_meta, NULL, NULL);
}
/* An unchanged record can be streamed to the unpublished replacement shard
 * while checking its original CRC. A failed check prevents publication. */
static int copy_verified_record(pfs_t *fs, io_t *io, const location_t *loc,
                                io_t *output, uint32_t *body_crc, const char *prefix_path) {
  uint32_t sum = ~0u;
  int stage_error = 0;
  bool stage = output && !body_crc;
  uint32_t end = loc->offset + loc->size - 4;
  uint32_t prefix = 0;
  if (prefix_path) {
    /* Only the immediate read_record_prefix caller can reuse this page.
     * The old header and validated path participate in the original CRC
     * and retain exactly the same output byte/chunk boundaries. */
    prefix = loc->data - PFS_META_SIZE - loc->offset;
    memcpy(fs->copy + RH, prefix_path, prefix - RH);
  }
  for (uint32_t pos = loc->offset; pos < end;) {
    uint32_t n = end - pos;
    if (n > PFS_CACHE_SIZE)
      n = PFS_CACHE_SIZE;
    int r = read_at(fs, io, pos + prefix, fs->copy + prefix, n - prefix);
    prefix = 0;
    if (r)
      return r;
    if (output && body_crc) {
      r = emit(fs, output, fs->copy, n, &sum, body_crc);
      if (r)
        return r;
    } else {
      sum = crc(sum, fs->copy, n);
      /* The private stage contains only the payload. Finish checking the
       * source even if the stage is full, preserving source-error priority. */
      if (stage && !stage_error && pos + n > loc->data) {
        uint32_t skip = pos < loc->data ? loc->data - pos : 0;
        stage_error = emit(fs, output, fs->copy + skip, n - skip, NULL, NULL);
      }
    }
    pos += n;
  }
  uint8_t stored[4];
  int r = verify_tail(fs, io, end, stored, sum);
  if (r)
    return r;
  return output && body_crc ? emit(fs, output, stored, sizeof(stored), NULL, NULL) : stage_error;
}
/* Mount consumes immutable records in order. Decode the prefix and include
 * those same bytes in both checksums before reading metadata and payload.
 * Rewinding after read_record would evict a crossed LittleFS cache page and
 * seek through the CTZ chain again. Every record byte is still validated;
 * the trailing record CRC remains excluded from the shard body CRC. */
static int read_verified_record(pfs_t *fs, io_t *io, uint32_t offset,
                                uint32_t limit, pfs_info_t *info,
                                location_t *loc, uint32_t *body_crc) {
  uint32_t sum;
  int r = read_record_prefix(fs, io, offset, limit, info, loc, false, &sum, body_crc);
  if (r)
    return r;
  uint32_t pos = loc->data - PFS_META_SIZE;
  uint32_t end = offset + loc->size - 4;
  while (pos < end) {
    uint32_t length = end - pos;
    if (length > PFS_CACHE_SIZE)
      length = PFS_CACHE_SIZE;
    r = read_at(fs, io, pos, fs->copy, length);
    if (r)
      return r;
    sum = crc_pair(sum, body_crc, fs->copy, length);
    pos += length;
  }
  uint8_t stored[4];
  return verify_tail(fs, io, end, stored, sum);
}
/* The identical index-entry read and CRC boundary shared by all readers. */
static int read_index_at(pfs_t *fs, io_t *io, uint32_t offset, uint8_t entry[IX]) {
  int r = read_at(fs, io, offset, entry, IX);
  return r ? r : checked_crc(entry, 8) ? 0 : LFS_ERR_CORRUPT;
}
/* Allocation-free mount fallback: every sequentially verified record must
 * occur in the on-disk index. The later pass checks the complete index CRC,
 * strict (hash, offset) order and footer, so equal record/index counts prove
 * a bijection even when no temporary index buffer is available. */
static int mount_index_contains(pfs_t *fs, io_t *io, uint32_t count,
                                uint32_t body, uint32_t hash, uint32_t offset) {
  uint32_t lo = 0, hi = count;
  while (lo < hi) {
    uint32_t mid = lo + (hi - lo) / 2;
    uint8_t entry[IX];
    int r = read_index_at(fs, io, SH + body + mid * IX, entry);
    if (r)
      return r;
    uint32_t h = u32(entry), o = u32(entry + 4);
    if (h == hash && o == offset)
      return 0;
    if (h < hash || (h == hash && o < offset))
      lo = mid + 1;
    else
      hi = mid;
  }
  return LFS_ERR_CORRUPT;
}
static int cursor_close(pfs_t *fs, cursor_t *c, int r) {
  return io_close(fs, &c->io, r);
}
/* Every ID selected from a published manifest names an immutable shard.
 * A missing backing file is corruption, distinct from an absent logical path. */
static int open_manifest_shard(pfs_t *fs, io_t *io, uint32_t id) {
  int r = open_shard(fs, io, id, LFS_O_RDONLY);
  return r == LFS_ERR_NOENT ? LFS_ERR_CORRUPT : r;
}
static int next_record(pfs_t *fs, const manifest_t *m, cursor_t *c,
                       pfs_info_t *info, location_t *loc, unsigned parent_bit) {
  while (c->shard < m->count) {
    uint32_t id = m->ids[c->shard];
    int r = 0;
    if (!c->io.open) {
      /* Only a fully mounted, immutable shard may rule out this parent.
       * Cold/replaced/evicted shards fall back to the complete traversal.
       * Comparing the exact ID also preserves open directory snapshots. */
      if (!c->offset && parent_excluded(fs, c->shard, id, parent_bit)) {
        c->shard++;
        c->index = 0;
        continue;
      }
      r = open_manifest_shard(fs, &c->io, id);
      if (r)
        return r;
      r = shard_header(fs, &c->io, id, &c->count, &c->body);
      if (r)
        return cursor_close(fs, c, r);
      if (!c->offset)
        c->offset = SH;
    }
    if (c->index < c->count) {
      /* Traversal needs names, types and sizes. Directory consumers fetch
       * metadata only for the entries they actually return. */
      r = read_record(fs, &c->io, c->offset, SH + c->body, info, loc, false);
      if (r)
        return cursor_close(fs, c, r);
      loc->shard = id;
      c->offset += loc->size;
      c->index++;
      return 1;
    }
    if (c->offset != SH + c->body)
      return cursor_close(fs, c, LFS_ERR_CORRUPT);
    r = cursor_close(fs, c, 0);
    if (r)
      return r;
    c->shard++;
    c->index = 0;
    c->offset = 0;
  }
  return 0;
}
static int get_catalog(pfs_t *fs, unsigned slot, catalog_t **out) {
  catalog_t *c = &fs->catalog[slot % CATALOG_SLOTS];
  uint32_t id = fs->current.ids[slot];
  if (c->id != id) {
    memset(c, 0, sizeof(*c));
    io_t io;
    int r = open_manifest_shard(fs, &io, id);
    if (r)
      return r;
    uint32_t count, body;
    r = shard_header(fs, &io, id, &count, &body);
    for (unsigned i = 0; !r && i < count; i++) {
      uint8_t entry[IX];
      r = read_index_at(fs, &io, SH + body + i * IX, entry);
      if (r)
        break;
      catalog_add(c, u32(entry));
    }
    r = io_close(fs, &io, r);
    if (r)
      return r;
    c->id = id;
  }
  *out = c;
  return 0;
}
/* Keep the bounded cache useful when the manifest has more groups than slots.
 * A still-live collision is cheaper to search directly than to rebuild its full
 * index and evict another live filter on every lookup. Mount already validated
 * the immutable group; direct search still checks every index entry it reads.
 * Obsolete/free entries may be replaced normally, including after compaction. */
static bool manifest_has(const manifest_t *m, uint32_t id);
static int lookup_in_shard(pfs_t *fs, io_t *io, uint32_t id, uint32_t count,
                           uint32_t body, uint32_t hash, const char *path,
                           pfs_info_t *info, location_t *loc) {
  int r;
  uint32_t lo = 0, hi = count;
  uint8_t entry[IX];
  while (lo < hi) {
    uint32_t mid = lo + (hi - lo) / 2;
    r = read_index_at(fs, io, SH + body + mid * IX, entry);
    if (r)
      return r;
    if (u32(entry) < hash)
      lo = mid + 1;
    else
      hi = mid;
  }
  for (; lo < count; lo++) {
    r = read_index_at(fs, io, SH + body + lo * IX, entry);
    if (r)
      return r;
    if (u32(entry) != hash)
      break;
    uint32_t offset = u32(entry + 4);
    if (offset < SH)
      return LFS_ERR_CORRUPT;
    r = read_record(fs, io, offset, SH + body, info, loc, true);
    if (r)
      return r;
    if (!strcmp(info->path, path)) {
      loc->shard = id;
      return 0;
    }
  }
  return LFS_ERR_NOENT;
}

/* For a validated group of siblings only the filename hashes differ. Open a
 * candidate shard once, verify its header once, then check each possible name
 * against its CRC-checked index and the full stored path. */
static int lookup_paths(pfs_t *fs, const manifest_t *m,
                        const pfs_small_item_t *siblings, unsigned path_count,
                        pfs_info_t *info, location_t *loc) {
  uint32_t hashes[PFS_BULK_LIMIT];
  for (unsigned i = 0; i < path_count; i++)
    hashes[i] = path_hash(siblings[i].path);
  unsigned parent_bit = catalog_parent_bit(siblings[0].path);
  for (unsigned slot = 0; slot < m->count; slot++) {
    /* The parent summary is independent of the smaller name cache. */
    if (parent_excluded(fs, slot, m->ids[slot], parent_bit)) continue;
    catalog_t *cat = &fs->catalog[slot % CATALOG_SLOTS];
    if (cat->id != m->ids[slot]) {
      if (m->count > CATALOG_SLOTS && manifest_has(m, cat->id)) {
        cat = NULL;
      } else {
        int checked = get_catalog(fs, slot, &cat);
        if (checked)
          return checked;
      }
    }
    io_t io;
    io.open = false;
    uint32_t count, body;
    int r;
    for (unsigned i = 0; i < path_count; i++) {
      unsigned a = hashes[i] & 255u, b = (hashes[i] >> 16) & 255u;
      if (cat && (!(cat->filter[a >> 5] & (1u << (a & 31))) ||
                  !(cat->filter[b >> 5] & (1u << (b & 31)))))
        continue;
      if (!io.open) {
        r = open_manifest_shard(fs, &io, m->ids[slot]);
        if (r)
          return r;
        r = shard_header(fs, &io, m->ids[slot], &count, &body);
        if (r)
          return io_close(fs, &io, r);
      }
      r = lookup_in_shard(fs, &io, m->ids[slot], count, body, hashes[i], siblings[i].path, info, loc);
      if (r != LFS_ERR_NOENT)
        return io_close(fs, &io, r);
    }
    r = io_close(fs, &io, 0);
    if (r)
      return r;
  }
  return LFS_ERR_NOENT;
}
static int lookup(pfs_t *fs, const manifest_t *m, const char *path,
                  pfs_info_t *info, location_t *loc) {
  pfs_small_item_t item;
  item.path = path;
  return lookup_paths(fs, m, &item, 1, info, loc);
}
static int parent_exists(pfs_t *fs, const char *path) {
  char parent[PFS_PATH_MAX];
  memcpy(parent, path, strlen(path) + 1);
  char *slash = strrchr(parent, '/');
  if (slash == parent)
    return 0;
  *slash = 0;
  pfs_info_t info;
  location_t loc;
  int r = lookup(fs, &fs->current, parent, &info, &loc);
  return r ? r : info.type == PFS_DIR ? 0 : LFS_ERR_NOTDIR;
}
static int manifest_load(pfs_t *fs, manifest_t *m) {
  io_t io;
  int r = io_open(fs, &io, MANIFEST, LFS_O_RDONLY);
  if (r)
    return r == LFS_ERR_NOENT ? LFS_ERR_CORRUPT : r;
  uint8_t b[MH + PFS_MAX_SHARDS * 4 + 4];
  lfs_soff_t size = lfs_file_size(&fs->lfs, &io.f);
  if (size < (lfs_soff_t)(MH + 4) || size > (lfs_soff_t)sizeof(b))
    r = LFS_ERR_CORRUPT;
  else
    r = read_at(fs, &io, 0, b, (uint32_t)size);
  r = io_close(fs, &io, r);
  if (r)
    return r;
  uint32_t count = u32(b + 16);
  if (u32(b) != M_MAGIC || u32(b + 4) != PFS_FORMAT_VERSION ||
      count > PFS_MAX_SHARDS || size != (lfs_soff_t)(MH + 4 * count + 4) ||
      !checked_crc(b, (size_t)size - 4) || !u32(b + 8) ||
      !u32(b + 12) || u32(b + 24) > 1 || u32(b + 28) > 1 ||
      (!u32(b + 24) && !u32(b + 28)))
    return LFS_ERR_CORRUPT;
  memset(m, 0, sizeof(*m));
#if defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
  _Static_assert(offsetof(manifest_t, archive) == 24 && offsetof(manifest_t, ids) == 56,
                 "manifest fields must be contiguous for byte-copy encoding");
  memcpy(m, b + 8, 56);
#else
  m->generation = u32(b + 8);
  m->next_id = u32(b + 12);
  m->count = count;
  m->objects = u32(b + 20);
  m->pending = u32(b + 24);
  m->bound = u32(b + 28);
  memcpy(m->archive, b + 32, 32);
#endif
  for (unsigned i = 0; i < count; i++) {
    m->ids[i] = u32(b + MH + 4 * i);
    if (!m->ids[i] || m->ids[i] >= m->next_id)
      return LFS_ERR_CORRUPT;
    for (unsigned j = 0; j < i; j++)
      if (m->ids[i] == m->ids[j])
        return LFS_ERR_CORRUPT;
  }
  return 0;
}
#ifdef PIXL_SAVE_PHASES
#include "app_timer.h"
static int save_sync(lfs_t *lfs, lfs_file_t *file, unsigned which) {
  uint32_t start = app_timer_cnt_get();
  int result = lfs_file_sync(lfs, file);
  runtime_diag_sync_end(which, start);
  return result;
}
#else
#define save_sync(lfs, file, which) lfs_file_sync(lfs, file)
#endif
/* Logical unused capacity in immutable segments, not free physical flash.
 * Accumulate only alongside work already required for mount/planning/build. */
__attribute__((noinline,noclone))
static uint32_t segment_slack(uint32_t count, uint32_t body) {
  uint32_t used = SH + body + count * IX + 4;
  return used < PFS_SHARD_TARGET ? PFS_SHARD_TARGET - used : 0;
}
/* The planner supplies a complete aggregate only for a successfully built
 * manifest. Install it at the same durable boundary as the manifest itself. */
static void retire_known(pfs_t *fs, const uint32_t *old, unsigned n, int err);
static int publish_slack(pfs_t *fs, const manifest_t *m,
                         uint32_t sealed_slack, bool slack_known, bool retire) {
  union {
    uint8_t bytes[MH + PFS_MAX_SHARDS * 4 + 4];
    manifest_t observed;
  } scratch;
  uint8_t *b = scratch.bytes;
  memset(b, 0, sizeof(scratch.bytes));
  put32(b, M_MAGIC);
  put32(b + 4, PFS_FORMAT_VERSION);
#if defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
  /* Exact byte layout above; validation and the atomic publication are unchanged. */
  memcpy(b + 8, m, 56);
  memcpy(b + MH, m->ids, m->count * sizeof(m->ids[0]));
#else
  put32(b + 8, m->generation);
  put32(b + 12, m->next_id);
  put32(b + 16, m->count);
  put32(b + 20, m->objects);
  put32(b + 24, m->pending);
  put32(b + 28, m->bound);
  memcpy(b + 32, m->archive, 32);
  for (unsigned i = 0; i < m->count; i++)
    put32(b + MH + 4 * i, m->ids[i]);
#endif
  uint32_t n = MH + 4 * m->count;
  put32(b + n, ~crc(~0u, b, n));
  io_t io;
  fs->gc_state = GC_PENDING;
  /* Already-bound volumes have an existing manifest. Littlefs 2.11 truncates
   * the open handle in RAM and publishes its replacement struct in rawsync.
   * Preserve initial publication, formatting and incomplete import semantics. */
  const bool replace = m->generation > 1 && m->bound && !m->pending &&
                       fs->current.bound && !fs->current.pending;
  int r = replace ? io_open(fs, &io, MANIFEST, LFS_O_WRONLY | LFS_O_TRUNC) :
                    io_open(fs, &io, NEXT, LFS_O_WRONLY | LFS_O_CREAT | LFS_O_EXCL);
  if (r)
    return io_error(fs, r);
  r = emit(fs, &io, b, n + 4, NULL, NULL);
  if (!r)
    r = save_sync(&fs->lfs, &io.f, 1);
  r = io_close(fs, &io, r);
  if (replace && r == LFS_ERR_NOSPC) {
    /* A full device may report failure before or after publication. Reuse the
     * existing buffer to check the complete CRC-validated, active manifest. */
    manifest_t *seen = &scratch.observed;
    r = manifest_load(fs, seen);
    if (!r) {
      size_t active = offsetof(manifest_t, ids) + seen->count * sizeof(seen->ids[0]);
      if (!memcmp(seen, &fs->current, active)) return LFS_ERR_NOSPC;
      if (memcmp(seen, m, active)) r = LFS_ERR_CORRUPT;
    }
  }
  if (r) {
    if (replace) fs->poisoned = true;
    return io_error(fs, r);
  }
  if (!replace) r = lfs_rename(&fs->lfs, NEXT, MANIFEST);
  if (r) {
    fs->poisoned = true;
    return r;
  }
  /* The new manifest is durable. Reuse its serializer scratch to remember
   * exactly which old IDs to check after switching the live snapshot. */
  unsigned old_count = fs->current.count;
  if (retire) memcpy(scratch.observed.ids, fs->current.ids, old_count * sizeof(uint32_t));
  fs->current = *m;
  if (retire) retire_known(fs, scratch.observed.ids, old_count, 0);
  fs->slack_generation = slack_known ? m->generation : 0;
  if (slack_known)
    fs->sealed_slack = sealed_slack;
  return 0;
}
/* Metadata-only publication and test fixtures retain the original checked
 * cache carry-over. A changed shard list still invalidates the aggregate. */
static int publish(pfs_t *fs, const manifest_t *m) {
  bool known = fs->slack_generation == fs->current.generation &&
      fs->current.count == m->count &&
      !memcmp(fs->current.ids, m->ids, m->count * sizeof(m->ids[0]));
  return publish_slack(fs, m, fs->sealed_slack, known, false);
}
static bool manifest_has(const manifest_t *m, uint32_t id) {
  for (unsigned i = 0; i < m->count; i++)
    if (m->ids[i] == id)
      return true;
  return false;
}
static bool referenced(pfs_t *fs, uint32_t id, const handle_t *except) {
  if (manifest_has(&fs->current, id))
    return true;
  for (handle_t *h = fs->handles; h; h = h->next) {
    if (h == except)
      continue;
    if (h->kind == 1) {
      pfs_file_t *f = (pfs_file_t *)h;
      if (!f->writing && f->loc.shard == id)
        return true;
    } else if (manifest_has(&((pfs_dir_t *)h)->snapshot, id)) {
      return true;
    }
  }
  return false;
}
#if defined(BOARD_LCD) && (defined(PIXL_RUNTIME_DIAGNOSTICS) || defined(PIXL_TEST_DIAGNOSTICS))
/* Record the completed collector result, including a successful zero. This
 * does not change publication's best-effort maintenance error contract. */
static int collected(pfs_t *fs, int result) {
  fs->gc_last_result = result;
  fs->gc_result_known = true;
  return result;
}
bool pfs_gc_diagnostic(const pfs_t *fs, pfs_gc_diagnostic_t *out) {
  if (!out) return false;
  memset(out, 0, sizeof(*out));
  if (!fs || !fs->mounted) return true;
  out->flags = 1u | (fs->poisoned ? 2u : 0u) |
               (fs->transaction ? 4u : 0u) | (fs->writer ? 8u : 0u) |
               (fs->gc_result_known ? 16u : 0u);
  out->state = fs->gc_state == GC_UNKNOWN ? 0u : fs->gc_state == GC_CLEAN ? 2u : 1u;
  out->generation = fs->current.generation;
  out->last_result = fs->gc_result_known ? fs->gc_last_result : 0;
  for (const handle_t *h = fs->handles; h; h = h->next) {
    bool held = false;
    if (h->kind == 1) {
      const pfs_file_t *f = (const pfs_file_t *)h;
      if (f->writing) continue;
      out->readers++;
      held = !manifest_has(&fs->current, f->loc.shard);
    } else {
      const manifest_t *snapshot = &((const pfs_dir_t *)h)->snapshot;
      out->directories++;
      for (unsigned i = 0; i < snapshot->count; i++)
        if (!manifest_has(&fs->current, snapshot->ids[i])) { held = true; break; }
    }
    if (held) out->held_handles++;
  }
  return true;
}
#else
static int collected(pfs_t *fs, int result) { (void)fs; return result; }
#endif
static int collect(pfs_t *fs) {
  /* Keep the request on error, and while a reader pins an obsolete group.
   * A mounted volume starts UNKNOWN: ordinary reads must never initiate GC. */
  fs->gc_state = GC_PENDING;
  bool pinned = false;
  /* Embedded littlefs 2.11 adjusts registered directory iterators after delete,
   * including id/position and metadata-pair split/drop/relocation. Keep this
   * iterator registered until completion instead of rescanning after each file. */
  lfs_dir_t dir;
  int r = lfs_dir_open(&fs->lfs, &dir, "/");
  if (r)
    return collected(fs, io_error(fs, r));
  struct lfs_info info;
  while ((r = lfs_dir_read(&fs->lfs, &dir, &info)) > 0) {
    uint32_t id;
    bool shard = shard_id(info.name, &id);
    bool held = shard && referenced(fs, id, NULL);
    if (held && !manifest_has(&fs->current, id))
      pinned = true;
    bool stale = shard && !held;
    stale |= !strcmp(info.name, NEXT + 1);
    stale |= !fs->writer && !strcmp(info.name, STAGE + 1);
    if (stale) {
      if (info.type != LFS_TYPE_REG) {
        r = LFS_ERR_CORRUPT;
        break;
      }
      char path[48];
      path[0] = '/';
      memcpy(path + 1, info.name, strlen(info.name) + 1);
      r = lfs_remove(&fs->lfs, path);
      if (r)
        break;
    }
  }
  int closed = lfs_dir_close(&fs->lfs, &dir);
  if (r < 0 || closed < 0)
    return collected(fs, io_error(fs, r < 0 ? r : closed));
  fs->gc_state = fs->writer ? GC_PENDING : pinned ? GC_PINNED : GC_CLEAN;
  return collected(fs, 0);
}
/* A completed pinned-only scan has no reclaimable work until a last owner
 * leaves. New staging/output/manifest files mark PENDING before creation. */
static bool needs_collection(const pfs_t *fs) {
  return fs->gc_state != GC_CLEAN && fs->gc_state != GC_PINNED;
}
/* Maintenance is best effort after publication. An I/O failure still poisons
 * subsequent writes, but cannot turn a durable commit into a retryable failure. */
static void maintain(pfs_t *fs) {
  if (!fs->read_only && fs->gc_state == GC_PENDING && fs->mounted && !fs->poisoned &&
      !fs->transaction && !fs->writer)
    (void)collect(fs);
}
/* Skip a close-triggered scan unless this handle releases the last reference
 * to at least one obsolete group. New metadata readers and overlapping directory
 * snapshots cannot repeatedly scan the medium while another reader pins it. */
static bool releases_obsolete(pfs_t *fs, const handle_t *h) {
  if (fs->gc_state != GC_PENDING && fs->gc_state != GC_PINNED)
    return false;
  if (h->kind == 1) {
    const pfs_file_t *file = (const pfs_file_t *)h;
    return !file->writing && !referenced(fs, file->loc.shard, h);
  }
  const pfs_dir_t *dir = (const pfs_dir_t *)h;
  for (unsigned i = 0; i < dir->snapshot.count; i++)
    if (!referenced(fs, dir->snapshot.ids[i], h))
      return true;
  return false;
}
int pfs_gc(pfs_t *fs) {
  int r = ready(fs, true);
  if (r)
    return r;
  if (fs->writer)
    return BUSY;
  return collect(fs);
}
__attribute__((noinline,noclone))
static uint32_t blocks_for(uint32_t bytes) {
  return (bytes + (PFS_BLOCK_SIZE - 33)) / (PFS_BLOCK_SIZE - 32);
}
static lfs_ssize_t free_blocks(pfs_t *fs) {
  lfs_ssize_t used = lfs_fs_size(&fs->lfs);
  if (used < 0)
    return used;
  if ((uint32_t)used > PFS_BLOCK_COUNT)
    return LFS_ERR_CORRUPT;
  return PFS_BLOCK_COUNT - (uint32_t)used;
}
static lfs_ssize_t available_blocks(pfs_t *fs) {
  return io_error(fs, (int)free_blocks(fs));
}
static int reserve(pfs_t *fs, uint32_t blocks) {
  lfs_ssize_t available = available_blocks(fs);
  if (available < 0)
    return (int)available;
  return blocks > (uint32_t)available ? LFS_ERR_NOSPC : 0;
}

pfs_t *pfs_new(const struct lfs_config *cfg, pfs_alloc_fn alloc,
               pfs_free_fn release) {
  if (!cfg || !alloc || !release || !cfg->read || !cfg->prog || !cfg->erase ||
      !cfg->sync || cfg->block_size != PFS_BLOCK_SIZE ||
      cfg->block_count != PFS_BLOCK_COUNT || cfg->read_size != PFS_CACHE_SIZE ||
      cfg->prog_size != PFS_CACHE_SIZE)
    return NULL;
  pfs_t *fs = alloc(sizeof(*fs));
  if (!fs)
    return NULL;
  memset(fs, 0, sizeof(*fs));
  fs->alloc = alloc;
  fs->release = release;
  fs->cfg = *cfg;
  fs->cfg.cache_size = PFS_CACHE_SIZE;
  fs->cfg.lookahead_size = sizeof(fs->lookahead);
  fs->cfg.read_buffer = fs->read_cache;
  fs->cfg.prog_buffer = fs->prog_cache;
  fs->cfg.lookahead_buffer = fs->lookahead;
  fs->cfg.name_max = 47;
  fs->cfg.attr_max = 128;
  fs->cfg.block_cycles = 500;
  return fs;
}
bool pfs_idle(const pfs_t *fs) {
  return !fs || (!fs->handles && !fs->transaction);
}
bool pfs_get_import_identity(const pfs_t *fs, uint8_t out[32]) {
  if (!fs || !fs->mounted || !fs->current.bound || !out)
    return false;
  memcpy(out, fs->current.archive, 32);
  return true;
}
bool pfs_mounted(const pfs_t *fs) { return fs && fs->mounted; }
bool pfs_poisoned(const pfs_t *fs) { return !fs || fs->poisoned; }
bool pfs_read_only(const pfs_t *fs) { return fs && fs->read_only; }
int pfs_lock_read_only(pfs_t *fs) {
  if (!fs) return LFS_ERR_INVAL;
  if (fs->writer || fs->transaction) return BUSY;
  fs->read_only = true;
  return 0;
}
bool pfs_import_pending(const pfs_t *fs) {
  return !fs || !fs->mounted || fs->current.pending != 0;
}
int pfs_unmount(pfs_t *fs) {
  if (!fs)
    return LFS_ERR_INVAL;
  if (fs->handles || fs->transaction)
    return BUSY;
  if (!fs->mounted)
    return 0;
  int r = lfs_unmount(&fs->lfs);
  if (!r) {
    fs->mounted = false;
    fs->poisoned = false;
    fs->gc_state = GC_UNKNOWN;
  }
  return r;
}
int pfs_destroy(pfs_t *fs) {
  if (!fs)
    return 0;
  int r = pfs_unmount(fs);
  if (r)
    return r;
  fs->release(fs);
  return 0;
}
/* A manual merge verifies both complete inputs before publishing replacements.
 * Mount uses this same header, record, index and footer validation. */
static int validate_shard(pfs_t *fs, unsigned i, uint32_t *objects, uint32_t *sealed_slack) {
  io_t io;
  int r = open_shard(fs, &io, fs->current.ids[i], LFS_O_RDONLY);
  if (r)
    return r;
  uint32_t count = 0, body;
  r = shard_header(fs, &io, fs->current.ids[i], &count, &body);
  /* Reuse the first sequential validation pass to build the exact index.
   * This avoids seeking back through every payload for each index entry.
   * At most 384 * 8 bytes, released before opening the next shard. A low
   * heap uses the bounded on-disk fallback without losing any checks. */
  index_t *expected = !r && count ? fs->alloc(count * sizeof(*expected)) : NULL;
  catalog_t *cat = &fs->catalog[i % CATALOG_SLOTS];
  memset(cat, 0, sizeof(*cat));
  uint32_t offset = SH, sum = ~0u;
  for (unsigned j = 0; !r && j < count; j++) {
    pfs_info_t info;
    location_t loc;
    r = read_verified_record(fs, &io, offset, SH + body, &info, &loc, &sum);
    if (r)
      break;
    path_summary_t path = summarize_path(&info);
    if (expected)
      index_add(expected, j, path.hash, offset);
    else
      r = mount_index_contains(fs, &io, count, body, path.hash, offset);
    if (!r) {
      catalog_include(fs->parent_catalog[i].parents, &fs->parent_catalog[i].subtrees, &path);
      offset += loc.size;
      (*objects)++;
    }
  }
  uint8_t footer[4];
  if (!r && offset != SH + body)
    r = LFS_ERR_CORRUPT;
  uint32_t previous = 0, previous_offset = 0;
#if defined(BOARD_LCD) && defined(PIXL_TEST_DIAGNOSTICS)
  uint32_t index_profile = runtime_diag_profile_begin();
#endif
  for (unsigned j = 0; !r && j < count; j++) {
    uint8_t entry[IX];
    r = read_index_at(fs, &io, offset, entry);
    if (r)
      break;
    uint32_t hash = u32(entry), record_offset = u32(entry + 4);
    if ((j && (hash < previous ||
               (hash == previous && record_offset <= previous_offset))) ||
        record_offset < SH || record_offset >= SH + body) {
      r = LFS_ERR_CORRUPT;
      break;
    }
    if (expected && (hash != expected[j].hash ||
                     record_offset != expected[j].offset))
      r = LFS_ERR_CORRUPT;
    if (!r)
      catalog_add(cat, hash);
    previous = hash;
    previous_offset = record_offset;
    sum = crc(sum, entry, IX);
    offset += IX;
  }
#if defined(BOARD_LCD) && defined(PIXL_TEST_DIAGNOSTICS)
  runtime_diag_profile_end(MOUNT_PROFILE_INDEX, index_profile);
#endif
  if (!r)
    r = verify_tail(fs, &io, offset, footer, sum);
  r = io_close(fs, &io, r);
  if (expected)
    fs->release(expected);
  /* Reuse this already verified index. An unsuccessful shard never
   * becomes a valid cache entry, including footer/close failures. */
  if (!r) {
    fs->parent_catalog[i].shape = shard_shape(count, body);
    cat->id = fs->current.ids[i];
    fs->parent_catalog[i].id = cat->id;
    if (i + 1 < fs->current.count) *sealed_slack += segment_slack(count, body);
  }
  return r;
}
static void clear_catalogs(pfs_t *fs) {
  memset(fs->catalog, 0, sizeof(fs->catalog));
  memset(fs->parent_catalog, 0, sizeof(fs->parent_catalog));
}
int pfs_mount(pfs_t *fs) {
  if (!fs)
    return LFS_ERR_INVAL;
  if (fs->mounted)
    return fs->poisoned ? LFS_ERR_IO : 0;
#if defined(BOARD_LCD) && (defined(PIXL_RUNTIME_DIAGNOSTICS) || defined(PIXL_TEST_DIAGNOSTICS))
  fs->gc_result_known = false;
  fs->gc_last_result = 0;
#endif
  int r = lfs_mount(&fs->lfs, &fs->cfg);
  if (r)
    return r;
  clear_catalogs(fs);
  r = manifest_load(fs, &fs->current);
  uint32_t objects = 0, sealed_slack = 0;
  fs->slack_generation = 0;
  for (unsigned i = 0; !r && i < fs->current.count; i++) {
    r = validate_shard(fs, i, &objects, &sealed_slack);
  }
  if (!r && objects != fs->current.objects)
    r = LFS_ERR_CORRUPT;
  if (r) {
    lfs_unmount(&fs->lfs);
    return r;
  }
  fs->sealed_slack = sealed_slack;
  fs->slack_generation = fs->current.generation;
  fs->mounted = true;
  fs->poisoned = false;
  fs->gc_state = GC_UNKNOWN;
  return 0;
}
int pfs_format(pfs_t *fs) {
  if (fs && fs->read_only) return PFS_ERR_READ_ONLY;
  if (!fs)
    return LFS_ERR_INVAL;
  int r = pfs_unmount(fs);
  if (r)
    return r;
  r = lfs_format(&fs->lfs, &fs->cfg);
  if (r)
    return r;
  r = lfs_mount(&fs->lfs, &fs->cfg);
  if (r)
    return r;
  fs->mounted = true;
  fs->poisoned = false;
  fs->gc_state = GC_CLEAN;
  clear_catalogs(fs);
  manifest_t m = {0};
  m.generation = m.next_id = m.pending = 1;
  r = publish_slack(fs, &m, 0, true, false);
  if (r)
    fs->poisoned = true;
  maintain(fs);
  return r;
}
int pfs_bind_import(pfs_t *fs, const uint8_t digest[32]) {
  int r = ready(fs, true);
  if (r)
    return r;
  if (!digest)
    return LFS_ERR_INVAL;
  if (!pfs_idle(fs))
    return BUSY;
  if (fs->current.bound)
    return memcmp(fs->current.archive, digest, 32) ? LFS_ERR_EXIST : 0;
  if (!fs->current.pending || fs->current.objects)
    return LFS_ERR_INVAL;
  r = collect(fs);
  if (r)
    return r;
  if (fs->current.generation == UINT32_MAX)
    return LFS_ERR_NOSPC;
  manifest_t m = fs->current;
  m.bound = 1;
  memcpy(m.archive, digest, 32);
  m.generation++;
  r = publish(fs, &m);
  maintain(fs);
  return r;
}
int pfs_finish_import(pfs_t *fs) {
  if (!fs || !fs->mounted || !fs->current.bound)
    return LFS_ERR_INVAL;
  if (!pfs_idle(fs))
    return BUSY;
  int r = pfs_gc(fs);
  if (r)
    return r;
  if (!fs->current.pending)
    return 0;
  if (fs->current.generation == UINT32_MAX)
    return LFS_ERR_NOSPC;
  manifest_t m = fs->current;
  m.pending = 0;
  m.generation++;
  r = publish(fs, &m);
  maintain(fs);
  return r;
}
int pfs_space(pfs_t *fs, uint32_t *total, uint32_t *free_bytes) {
  if (!total || !free_bytes)
    return LFS_ERR_INVAL;
  *total = *free_bytes = 0;
  int r = ready(fs, false);
  if (r)
    return r;
  /* Unlike mutation reservations, this read-only query retains its prior
   * error policy: return the error without introducing a write lockout. */
  lfs_ssize_t n = free_blocks(fs);
  if (n < 0)
    return (int)n;
  *total = DISK;
  *free_bytes = (uint32_t)n * PFS_BLOCK_SIZE;
  return 0;
}
int pfs_stat(pfs_t *fs, const char *path, pfs_info_t *info) {
  if (!info)
    return LFS_ERR_INVAL;
  memset(info, 0, sizeof(*info));
  int r = ready(fs, false);
  if (!r)
    r = valid_path(path, true);
  if (r)
    return r;
  if (!strcmp(path, "/")) {
    info->type = PFS_DIR;
    info->path[0] = '/';
    return 0;
  }
  location_t loc;
  return lookup(fs, &fs->current, path, info, &loc);
}

static bool matches(const change_t *c, const char *path) {
  return !strcmp(path, c->path) || (c->subtree && descendant(path, c->path));
}
static int transform(const change_t *c, pfs_info_t *info, bool *keep) {
  *keep = true;
  if (!matches(c, info->path))
    return 0;
  if (c->op == REMOVE) {
    *keep = false;
    return 0;
  }
  if (c->op == PUT) {
    *info = c->info;
    return 0;
  }
  if (c->op == ATTR) {
    memcpy(info->meta, c->info.meta, PFS_META_SIZE);
    return 0;
  }
  size_t old = strlen(c->path), prefix = strlen(c->target),
         tail = strlen(info->path) - old;
  if (prefix + tail >= PFS_PATH_MAX)
    return LFS_ERR_NAMETOOLONG;
  memmove(info->path + prefix, info->path + old, tail + 1);
  memcpy(info->path, c->target, prefix);
  return valid_path(info->path, false);
}
static int write_record(pfs_t *fs, io_t *output, const pfs_info_t *info,
                        io_t *input, uint32_t input_offset,
                        const uint8_t *memory, uint32_t *body_crc, uint32_t *old_crc) {
  uint8_t h[RH] = {0};
  put32(h, R_MAGIC);
  put32(h + 4, info->size);
  size_t len = strlen(info->path);
  h[8] = (uint8_t)len;
  h[9] = (uint8_t)(len >> 8);
  h[10] = info->type;
  put32(h + 12, ~crc(~0u, h, 12));
  uint32_t sum = ~0u;
  int r = emit(fs, output, h, sizeof(h), &sum, body_crc);
  if (!r)
    r = emit(fs, output, info->path, (uint32_t)len, &sum, body_crc);
  if (!r)
    r = emit(fs, output, info->meta, PFS_META_SIZE, &sum, body_crc);
  if (!r && memory && info->size)
    r = emit(fs, output, memory, info->size, &sum, body_crc);
  /* RENAME checks the immutable source before reporting a destination error.
   * Its old CRC already covers the original header, path and raw metadata.
   * All writes here are to an unpublished shard. */
  for (uint32_t off = 0; !memory && (!r || old_crc) && off < info->size;) {
    uint32_t n = info->size - off;
    if (n > PFS_CACHE_SIZE)
      n = PFS_CACHE_SIZE;
    if (!input)
      return LFS_ERR_CORRUPT;
    int source_error = read_at(fs, input, input_offset + off, fs->copy, n);
    if (source_error)
      return source_error;
    if (old_crc)
      *old_crc = crc(*old_crc, fs->copy, n);
    if (!r)
      r = emit(fs, output, fs->copy, n, &sum, body_crc);
    off += n;
  }
  if (old_crc) {
    int source_error = verify_tail(fs, input, input_offset + info->size, h, *old_crc);
    if (source_error)
      return source_error;
  }
  put32(h, ~sum);
  return r ? r : emit(fs, output, h, 4, NULL, NULL);
}
static void rebuild_index_add(index_t *index, unsigned count, uint32_t offset,
                              const pfs_info_t *info, built_catalog_t *built) {
  if (!built) {
    index_add(index, count, path_hash(info->path), offset);
    return;
  }
  path_summary_t path = summarize_path(info);
  index_add(index, count, path.hash, offset);
  catalog_add(&built->index, path.hash);
  catalog_include(built->parents, &built->subtrees, &path);
}
__attribute__((noinline))
static void install_catalog(pfs_t *fs, unsigned slot, const built_catalog_t *built) {
  fs->catalog[slot % CATALOG_SLOTS] = built->index;
  fs->parent_catalog[slot] = (parent_catalog_t){
      built->index.id, {built->parents[0], built->parents[1]}, built->subtrees, built->shape};
}
/* Keep the two IO caches local to rebuilding, never to planning/publication. */
__attribute__((noinline))
static int rebuild_many(pfs_t *fs, const change_t *c, uint32_t oldid, uint32_t newid,
                   uint32_t count, uint32_t body, bool add,
                   const pfs_small_item_t *items, unsigned item_count,
                   built_catalog_t *built, const uint32_t *oldids, unsigned sources) {
  if (built) {
    memset(built, 0, sizeof(*built));
    built->index.id = newid;
    built->shape = shard_shape(count, body);
  }
  if (count > MAX_RECORDS)
    return LFS_ERR_NOSPC;
  index_t *index = fs->alloc(count * sizeof(*index));
  if (!index)
    return LFS_ERR_NOMEM;
  unsigned indexed = 0;
  uint32_t output_offset = SH;
  io_t output, input;
  memset(&input, 0, sizeof(input));
  int r = open_shard(fs, &output, newid, LFS_O_WRONLY | LFS_O_CREAT | LFS_O_EXCL);
  if (r) {
    fs->release(index);
    return r;
  }
  uint8_t h[SH] = {0};
  put32(h, S_MAGIC);
  put32(h + 4, PFS_FORMAT_VERSION);
  put32(h + 8, newid);
  put32(h + 12, count);
  put32(h + 16, body);
  put32(h + 20, ~crc(~0u, h, 20));
  r = emit(fs, &output, h, sizeof(h), NULL, NULL);
  uint32_t sum = ~0u;
  for (unsigned source = 0; !r && source < sources; ++source) {
    if (oldids) oldid = oldids[source];
    r = open_shard(fs, &input, oldid, LFS_O_RDONLY);
    uint32_t oldcount = 0, oldbody = 0;
    if (!r)
      r = shard_header(fs, &input, oldid, &oldcount, &oldbody);
    uint32_t offset = SH;
    pfs_info_t info;
    location_t loc;
    if (!r && c->stage && c->exists && oldid == c->stage->loc.shard) {
      /* Validate the real index again on the input handle used to rewrite it.
       * This also catches an index damaged since the exclusive OPEN. */
      r = lookup_in_shard(fs, &input, oldid, oldcount, oldbody, path_hash(c->path),
                          c->path, &info, &loc);
      if (!r && loc.offset != c->stage->loc.offset) r = LFS_ERR_CORRUPT;
    }
    for (unsigned j = 0; !r && j < oldcount; j++) {
      uint32_t source_crc;
      bool rename = c->op == RENAME;
      r = read_record_prefix(fs, &input, offset, SH + oldbody, &info, &loc,
                             false, rename ? &source_crc : NULL, NULL);
      if (r)
        break;
      bool changed = matches(c, info.path);
      bool verify_on_write = changed && rename;
      if (verify_on_write) {
        r = read_at(fs, &input, loc.data - PFS_META_SIZE, info.meta, PFS_META_SIZE);
        if (!r) source_crc = crc(source_crc, info.meta, PFS_META_SIZE);
      } else
        r = copy_verified_record(fs, &input, &loc, changed ? NULL : &output, &sum, info.path);
      if (r)
        break;
#ifdef PIXL_SAVE_PHASES
      /* Bulk-create never replaces records. Count a completed old-record copy
       * at its actual write, including empty files and directory records. */
      if (item_count) runtime_diag_group_copied(info.type == PFS_FILE, info.size);
#endif
      bool replaced = c->op == PUT && !strcmp(info.path, c->path), keep;
      r = transform(c, &info, &keep);
      if (!r && keep) {
        rebuild_index_add(index, indexed++, output_offset, &info, built);
        output_offset += record_size(&info);
      }
      if (!r && keep && changed)
        r = write_record(fs, &output, &info, replaced ? &c->stage->io : &input,
                         replaced ? 0 : loc.data, NULL, &sum,
                         verify_on_write ? &source_crc : NULL);
      offset += loc.size;
    }
    /* An output remains unpublished until every immutable source, each old
     * record CRC and the single new index/footer have been checked. Close each
     * source before opening the next; preserve the first failing result. */
    if (source + 1 < sources) r = io_close(fs, &input, r);
  }
  if (!r && add) {
    rebuild_index_add(index, indexed++, output_offset, &c->info, built);
    output_offset += record_size(&c->info);
  }
  if (!r && add)
    r = write_record(fs, &output, &c->info, c->stage ? &c->stage->io : NULL, 0,
                     c->memory, &sum, NULL);
  for (unsigned i = 0; !r && i < item_count; i++) {
    pfs_info_t info = {.type = PFS_FILE, .size = items[i].size};
    strcpy(info.path, items[i].path);
    memset(info.meta, 0xff, sizeof(info.meta));
    rebuild_index_add(index, indexed++, output_offset, &info, built);
    output_offset += record_size(&info);
    r = write_record(fs, &output, &info, NULL, 0, items[i].bytes, &sum, NULL);
  }
  r = io_close(fs, &input, r);
  if (!r && (indexed != count || output_offset != SH + body))
    r = LFS_ERR_CORRUPT;
  for (unsigned j = 0; !r && j < indexed; j++) {
    uint8_t entry[IX];
    put32(entry, index[j].hash);
    put32(entry + 4, index[j].offset);
    put32(entry + 8, ~crc(~0u, entry, 8));
    r = emit(fs, &output, entry, IX, NULL, &sum);
  }
  fs->release(index);
  put32(h, ~sum);
  if (!r)
    r = emit(fs, &output, h, 4, NULL, NULL);
  if (!r)
    r = save_sync(&fs->lfs, &output.f, 0);
  return io_close(fs, &output, r);
}
static int rebuild(pfs_t *fs, const change_t *c, uint32_t oldid, uint32_t newid,
                   uint32_t count, uint32_t body, bool add,
                   const pfs_small_item_t *items, unsigned item_count,
                   built_catalog_t *built) {
  return rebuild_many(fs, c, oldid, newid, count, body, add, items, item_count,
                      built, NULL, oldid ? 1u : 0u);
}
/* Planning needs only record count and body length, not a complete Bloom
 * filter. Reading a cold header avoids scanning every index and preserves the
 * verified parent filters of other live groups in the bounded catalogue. */
static int shard_dimensions(pfs_t *fs, unsigned slot, uint32_t *count,
                            uint32_t *body) {
  const parent_catalog_t *cat = &fs->parent_catalog[slot];
  uint32_t id = fs->current.ids[slot];
  if (cat->id == id) {
    *count = cat->shape & COUNT_MASK;
    *body = cat->shape >> COUNT_BITS;
    return 0;
  }
  io_t io;
  int r = open_shard(fs, &io, id, LFS_O_RDONLY);
  if (r)
    return r;
  r = shard_header(fs, &io, id, count, body);
  return io_close(fs, &io, r);
}
/* Only this bounded plan survives the planning cursor. Rebuild has its own
 * IO caches and record buffer, and returns before publication. These explicit
 * call boundaries prevent -Os from merging all three phases into one frame.
 * No additional heap allocation or persistent workspace is introduced. */
typedef struct {
  uint8_t affected[PFS_MAX_SHARDS]; /* 0 retained, 1 rebuilt, 2 coalesced input */
  uint32_t counts[PFS_MAX_SHARDS], bodies[PFS_MAX_SHARDS];
  uint32_t objects, slots;
  int addslot;
} transaction_plan_t;

/* Shared arithmetic preserves the exact transform/space-error ordering. */
static int plan_record(transaction_plan_t *plan, unsigned slot,
                        const change_t *c, pfs_info_t *info, const location_t *loc) {
  plan->affected[slot] = 1;
  bool keep;
  int r = transform(c, info, &keep);
  if (r)
    return r;
  plan->bodies[slot] -= loc->size;
  if (keep) {
    uint32_t size = record_size(info);
    if (size > DISK - plan->bodies[slot])
      return LFS_ERR_NOSPC;
    plan->bodies[slot] += size;
  } else {
    plan->counts[slot]--;
    plan->objects--;
  }
  return 0;
}
__attribute__((noinline))
static int plan_transaction(pfs_t *fs, const change_t *c,
                            transaction_plan_t *plan) {
  memset(plan, 0, sizeof(*plan));
  int r;
  pfs_info_t info;
  location_t loc;
  plan->objects = fs->current.objects;
  for (unsigned i = 0; i < fs->current.count; i++) {
    r = shard_dimensions(fs, i, &plan->counts[i], &plan->bodies[i]);
    if (r)
      return io_error(fs, r);
  }
  if (c->op == COMPACT) {
    plan->slots = fs->current.count;
    plan->addslot = -1;
    for (unsigned j = 1; j < plan->slots; ++j) {
      unsigned i = j - 1;
      uint32_t count = plan->counts[i] + plan->counts[j];
      uint32_t body = plan->bodies[i] + plan->bodies[j];
      uint32_t bytes = SH + body + IX * count + 4;
      if (count > MAX_RECORDS || bytes > PFS_SHARD_TARGET)
        continue;
      uint32_t left = SH + plan->bodies[i] + IX * plan->counts[i] + 4;
      uint32_t right = bytes - left + SH + 4;
      /* Old lengths give a lower bound (even CTZ block 0 holds at most 4KiB).
       * The output includes a conservative CTZ allowance. Inline files do
       * not contribute a data block. Require at least one block of benefit. */
      uint32_t old_blocks = (left <= fs->lfs.inline_max ? 0 : (left + PFS_BLOCK_SIZE - 1) / PFS_BLOCK_SIZE)
                          + (right <= fs->lfs.inline_max ? 0 : (right + PFS_BLOCK_SIZE - 1) / PFS_BLOCK_SIZE);
      if (blocks_for(bytes) >= old_blocks)
        continue;
      uint32_t records = 0, slack = 0;
      r = validate_shard(fs, i, &records, &slack);
      if (!r) r = validate_shard(fs, j, &records, &slack);
      if (r || records != count) return io_error(fs, r ? r : LFS_ERR_CORRUPT);
      plan->affected[i] = 1;
      plan->affected[j] = 2;
      plan->counts[i] = count;
      plan->bodies[i] = body;
      plan->counts[j] = plan->bodies[j] = 0;
      return 0;
    }
    return PFS_COMPACT_NO_CHANGE;
  }
  if (c->subtree) {
    cursor_t cursor = {0};
    unsigned filter = c->op == RENAME ? SUBTREE_FILTER + (path_hash(c->path) & 31u) : NO_FILTER;
    while ((r = next_record(fs, &fs->current, &cursor, &info, &loc, filter)) > 0) {
      if (!matches(c, info.path))
        continue;
      unsigned slot = cursor.shard;
      r = plan_record(plan, slot, c, &info, &loc);
      if (r)
        break;
    }
    r = cursor_close(fs, &cursor, r < 0 ? r : 0);
    if (r)
      return io_error(fs, r);
  } else if (c->exists) {
    if (c->stage) {
      /* This writer excludes every other mutation until it closes. The old
       * record, including its payload CRC, is still checked during rebuild. */
      loc = c->stage->loc;
      info = c->info;
    } else {
      r = lookup(fs, &fs->current, c->path, &info, &loc);
      if (r)
        return io_error(fs, r);
    }
    unsigned slot = 0;
    while (slot < fs->current.count && fs->current.ids[slot] != loc.shard)
      slot++;
    if (slot == fs->current.count)
      return io_error(fs, LFS_ERR_CORRUPT);
    r = plan_record(plan, slot, c, &info, &loc);
    if (r)
      return r;
  }
  plan->addslot = -1;
  bool append = c->op == PUT && !c->exists;
  if (append) {
    uint32_t size = record_size(&c->info);
    if (size > DISK - SH - 4)
      return LFS_ERR_NOSPC;
    if (fs->current.count &&
        plan->bodies[fs->current.count - 1] + size + SH + 4 +
                (plan->counts[fs->current.count - 1] + 1) * IX <=
            PFS_SHARD_TARGET &&
        plan->counts[fs->current.count - 1] < MAX_RECORDS)
      plan->addslot = (int)fs->current.count - 1;
    else if (fs->current.count < PFS_MAX_SHARDS)
      plan->addslot = (int)fs->current.count;
    else
      return LFS_ERR_NOSPC;
    plan->affected[plan->addslot] = true;
    plan->bodies[plan->addslot] += size;
    plan->counts[plan->addslot]++;
    plan->objects++;
  }
  plan->slots = fs->current.count +
                (append && plan->addslot == (int)fs->current.count);
  return 0;
}

__attribute__((noinline))
static int build_transaction(pfs_t *fs, const change_t *c, manifest_t *m,
                             bool staged, uint32_t *sealed_slack) {
  transaction_plan_t plan;
  int r = plan_transaction(fs, c, &plan);
  if (r)
    return r;
  /* Model/build opt-in only. Merge only adjacent segments that this subtree
   * RENAME must already rewrite. No unrelated segment joins the transaction,
   * and the existing record/index limits remain unchanged. Absorbed sources
   * stay alive through the old manifest until the single publication. */
  if (PIXL_PUBLISH_COALESCE && c->op == RENAME && c->subtree && c->directory_publish) {
    for (unsigned i = 0; i < plan.slots; ++i) {
      if (plan.affected[i] != 1 || !plan.counts[i]) continue;
      for (unsigned j = i + 1; j < plan.slots && plan.affected[j] == 1; ++j) {
        uint32_t count = plan.counts[i] + plan.counts[j];
        uint32_t body = plan.bodies[i] + plan.bodies[j];
        if (!plan.counts[j] || count > MAX_RECORDS ||
            SH + body + count * IX + 4 > PFS_SHARD_TARGET) break;
        plan.counts[i] = count;
        plan.bodies[i] = body;
        plan.counts[j] = plan.bodies[j] = 0;
        plan.affected[j] = 2;
      }
    }
  }
  lfs_ssize_t available = available_blocks(fs);
  /* Keep a sizeable newly written file or new directory branch away from a
   * populated tail. This avoids copying that tail now and on a later update
   * or subtree publication. Retain the usual placement on a tight device. */
  unsigned slots = fs->current.count;
  if (slots && slots < PFS_MAX_SHARDS && plan.addslot == (int)slots - 1 &&
      fs->current.bound && !fs->current.pending &&
      (c->info.type == PFS_DIR || (staged && c->info.size >= 512)) &&
      fs->slack_generation == fs->current.generation && available >= 24 &&
      (unsigned)available - 8 <= (PFS_MAX_SHARDS - slots) * (PFS_SHARD_TARGET / PFS_BLOCK_SIZE)) {
    uint32_t size = record_size(&c->info);
    unsigned tail = slots - 1;
    uint32_t old_body = plan.bodies[tail] - size;
    if (old_body >= 2 * PFS_BLOCK_SIZE &&
        fs->sealed_slack + segment_slack(plan.counts[tail] - 1, old_body) <= 2 * PFS_SHARD_TARGET) {
      plan.bodies[tail] = old_body;
      plan.counts[tail]--;
      plan.affected[tail] = 0;
      plan.bodies[slots] = size;
      plan.counts[slots] = plan.affected[slots] = 1;
      plan.addslot = (int)slots;
      plan.slots++;
    }
  }
  uint32_t needed = 8;
  for (unsigned i = 0; i < plan.slots; i++)
    if (plan.affected[i] && plan.counts[i])
      needed += blocks_for(SH + plan.bodies[i] + plan.counts[i] * IX + 4);
  r = available < 0 ? (int)available : needed > (uint32_t)available ? LFS_ERR_NOSPC : 0;
  if (!r && c->op == COMPACT && needs_collection(fs))
    r = collect(fs);
  if (r == LFS_ERR_NOSPC && staged) {
    r = collect(fs);
    if (!r)
      r = reserve(fs, needed);
  }
  if (r)
    return r;
  *m = fs->current;
  m->count = 0;
  m->objects = plan.objects;
  m->generation++;
  if (staged)
    c->stage->commit_started = true;
  fs->transaction = true;
  fs->gc_state = GC_PENDING;
  uint32_t last_slack = 0;
  *sealed_slack = 0;
  for (unsigned i = 0; !r && i < plan.slots; i++) {
    if (!plan.affected[i] || plan.counts[i]) {
      *sealed_slack += last_slack;
      last_slack = segment_slack(plan.counts[i], plan.bodies[i]);
    }
    if (!plan.affected[i]) {
      m->ids[m->count++] = fs->current.ids[i];
      continue;
    }
    if (!plan.counts[i])
      continue;
    if (m->next_id == UINT32_MAX) {
      r = LFS_ERR_NOSPC;
      break;
    }
    uint32_t id = m->next_id++;
    unsigned sources = i < fs->current.count ? 1u : 0u;
    while (i + sources < plan.slots &&
           plan.affected[i + sources] == 2) ++sources;
    /* Transaction owns these new IDs. Failure drops their provisional filters
     * before another operation can reuse them. Older snapshots key by ID. */
    built_catalog_t built;
    r = rebuild_many(fs, c, 0, id, plan.counts[i], plan.bodies[i],
                     (int)i == plan.addslot, NULL, 0, &built,
                     sources ? fs->current.ids + i : NULL, sources);
    if (!r) {
      install_catalog(fs, m->count, &built);
      m->ids[m->count++] = id;
    }
  }
  return r;
}

/* With a clean pre-transaction root, these are the only possible obsolete
 * files. Keep any old reader's snapshot until its final reference is gone. */
static void retire_known(pfs_t *fs, const uint32_t *old, unsigned n, int err) {
  bool pinned = false;
  for (unsigned i = 0; !err && i < n; i++) {
    if (manifest_has(&fs->current, old[i])) continue;
    if (referenced(fs, old[i], NULL)) {
      pinned = true;
    } else {
      char path[16];
      shard_name(old[i], path);
      err = lfs_remove(&fs->lfs, path);
    }
  }
  if (!err) fs->gc_state = pinned ? GC_PINNED : GC_CLEAN;
  (void)collected(fs, io_error(fs, err));
}
static int transact(pfs_t *fs, const change_t *c) {
  int r = ready(fs, true);
  if (r)
    return r;
  if (fs->current.pending && !fs->current.bound)
    return LFS_ERR_INVAL;
  if (fs->writer && fs->writer != c->stage)
    return BUSY;
  if (fs->current.generation == UINT32_MAX)
    return LFS_ERR_NOSPC;
  /* A stage writer already collected before it acquired the exclusive
   * writer slot. No other mutation can create garbage until publication.
   * Readers may have released old snapshots in the meantime; collect those
   * only if the reserved transaction space actually needs them. A retry after
   * an earlier commit attempt must also collect its unpublished outputs. */
  bool staged = fs->writer && fs->writer == c->stage;
  if (c->op != COMPACT && needs_collection(fs) && (!staged || c->stage->commit_started)) {
    r = collect(fs);
    if (r)
      return r;
  }
  manifest_t m;
  uint32_t sealed_slack;
  bool clean_publish = c->directory_publish && fs->gc_state == GC_CLEAN;
  r = build_transaction(fs, c, &m, staged, &sealed_slack);
  /* The builder sets transaction only after successful planning/reservation,
   * at exactly the old boundary before the first unpublished shard is made.
   * Early refusal therefore retains its old no-maintenance error path. */
  if (!fs->transaction)
    return r;
#ifdef PIXL_SAVE_PHASES
  if (c->stage) runtime_diag_save_mark(2);
#endif
  if (!r)
    r = publish_slack(fs, &m, sealed_slack, true, clean_publish);
#ifdef PIXL_SAVE_PHASES
  if (c->stage) runtime_diag_save_mark(3);
#endif
  fs->transaction = false;
  r = io_error(fs, r);
  if (r) clear_catalogs(fs);
  /* A staged writer owns its scratch file until close/abort. */
  if (!clean_publish || r) maintain(fs);
  return r;
}
static int create_leaf(pfs_t *fs, const char *path, const uint8_t *memory, size_t size) {
  int r = ready(fs, true);
  if (!r)
    r = valid_path(path, false);
  if (r)
    return r;
  if (memory && fs->current.pending && !fs->current.bound)
    return LFS_ERR_INVAL;
  if (fs->writer || (memory && fs->handle_count >= PFS_MAX_HANDLES))
    return BUSY;
  pfs_info_t info;
  location_t loc;
  r = lookup(fs, &fs->current, path, &info, &loc);
  if (r != LFS_ERR_NOENT)
    return r ? r : LFS_ERR_EXIST;
  r = parent_exists(fs, path);
  if (r)
    return r;
  change_t c = {0};
  c.op = PUT;
  c.path = path;
  c.info.type = memory ? PFS_FILE : PFS_DIR;
  c.info.size = size;
  c.memory = memory;
  memset(c.info.meta, 0xff, PFS_META_SIZE);
  memcpy(c.info.path, path, strlen(path) + 1);
  return transact(fs, &c);
}
int pfs_mkdir(pfs_t *fs, const char *path) {
  return create_leaf(fs,path,NULL,0);
}
int pfs_create_small(pfs_t *fs, const char *path, const uint8_t *data, size_t size) {
  if (!data || size > 572u)
    return LFS_ERR_INVAL;
  return create_leaf(fs,path,data,size);
}
int pfs_setattr(pfs_t *fs, const char *path,
                const uint8_t meta[PFS_META_SIZE]) {
  if (!meta)
    return LFS_ERR_INVAL;
  int r = ready(fs, true);
  if (r)
    return r;
  if (fs->writer)
    return BUSY;
  if (fs->current.pending && !fs->current.bound)
    return LFS_ERR_INVAL;
  change_t c = {0};
  r = pfs_stat(fs, path, &c.info);
  if (r)
    return r;
  if (!strcmp(path, "/"))
    return LFS_ERR_INVAL;
  if (!memcmp(c.info.meta, meta, PFS_META_SIZE))
    return 0;
  c.op = ATTR;
  c.path = path;
  c.exists = true;
  memcpy(c.info.meta, meta, PFS_META_SIZE);
  return transact(fs, &c);
}
static int rename_entry(pfs_t *fs, const char *path, const char *target, bool directory_publish) {
  int r = ready(fs, true);
  if (!r)
    r = valid_path(path, false);
  if (!r)
    r = valid_path(target, false);
  if (r)
    return r;
  if (fs->writer)
    return BUSY;
  pfs_info_t info;
  location_t loc;
  r = lookup(fs, &fs->current, path, &info, &loc);
  if (r)
    return r;
  bool dir = info.type == PFS_DIR;
  if (directory_publish && !dir)
    return LFS_ERR_NOTDIR;
  if (!strcmp(path, target))
    return 0;
  if (dir && descendant(target, path))
    return LFS_ERR_INVAL;
  r = lookup(fs, &fs->current, target, &info, &loc);
  if (r != LFS_ERR_NOENT)
    return r ? r : LFS_ERR_EXIST;
  r = parent_exists(fs, target);
  if (r)
    return r;
  change_t c = {0};
  c.op = RENAME;
  c.path = path;
  c.target = target;
  c.subtree = dir;
  c.directory_publish = directory_publish;
  c.exists = true;
  return transact(fs, &c);
}
int pfs_compact_once(pfs_t *fs) {
  int r = ready(fs, true);
  if (r) return r;
  if (!pfs_idle(fs) || fs->current.pending) return BUSY;
  /* Empty paths cannot match a live record. Copy every selected record verbatim. */
  const change_t change = {.op = COMPACT, .path = ""};
  return transact(fs, &change);
}
int pfs_rename(pfs_t *fs, const char *path, const char *target) {
  return rename_entry(fs, path, target, false);
}
int pfs_publish_directory(pfs_t *fs, const char *stage, const char *target) {
  return rename_entry(fs, stage, target, true);
}
int pfs_remove(pfs_t *fs, const char *path, bool recursive) {
  int r = ready(fs, true);
  if (!r)
    r = valid_path(path, false);
  if (r)
    return r;
  if (fs->writer)
    return BUSY;
  pfs_info_t info;
  location_t loc;
  r = lookup(fs, &fs->current, path, &info, &loc);
  if (r)
    return r;
  bool dir = info.type == PFS_DIR;
  if (dir && !recursive) {
    cursor_t cursor = {0};
    while ((r = next_record(fs, &fs->current, &cursor, &info, &loc, NO_FILTER)) > 0)
      if (descendant(info.path, path)) {
        r = LFS_ERR_NOTEMPTY;
        break;
      }
    r = cursor_close(fs, &cursor, r < 0 ? r : 0);
    if (r)
      return r;
  }
  change_t c = {0};
  c.op = REMOVE;
  c.path = path;
  c.subtree = dir;
  c.exists = true;
  return transact(fs, &c);
}

static void attach(pfs_t *fs, handle_t *h, unsigned kind) {
  h->fs = fs;
  h->kind = (uint8_t)kind;
  h->next = fs->handles;
  fs->handles = h;
  fs->handle_count++;
}
static void detach(handle_t *h, bool cleanup) {
  pfs_t *fs = h->fs;
  bool released = releases_obsolete(fs, h);
  cleanup = cleanup && ((h->kind == 1 && ((pfs_file_t *)h)->writing) || released);
  handle_t **p = &fs->handles;
  while (*p && *p != h)
    p = &(*p)->next;
  if (*p) {
    *p = h->next;
    fs->handle_count--;
  }
  fs->release(h);
  /* A failed close still released the RAM owner. Defer I/O as before, but do
   * not let the old pinned-only hint suppress the next mutation's cleanup. */
  if (released)
    fs->gc_state = GC_PENDING;
  if (cleanup)
    maintain(fs);
}
int pfs_open(pfs_t *fs, const char *path, int flags, pfs_file_t **output) {
  if (!output)
    return LFS_ERR_INVAL;
  *output = NULL;
  bool writing = (flags & 3) != LFS_O_RDONLY;
  int r = ready(fs, writing);
  if (!r)
    r = valid_path(path, false);
  if (r)
    return r;
  if ((flags & 3) == 0 ||
      (flags & ~(LFS_O_RDONLY | LFS_O_WRONLY | LFS_O_CREAT | LFS_O_EXCL |
                 LFS_O_TRUNC | LFS_O_APPEND)) ||
      (!writing &&
       (flags & (LFS_O_CREAT | LFS_O_EXCL | LFS_O_TRUNC | LFS_O_APPEND))))
    return LFS_ERR_INVAL;
  if (writing && fs->current.pending && !fs->current.bound)
    return LFS_ERR_INVAL;
  if (fs->handle_count >= PFS_MAX_HANDLES || (writing && fs->writer))
    return BUSY;
  pfs_info_t info;
  location_t loc;
  r = lookup(fs, &fs->current, path, &info, &loc);
  bool exists = !r;
  if (r && r != LFS_ERR_NOENT)
    return r;
  if (!exists && !(flags & LFS_O_CREAT))
    return LFS_ERR_NOENT;
  if (exists && info.type != PFS_FILE)
    return LFS_ERR_ISDIR;
  if (exists && (flags & LFS_O_CREAT) && (flags & LFS_O_EXCL))
    return LFS_ERR_EXIST;
  if (!exists) {
    r = parent_exists(fs, path);
    if (r)
      return r;
    memset(&info, 0, sizeof(info));
    memset(info.meta, 0xff, PFS_META_SIZE);
    info.type = PFS_FILE;
    memcpy(info.path, path, strlen(path) + 1);
    memset(&loc, 0, sizeof(loc));
  }
  pfs_file_t *file = fs->alloc(sizeof(*file));
  if (!file)
    return LFS_ERR_NOMEM;
  memset(file, 0, sizeof(*file));
  file->info = info;
  file->loc = loc;
  file->flags = flags;
  file->writing = writing;
  if (writing) {
    r = needs_collection(fs) ? collect(fs) : 0;
    if (!r)
      r = reserve(fs, 8 + blocks_for(flags & LFS_O_TRUNC ? 0 : info.size));
    if (!r) {
      file->clean_stage = fs->gc_state == GC_CLEAN;
      fs->gc_state = GC_PENDING;
      r = io_open(fs, &file->io, STAGE, LFS_O_RDWR | LFS_O_CREAT | LFS_O_EXCL);
    }
    if (!r && exists && !(flags & LFS_O_TRUNC)) {
      io_t old;
      r = open_shard(fs, &old, loc.shard, LFS_O_RDONLY);
      if (!r)
        r = copy_verified_record(fs, &old, &loc, &file->io, NULL, NULL);
      r = io_close(fs, &old, r);
    }
    if (!r) {
      lfs_soff_t pos =
          lfs_file_seek(&fs->lfs, &file->io.f, 0,
                        (flags & LFS_O_APPEND) ? LFS_SEEK_END : LFS_SEEK_SET);
      if (pos < 0)
        r = (int)pos;
    }
  } else {
    r = open_shard(fs, &file->io, loc.shard, LFS_O_RDONLY);
    if (!r)
      r = copy_verified_record(fs, &file->io, &loc, NULL, NULL, NULL);
  }
  if (r) {
    io_close(fs, &file->io, r);
    fs->release(file);
    if (writing) {
      r = io_error(fs, r);
      maintain(fs);
    }
    return r;
  }
  attach(fs, &file->h, 1);
  if (writing)
    fs->writer = file;
  *output = file;
  return 0;
}
uint32_t pfs_generation(const pfs_t *fs) {
  return fs && fs->mounted && !fs->poisoned ? fs->current.generation : 0;
}
int pfs_file_set_meta(pfs_file_t *file, const uint8_t meta[PFS_META_SIZE]) {
  if (!file || !file->writing || !meta || file->commit_started)
    return LFS_ERR_BADF;
  if (file->h.fs->read_only) return PFS_ERR_READ_ONLY;
  if (file->h.fs->poisoned)
    return LFS_ERR_IO;
  memcpy(file->info.meta, meta, PFS_META_SIZE);
  return 0;
}
lfs_ssize_t pfs_read(pfs_file_t *file, void *buffer, lfs_size_t size) {
  if (!file || (size && !buffer) || !(file->flags & LFS_O_RDONLY))
    return LFS_ERR_BADF;
  pfs_t *fs = file->h.fs;
  if (file->writing)
    return lfs_file_read(&fs->lfs, &file->io.f, buffer, size);
  if (size > file->info.size - file->pos)
    size = file->info.size - file->pos;
  if (!size)
    return 0;
  int r = read_at(fs, &file->io, file->loc.data + file->pos, buffer, size);
  if (r)
    return r;
  file->pos += size;
  return (lfs_ssize_t)size;
}
lfs_ssize_t pfs_write(pfs_file_t *file, const void *buffer, lfs_size_t size) {
  if (!file || !file->writing || (size && !buffer))
    return LFS_ERR_BADF;
  pfs_t *fs = file->h.fs;
  if (fs->read_only) return PFS_ERR_READ_ONLY;
  if (fs->poisoned)
    return LFS_ERR_IO;
  if (file->flags & LFS_O_APPEND) {
    lfs_soff_t end = lfs_file_seek(&fs->lfs, &file->io.f, 0, LFS_SEEK_END);
    if (end < 0)
      return io_error(fs, (int)end);
  }
  lfs_soff_t pos = lfs_file_tell(&fs->lfs, &file->io.f);
  if (pos < 0)
    return (int)pos;
  if (size > DISK || (uint32_t)pos > DISK - size)
    return LFS_ERR_FBIG;
  lfs_ssize_t r = lfs_file_write(&fs->lfs, &file->io.f, buffer, size);
  return r < 0 ? io_error(fs, (int)r) : r;
}
lfs_soff_t pfs_seek(pfs_file_t *file, lfs_soff_t offset, int whence) {
  if (!file)
    return LFS_ERR_BADF;
  if (file->writing)
    return lfs_file_seek(&file->h.fs->lfs, &file->io.f, offset, whence);
  if (whence != LFS_SEEK_SET && whence != LFS_SEEK_CUR &&
      whence != LFS_SEEK_END)
    return LFS_ERR_INVAL;
  int64_t base = whence == LFS_SEEK_SET   ? 0
                 : whence == LFS_SEEK_CUR ? file->pos
                                          : file->info.size;
  int64_t pos = base + offset;
  if (base < 0 || pos < 0 || pos > file->info.size)
    return LFS_ERR_INVAL;
  file->pos = (uint32_t)pos;
  return (lfs_soff_t)pos;
}
int pfs_abort(pfs_file_t *file) {
  if (!file)
    return 0;
  pfs_t *fs = file->h.fs;
  int r = io_close(fs, &file->io, LFS_ERR_IO);
  (void)r;
  if (fs->writer == file)
    fs->writer = NULL;
  detach(&file->h, true);
  return 0;
}
int pfs_close(pfs_file_t *file) {
  if (!file)
    return LFS_ERR_BADF;
  pfs_t *fs = file->h.fs;
  if (!file->writing) {
    int r = io_close(fs, &file->io, 0);
    detach(&file->h, !r);
    return r;
  }
  if (fs->read_only) return PFS_ERR_READ_ONLY;
  if (fs->poisoned)
    return LFS_ERR_IO;
#ifdef PIXL_SAVE_PHASES
  runtime_diag_save_mark(0);
#endif
  int r = lfs_file_sync(&fs->lfs, &file->io.f);
#ifdef PIXL_SAVE_PHASES
  runtime_diag_save_mark(1);
#endif
  if (r)
    return io_error(fs, r);
  lfs_soff_t size = lfs_file_size(&fs->lfs, &file->io.f);
  if (size < 0)
    return io_error(fs, (int)size);
  change_t c = {0};
  c.op = PUT;
  c.path = file->info.path;
  c.info = file->info;
  c.info.size = (uint32_t)size;
  c.stage = file;
  c.exists = file->loc.shard != 0;
  /* A first commit on a previously clean volume can retire just one shard:
   * the old file's shard, or the previous tail when appending a new file.
   * The writer excludes all other mutations from open through publication. */
  bool known_cleanup = file->clean_stage && !file->commit_started;
  uint32_t old_id = file->loc.shard;
  if (!old_id && fs->current.count)
    old_id = fs->current.ids[fs->current.count - 1];
  r = transact(fs, &c);
  if (r)
    return r;
  /* Publication is durable: maintenance must never request a commit retry. */
  r = io_close(fs, &file->io, 0);
  if (r)
    fs->poisoned = true;
  fs->writer = NULL;
  if (known_cleanup && !fs->poisoned) {
    /* Both paths are regular files opened by this exclusive writer. Remove
     * in the same order as root iteration. Leave PENDING on failure; a
     * published result stays successful and normal GC can retry. */
    r = lfs_remove(&fs->lfs, STAGE);
    retire_known(fs, &old_id, old_id != 0, r);
  }
  detach(&file->h, !known_cleanup);
#ifdef PIXL_SAVE_PHASES
  runtime_diag_save_finish(1, (uint32_t)size);
#endif
  return 0;
}
/* The existing PUT transaction publishes content and raw128 together. */
lfs_ssize_t pfs_replace(pfs_t *fs, const char *path, const void *data,
                        lfs_size_t size, const uint8_t meta[PFS_META_SIZE]) {
  if ((size && !data) || size > DISK)
    return LFS_ERR_INVAL;
  pfs_file_t *file = NULL;
  int r = pfs_open(fs, path, LFS_O_WRONLY | LFS_O_CREAT | LFS_O_TRUNC, &file);
  if (r)
    return r;
  if (meta)
    memcpy(file->info.meta, meta, PFS_META_SIZE);
  else if (!file->loc.shard)
    memset(file->info.meta, 0, PFS_META_SIZE);
  lfs_ssize_t written = pfs_write(file, data, size);
  r = written < 0 ? (int)written : (lfs_size_t)written != size ? LFS_ERR_IO : 0;
  if (!r)
    r = pfs_close(file);
  if (r)
    pfs_abort(file);
  return r ? r : (lfs_ssize_t)size;
}
int pfs_opendir(pfs_t *fs, const char *path, pfs_dir_t **output) {
  if (!output)
    return LFS_ERR_INVAL;
  *output = NULL;
  pfs_info_t info;
  int r = pfs_stat(fs, path, &info);
  if (r)
    return r;
  if (info.type != PFS_DIR)
    return LFS_ERR_NOTDIR;
  if (fs->handle_count >= PFS_MAX_HANDLES)
    return BUSY;
  pfs_dir_t *dir = fs->alloc(sizeof(*dir));
  if (!dir)
    return LFS_ERR_NOMEM;
  memset(dir, 0, sizeof(*dir));
  dir->snapshot = fs->current;
  memcpy(dir->path, path, strlen(path) + 1);
  attach(fs, &dir->h, 2);
  *output = dir;
  return 0;
}
int pfs_readdir(pfs_dir_t *dir, pfs_info_t *info) {
  if (!dir || !info)
    return LFS_ERR_BADF;
  location_t loc;
  int r;
  size_t n = strlen(dir->path);
  const unsigned parent_bit = path_hash(dir->path) & 63u;
  while ((r = next_record(dir->h.fs, &dir->snapshot, &dir->cursor, info,
                          &loc, parent_bit)) > 0) {
    const char *name;
    if (n == 1)
      name = info->path + 1;
    else if (descendant(info->path, dir->path))
      name = info->path + n + 1;
    else
      continue;
    if (*name && !strchr(name, '/')) {
      r = read_at(dir->h.fs, &dir->cursor.io, loc.data - PFS_META_SIZE,
                  info->meta, PFS_META_SIZE);
      return r ? cursor_close(dir->h.fs, &dir->cursor, r) : 1;
    }
  }
  return r;
}
int pfs_closedir(pfs_dir_t *dir) {
  if (!dir)
    return LFS_ERR_BADF;
  int r = cursor_close(dir->h.fs, &dir->cursor, 0);
  detach(&dir->h, !r);
  return r;
}

/* Prototype for already authorized siblings in a private upload leaf. No replacement
 * permitted. Caller owns the received bytes until this foreground call returns. */
typedef struct {
    uint32_t old_id, count, body, first, added;
} bulk_shard_t;

/* The extended entry point cannot create outside private upload directories,
 * even when a caller bypasses the wire parser. The final filename cannot
 * serve as the stage component. valid_path has already bounded the string. */
static bool staged_parent(const char *path) {
    for (const char *p = path + 1, *end; (end = strchr(p, '/')); p = end + 1) {
        size_t n = (size_t)(end - p);
        if (n >= 10 && n <= 14 && p[0] == '~' && p[1] == 'u' &&
            strspn(p + 2, "0123456789abcdef") == n - 2) return true;
    }
    return false;
}

static int bulk_validate(pfs_t *fs, const pfs_small_item_t *items, unsigned count, bool large) {
    if (!items || !count || count > PFS_BULK_LIMIT) return LFS_ERR_INVAL;
    size_t body = 2 + 32; /* header + SHA-256, add the shared parent only once */
    const char *parent = NULL;
    size_t parent_length = 0;
    pfs_info_t info;
    location_t loc;
    unsigned i;
    int invalid;
    for (i = 0; i < count; i++) {
        const pfs_small_item_t *item = &items[i];
        invalid = item->path ? valid_path(item->path, false) : LFS_ERR_INVAL;
        if (invalid) goto invalid_item;
        invalid = LFS_ERR_INVAL;
        if (!item->path || !item->bytes || item->size > (large ? PFS_STAGE_FILE_MAX : 572u)) goto invalid_item;
        if (large) {
            if (!i && !staged_parent(item->path)) goto invalid_item;
            if (!i) body += (size_t)(strrchr(item->path, '/') - item->path);
            body += 3 + strlen(strrchr(item->path, '/') + 1) + item->size;
            if (body > PFS_STAGE_BODY_MAX) goto invalid_item;
        }
        size_t length = (size_t)(strrchr(item->path, '/') - item->path);
        if (!i) {
            parent = item->path;
            parent_length = length;
            int r = parent_exists(fs, item->path);
            if (r) return r;
        } else if (parent_length != length || memcmp(parent, item->path, length)) {
            goto invalid_item;
        }
        for (unsigned j = 0; j < i; j++)
            if (!strcmp(items[j].path, item->path)) {
                invalid = LFS_ERR_EXIST;
                goto invalid_item;
            }
    }
    int r = lookup_paths(fs, &fs->current, items, count, &info, &loc);
    if (r == LFS_ERR_NOENT) return 0;
    /* Shard-major search can see a later sibling fail before an earlier one.
     * Replay only the failure path in original item order. Never accept a
     * group that already failed, even if a transient read now succeeds. */
    invalid = r ? io_error(fs, r) : LFS_ERR_EXIST;

invalid_item:
    /* Replay the valid prefix in caller order. i equals count after a
     * completed validation. Preserve any original failure on a clean replay. */
    for (unsigned j = 0; j < i; j++) {
        int prior = lookup(fs, &fs->current, items[j].path, &info, &loc);
        if (prior != LFS_ERR_NOENT) return prior ? prior : LFS_ERR_EXIST;
    }
    return invalid;
}

static int create_siblings(pfs_t *fs, uint32_t expected, const pfs_small_item_t *items, unsigned count, bool large) {
    int r = ready(fs, true);
    if (r) return r;
    if (!pfs_idle(fs) || fs->current.pending || expected == 0 ||
        fs->current.generation != expected) return BUSY;
    r = bulk_validate(fs, items, count, large);
    if (r) return io_error(fs, r);
    if (fs->current.generation == UINT32_MAX) return LFS_ERR_NOSPC;
    if (needs_collection(fs) && (r = collect(fs))) return r;
    /* Even with a separate full path per record, every valid group alone
     * fits a shard. Keep the two-output transaction and all reserve checks. */
    _Static_assert(SH + PFS_STAGE_BODY_MAX + PFS_BULK_LIMIT *
        (RH + PFS_PATH_MAX + PFS_META_SIZE + 4 + IX) + 4 <= PFS_SHARD_TARGET,
        "a stage group must fit an empty shard");
    bulk_shard_t shards[2] = {{0}};
    uint32_t old_slots = fs->current.count;
    if (old_slots) {
        r = shard_dimensions(fs, old_slots - 1, &shards[0].count, &shards[0].body);
        if (r) return io_error(fs, r);
        shards[0].old_id = fs->current.ids[old_slots - 1];
    }
    const bool slack_known = fs->slack_generation == fs->current.generation;
    uint32_t sealed_slack = fs->sealed_slack;
    const uint32_t old_tail_slack = segment_slack(shards[0].count, shards[0].body);
    const uint32_t old_body = shards[0].body;
    unsigned slot = 0;
    for (unsigned i = 0; i < count; i++) {
        uint32_t size = RH + (uint32_t)strlen(items[i].path) + PFS_META_SIZE + items[i].size + 4;
        bulk_shard_t *s = &shards[slot];
        if (s->count == MAX_RECORDS || SH + s->body + size + (s->count + 1) * IX + 4 > PFS_SHARD_TARGET) {
            if (slot || !old_slots || old_slots == PFS_MAX_SHARDS) return LFS_ERR_NOSPC;
            s = &shards[++slot];
            s->first = i;
        }
        s->count++;
        s->body += size;
        s->added++;
    }
    unsigned first = shards[0].added ? 0 : 1;
    uint32_t outputs = slot - first + 1, needed = 8;
    if (UINT32_MAX - fs->current.next_id < outputs) return LFS_ERR_NOSPC;
    lfs_ssize_t available = available_blocks(fs);
    if (available < 0) return (int)available;
    /* The remaining free physical blocks must stay addressable even if this
     * group consumes a new slot. Seal at most half a flash block early. */
    const unsigned blocks_per_shard = PFS_SHARD_TARGET / PFS_BLOCK_SIZE;
    bool keep_tail = false;
#ifdef PIXL_SAVE_PHASES
    bool early = false;
#endif
    if (shards[0].added && count >= 4 && old_body >= PFS_BLOCK_SIZE &&
        old_slots + 2 <= PFS_MAX_SHARDS && (unsigned)available >= 2 * blocks_per_shard + 8) {
        const unsigned room = (PFS_MAX_SHARDS - old_slots) * blocks_per_shard;
        keep_tail = slack_known && old_body >= 2 * PFS_BLOCK_SIZE &&
            old_tail_slack % PFS_BLOCK_SIZE <= PFS_BLOCK_SIZE / 2 &&
            (unsigned)available <= room - blocks_per_shard;
#ifdef PIXL_SAVE_PHASES
        early = runtime_diag_group_strategy() &&
            (!PIXL_SLACK_BUDGET || (slack_known && sealed_slack + old_tail_slack <= 2 * PFS_SHARD_TARGET)) &&
            (unsigned)available - 8 <= room;
        keep_tail |= early;
#endif
    }
    if (keep_tail) {
        uint32_t new_body = shards[0].body - old_body + shards[1].body;
        if (count > MAX_RECORDS || SH + new_body + count * IX + 4 > PFS_SHARD_TARGET)
            return LFS_ERR_NOSPC;
        shards[1] = (bulk_shard_t){.count=count, .body=new_body, .added=count};
        first = slot = 1;
    }
    for (unsigned i = first; i <= slot; i++) {
        const bulk_shard_t *s = &shards[i];
        needed += blocks_for(SH + s->body + s->count * IX + 4);
    }
    if (needed > (uint32_t)available) return LFS_ERR_NOSPC;
    /* Bulk create can replace only the previous tail. All other shard IDs
     * are still in the new manifest; prior orphans require the full scan. */
    const bool known_cleanup = fs->gc_state == GC_CLEAN;
    manifest_t m = fs->current;
    m.generation++;
    m.objects += count;
    fs->transaction = true;
    fs->gc_state = GC_PENDING;
    const change_t no_replacement = {.op = PUT, .path = ""};
    /* Only publish filters for a successfully committed immutable shard.
     * A failed transaction can reuse its IDs; never install speculative data. */
    built_catalog_t built[2];
#ifdef PIXL_SAVE_PHASES
    runtime_diag_save_mark(4);
#endif
    for (unsigned i = first; !r && i <= slot; i++) {
        const bulk_shard_t *s = &shards[i];
        const uint32_t id = m.next_id++;
        r = rebuild(fs, &no_replacement, s->old_id, id, s->count, s->body, false,
                    items + s->first, s->added, &built[i]);
        if (!r) {
            if (s->old_id) m.ids[old_slots - 1] = id;
            else m.ids[m.count++] = id;
        }
    }
#ifdef PIXL_SAVE_PHASES
    runtime_diag_save_mark(2);
#endif
    if (!r && slack_known && old_slots && m.count > old_slots)
        sealed_slack += first == 0 ? segment_slack(shards[0].count, shards[0].body) : old_tail_slack;
    if (!r) r = publish_slack(fs, &m, sealed_slack, slack_known, false);
#ifdef PIXL_SAVE_PHASES
    runtime_diag_save_mark(3);
#endif
    if (!r) {
#ifdef PIXL_SAVE_PHASES
        runtime_diag_group_plan(old_slots, m.count, early);
#endif
        if (known_cleanup) retire_known(fs, &shards[0].old_id, old_slots != 0, 0);
        for (unsigned i = first; i <= slot; ++i) {
            const unsigned published_slot = m.count - 1 - (slot - i);
            install_catalog(fs, published_slot, &built[i]);
        }
    }
    fs->transaction = false;
    r = io_error(fs, r);
    maintain(fs);
    return r;
}

int pfs_create_small_group(pfs_t *fs, uint32_t expected, const pfs_small_item_t *items, unsigned count) {
    return create_siblings(fs, expected, items, count, false);
}

int pfs_create_stage_group(pfs_t *fs, uint32_t expected, const pfs_small_item_t *items, unsigned count) {
    return create_siblings(fs, expected, items, count, true);
}
