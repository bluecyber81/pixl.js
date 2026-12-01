/* Host-only observation of the exact PackedFS/littlefs sources.
 * No production hook, no file-system algorithm replacement. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "packed_fs.h"
#include "packed_vfs_nor_de344.h"

static nor_fixture_t media;
static unsigned api, observes;
static size_t live_bytes;
static struct { uint64_t calls, reads, read_bytes, programs, erases, errors; } counts[6][2];
enum { INITIALIZE, GROUP, REPLACE, DISPLAY, READBACK, RECOVERY };
static const char *names[] = {"initialize", "group", "replace", "display", "readback", "recovery"};

static void *tracked_alloc(size_t bytes) {
    size_t *base = malloc(bytes + sizeof(size_t));
    if (!base) return NULL;
    *base = bytes;
    live_bytes += bytes;
    return base + 1;
}
static void tracked_free(void *ptr) {
    if (!ptr) return;
    size_t *base = (size_t *)ptr - 1;
    REQUIRE(live_bytes >= *base);
    live_bytes -= *base;
    free(base);
}
static lfs_ssize_t counted_size(lfs_t *fs, const char *caller) {
    unsigned kind = !strcmp(caller, "reserve") ? 0u : 1u;
    REQUIRE(kind == 0u || !strcmp(caller, "pfs_space"));
    nor_stats_t before = media.stats;
    lfs_ssize_t result = lfs_fs_size(fs);
    if (observes) {
        counts[api][kind].calls++;
        counts[api][kind].reads += media.stats.reads - before.reads;
        counts[api][kind].read_bytes += media.stats.read_bytes - before.read_bytes;
        counts[api][kind].programs += media.stats.programs - before.programs;
        counts[api][kind].erases += media.stats.erases - before.erases;
        counts[api][kind].errors += result < 0;
    }
    REQUIRE(media.stats.programs == before.programs);
    REQUIRE(media.stats.erases == before.erases);
    return result;
}

/* __func__ is the real caller in the included unedited production source. */
#define lfs_fs_size(fs) counted_size((fs), __func__)
#include ACTUAL_PACKED_SOURCE
#undef lfs_fs_size

static void display_space(pfs_t *store, unsigned number) {
    api = DISPLAY;
    for (unsigned i = 0; i < number; i++) {
        uint32_t total, free_bytes;
        REQUIRE(pfs_space(store, &total, &free_bytes) == 0);
        REQUIRE(total == NOR_BYTES && free_bytes <= total);
    }
}
static void verify_contents(pfs_t *store, unsigned files, uint8_t bytes[64][540],
                            const uint8_t large[2048], const uint8_t meta[128]) {
    api = READBACK;
    for (unsigned i = 0; i <= files; i++) {
        char path[40];
        snprintf(path, sizeof(path), i == files ? "/items/large.bin" : "/items/f%02u.bin", i);
        pfs_info_t info;
        REQUIRE(pfs_stat(store, path, &info) == 0);
        REQUIRE(info.type == PFS_FILE);
        pfs_file_t *handle = NULL;
        REQUIRE(pfs_open(store, path, LFS_O_RDONLY, &handle) == 0);
        uint8_t buffer[2048];
        unsigned size = i == files ? 2048 : 540;
        REQUIRE(info.size == size);
        REQUIRE(pfs_read(handle, buffer, sizeof(buffer)) == (int)size);
        REQUIRE(memcmp(buffer, i == files ? large : bytes[i], size) == 0);
        if (i == files) REQUIRE(memcmp(info.meta, meta, 128) == 0);
        else for (unsigned j = 0; j < 128; j++) REQUIRE(info.meta[j] == 255);
        REQUIRE(pfs_close(handle) == 0);
    }
    pfs_dir_t *dir = NULL;
    REQUIRE(pfs_opendir(store, "/items", &dir) == 0);
    pfs_info_t info;
    unsigned total = 0;
    int result;
    while ((result = pfs_readdir(dir, &info)) > 0) total++;
    REQUIRE(result == 0 && total == files + 1);
    REQUIRE(pfs_closedir(dir) == 0);
}
int main(int argc, char **argv) {
    REQUIRE(argc == 6);
    const unsigned files = (unsigned)atoi(argv[1]);
    const unsigned group = (unsigned)atoi(argv[2]);
    const unsigned queries = (unsigned)atoi(argv[3]);
    const unsigned recovery = (unsigned)atoi(argv[4]);
    REQUIRE(files > 0 && files <= 64 && group > 0 && group <= PFS_BULK_LIMIT);
    REQUIRE(queries <= 3 && recovery <= 1);
    uint8_t bytes[64][540], large[2048], meta[128], identity[32] = {23, 3};
    char paths[64][40];
    for (unsigned i = 0; i < files; i++) {
        snprintf(paths[i], sizeof(paths[i]), "/items/f%02u.bin", i);
        for (unsigned j = 0; j < 540; j++) bytes[i][j] = (uint8_t)(i * 13 + j * 7);
    }
    for (unsigned j = 0; j < sizeof(large); j++) large[j] = (uint8_t)(j * 17 + 23);
    for (unsigned j = 0; j < sizeof(meta); j++) meta[j] = (uint8_t)(j ^ 0x5a);
    nor_init(&media);
    pfs_t *store = pfs_new(&media.config, tracked_alloc, tracked_free);
    REQUIRE(store);
    REQUIRE(pfs_format(store) == 0);
    REQUIRE(pfs_bind_import(store, identity) == 0);
    REQUIRE(pfs_finish_import(store) == 0);
    REQUIRE(pfs_mkdir(store, "/items") == 0);
    nor_reset_observation(&media);
    observes = 1;
    for (unsigned i = 0; i < files; i += group) {
        pfs_small_item_t items[8];
        unsigned n = files - i < group ? files - i : group;
        for (unsigned j = 0; j < n; j++)
            items[j] = (pfs_small_item_t){paths[i + j], bytes[i + j], 540};
        api = GROUP;
        REQUIRE(pfs_create_small_group(store, pfs_generation(store), items, n) == 0);
        display_space(store, queries);
    }
    api = REPLACE;
    REQUIRE(pfs_replace(store, "/items/large.bin", large, sizeof(large), meta) == sizeof(large));
    display_space(store, queries);
    nor_stats_t write_stats = media.stats;
    verify_contents(store, files, bytes, large, meta);
    REQUIRE(pfs_idle(store));
    uint32_t generation = pfs_generation(store);
    if (recovery) {
        REQUIRE(pfs_unmount(store) == 0);
        REQUIRE(pfs_lock_read_only(store) == 0);
        REQUIRE(pfs_mount(store) == 0);
        nor_stats_t before = media.stats;
        api = RECOVERY;
        for (unsigned i = 0; i < 5; i++) {
            uint32_t total, free_bytes;
            REQUIRE(pfs_space(store, &total, &free_bytes) == 0);
            REQUIRE(total == NOR_BYTES && free_bytes <= total);
        }
        REQUIRE(pfs_create_small_group(store, generation, NULL, 0) == PFS_ERR_READ_ONLY);
        REQUIRE(pfs_replace(store, "/items/large.bin", large, sizeof(large), meta) == PFS_ERR_READ_ONLY);
        REQUIRE(pfs_gc(store) == PFS_ERR_READ_ONLY);
        REQUIRE(pfs_format(store) == PFS_ERR_READ_ONLY);
        REQUIRE(media.stats.programs == before.programs && media.stats.erases == before.erases);
        REQUIRE(pfs_generation(store) == generation);
        verify_contents(store, files, bytes, large, meta);
        REQUIRE(media.stats.programs == before.programs && media.stats.erases == before.erases);
    }
    REQUIRE(pfs_destroy(store) == 0);
    REQUIRE(live_bytes == 0);
    FILE *image = fopen(argv[5], "wb");
    REQUIRE(image && fwrite(media.disk, NOR_BYTES, 1, image) == 1 && fclose(image) == 0);
    printf("{\"files\":%u,\"largeFiles\":1,\"groupSize\":%u,\"queriesPerWrite\":%u,\"recovery\":%u,"
           "\"writePhase\":{\"reads\":%llu,\"readBytes\":%llu,\"programs\":%llu,\"erases\":%llu,\"syncs\":%llu},"
           "\"generation\":%u,\"liveBytesAtEnd\":%zu,\"callers\":[",
           files, group, queries, recovery,
           (unsigned long long)write_stats.reads, (unsigned long long)write_stats.read_bytes,
           (unsigned long long)write_stats.programs, (unsigned long long)write_stats.erases,
           (unsigned long long)write_stats.syncs, generation, live_bytes);
    unsigned comma = 0;
    for (unsigned phase = 0; phase < 6; phase++) for (unsigned kind = 0; kind < 2; kind++) {
        if (!counts[phase][kind].calls) continue;
        printf("%s{\"phase\":\"%s\",\"caller\":\"%s\",\"calls\":%llu,\"reads\":%llu,\"readBytes\":%llu,"
               "\"programs\":%llu,\"erases\":%llu,\"errors\":%llu}", comma++ ? "," : "",
               names[phase], kind ? "pfs_space" : "reserve",
               (unsigned long long)counts[phase][kind].calls, (unsigned long long)counts[phase][kind].reads,
               (unsigned long long)counts[phase][kind].read_bytes, (unsigned long long)counts[phase][kind].programs,
               (unsigned long long)counts[phase][kind].erases, (unsigned long long)counts[phase][kind].errors);
    }
    puts("]}");
    return 0;
}
