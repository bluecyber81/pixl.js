/*
 * Port of the remount, independent payload and metadata-retry checks in
 * bluecyber81/pixl.js (e1ddceb6), fw/tests/de3/lfs_wear_de355.c.
 * The fork's littlefs runs on its bundled RAM block device. The test
 * exercises one rejected program operation. Flash timing, wear, board
 * integration and power interruption require separate tests.
 */
#include "bd/lfs_rambd.h"

#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CHECK(expr) do { \
    if (!(expr)) { \
        fprintf(stderr, "%s:%d: %s\n", __FILE__, __LINE__, #expr); \
        exit(EXIT_FAILURE); \
    } \
} while (0)

enum { PAGE = 256, BLOCK = 4096, BLOCKS = 512, META = 128, META_ATTR = 0xaa };

static bool reject_program;
static unsigned rejected;

static int program(const struct lfs_config *cfg, lfs_block_t block,
                   lfs_off_t off, const void *buf, lfs_size_t size) {
    if (reject_program) {
        rejected++;
        return LFS_ERR_IO;
    }
    return lfs_rambd_prog(cfg, block, off, buf, size);
}

static void remount(lfs_t *fs, const struct lfs_config *cfg) {
    CHECK(lfs_unmount(fs) == 0);
    memset(fs, 0, sizeof(*fs));
    CHECK(lfs_mount(fs, cfg) == 0);
}

static void verify(lfs_t *fs, const char *path, const uint8_t *payload,
                   size_t length, const uint8_t expected_meta[META]) {
    uint8_t buffer[256], meta[META];
    lfs_file_t file;
    CHECK(lfs_file_open(fs, &file, path, LFS_O_RDONLY) == 0);
    CHECK(lfs_file_size(fs, &file) == (lfs_soff_t)length);
    for (size_t offset = 0; offset < length; offset += sizeof(buffer)) {
        size_t count = length - offset;
        if (count > sizeof(buffer)) count = sizeof(buffer);
        CHECK(lfs_file_read(fs, &file, buffer, count) == (lfs_ssize_t)count);
        CHECK(memcmp(buffer, payload + offset, count) == 0);
    }
    CHECK(lfs_file_close(fs, &file) == 0);
    CHECK(lfs_getattr(fs, path, META_ATTR, meta, sizeof(meta)) == META);
    CHECK(memcmp(meta, expected_meta, META) == 0);
}

int main(void) {
    lfs_rambd_t ram;
    const struct lfs_rambd_config geometry = {
        .read_size = PAGE, .prog_size = PAGE, .erase_size = BLOCK, .erase_count = BLOCKS,
    };
    const struct lfs_config cfg = {
        .context = &ram, .read = lfs_rambd_read, .prog = program,
        .erase = lfs_rambd_erase, .sync = lfs_rambd_sync,
        .read_size = PAGE, .prog_size = PAGE, .block_size = BLOCK, .block_count = BLOCKS,
        .cache_size = PAGE, .lookahead_size = 16, .block_cycles = 500,
    };
    lfs_t fs = {0};
    lfs_file_t file;
    uint8_t payload[2 * BLOCK + 29], old_meta[META], new_meta[META];
    for (size_t i = 0; i < sizeof(payload); i++) payload[i] = (uint8_t)(i * 71 + (i >> 7));
    for (size_t i = 0; i < META; i++) {
        old_meta[i] = (uint8_t)i;
        new_meta[i] = (uint8_t)(255 - i);
    }

    CHECK(lfs_rambd_create(&cfg, &geometry) == 0);
    CHECK(lfs_format(&fs, &cfg) == 0);
    CHECK(lfs_mount(&fs, &cfg) == 0);
    CHECK(lfs_file_open(&fs, &file, "card", LFS_O_CREAT | LFS_O_EXCL | LFS_O_WRONLY) == 0);
    CHECK(lfs_file_write(&fs, &file, payload, sizeof(payload)) == (lfs_ssize_t)sizeof(payload));
    CHECK(lfs_file_close(&fs, &file) == 0);
    CHECK(lfs_setattr(&fs, "card", META_ATTR, old_meta, META) == 0);
    remount(&fs, &cfg);
    verify(&fs, "card", payload, sizeof(payload), old_meta);

    /* Reject the metadata commit before it can modify persistent bytes. */
    reject_program = true;
    CHECK(lfs_setattr(&fs, "card", META_ATTR, new_meta, META) == LFS_ERR_IO);
    CHECK(rejected > 0);
    reject_program = false;
    remount(&fs, &cfg);
    verify(&fs, "card", payload, sizeof(payload), old_meta);

    CHECK(lfs_setattr(&fs, "card", META_ATTR, new_meta, META) == 0);
    CHECK(lfs_rename(&fs, "card", "renamed") == 0);
    remount(&fs, &cfg);
    struct lfs_info info;
    CHECK(lfs_stat(&fs, "card", &info) == LFS_ERR_NOENT);
    verify(&fs, "renamed", payload, sizeof(payload), new_meta);
    CHECK(lfs_unmount(&fs) == 0);
    CHECK(lfs_rambd_destroy(&cfg) == 0);
    puts("PASS littlefs: initial close/remount, failed metadata update, retry/rename/remount");
    return EXIT_SUCCESS;
}
