/* Exact production mount on synthetic NOR. Counters live only in this test.
 * Linker wrapping keeps the stock LittleFS CRC as an independent reference. */
#define main run_de344
#define lfs_crc lcd_crc
#include "packed_vfs_persistence_de344.c"
#undef lfs_crc
#undef main

static unsigned crc_calls, crc_batches, reads, seeks, same_cursor;
extern uint32_t __real_lfs_crc(uint32_t, const void *, size_t);
uint32_t __wrap_lfs_crc(uint32_t c, const void *buf, size_t n) {
    ++crc_calls;
    if (n == 32)
        ++crc_batches;
    uint32_t result = lcd_crc(c, buf, n);
    REQUIRE(result == __real_lfs_crc(c, buf, n));
    return result;
}
extern lfs_ssize_t __real_lfs_file_read(lfs_t *, lfs_file_t *, void *, lfs_size_t);
lfs_ssize_t __wrap_lfs_file_read(lfs_t *fs, lfs_file_t *f, void *b, lfs_size_t n) {
    ++reads;
    return __real_lfs_file_read(fs, f, b, n);
}
extern lfs_soff_t __real_lfs_file_seek(lfs_t *, lfs_file_t *, lfs_soff_t, int);
lfs_soff_t __wrap_lfs_file_seek(lfs_t *fs, lfs_file_t *f, lfs_soff_t off, int whence) {
    ++seeks;
    if (whence == LFS_SEEK_SET && off >= 0 && (uint32_t)off == f->pos)
        ++same_cursor;
    return __real_lfs_file_seek(fs, f, off, whence);
}

static void check_path(const char *s) {
    pfs_info_t info = {0};
    REQUIRE(strlen(s) < sizeof(info.path));
    strcpy(info.path, s);
    uint32_t expected = 0;
    for (char *p = info.path + 1; *p; ++p) {
        if (*p != '/') continue;
        *p = '\0';
        expected |= 1u << (path_hash(info.path) & 31u);
        *p = '/';
    }
    for (unsigned dir = 0; dir <= 1; ++dir) {
        info.type = dir ? PFS_DIR : PFS_FILE;
        path_summary_t value = summarize_path(&info);
        REQUIRE(value.hash == path_hash(s));
        unsigned bit = catalog_parent_bit(s);
        REQUIRE(value.parent_bit == bit);
        if (dir) expected |= 1u << (path_hash(s) & 31u);
        REQUIRE(value.subtrees == expected);
        uint32_t parents[2] = {5u, 5u}, mask = 17u;
        catalog_include(parents, &mask, &value);
        REQUIRE(parents[bit >> 5] == (5u | (1u << (bit & 31u))));
        REQUIRE(parents[1 - (bit >> 5)] == 5u);
        REQUIRE(mask == (17u | expected));
    }
}

int main(void) {
    check_path("/A");
    check_path("/Gr\xc3\xbcne/\xe6\x97\xa5/test.bin");
    char path[PFS_PATH_MAX];
    for (unsigned n = 2; n < sizeof(path); n++) {
        for (unsigned j = 0; j < n; ++j)
            path[j] = j % 3 == 0 && j + 1 < n ? '/' : 'a' + (n + j) % 26;
        path[n] = '\0';
        check_path(path);
    }
    for (unsigned i = 0; i < sizeof(old_data); i++) {
        old_data[i] = (uint8_t)(i * 7 + 3);
        new_data[i] = (uint8_t)(i * 13 + 5);
    }
    for (unsigned i = 0; i < sizeof(meta); i++) meta[i] = (uint8_t)(i * 9 + 17);
    baseline();
    reset_baseline();
    for (unsigned i = 0; i < 100; ++i) {
        snprintf(path, sizeof(path), "/file%03u.bin", i);
        REQUIRE(pfs_replace(store, path, new_data, 540, meta) == 540);
    }
    drop();
    nor_reset_observation(&media);
    reads = seeks = same_cursor = crc_calls = crc_batches = 0;
    REQUIRE(driver()->mount() == VFS_OK);
    REQUIRE(reads >= 100 && seeks < reads && same_cursor == 0);
    REQUIRE(crc_batches > 0);
    printf("PASS mount reads=%u seeks=%u same=%u crc=%u batches32=%u NOR=%llu\n",
           reads, seeks, same_cursor, crc_calls, crc_batches,
           (unsigned long long)media.stats.reads);
    unsigned before = seeks;
    REQUIRE(state() == 0);
    REQUIRE(seeks > before && same_cursor > 0);
    REQUIRE(!media.stats.programs && !media.stats.erases);
    drop();
    mount_cache_limits();
    mount_oom();
    mount_io();
    drop();
    REQUIRE(!live);
    return 0;
}
