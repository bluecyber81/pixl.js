#include "runtime_diag.h"
#if defined(PIXL_RUNTIME_DIAGNOSTICS)
#include "app_util_platform.h"
#include "mui_mem.h"
#include <string.h>
#ifdef PIXL_SAVE_PHASES
#include "app_timer.h"
#endif
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
#include "app_timer.h"
#endif

#if (defined(__arm__) || defined(__thumb__)) && defined(NRF52832)
#include "nrf.h"
extern uint32_t __StackLimit, __StackTop;
/* Zero until the first successful paint. Thereafter only moves towards the
 * stack limit, including when an earlier overwritten word matches again. */
static uintptr_t stack_watermark_end;

static uint32_t stack_mark(uintptr_t address) {
    return UINT32_C(0x6d91c32b) ^ (uint32_t)address;
}

static bool application_msp_valid(uintptr_t sp) {
    return (__get_CONTROL() & 2u) == 0 && __get_IPSR() == 0 &&
           sp >= (uintptr_t)&__StackLimit && sp <= (uintptr_t)&__StackTop &&
           (sp & 3u) == 0;
}

void runtime_diag_stack_init(void) {
    const uintptr_t sp = __get_MSP();
    if (stack_watermark_end || !application_msp_valid(sp)) return;
    /* First action in main, before enabling peripherals or S112. Paint only
     * below this frame, never another word after normal execution starts.
     * A preempting handler returns before this loop can write again. */
    for (uintptr_t p = (uintptr_t)&__StackLimit; p < sp; p += sizeof(uint32_t))
        *(volatile uint32_t *)p = stack_mark(p);
    stack_watermark_end = sp;
}

static uint32_t stack_min_free(void) {
    const uintptr_t sp = __get_MSP();
    if (!stack_watermark_end || !application_msp_valid(sp)) return UINT32_MAX;
    const uintptr_t limit = (uintptr_t)&__StackLimit;
    const uintptr_t end = sp < stack_watermark_end ? sp : stack_watermark_end;
    uintptr_t p = limit;
    while (p < end && *(volatile const uint32_t *)p == stack_mark(p)) p += sizeof(uint32_t);
    stack_watermark_end = p;
    return (uint32_t)(p - limit);
}
#else
void runtime_diag_stack_init(void) {}
#endif

uint32_t runtime_diag_stack_free(void) {
#if (defined(__arm__) || defined(__thumb__)) && defined(NRF52832)
    return stack_min_free();
#else
    return UINT32_MAX;
#endif
}

#ifdef BOARD_LCD
#include "app_timer.h"
/* The 10 s sample uses the existing RTC. It includes interrupts that run
 * inside the wait call and does not measure current or System OFF. */
static struct {
    uint32_t start, entered, waited;
    uint8_t percent;
    bool running;
} wait_sample = {.percent = UINT8_MAX};

void runtime_diag_wait_start(void) {
    wait_sample.start = app_timer_cnt_get();
    wait_sample.waited = 0;
    wait_sample.percent = UINT8_MAX;
    wait_sample.running = true;
}

uint8_t runtime_diag_wait_percent(void) { return wait_sample.percent; }

void runtime_diag_wait_begin(void) {
    if (wait_sample.running) wait_sample.entered = app_timer_cnt_get();
}

bool runtime_diag_wait_end(void) {
    if (!wait_sample.running) return false;
    uint32_t now = app_timer_cnt_get();
    uint32_t elapsed = app_timer_cnt_diff_compute(now, wait_sample.start);
    wait_sample.waited += app_timer_cnt_diff_compute(now, wait_sample.entered);
    if (elapsed < APP_TIMER_TICKS(10000)) return false;
    wait_sample.running = false;
    if (elapsed <= APP_TIMER_TICKS(15000) && wait_sample.waited <= elapsed)
        wait_sample.percent = (wait_sample.waited * 100u + elapsed / 2u) / elapsed;
    return true;
}
#endif

typedef struct {
    uint16_t disconnects, overflows, timeouts, allocation_failures;
    uint8_t cause, hci_reason, vfs_command;
    int32_t vfs_error;
    uint32_t free, minimum_free, largest, minimum_largest, total;
    uint32_t allocated, maximum_allocated, samples, vfs_errors;
} runtime_diag_state_t;
static runtime_diag_state_t state;
/* Separate optional ABI: the legacy PXDG snapshot and its counters are intact.
 * A number identifies one dispatched VFS wire request, including its chunk,
 * not a whole file upload or an operation in another connection/application. */
static struct {
    uint32_t session, operation, failed_session, failed_operation;
    int32_t error;
    uint16_t chunk, failed_chunk;
    uint8_t command, failed_command;
    bool active;
} vfs_operation;
_Static_assert(sizeof(vfs_operation) <= 28, "VFS operation diagnostic RAM budget");
_Static_assert(sizeof(state) <= 56, "runtime diagnostic RAM budget");
/* Volatile observations, not retained reset history or a USB/VBUS detector.
 * The bootloader may already have cleared RESETREAS bits before main(). */
static struct {
    uint32_t reset_reason;
    uint16_t voltage_mv, sleep_seconds;
    uint8_t flags;
} power_state;
_Static_assert(sizeof(power_state) <= 12, "power diagnostic RAM budget");
static struct {
    uint32_t attempts, skips, failures;
    uint16_t raw_mv;
} power_sampling;
_Static_assert(sizeof(power_sampling) <= 16, "extended power RAM budget");
static struct {
    uint32_t elapsed_ms[STARTUP_PHASE_COUNT];
    uint8_t phases;
} startup_state;
_Static_assert(sizeof(startup_state) <= 28, "startup diagnostic RAM budget");
static uint32_t storage_elapsed[2];
static uint8_t storage_mask;

/* settings_init executes synchronously before the file service can be reached. */
void runtime_diag_storage_mark(enum startup_storage_checkpoint step, uint32_t elapsed_ms) {
    if ((unsigned)step > STARTUP_JOURNAL_READY || startup_state.phases != 1u ||
        storage_mask != (1u << step) - 1u || (step && elapsed_ms < storage_elapsed[0])) return;
    storage_elapsed[step] = elapsed_ms;
    storage_mask |= (1u << step);
}

void runtime_diag_startup_mark(unsigned phase, uint32_t elapsed_ms) {
    if (phase >= STARTUP_PHASE_COUNT) return;
    CRITICAL_REGION_ENTER();
    /* Capture each phase once, in order, and reject an elapsed-time regression.
     * The caller must finish within its RTC counter span; this cannot detect
     * an entire counter revolution between two observations. */
    if (startup_state.phases == (uint8_t)((1u << phase) - 1u) &&
        (phase ? elapsed_ms >= startup_state.elapsed_ms[phase - 1u] : elapsed_ms == 0)) {
        startup_state.elapsed_ms[phase] = elapsed_ms;
        startup_state.phases |= (uint8_t)(1u << phase);
    }
    CRITICAL_REGION_EXIT();
}

void runtime_diag_boot_capture(uint32_t reset_reason) {
    /* Once, at main entry before the application's reset-reason clear. */
    if (!(power_state.flags & 1u)) {
        power_state.reset_reason = reset_reason;
        power_state.flags |= 1u;
    }
}

/* Frozen at application entry. The bootloader can have cleared some bits. */
uint32_t runtime_diag_reset_flags(void) { return power_state.reset_reason; }

static void power_sample_locked(uint16_t voltage_mv, bool valid, bool lipo, bool charging, uint16_t sleep_seconds) {
    power_state.voltage_mv = valid ? voltage_mv : 0;
    power_state.sleep_seconds = sleep_seconds;
    power_state.flags = (power_state.flags & 1u) | 2u | (valid ? 4u : 0u) |
                        (lipo ? 8u : 0u) | (valid && lipo && charging ? 16u : 0u);
}
void runtime_diag_power_sample(uint16_t voltage_mv, bool valid, bool lipo, bool charging, uint16_t sleep_seconds) {
    CRITICAL_REGION_ENTER();
    power_sample_locked(voltage_mv, valid, lipo, charging, sleep_seconds);
    /* Legacy caller did not supply a raw sample; don't expose a stale one. */
    power_sampling.raw_mv = 0;
    CRITICAL_REGION_EXIT();
}
void runtime_diag_power_sample_ex(uint16_t voltage_mv, bool valid, bool lipo, bool charging,
                                  uint16_t sleep_seconds, uint16_t raw_mv, bool skipped) {
    CRITICAL_REGION_ENTER();
    power_sample_locked(voltage_mv, valid, lipo, charging, sleep_seconds);
    if (skipped) {
        if (power_sampling.skips != UINT32_MAX) ++power_sampling.skips;
    } else {
        if (power_sampling.attempts != UINT32_MAX) ++power_sampling.attempts;
        if (!valid && power_sampling.failures != UINT32_MAX) ++power_sampling.failures;
    }
    power_sampling.raw_mv = valid ? raw_mv : 0;
    CRITICAL_REGION_EXIT();
}

static void increment16(uint16_t *value) { if (*value != UINT16_MAX) ++*value; }
static void increment32(uint32_t *value) { if (*value != UINT32_MAX) ++*value; }

void runtime_diag_ble_abort(uint8_t cause) {
    if (cause < RUNTIME_DIAG_QUEUE_OVERFLOW || cause > RUNTIME_DIAG_GATT_SERVER_TIMEOUT) return;
    CRITICAL_REGION_ENTER();
    state.cause = cause;
    if (cause == RUNTIME_DIAG_QUEUE_OVERFLOW) increment16(&state.overflows);
    if (cause == RUNTIME_DIAG_FRAGMENT_TIMEOUT || cause == RUNTIME_DIAG_GATT_CLIENT_TIMEOUT ||
        cause == RUNTIME_DIAG_GATT_SERVER_TIMEOUT) increment16(&state.timeouts);
    CRITICAL_REGION_EXIT();
}
void runtime_diag_ble_disconnected(uint8_t hci_reason) {
    CRITICAL_REGION_ENTER();
    state.hci_reason = hci_reason;
    increment16(&state.disconnects);
    CRITICAL_REGION_EXIT();
}
void runtime_diag_wire_suspend(void) { vfs_operation.active = false; }
#ifdef PIXL_SAVE_PHASES
/* Early shard allocation is experimental and opted into for one connection. */
static bool group_optimized;
#ifdef BOARD_LCD
static uint32_t staged_totals[13];
#endif
#endif
void runtime_diag_wire_disconnect(void) {
#ifdef PIXL_SAVE_PHASES
    group_optimized = false;
#ifdef BOARD_LCD
    memset(staged_totals, 0, sizeof(staged_totals));
#endif
#endif
    vfs_operation.active = false;
    increment32(&vfs_operation.session);
    vfs_operation.operation = 0;
    vfs_operation.command = 0;
    vfs_operation.chunk = 0;
}
void runtime_diag_wire_begin(uint8_t command, uint16_t chunk) {
    if (!vfs_operation.session) vfs_operation.session = 1;
    increment32(&vfs_operation.operation);
    vfs_operation.command = command;
    vfs_operation.chunk = chunk;
    vfs_operation.active = true;
}
void runtime_diag_vfs_error(uint8_t command, int32_t error) {
    if (error >= 0) return;
    CRITICAL_REGION_ENTER();
    state.vfs_command = command;
    state.vfs_error = error;
    increment32(&state.vfs_errors);
    const bool bound = vfs_operation.active && command == vfs_operation.command &&
                       vfs_operation.session != UINT32_MAX && vfs_operation.operation != UINT32_MAX;
    vfs_operation.error = error;
    vfs_operation.failed_command = command;
    vfs_operation.failed_session = bound ? vfs_operation.session : 0;
    vfs_operation.failed_operation = bound ? vfs_operation.operation : 0;
    vfs_operation.failed_chunk = bound ? vfs_operation.chunk : 0;
    CRITICAL_REGION_EXIT();
}

int32_t runtime_diag_last_vfs_error(void) {
    int32_t error;
    CRITICAL_REGION_ENTER();
    error = state.vfs_error;
    CRITICAL_REGION_EXIT();
    return error;
}

/* TLSF block payload sizes, not requested sizes or whole-system RAM usage.
 * This is O(1); walking every allocation would make the UI slower. */
void runtime_diag_heap_change(size_t old_size, size_t new_size, bool failed) {
    CRITICAL_REGION_ENTER();
    if (failed) increment16(&state.allocation_failures);
    if (old_size <= state.allocated && new_size <= UINT32_MAX - (state.allocated - old_size)) {
        state.allocated = state.allocated - (uint32_t)old_size + (uint32_t)new_size;
        if (state.allocated > state.maximum_allocated) state.maximum_allocated = state.allocated;
    }
    CRITICAL_REGION_EXIT();
}
void runtime_diag_heap_reset(void) {
    CRITICAL_REGION_ENTER();
    state.allocated = 0;
    CRITICAL_REGION_EXIT();
}
void runtime_diag_heap_sample(uint32_t total, uint32_t free, uint32_t largest) {
    if (total == 0 || free > total || largest > free) return;
    CRITICAL_REGION_ENTER();
    if (state.samples == 0 || free < state.minimum_free) state.minimum_free = free;
    if (state.samples == 0 || largest < state.minimum_largest) state.minimum_largest = largest;
    state.total = total;
    state.free = free;
    state.largest = largest;
    increment32(&state.samples);
    CRITICAL_REGION_EXIT();
}
/* Cached mount outcome and cache dimensions, serialized explicitly. Bit31 is internal/in-progress and
 * is never transmitted. Collection is synchronous foreground work, as is the
 * query; interrupts neither update nor consume these counters. */
static struct {
    uint32_t flags;
    int32_t result;
    uint32_t configure_ms, scan_ms, reads, bytes, hits, misses, bypass, errors;
    uint8_t slots, filled;
    uint16_t page_bytes;
} mount_state;
_Static_assert(sizeof(mount_state) == 44, "bounded mount diagnostics");
#define MOUNT_RECORDING (UINT32_C(1) << 31)
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
static struct {
    uint32_t ticks[MOUNT_PROFILE_COUNT], read_calls;
    uint8_t flags;
} mount_profile;
_Static_assert(sizeof(mount_profile) == 24, "bounded test mount profile");
#define PROFILE_RECORDING 128u
void runtime_diag_mount_scan_begin(void) {
    if (mount_state.flags & MOUNT_RECORDING)
        mount_profile.flags = PROFILE_RECORDING;
}
uint32_t runtime_diag_profile_begin(void) {
#if (defined(__arm__) || defined(__thumb__)) && defined(NRF52832)
    /* A flash reader in an application IRQ is not part of the mount worker. */
    if (__get_IPSR()) return UINT32_MAX;
#endif
    return mount_profile.flags & PROFILE_RECORDING ? app_timer_cnt_get() : UINT32_MAX;
}
static void profile_add(uint32_t *value, uint32_t amount) {
    if (UINT32_MAX - *value < amount) {
        *value = UINT32_MAX;
        mount_profile.flags |= 2u;
    } else *value += amount;
}
void runtime_diag_profile_end(unsigned metric, uint32_t started) {
    if (!(mount_profile.flags & PROFILE_RECORDING) || started == UINT32_MAX ||
        metric >= MOUNT_PROFILE_COUNT) return;
    profile_add(&mount_profile.ticks[metric], app_timer_cnt_diff_compute(app_timer_cnt_get(), started));
    if (metric == MOUNT_PROFILE_FLASH_READ) profile_add(&mount_profile.read_calls, 1);
}
#endif
static void mount_add(uint32_t *value, uint32_t amount) {
    if (UINT32_MAX - *value < amount) {
        *value = UINT32_MAX;
        mount_state.flags |= 8u;
    } else *value += amount;
}
void runtime_diag_mount_begin(void) {
    memset(&mount_state, 0, sizeof(mount_state));
    mount_state.flags = MOUNT_RECORDING;
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
    memset(&mount_profile, 0, sizeof(mount_profile));
#endif
}
void runtime_diag_mount_configured(uint32_t milliseconds) {
    if (!(mount_state.flags & MOUNT_RECORDING)) return;
    mount_state.configure_ms = milliseconds;
}
void runtime_diag_mount_complete(int32_t result, uint32_t scan_ms, uint8_t slots,
                                 uint8_t filled, uint16_t page_bytes) {
    if (!(mount_state.flags & MOUNT_RECORDING)) return;
    mount_state.result = result;
    mount_state.scan_ms = scan_ms;
    mount_state.slots = slots;
    mount_state.filled = filled;
    mount_state.page_bytes = page_bytes;
    mount_state.flags = (mount_state.flags & 8u) | 1u | 16u |
                        (result == 0 ? 2u : 0u) | (slots ? 4u : 0u);
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
    if (mount_profile.flags & PROFILE_RECORDING)
        mount_profile.flags = (mount_profile.flags & 2u) | 1u;
#endif
}
void runtime_diag_mount_cache(bool hit, bool eligible) {
    if (!(mount_state.flags & MOUNT_RECORDING)) return;
    mount_add(hit ? &mount_state.hits : eligible ? &mount_state.misses : &mount_state.bypass, 1);
}
void runtime_diag_mount_read(uint32_t bytes, bool success) {
    if (!(mount_state.flags & MOUNT_RECORDING)) return;
    mount_add(&mount_state.reads, 1);
    if (success) mount_add(&mount_state.bytes, bytes);
    else mount_add(&mount_state.errors, 1);
}
static void put16(uint8_t *out, uint16_t value) {
#if defined(BOARD_LCD) && defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
    __builtin_memcpy(out, &value, sizeof(value));
#else
    out[0] = (uint8_t)value; out[1] = (uint8_t)(value >> 8);
#endif
}
static void put32(uint8_t *out, uint32_t value) {
#if defined(BOARD_LCD) && defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
    /* Preserve the LE wire bytes; let the compiler select legal accesses. */
    __builtin_memcpy(out, &value, sizeof(value));
#else
    for (unsigned i = 0; i < 4; ++i) out[i] = (uint8_t)(value >> (8 * i));
#endif
}
#ifdef PIXL_SAVE_PHASES
/* Only the cooperative filesystem worker updates these values. The information
 * command also runs on that worker. Failed operations never accumulate. */
static uint32_t save_stamp[5], save_row[2][6], sync_sum[2][2], sync_work[2];
typedef struct {
    uint32_t strategy, records, files, payload;
} copy_sample_t;
_Static_assert(sizeof(copy_sample_t) == 16, "PXOC sample size");
static copy_sample_t copy_work, copy_ring[2];

bool runtime_diag_group_strategy(void) {
    return group_optimized;
}
void runtime_diag_group_plan(unsigned before, unsigned after, bool early) {
    /* At most 64 shards. The policy decision and result survive a later SET. */
    copy_work.strategy |= (before << 8) | (after << 16) | ((uint32_t)early << 1);
}
void runtime_diag_group_copied(bool file, uint32_t payload) {
    copy_work.records++;
    copy_work.files += file;
    copy_work.payload += payload;
}
void runtime_diag_save_mark(unsigned phase) {
    /* Phase 1 follows any preflight journal recovery, before staged storage work. */
    if (phase == 1) copy_work = (copy_sample_t){ .strategy = runtime_diag_group_strategy() };
    if (phase == 0) memset(sync_work, 0, sizeof(sync_work));
    save_stamp[phase] = app_timer_cnt_get();
}
void runtime_diag_sync_end(unsigned which, uint32_t start) {
    sync_work[which] += app_timer_cnt_diff_compute(app_timer_cnt_get(), start);
}
void runtime_diag_save_finish(unsigned kind, uint32_t units) {
    for (unsigned i = 0; i < 2; ++i) sync_sum[kind][i] += sync_work[i];
    uint32_t *row = save_row[kind];
    row[0]++;
    row[1] += units;
    row[2] += app_timer_cnt_diff_compute(app_timer_cnt_get(), save_stamp[0]);
    for (unsigned i = 1; i < 4; ++i)
        row[2+i] += app_timer_cnt_diff_compute(save_stamp[i], save_stamp[i-1]);
}
/* The most recent two successful stage commits, written only on the foreground
 * filesystem worker. The existing PXSP guarded and file-CLOSE totals remain independent. */
typedef struct {
    uint32_t members, total, preflight, plan, rebuild, publish, shard_sync, manifest_sync;
} staged_sample_t;
_Static_assert(sizeof(staged_sample_t) == 32, "PXSG record wire size");
static staged_sample_t staged_samples[2];
static uint32_t staged_sequence;

#ifdef BOARD_LCD
static __attribute__((noinline,noclone)) void staged_add(unsigned i, uint32_t add) {
    uint32_t previous = staged_totals[i], next = previous + add;
    staged_totals[i] = next < previous ? UINT32_MAX : next;
}

bool runtime_diag_staged_totals_snapshot(uint8_t *out, size_t capacity) {
    /* Fixed 68-byte LE frame, only on the cooperative filesystem worker. */
    if (!out || capacity < 68) return false;
    memcpy(out, "PXGT\x01\x44\0\0", 8);
    put32(out + 8, APP_TIMER_CLOCK_FREQ / (APP_TIMER_CONFIG_RTC_FREQUENCY + 1u));
    put32(out + 12, vfs_operation.session);
    memcpy(out + 16, staged_totals, sizeof(staged_totals));
    return true;
}
#endif

void runtime_diag_staged_finish(unsigned members) {
    staged_sample_t *sample = &staged_samples[staged_sequence & 1u];
    sample->members = members;
    const uint32_t finished = app_timer_cnt_get();
    sample->total = app_timer_cnt_diff_compute(finished, save_stamp[0]);
    sample->preflight = app_timer_cnt_diff_compute(save_stamp[1], save_stamp[0]);
    sample->plan = app_timer_cnt_diff_compute(save_stamp[4], save_stamp[1]);
    sample->rebuild = app_timer_cnt_diff_compute(save_stamp[2], save_stamp[4]);
    sample->publish = app_timer_cnt_diff_compute(save_stamp[3], save_stamp[2]);
    sample->shard_sync = sync_work[0];
    sample->manifest_sync = sync_work[1];
#ifdef BOARD_LCD
    /* Capture only successful groups. Reuse its wire-order sample; the
     * independent detail ring and its sequence remain unchanged. */
    _Static_assert(offsetof(staged_sample_t, manifest_sync) == 28, "PXGT sample layout");
    for (unsigned i = 0; i < 8; ++i) {
        uint32_t word;
        __builtin_memcpy(&word, (const uint8_t *)sample + i * 4, sizeof(word));
        staged_add(1 + i, word);
    }
    staged_add(0, 1);
    staged_add(9, app_timer_cnt_diff_compute(finished, save_stamp[3]));
    staged_add(10, copy_work.records);
    staged_add(11, copy_work.files);
    staged_add(12, copy_work.payload);
#endif
    copy_ring[staged_sequence & 1u] = copy_work;
    staged_sequence++;
}

void runtime_diag_group_copy_snapshot(uint8_t *out, const uint8_t *selection) {
    if (selection) group_optimized = *selection != 0;
    memcpy(out, "PXOC\x01\x2c\0\0", 8);
    out[6] = runtime_diag_group_strategy();
    put32(out + 8, staged_sequence);
    memcpy(out + 12, copy_ring, sizeof(copy_ring));
}

bool runtime_diag_staged_snapshot(uint8_t *out, size_t capacity) {
    if (!out || capacity < 80) return false;
    memcpy(out, "PXSG\x01\x50\0\0", 8);
    put32(out + 8, APP_TIMER_CLOCK_FREQ / (APP_TIMER_CONFIG_RTC_FREQUENCY + 1u));
    put32(out + 12, staged_sequence);
    memcpy(out + 16, staged_samples, sizeof(staged_samples));
    return true;
}

bool runtime_diag_save_snapshot(uint8_t *out, size_t capacity) {
    if (!out || capacity < 76) return false;
    memcpy(out, "PXSP\x01\x4c\0\0", 8);
    put32(out + 8, APP_TIMER_CLOCK_FREQ / (APP_TIMER_CONFIG_RTC_FREQUENCY + 1u));
    /* nRF52832 is little endian. memcpy allows an unaligned output frame. */
    memcpy(out + 12, save_row, sizeof(save_row));
    memcpy(out + 60, sync_sum, sizeof(sync_sum));
    return true;
}
#endif

bool runtime_diag_startup_snapshot(uint8_t *out, size_t capacity, bool detail) {
    if (!out || capacity < (detail ? STARTUP_STORAGE_DIAG_SIZE : STARTUP_DIAG_SIZE)) return false;
    memset(out, 0, STARTUP_DIAG_SIZE);
    memcpy(out, "PXST", 4);
    out[4] = detail ? 2 : 1;
    out[5] = detail ? STARTUP_STORAGE_DIAG_SIZE : STARTUP_DIAG_SIZE;
    if (detail) {
        out[7] = storage_mask;
        put32(out + 32, storage_elapsed[0]);
        put32(out + 36, storage_elapsed[1]);
    }
    CRITICAL_REGION_ENTER();
    out[6] = startup_state.phases;
    /* Empty requests keep the original six markers and reserved byte. */
#if defined(BOARD_LCD) && defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
    _Static_assert(sizeof(startup_state.elapsed_ms) == 24, "PXST startup layout");
    __builtin_memcpy(out + 8, startup_state.elapsed_ms, sizeof(startup_state.elapsed_ms));
#else
    for (unsigned phase = 0; phase < STARTUP_PHASE_COUNT; ++phase)
        put32(out + 8 + 4 * phase, startup_state.elapsed_ms[phase]);
#endif
    CRITICAL_REGION_EXIT();
    return true;
}
bool runtime_diag_startup_mount_snapshot(uint8_t *out, size_t capacity) {
    if (!out || capacity < STARTUP_MOUNT_DIAG_SIZE) return false;
    if (!runtime_diag_startup_snapshot(out, capacity, true)) return false;
    out[4] = 3;
    out[5] = STARTUP_MOUNT_DIAG_SIZE;
    memset(out + 40, 0, 40);
    if (!(mount_state.flags & 1u) || (mount_state.flags & MOUNT_RECORDING)) return true;
#if defined(BOARD_LCD) && defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
    _Static_assert(offsetof(__typeof__(mount_state), slots) == 40, "PXST mount layout");
    __builtin_memcpy(out + 40, &mount_state, 40);
#else
    put32(out + 40, mount_state.flags);
    put32(out + 44, (uint32_t)mount_state.result);
    put32(out + 48, mount_state.configure_ms);
    put32(out + 52, mount_state.scan_ms);
    put32(out + 56, mount_state.reads);
    put32(out + 60, mount_state.bytes);
    put32(out + 64, mount_state.hits);
    put32(out + 68, mount_state.misses);
    put32(out + 72, mount_state.bypass);
    put32(out + 76, mount_state.errors);
#endif
    return true;
}
bool runtime_diag_startup_cache_snapshot(uint8_t *out, size_t capacity) {
    if (capacity < STARTUP_CACHE_DIAG_SIZE || !runtime_diag_startup_mount_snapshot(out, capacity))
        return false;
    out[4] = 4;
    out[5] = STARTUP_CACHE_DIAG_SIZE;
    out[80] = mount_state.slots;
    out[81] = mount_state.filled;
    put16(out + 82, mount_state.page_bytes);
    return true;
}
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
bool runtime_diag_startup_profile_snapshot(uint8_t *out, size_t capacity) {
    if (capacity < STARTUP_PROFILE_DIAG_SIZE || !runtime_diag_startup_cache_snapshot(out, capacity))
        return false;
    out[4] = 5;
    out[5] = STARTUP_PROFILE_DIAG_SIZE;
    memset(out + 84, 0, STARTUP_PROFILE_DIAG_SIZE - 84);
    put32(out + 84, 4u | ((mount_profile.flags & 1u) ? mount_profile.flags & 3u : 0u));
    put32(out + 88, APP_TIMER_CLOCK_FREQ / (APP_TIMER_CONFIG_RTC_FREQUENCY + 1u));
    if (!(mount_profile.flags & 1u)) return true;
#if defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
    _Static_assert(offsetof(__typeof__(mount_profile), flags) == 20, "PXST profile layout");
    __builtin_memcpy(out + 92, &mount_profile, 20);
#else
    for (unsigned i = 0; i < MOUNT_PROFILE_COUNT; i++)
        put32(out + 92 + 4u*i, mount_profile.ticks[i]);
    put32(out + 108, mount_profile.read_calls);
#endif
    return true;
}
#endif
static bool power_snapshot(uint8_t *out, size_t capacity, bool extended) {
    const size_t size = extended ? POWER_DIAG_V2_SIZE : POWER_DIAG_SIZE;
    if (!out || capacity < size) return false;
    memset(out, 0, size);
    memcpy(out, "PXPD", 4);
    out[4] = extended ? 2 : 1;
    out[5] = size;
    CRITICAL_REGION_ENTER();
    out[6] = power_state.flags;
    put32(out + 8, power_state.reset_reason);
    put16(out + 12, power_state.voltage_mv);
    put16(out + 14, power_state.sleep_seconds);
    if (extended) {
#if defined(BOARD_LCD) && defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
        _Static_assert(offsetof(__typeof__(power_sampling), raw_mv) == 12, "PXPD sampling layout");
        __builtin_memcpy(out + 16, &power_sampling, 14);
#else
        put32(out + 16, power_sampling.attempts);
        put32(out + 20, power_sampling.skips);
        put32(out + 24, power_sampling.failures);
        put16(out + 28, power_sampling.raw_mv);
#endif
    }
    CRITICAL_REGION_EXIT();
    return true;
}
bool runtime_diag_power_snapshot(uint8_t *out, size_t capacity) {
    return power_snapshot(out, capacity, false);
}
bool runtime_diag_power_snapshot_v2(uint8_t *out, size_t capacity) {
    return power_snapshot(out, capacity, true);
}
bool runtime_diag_vfs_operation_snapshot(uint8_t *out, size_t capacity) {
    if (!out || capacity < VFS_OPERATION_DIAG_SIZE) return false;
    /* The protocol lifecycle and VFS failures are serialized in foreground.
     * Keep an atomic snapshot for callers also observing the legacy counters. */
    CRITICAL_REGION_ENTER();
    memset(out, 0, VFS_OPERATION_DIAG_SIZE);
    memcpy(out, "PXVO", 4);
    out[4] = 1;
    out[5] = VFS_OPERATION_DIAG_SIZE;
    out[6] = (vfs_operation.operation ? 1u : 0u) | (vfs_operation.error < 0 ? 2u : 0u) |
             (vfs_operation.failed_operation ? 4u : 0u) |
             (vfs_operation.session == UINT32_MAX || vfs_operation.operation == UINT32_MAX ? 8u : 0u);
    out[7] = vfs_operation.command;
#if defined(BOARD_LCD) && defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
    _Static_assert(offsetof(__typeof__(vfs_operation), failed_chunk) == 22, "PXVO state layout");
    __builtin_memcpy(out + 8, &vfs_operation, 20);
#else
    put32(out + 8, vfs_operation.session);
    put32(out + 12, vfs_operation.operation);
    put32(out + 16, vfs_operation.failed_session);
    put32(out + 20, vfs_operation.failed_operation);
    put32(out + 24, (uint32_t)vfs_operation.error);
#endif
    put16(out + 28, vfs_operation.failed_chunk);
    out[30] = vfs_operation.failed_command;
    CRITICAL_REGION_EXIT();
    return true;
}

bool runtime_diag_snapshot(uint8_t *out, size_t capacity) {
    if (out == NULL || capacity < RUNTIME_DIAG_SIZE) return false;
    /* Foreground-only query. Monitoring samples the pool without allocation. */
    mui_mem_monitor_t memory;
    mui_mem_monitor(&memory);
    runtime_diag_state_t saved;
    CRITICAL_REGION_ENTER();
    saved = state;
    CRITICAL_REGION_EXIT();
    memset(out, 0, RUNTIME_DIAG_SIZE);
    memcpy(out, "PXDG", 4);
    out[4] = 1;
    out[5] = RUNTIME_DIAG_SIZE;
    out[6] = (memory.total_size ? 1u : 0u) | (saved.samples ? 2u : 0u) |
             (saved.disconnects ? 32u : 0u) | (saved.vfs_errors ? 64u : 0u);
    out[7] = saved.cause;
    out[8] = saved.hci_reason;
    out[9] = saved.vfs_command;
#if defined(BOARD_LCD) && defined(__BYTE_ORDER__) && __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__
    _Static_assert(offsetof(runtime_diag_state_t, cause) == 8, "PXDG counters layout");
    __builtin_memcpy(out + 12, &saved, 8);
#else
    put16(out + 12, saved.disconnects);
    put16(out + 14, saved.overflows);
    put16(out + 16, saved.timeouts);
    put16(out + 18, saved.allocation_failures);
#endif
    put32(out + 20, (uint32_t)saved.vfs_error);
    put32(out + 24, memory.free_size);
    put32(out + 28, saved.samples ? saved.minimum_free : UINT32_MAX);
    put32(out + 32, memory.free_biggest_size);
    put32(out + 36, saved.samples ? saved.minimum_largest : UINT32_MAX);
    put32(out + 40, memory.total_size);
    put32(out + 44, saved.maximum_allocated);
    put32(out + 48, UINT32_MAX);
#if defined(__arm__) || defined(__thumb__)
    extern uint32_t __StackLimit, __StackTop;
    uintptr_t low = (uintptr_t)&__StackLimit, high = (uintptr_t)&__StackTop;
    if (high > low && high - low <= UINT32_MAX) {
        put32(out + 48, (uint32_t)(high - low));
        out[6] |= 4u;
    }
#endif
    put32(out + 52, UINT32_MAX);
#if (defined(__arm__) || defined(__thumb__)) && defined(NRF52832)
    uint32_t free_stack = stack_min_free();
    if (free_stack != UINT32_MAX) {
        put32(out + 52, free_stack);
        out[6] |= 8u;
    }
#endif
    put32(out + 56, saved.samples);
    put32(out + 60, saved.vfs_errors);
    return true;
}
#endif
