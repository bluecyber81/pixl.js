/* SPDX-License-Identifier: GPL-2.0-only
 * PXSL: the real wire decoder, VFS, PackedFS and LittleFS on synthetic NOR.
 * The test digest replaces the crypto callback, not the digest comparison.
 */
#define main run_de344
#include "packed_vfs_persistence_de344.c"
#undef main
#include "bulk_wire.h"

#define PXSL_PARENT "/~u01234567"
static const char *names[] = {PXSL_PARENT "/a", PXSL_PARENT "/b", PXSL_PARENT "/c"};
static pfs_small_item_t group[3];
static uint8_t body[BULK_BODY_MAX + 1];

static int digest(const uint8_t *p, size_t n, uint8_t out[32]) {
    memset(out, 0, 32);
    for (size_t i = 0; i < n; ++i) out[i % 32] ^= p[i];
    return 0;
}
static size_t encode(void) {
    body[0] = 3;
    body[1] = strlen(PXSL_PARENT);
    memcpy(body + 2, PXSL_PARENT, body[1]);
    size_t i = 2 + body[1];
    for (unsigned j = 0; j < 3; j++) {
        unsigned n = group[j].size;
        body[i++] = 1;
        body[i++] = (uint8_t)n;
        body[i++] = (uint8_t)(n >> 8);
        body[i++] = 'a' + j;
        memcpy(body + i, group[j].bytes, n);
        i += n;
    }
    digest(body, i, body + i);
    return i + 32;
}

static int commit(uint64_t expected, const pfs_small_item_t *items, unsigned count, uint64_t *after) {
    return vfs_packed_create_stage_group(expected, items, count, after);
}

static int send_body(bulk_mode_t mode, size_t n, int switch_mode) {
    uint8_t f[243] = {0, 42};
    bulk_receipt_t receipt = {0};
    uint64_t rev = vfs_packed_revision();
    for (unsigned j = 0; j < 8; j++) f[5 + j] = (uint8_t)(rev >> (8 * j));
    f[13] = (uint8_t)n;
    f[14] = (uint8_t)(n >> 8);
    bulk_rx_t *rx = mui_mem_malloc(sizeof(*rx) + n);
    REQUIRE(rx);
    bulk_forget(rx);
    rx->capacity = n;
    int r = bulk_frame(rx, mode, f, 15, digest, commit, &receipt);
    if (switch_mode) mode = BULK_STAGE;
    for (size_t i = 0; i < n && r == BULK_MORE; i += 236) {
        size_t bytes = n - i > 236 ? 236 : n - i;
        f[0] = 1;
        f[5] = (uint8_t)i;
        f[6] = (uint8_t)(i >> 8);
        memcpy(f + 7, body + i, bytes);
        r = bulk_frame(rx, mode, f, bytes + 7, digest, commit, &receipt);
    }
    f[0] = 2;
    if (r == BULK_MORE) r = bulk_frame(rx, mode, f, 5, digest, commit, &receipt);
    if (r == BULK_COMMITTED) REQUIRE(receipt.files == 3 && receipt.revision == rev + 1 && receipt.id == 42);
    REQUIRE(!rx->id);
    mui_mem_free(rx);
    return r;
}

static unsigned verify_group(void) {
    unsigned found = 0;
    for (unsigned j = 0; j < 3; j++) {
        pfs_info_t info;
        int r = pfs_stat(store, names[j], &info);
        if (r == LFS_ERR_NOENT) continue;
        REQUIRE(!r && driver()->read_file_data((char *)names[j], check, sizeof(check)) == group[j].size);
        REQUIRE(!memcmp(check, group[j].bytes, group[j].size) && !memcmp(info.meta, meta, 128));
        ++found;
    }
    REQUIRE((found == 0 || found == 3) && state() == 0);
    return found;
}

/* Throw away the child process at the NOR boundary, then boot the parent
 * from the resulting medium. No interrupted in-RAM handles are reused. */
static void power_cut(enum nor_fault_mode mode, unsigned nth) {
    reset_baseline();
    FILE *disk = tmpfile();
    REQUIRE(disk);
    pid_t pid = fork();
    REQUIRE(pid >= 0);
    if (!pid) {
        jmp_buf jb;
        nor_arm(&media, mode, nth, &jb);
        if (!setjmp(jb)) {
            uint64_t after = 0;
            (void)commit(vfs_packed_revision(), group, 3, &after);
            _exit(80);
        }
        if (fwrite(media.disk, 1, NOR_BYTES, disk) != NOR_BYTES || fflush(disk)) _exit(81);
        _exit(0);
    }
    int status;
    REQUIRE(waitpid(pid, &status, 0) == pid && WIFEXITED(status) && WEXITSTATUS(status) == 0);
    drop();
    rewind(disk);
    REQUIRE(fread(media.disk, 1, NOR_BYTES, disk) == NOR_BYTES);
    fclose(disk);
    REQUIRE(driver()->mount() == 0);
    if (!verify_group()) {
        uint64_t after;
        REQUIRE(!commit(vfs_packed_revision(), group, 3, &after));
        REQUIRE(verify_group() == 3);
    }
}

int main(void) {
    for (unsigned i = 0; i < sizeof(new_data); i++) new_data[i] = (uint8_t)(i * 11 + 23);
    memset(meta, 0xff, sizeof(meta));
    baseline();
    reset_baseline();
    REQUIRE(!driver()->create_dir(PXSL_PARENT));
    REQUIRE(!driver()->create_dir("/public"));
    /* Fill most of the tail so the test group crosses a shard boundary. */
    for (unsigned i = 0; i < 12; i++) {
        char file[24];
        snprintf(file, sizeof(file), PXSL_PARENT "/prev%02u", i);
        pfs_small_item_t item = {file, new_data, 2048};
        uint64_t next;
        REQUIRE(!commit(vfs_packed_revision(), &item, 1, &next));
    }
    drop();
    memcpy(saved, media.disk, NOR_BYTES);
    reset_baseline();
    uint64_t rev = vfs_packed_revision(), after = 0;
    size_t initial = live;
    group[0] = (pfs_small_item_t){names[0], new_data, 2048};
    group[1] = (pfs_small_item_t){names[1], old_data, 2048};
    group[2] = (pfs_small_item_t){names[2], new_data, 921};
    REQUIRE(encode() == 5074);
    REQUIRE(send_body(BULK_STAGE_LARGE, 5074, 0) == BULK_INVALID);
    REQUIRE(commit(rev, group, 3, &after) != 0);
    group[2].size = 920;
    REQUIRE(encode() == 5073);
    REQUIRE(send_body(BULK_STAGE, 5073, 0) == BULK_INVALID);
    REQUIRE(send_body(BULK_GUARD, 5073, 0) == BULK_INVALID);
    REQUIRE(send_body(BULK_STAGE_LARGE, 5073, 1) == BULK_INVALID);
    body[5072] ^= 1;
    REQUIRE(send_body(BULK_STAGE_LARGE, 5073, 0) == BULK_INVALID);
    REQUIRE(commit(rev + 1, group, 3, &after) != 0);
    REQUIRE(commit(rev, group, 9, &after) != 0);
    REQUIRE(vfs_packed_create_group(rev, group, 3, &after) != 0);
    group[1].path = names[0];
    REQUIRE(commit(rev, group, 3, &after) != 0);
    group[1].path = "/public/file";
    REQUIRE(commit(rev, group, 3, &after) != 0);
    REQUIRE(commit(rev, group + 1, 1, &after) != 0);
    group[1].path = names[1];
    group[0].size = 2049;
    REQUIRE(commit(rev, group, 1, &after) != 0);
    group[0].size = 2048;
    body[15] = 8; body[14] = 1; /* 2049 bytes */
    digest(body, 5073 - 32, body + 5073 - 32);
    REQUIRE(send_body(BULK_STAGE_LARGE, 5073, 0) == BULK_INVALID);
    REQUIRE(!after && live == initial && vfs_packed_revision() == rev && verify_group() == 0);

    void *held = mui_mem_malloc(18432 - live - 16);
    REQUIRE(held && commit(rev, group, 3, &after) != 0);
    mui_mem_free(held);
    REQUIRE(live == initial && verify_group() == 0);
    reset_baseline();
    unsigned slots = store->current.count;
    nor_reset_observation(&media);
    REQUIRE(send_body(BULK_STAGE_LARGE, encode(), 0) == BULK_COMMITTED);
    unsigned events = media.stats.event_count;
    REQUIRE(store->current.count > slots);
    REQUIRE(events > 1 && live == initial);
    REQUIRE(verify_group() == 3);
    REQUIRE(commit(vfs_packed_revision(), group, 3, &after) != 0);
    drop();
    REQUIRE(!driver()->mount() && verify_group() == 3);
    for (unsigned i = 1; i <= events; i++) {
        power_cut(NOR_CUT_AFTER, i);
        power_cut(NOR_TORN_HALF, i);
    }
    drop();
    printf("PASS PXSL: 5073-byte group, RAM pressure, %u simulated cuts with remount + retry\n", 2 * events);
    return 0;
}
