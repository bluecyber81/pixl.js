/* Optional, read-only catalogue. Positions in ROM refer to the exact PXC0
 * resource whose digest the database generator produced for these tables. */
#include "db_sidecar.h"
#include "db_sidecar_layout.h"
#include "packed_fs.h"
#include "vfs_packed_runtime.h"
#include "mbedtls/sha256.h"
#include <string.h>

static const uint8_t expected_hash[32] = DB_SIDECAR_SHA256;
static uint64_t checked_revision;
static bool accepted;

static int verify(pfs_file_t *file) {
    lfs_soff_t size = pfs_seek(file, 0, LFS_SEEK_END);
    if (size < 0) return -1;
    if (size != DB_SIDECAR_SIZE) return 0;
    if (pfs_seek(file, 0, LFS_SEEK_SET) != 0) return -1;
    uint8_t block[128], digest[32];
    mbedtls_sha256_context sha;
    mbedtls_sha256_init(&sha);
    int status = mbedtls_sha256_starts_ret(&sha, 0);
    for (size_t pos = 0; !status && pos < DB_SIDECAR_SIZE;) {
        size_t n = DB_SIDECAR_SIZE - pos;
        if (n > sizeof(block)) n = sizeof(block);
        if (pfs_read(file, block, n) != (lfs_ssize_t)n) status = -1;
        else status = mbedtls_sha256_update_ret(&sha, block, n);
        pos += n;
    }
    if (!status) status = mbedtls_sha256_finish_ret(&sha, digest);
    mbedtls_sha256_free(&sha);
    return status ? -1 : !memcmp(digest, expected_hash, sizeof(digest));
}

static bool open_catalog(db_sidecar_cursor_t *cursor) {
    if (cursor->attempted) return cursor->file != NULL;
    cursor->attempted = true;
    uint64_t revision = vfs_packed_revision();
    if (!revision || (revision == checked_revision && !accepted)) return false;
    int err = vfs_packed_open_catalog(&cursor->file);
    if (err) {
        if (err == LFS_ERR_NOENT || err == LFS_ERR_ISDIR) {
            checked_revision = revision;
            accepted = false;
        }
        return false;
    }
    if (revision != checked_revision) {
        int ok = verify(cursor->file);
        if (ok >= 0) {
            checked_revision = revision;
            accepted = ok != 0;
        }
        if (ok != 1) {
            db_sidecar_end(cursor);
            return false;
        }
    }
    return true;
}

void db_sidecar_end(db_sidecar_cursor_t *cursor) {
    /* PackedFS releases a read handle even if its underlying close failed. */
    if (cursor->file) pfs_close(cursor->file);
    cursor->file = NULL;
}

static bool read_at(pfs_file_t *file, unsigned pos, void *out, size_t size) {
    return pfs_seek(file, pos, LFS_SEEK_SET) == (lfs_soff_t)pos &&
           pfs_read(file, out, size) == (lfs_ssize_t)size;
}

static const char *read_text(pfs_file_t *file, unsigned offset, char *out, size_t capacity) {
    unsigned pos = DB_SIDECAR_POOL + offset;
    if (!offset || !out || !capacity || pos >= DB_SIDECAR_SIZE - 4) return "";
    size_t left = DB_SIDECAR_SIZE - 4 - pos;
    if (capacity > left) capacity = left;
    if (!read_at(file, pos, out, capacity) || !memchr(out, 0, capacity)) return "";
    return out;
}

const char *db_sidecar_alias(db_sidecar_cursor_t *cursor, uint16_t offset,
                             char *out, size_t capacity) {
    if (!offset) return "";
    db_sidecar_cursor_t local = {0};
    db_sidecar_cursor_t *current = cursor ? cursor : &local;
    const char *text = open_catalog(current) ? read_text(current->file, offset, out, capacity) : "";
    if (!cursor) db_sidecar_end(&local);
    return text;
}

const char *db_sidecar_note(unsigned index, unsigned language, char *out, size_t capacity) {
    enum { LANGUAGES = 4, CACHE_SIZE = 152 };
    static uint64_t cache_revision;
    static unsigned cache_key;
    static char last[CACHE_SIZE];
    if (index >= DB_SIDECAR_NOTES || language >= LANGUAGES || !out || !capacity) return "";
    unsigned key = index * LANGUAGES + language;
    uint64_t revision = vfs_packed_revision();
    if (!revision) return "";
    if (revision != cache_revision || key != cache_key) {
        db_sidecar_cursor_t cursor = {0};
        if (!open_catalog(&cursor)) return "";
        uint8_t offset[2];
        bool ok = read_at(cursor.file, DB_SIDECAR_NOTE_INDEX + 2 * key, offset, sizeof(offset));
        const char *text = "";
        if (ok) {
            unsigned pos = offset[0] | ((unsigned)offset[1] << 8);
            text = read_text(cursor.file, pos, out, capacity);
            ok = !pos || *text;
        }
        db_sidecar_end(&cursor);
        if (ok && strlen(text) < sizeof(last)) {
            strcpy(last, text);
            cache_key = key;
            cache_revision = revision;
        }
        return text;
    }
    size_t size = strlen(last) + 1;
    if (size > capacity) return "";
    memcpy(out, last, size);
    return out;
}
