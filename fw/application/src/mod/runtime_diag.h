#ifndef RUNTIME_DIAG_H
#define RUNTIME_DIAG_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef PIXL_SAVE_PHASES
/* Last completed successful writes summed since application restart (mod 2^32). */
void runtime_diag_save_mark(unsigned phase);
void runtime_diag_sync_end(unsigned which, uint32_t start);
void runtime_diag_save_finish(unsigned kind, uint32_t units);
bool runtime_diag_save_snapshot(uint8_t *out, size_t capacity);
void runtime_diag_staged_finish(unsigned members);
bool runtime_diag_group_strategy(void);
void runtime_diag_group_plan(unsigned before, unsigned after, bool early);
void runtime_diag_group_copied(bool file, uint32_t payload);
void runtime_diag_group_copy_snapshot(uint8_t *out, const uint8_t *selection);
bool runtime_diag_staged_snapshot(uint8_t *out, size_t capacity);
#ifdef BOARD_LCD
bool runtime_diag_staged_totals_snapshot(uint8_t *out, size_t capacity);
#endif
#endif

/* Optional LCD diagnostics. No files, addresses, payloads or persistent state. */
#define RUNTIME_DIAG_SIZE 64u
#define VFS_OPERATION_DIAG_SIZE 32u
#define POWER_DIAG_SIZE 16u
#define POWER_DIAG_V2_SIZE 30u
#define STARTUP_DIAG_SIZE 32u
#define STARTUP_STORAGE_DIAG_SIZE 40u
#define STARTUP_MOUNT_DIAG_SIZE 80u
#define STARTUP_CACHE_DIAG_SIZE 84u
#define STARTUP_PROFILE_DIAG_SIZE 112u
/* RTC ticks during the actual PackedFS scan. INDEX includes nested flash/CRC;
 * totals overlap and are not a partition of CPU or elapsed mount time. */
enum runtime_diag_mount_profile_metric {
    MOUNT_PROFILE_FLASH_WAIT, MOUNT_PROFILE_FLASH_READ,
    MOUNT_PROFILE_CRC, MOUNT_PROFILE_INDEX, MOUNT_PROFILE_COUNT
};
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS)) && defined(PIXL_RUNTIME_DIAGNOSTICS)
void runtime_diag_mount_scan_begin(void);
uint32_t runtime_diag_profile_begin(void);
void runtime_diag_profile_end(unsigned metric, uint32_t started);
bool runtime_diag_startup_profile_snapshot(uint8_t *out, size_t capacity);
#else
static inline void runtime_diag_mount_scan_begin(void) {}
static inline uint32_t runtime_diag_profile_begin(void) { return UINT32_MAX; }
static inline void runtime_diag_profile_end(unsigned metric, uint32_t started) {
    (void)metric; (void)started;
}
static inline bool runtime_diag_startup_profile_snapshot(uint8_t *out, size_t capacity) {
    (void)out; (void)capacity; return false;
}
#endif
enum startup_storage_checkpoint { STARTUP_MOUNT_READY, STARTUP_JOURNAL_READY };

/* Milliseconds since the application starts storage initialization. This does
 * not measure bootloader/early SDK time or the panel's physical response. */
enum runtime_diag_startup_phase {
    STARTUP_STORAGE_BEGIN = 0,
    STARTUP_STORAGE_DONE,
    STARTUP_DISPLAY_BEGIN,
    STARTUP_DISPLAY_DONE,
    STARTUP_LAUNCHER_DONE,
    STARTUP_DISPATCH_DONE,
    STARTUP_PHASE_COUNT
};
enum runtime_diag_cause {
    RUNTIME_DIAG_NONE = 0,
    RUNTIME_DIAG_QUEUE_OVERFLOW = 1,
    RUNTIME_DIAG_FRAGMENT_TIMEOUT = 2,
    RUNTIME_DIAG_PROTOCOL = 3,
    RUNTIME_DIAG_TX_FAILURE = 4,
    RUNTIME_DIAG_GATT_CLIENT_TIMEOUT = 5,
    RUNTIME_DIAG_GATT_SERVER_TIMEOUT = 6
};
#define RUNTIME_DIAG_BAD_REQUEST (-1000)
#define RUNTIME_DIAG_BAD_STATE (-1001)

#if defined(PIXL_RUNTIME_DIAGNOSTICS)
void runtime_diag_stack_init(void);
uint32_t runtime_diag_stack_free(void);
/* Foreground-only estimate of time in event wait. No ADC or wakeup timer. */
void runtime_diag_wait_start(void);
uint8_t runtime_diag_wait_percent(void);
void runtime_diag_wait_begin(void);
bool runtime_diag_wait_end(void);
/* The two successful milestones occur once in settings_init during startup. */
void startup_storage_checkpoint(enum startup_storage_checkpoint step);
void runtime_diag_storage_mark(enum startup_storage_checkpoint step, uint32_t elapsed_ms);
/* Foreground-only latest actual mount; no file contents or persistent writes. */
void runtime_diag_mount_begin(void);
void runtime_diag_mount_configured(uint32_t milliseconds);
void runtime_diag_mount_complete(int32_t result, uint32_t scan_ms, uint8_t slots,
                                 uint8_t filled, uint16_t page_bytes);
void runtime_diag_mount_cache(bool hit, bool eligible);
void runtime_diag_mount_read(uint32_t bytes, bool success);
bool runtime_diag_startup_mount_snapshot(uint8_t *out, size_t capacity);
bool runtime_diag_startup_cache_snapshot(uint8_t *out, size_t capacity);
void runtime_diag_boot_capture(uint32_t reset_reason);
uint32_t runtime_diag_reset_flags(void);
void runtime_diag_startup_mark(unsigned phase, uint32_t elapsed_ms);
bool runtime_diag_startup_snapshot(uint8_t *out, size_t capacity, bool detail);
void runtime_diag_power_sample(uint16_t voltage_mv, bool valid, bool lipo, bool charging, uint16_t sleep_seconds);
bool runtime_diag_power_snapshot(uint8_t *out, size_t capacity);
/* Once per battery timer decision (including initial sample). All counters
 * saturate and live only until application restart. No new ADC conversion. */
void runtime_diag_power_sample_ex(uint16_t voltage_mv, bool valid, bool lipo, bool charging,
                                  uint16_t sleep_seconds, uint16_t raw_mv, bool skipped);
bool runtime_diag_power_snapshot_v2(uint8_t *out, size_t capacity);
void runtime_diag_ble_abort(uint8_t cause);
void runtime_diag_ble_disconnected(uint8_t hci_reason);
/* Foreground protocol lifecycle; only dispatched VFS requests get an operation
 * number. No path, contents, device identity or persistent writes are retained. */
void runtime_diag_wire_suspend(void);
void runtime_diag_wire_begin(uint8_t command, uint16_t chunk);
void runtime_diag_wire_disconnect(void);
bool runtime_diag_vfs_operation_snapshot(uint8_t *out, size_t capacity);
void runtime_diag_vfs_error(uint8_t command, int32_t error);
/* Most recent recorded VFS command failure since boot. Zero means none recorded. */
int32_t runtime_diag_last_vfs_error(void);
void runtime_diag_heap_change(size_t old_size, size_t new_size, bool failed);
void runtime_diag_heap_reset(void);
void runtime_diag_heap_sample(uint32_t total, uint32_t free, uint32_t largest);
bool runtime_diag_snapshot(uint8_t *out, size_t capacity);
#else
static inline void runtime_diag_stack_init(void) {}
static inline void startup_storage_checkpoint(enum startup_storage_checkpoint step) { (void)step; }
static inline void runtime_diag_mount_begin(void) {}
static inline void runtime_diag_mount_configured(uint32_t ms) { (void)ms; }
static inline void runtime_diag_mount_complete(int32_t r, uint32_t ms, uint8_t slots, uint8_t filled, uint16_t bytes) {
    (void)r; (void)ms; (void)slots; (void)filled; (void)bytes;
}
static inline void runtime_diag_mount_cache(bool hit, bool eligible) { (void)hit; (void)eligible; }
static inline void runtime_diag_mount_read(uint32_t bytes, bool success) { (void)bytes; (void)success; }
static inline bool runtime_diag_startup_mount_snapshot(uint8_t *out, size_t capacity) {
    (void)out; (void)capacity; return false;
}
static inline bool runtime_diag_startup_cache_snapshot(uint8_t *out, size_t capacity) {
    (void)out; (void)capacity; return false;
}
static inline void runtime_diag_boot_capture(uint32_t reason) { (void)reason; }
static inline void runtime_diag_startup_mark(unsigned phase, uint32_t elapsed_ms) {
    (void)phase; (void)elapsed_ms;
}
static inline bool runtime_diag_startup_snapshot(uint8_t *out, size_t capacity, bool detail) {
    (void)detail; (void)out; (void)capacity; return false;
}
static inline void runtime_diag_power_sample(uint16_t mv, bool valid, bool lipo, bool charging, uint16_t seconds) {
    (void)mv; (void)valid; (void)lipo; (void)charging; (void)seconds;
}
static inline void runtime_diag_power_sample_ex(uint16_t mv, bool valid, bool lipo, bool charging,
                                                 uint16_t seconds, uint16_t raw_mv, bool skipped) {
    (void)mv; (void)valid; (void)lipo; (void)charging; (void)seconds; (void)raw_mv; (void)skipped;
}
static inline bool runtime_diag_power_snapshot_v2(uint8_t *out, size_t capacity) {
    (void)out; (void)capacity; return false;
}
static inline bool runtime_diag_power_snapshot(uint8_t *out, size_t capacity) {
    (void)out; (void)capacity; return false;
}
static inline void runtime_diag_ble_abort(uint8_t cause) { (void)cause; }
static inline void runtime_diag_ble_disconnected(uint8_t reason) { (void)reason; }
static inline void runtime_diag_wire_suspend(void) {}
static inline void runtime_diag_wire_begin(uint8_t command, uint16_t chunk) { (void)command; (void)chunk; }
static inline void runtime_diag_wire_disconnect(void) {}
static inline bool runtime_diag_vfs_operation_snapshot(uint8_t *out, size_t capacity) {
    (void)out; (void)capacity; return false;
}
static inline void runtime_diag_vfs_error(uint8_t command, int32_t error) { (void)command; (void)error; }
static inline void runtime_diag_heap_change(size_t old_size, size_t new_size, bool failed) {
    (void)old_size; (void)new_size; (void)failed;
}
static inline void runtime_diag_heap_reset(void) {}
static inline void runtime_diag_heap_sample(uint32_t total, uint32_t free, uint32_t largest) {
    (void)total; (void)free; (void)largest;
}
static inline bool runtime_diag_snapshot(uint8_t *out, size_t capacity) {
    (void)out; (void)capacity; return false;
}
#endif
#endif
