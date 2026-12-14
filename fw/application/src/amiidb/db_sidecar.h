#ifndef DB_SIDECAR_H
#define DB_SIDECAR_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

struct pfs_file;
typedef struct {
    struct pfs_file *file;
    bool attempted;
} db_sidecar_cursor_t;

/* A cursor spans one synchronous result scan; no handle outlives that scan. */
const char *db_sidecar_alias(db_sidecar_cursor_t *cursor, uint16_t offset,
                             char *out, size_t capacity);
void db_sidecar_end(db_sidecar_cursor_t *cursor);
const char *db_sidecar_note(unsigned index, unsigned language, char *out, size_t capacity);
int vfs_packed_open_catalog(struct pfs_file **file);

#endif
