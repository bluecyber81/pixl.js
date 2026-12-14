/* SPDX-License-Identifier: GPL-2.0-only */
#include "vfs_packed_runtime.h"
#ifdef VFS_PACKED_LFS_ENABLE
#include "vfs.h"
#include "vfs_driver_fs.h"
#include "packed_fs.h"
#include "vfs_packed_identity.h"
#include <string.h>
#ifdef BOARD_LCD
#include "hal_spi_flash.h"
#include "cache.h"
#include "vfs_persist.h"
static bool read_only_recovery;
static uint8_t read_only_journal_state;
static int32_t read_only_journal_result;

bool vfs_packed_read_only(void) { return read_only_recovery; }
int32_t vfs_packed_begin_read_only(void) {
    if (read_only_recovery) return VFS_OK;
    /* The product only selects this before mount. Do not silently lock an
     * active writer or replay a journal while changing modes. */
    if (vfs_driver_fs.mounted() || !vfs_packed_handles_idle()) return VFS_ERR_FAIL;
    hal_spi_flash_lock_writes();
    read_only_recovery = true;
    return VFS_OK;
}
void vfs_packed_probe_read_only_journal(void) {
    if (!read_only_recovery) return;
    read_only_journal_result = vfs_persist_inspect((vfs_driver_t *)&vfs_driver_fs,
                                                 &read_only_journal_state);
}
bool vfs_packed_read_only_diagnostic(uint8_t *out, size_t capacity) {
    if (!out || capacity < VFS_PACKED_READ_ONLY_SIZE) return false;
    memset(out, 0, VFS_PACKED_READ_ONLY_SIZE);
    memcpy(out, "PXRO", 4);
    out[4] = 1; out[5] = VFS_PACKED_READ_ONLY_SIZE;
    out[6] = (read_only_recovery ? 1 : 0) | (vfs_driver_fs.mounted() ? 2 : 0) |
             (vfs_packed_geometry_valid() ? 4 : 0) | (hal_spi_flash_writes_locked() ? 8 : 0) |
             (read_only_journal_state ? 16 : 0) |
             ((read_only_journal_state == 2 || read_only_journal_state == 3) ? 32 : 0) |
             (read_only_journal_state >= 4 ? 64 : 0);
    out[7] = read_only_journal_state;
    uint32_t result = (uint32_t)read_only_journal_result;
    for (unsigned i = 0; i < 4; ++i) out[8+i] = (uint8_t)(result >> (8*i));
    out[12] = cache_read_only_requested() ? 1 : 0;
    return true;
}
#endif

static bool recovery_latched;
static const uint8_t engine_sha256[32] = PIXL_PACKED_ENGINE_SHA256_BYTES;

static void put16(uint8_t *p, uint16_t x) { p[0] = (uint8_t)x; p[1] = (uint8_t)(x >> 8); }
static void put32(uint8_t *p, uint32_t x) {
    put16(p, (uint16_t)x); put16(p + 2, (uint16_t)(x >> 16));
}
bool vfs_packed_recovery_required(void) {
    return vfs_packed_read_only() || recovery_latched || !vfs_driver_fs.mounted() || vfs_packed_import_pending();
}
void vfs_packed_latch_recovery(void) {
    if (!vfs_driver_fs.mounted() || vfs_packed_import_pending()) recovery_latched = true;
}
int32_t vfs_packed_layout(uint8_t drive, uint8_t out[72]) {
    if (!out || drive != 'E') return VFS_ERR_NODEV;
    if (!vfs_packed_geometry_valid()) return VFS_ERR_NODEV;
    memset(out, 0, 72);
    out[0] = 1; out[1] = drive; out[2] = 3; out[3] = vfs_driver_fs.mounted();
    put32(out + 4, 0x31534650u); /* PFS1: on-disk format identity. */
    put32(out + 8, PFS_BLOCK_SIZE * PFS_BLOCK_COUNT);
    put32(out + 12, PFS_BLOCK_SIZE); put32(out + 16, PFS_BLOCK_COUNT);
    put16(out + 20, PFS_CACHE_SIZE); put16(out + 22, PFS_CACHE_SIZE);
    put16(out + 24, PFS_CACHE_SIZE); put16(out + 26, PFS_META_SIZE);
    put32(out + 28, PFS_SHARD_TARGET);
    out[32] = PFS_MAX_SHARDS; out[33] = PFS_PATH_MAX;
    out[34] = PFS_NAME_MAX; out[35] = PFS_MAX_HANDLES;
    put32(out + 36, 7u); /* no autoformat, raw128, atomic manifest */
    memcpy(out + 40, engine_sha256, sizeof(engine_sha256));
    return VFS_OK;
}
void vfs_packed_import_status(uint8_t drive, uint8_t out[40]) {
    memset(out, 0, 40);
    bool mounted = vfs_driver_fs.mounted();
    bool pending = mounted && vfs_packed_import_pending();
    out[0] = 1; out[1] = drive; out[2] = 3; out[3] = mounted;
    out[4] = pending; out[5] = mounted && !pending;
    out[6] = mounted && vfs_packed_import_identity(out + 8);
    out[7] = recovery_latched;
}
#endif
