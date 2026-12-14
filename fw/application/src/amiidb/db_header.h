#ifndef AMIIDB_DATA_H
#define AMIIDB_DATA_H

#include <stdint.h>
#include <stddef.h>
#include <stdbool.h>
#include "db_note_index.h"

typedef struct {
    uint32_t head;
    uint32_t tail;
    uint16_t name_en_offset;
    uint16_t name_cn_offset;

} db_amiibo_t;

_Static_assert(sizeof(db_amiibo_t) == 12, "unexpected ROM figure padding");

struct _db_link_t;

typedef struct _db_game_t {
    uint8_t game_id;
    uint8_t parent_game_id;
    uint16_t name_en_offset;
    uint16_t name_cn_offset;
    
    uint8_t order;
    uint16_t link_cnt;
} db_game_t;

/* Name offsets address immutable ROM pools. Empty strings use offset zero.
 * These are internal catalog records, not persisted tag or slot layouts. */
_Static_assert(sizeof(db_game_t) == 10, "unexpected ROM game padding");
extern const char db_amiibo_name_pool[];
extern const char db_game_name_pool[];

#ifdef PIXL_CATALOG_COMPRESSED
#ifdef PIXL_CATALOG_SIDECAR
#include "db_sidecar_layout.h"
#include "db_sidecar.h"
#else
#include "db_compressed_layout.h"
#endif
const char *db_catalog_decode(const char *pool, size_t pool_size, uint16_t offset,
                              char *out, size_t capacity);
/* Each immediate access has its own block-lifetime scratch, including both
 * arguments of strcmp. A pointer that crosses a block/loop uses an explicit
 * caller buffer instead. Never return a compound-literal buffer to a caller. */
#define db_amiibo_name_en(item) db_catalog_decode(db_amiibo_name_pool, DB_AMIIBO_NAME_POOL_SIZE, (item)->name_en_offset, (char[DB_CATALOG_NAME_CAPACITY]){0}, DB_CATALOG_NAME_CAPACITY)
#define db_game_name_en(item) db_catalog_decode(db_game_name_pool, DB_GAME_NAME_POOL_SIZE, (item)->name_en_offset, (char[DB_CATALOG_NAME_CAPACITY]){0}, DB_CATALOG_NAME_CAPACITY)
#ifdef PIXL_CATALOG_SIDECAR
const char *db_game_local_name(const db_game_t *game, bool chinese, char *out, size_t capacity);
#define db_amiibo_name_cn(item) db_sidecar_alias(NULL, (item)->name_cn_offset, (char[DB_CATALOG_NAME_CAPACITY]){0}, DB_CATALOG_NAME_CAPACITY)
#define db_game_name_cn(item) db_game_local_name((item), true, (char[DB_CATALOG_NAME_CAPACITY]){0}, DB_CATALOG_NAME_CAPACITY)
#else
#define db_amiibo_name_cn(item) db_catalog_decode(db_amiibo_name_pool, DB_AMIIBO_NAME_POOL_SIZE, (item)->name_cn_offset, (char[DB_CATALOG_NAME_CAPACITY]){0}, DB_CATALOG_NAME_CAPACITY)
#define db_game_name_cn(item) db_catalog_decode(db_game_name_pool, DB_GAME_NAME_POOL_SIZE, (item)->name_cn_offset, (char[DB_CATALOG_NAME_CAPACITY]){0}, DB_CATALOG_NAME_CAPACITY)
#endif
#else
static inline const char *db_amiibo_name_en(const db_amiibo_t *item) {
    return db_amiibo_name_pool + item->name_en_offset;
}
static inline const char *db_amiibo_name_cn(const db_amiibo_t *item) {
    return db_amiibo_name_pool + item->name_cn_offset;
}
static inline const char *db_game_name_en(const db_game_t *item) {
    return db_game_name_pool + item->name_en_offset;
}
static inline const char *db_game_name_cn(const db_game_t *item) {
    return db_game_name_pool + item->name_cn_offset;
}

#endif

/* Only the LCD's explicit EN-only note profile removes unused pointer columns.
 * Raw/OLED and multilingual catalogs keep the complete original translations.
 * These immutable ROM records are never serialized to files or NFC memory. */
#ifdef BOARD_LCD
#include "i18n/language_list.h"
#endif
#ifdef PIXL_CATALOG_EN_ONLY_NOTES
#if !defined(BOARD_LCD) || !defined(PIXL_CATALOG_PACKED_LINKS) || defined(LANGUAGE_HAS_ZH_HANS) || defined(LANGUAGE_HAS_IT_IT)
#error "EN-only notes require LCD compact links and no CN/IT note locale"
#endif
typedef struct { const char *en; } db_notes_t;
#define DB_NOTE_ROW(en, cn, it) {en}
static inline const char *db_note_cn(const db_notes_t *note) { (void)note; return ""; }
static inline const char *db_note_it(const db_notes_t *note) { (void)note; return ""; }
#else
typedef struct {
    const char *en;
    const char *cn;
    const char *it;
} db_notes_t;
#define DB_NOTE_ROW(en, cn, it) {en, cn, it}
static inline const char *db_note_cn(const db_notes_t *note) { return note->cn; }
static inline const char *db_note_it(const db_notes_t *note) { return note->it; }
#endif
static inline const char *db_note_en(const db_notes_t *note) { return note->en; }

/* German hints are translated from English at the point of display. */
#if defined(BOARD_LCD) && !defined(LANGUAGE_HAS_ZH_HANS)
#define DB_NOTE_CN(text) ""
#else
#define DB_NOTE_CN(text) text
#endif
#if defined(BOARD_LCD) && !defined(LANGUAGE_HAS_IT_IT)
#define DB_NOTE_IT(text) ""
#else
#define DB_NOTE_IT(text) text
#endif

/* Internal ROM links are never persisted in tags, favorites or slot files.
 * The LCD profile uses explicit bytes, not packed C bitfields or unaligned
 * integer loads. Raw/OLED catalogs retain their full-width original layout. */
#ifdef PIXL_CATALOG_PACKED_LINKS
typedef struct _db_link_t {
    uint8_t bytes[3];
} db_link_t;
_Static_assert(sizeof(db_link_t) == 3, "unexpected compact ROM link padding");
static inline uint16_t db_link_amiibo_index(const db_link_t *link) {
    return (uint16_t)link->bytes[0] | ((uint16_t)(link->bytes[1] & 3u) << 8);
}
static inline uint8_t db_link_game_id(const db_link_t *link) {
    return (uint8_t)((link->bytes[1] >> 2) | ((link->bytes[2] & 1u) << 6));
}
static inline db_note_index_t db_link_note_index(const db_link_t *link) {
    return (db_note_index_t)(link->bytes[2] >> 1);
}
#else
typedef struct _db_link_t {
    uint16_t amiibo_index;
    uint8_t game_id;
    db_note_index_t note_index;
} db_link_t;
_Static_assert(sizeof(db_link_t) == 2 + 2 * sizeof(db_note_index_t), "unexpected ROM link padding");
static inline uint16_t db_link_amiibo_index(const db_link_t *link) {
    return link->amiibo_index;
}
static inline uint8_t db_link_game_id(const db_link_t *link) {
    return link->game_id;
}
static inline db_note_index_t db_link_note_index(const db_link_t *link) {
    return link->note_index;
}
#endif

typedef struct _db_v3_t {
    uint32_t head;
    uint32_t tail;
} db_v3_t;

extern const db_amiibo_t amiibo_list[];
extern const size_t amiibo_list_size;
extern const db_game_t game_list[];
extern const db_link_t link_list[];
extern const db_notes_t db_usage_notes[];

const db_amiibo_t * get_amiibo_by_id(uint32_t head, uint32_t tail);
const db_link_t* get_link_by_id(uint8_t game_id, uint32_t head, uint32_t tail);
bool is_valid_amiibo_v3(uint32_t head, uint32_t tail);

#ifdef PIXL_CATALOG_COMPRESSED
const char* get_amiibo_display_name_into(const db_amiibo_t *amiibo, char *out, size_t capacity);
#define get_amiibo_display_name(item) get_amiibo_display_name_into((item), (char[DB_CATALOG_NAME_CAPACITY]){0}, DB_CATALOG_NAME_CAPACITY)
#else
const char* get_amiibo_display_name(const db_amiibo_t *amiibo);
#endif

#endif
