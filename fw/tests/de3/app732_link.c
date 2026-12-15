/* Test App732 from queue to NTAG slot. No actual radio or flash access. */
#include <assert.h>
#include <stdio.h>
#include <string.h>
#define BOARD_LCD 1
#include "mod/df/df_buffer.h"
#include "mod/ble/ble_work.h"
#include "mod/ble/ble_amiibolink.h"
#include "ntag/ntag_def.h"
#define MAX_MTU_DAT_SIZE BLE_WORK_DATA_SIZE
#define CRITICAL_REGION_ENTER()
#define CRITICAL_REGION_EXIT()
#define NRF_LOG_INFO(...)
#define NRF_LOG_WARNING(...)
#define NRF_LOG_HEXDUMP_DEBUG(...)
#define RUNTIME_DIAG_QUEUE_OVERFLOW 1
#define RUNTIME_DIAG_PROTOCOL 2
static void runtime_diag_ble_abort(unsigned reason) { assert(0); }
#include "queue.inc"

typedef void *ntag_update_cb_t;
static bool ntag_emu_prepare_change(void);
static void ntag_emu_set_uuid_only(const ntag_t *tag);
#include "tag.inc"
static bool ntag_emu_prepare_change(void) { return !ntag_emu_save_pending(); }
static void ntag_emu_set_uuid_only(const ntag_t *tag) { assert(tag == &ntag_emu.ntag); }

/* Identity transform exercises V2 framing, decode failures and packet key lifetime.
 * It does not test the Nordic AES implementation. */
enum { NRF_SUCCESS, NRF_CRYPTO_ENCRYPT, NRF_CRYPTO_DECRYPT };
typedef int ret_code_t, nrf_crypto_aes_context_t;
static int g_nrf_crypto_aes_ecb_128_info;
static bool reject_crypto;
static int nrf_crypto_aes_crypt(int *ctx, int *info, int action, uint8_t *key, void *iv,
                                uint8_t *src, size_t n, uint8_t *dst, size_t *written) {
    assert(key[14] == 41 && key[15] == 87 && n % 16 == 0 && n <= *written);
    if (action == NRF_CRYPTO_DECRYPT && reject_crypto) return 1;
    memcpy(dst, src, n);
    *written = n;
    return NRF_SUCCESS;
}
static void utils_get_device_id(uint8_t *data) { assert(0); }
static void ble_nus_tx_data(const void *p, size_t n);
#include "link.inc"

typedef struct { uint8_t index, max_size; } amiibolink_view_t;
typedef struct { ble_amiibolink_mode_t amiibolink_mode; amiibolink_view_t *p_amiibolink_view; } app_amiibolink_t;
typedef struct { ble_amiibolink_mode_t amiibolink_mode; } settings_data_t;
static amiibolink_view_t view = {.max_size = 26};
static app_amiibolink_t app = {BLE_AMIIBOLINK_MODE_NTAG, &view};
static settings_data_t settings;
static bool reject_switch, reject_write;
static unsigned writes, switches;
static uint8_t slot[NTAG_DATA_SIZE];
#define VFS_MAX_PATH_LEN 64
#define VFS_DRIVE_EXT 1
#define DEFAULT_NTAG_INDEX 99
#define mui_update(m) ((void)0)
static int32_t write_slot(char *path, uint8_t *src, size_t len) {
    assert(!strcmp(path, "/amiibolink/99.bin") && len == sizeof(slot));
    ++writes;
    if (reject_write) return -1;
    memcpy(slot, src, len);
    return (int32_t)len;
}
typedef struct { int32_t (*write_file_data)(char *, uint8_t *, size_t); } vfs_driver_t;
static vfs_driver_t driver = {write_slot};
static vfs_driver_t *vfs_get_driver(int n) { return &driver; }
static settings_data_t *settings_get_data(void) { return &settings; }
static void ntag_reload(app_amiibolink_t *owner, int i) { assert(0); }
static bool amiibolink_scene_switch_mode(app_amiibolink_t *owner, ble_amiibolink_mode_t mode, int i) {
    ++switches;
    if (reject_switch) return false;
    owner->amiibolink_mode = mode;
    ble_amiibolink_set_mode(mode);
    return true;
}
#include "slots.inc"

enum { NO_REPLY = -1, LOOP_OK = 0, LOOP_REJECT = 1 };
static int reply;
static unsigned seq;
static bool loop(void) { return m_ver == BLE_AMILOOP; }
static void ble_nus_tx_data(const void *p, size_t n) {
    assert(reply == NO_REPLY);
    const uint8_t *bytes = p;
    if (loop()) {
        assert(n == 5 && bytes[0] == 2 && bytes[1] == 1 && bytes[4] == 3);
        assert(bytes[3] == (bytes[1] ^ bytes[2]));
        reply = bytes[2];
    } else {
        if (m_ver == BLE_AMIIBOLINK_VER_V2) {
            assert(n == sizeof(link_data_t) && bytes[0] == 41 && bytes[1] == 87);
            assert(bytes[2] == 16 && bytes[3] == 2);
            bytes += 4;
        } else assert(n == 2);
        reply = bytes[0] | (bytes[1] << 8);
    }
}
static int deliver(const uint8_t *bytes, size_t n) {
    reply = NO_REPLY;
    assert(ble_work_receive(bytes, n));
    ble_work_process(NULL);
    return reply;
}
static int command(uint16_t code, unsigned data_len, unsigned declared_len) {
    uint8_t wire[BLE_WORK_DATA_SIZE] = {41, 87};
    uint8_t *cmd = wire + 4;
    cmd[0] = (uint8_t)code;
    cmd[1] = code >> 8;
    unsigned n = 2;
    if (code == 0xAADD) {
        assert(data_len <= 236);
        cmd[3] = declared_len;
        memset(cmd + 4, 0xa5, data_len);
        n = data_len + 4;
    } else if (code == 0xB1A1) {
        cmd[2] = BLE_AMIIBOLINK_MODE_RANDOM;
        n = 3;
    }
    if (m_ver == BLE_AMIIBOLINK_VER_V1) return deliver(cmd, n);
    wire[2] = (n + 15) & ~15u;
    wire[3] = n;
    return deliver(wire, wire[2] + 4);
}
static int loop_frame(unsigned n, unsigned end, bool corrupt) {
    assert(n <= 240);
    uint8_t packet[247] = {2, n + 3, 0x87, end, seq++};
    memset(packet + 5, 0xa5, n);
    packet[n + 5] = get_xor(packet + 1, n + 4) ^ corrupt;
    packet[n + 6] = 3;
    return deliver(packet, n + 7);
}
static void begin(unsigned first) {
    seq = first;
    if (!loop()) assert(command(0xACAC, 0, 0) == 0xCACA);
}
static int append(unsigned count) {
    return loop() ? loop_frame(count, 0, false) : command(0xAADD, count, count);
}
static void prefix(unsigned n) {
    while (n) {
        unsigned chunk = n > 16 ? 16 : n;
        assert(append(chunk) == (loop() ? LOOP_OK : 0xDDAA));
        n -= chunk;
    }
}
static int finish(void) {
    return loop() ? loop_frame(0, 1, false) : command(0xDDCC, 0, 0);
}
static void setup(ble_amiibolink_ver_t protocol) {
    ntag_emu = (ntag_emu_t){.update_cb = &app};
    memset(slot, 0xcd, sizeof(slot));
    memset(ntag_emu.ntag.data, 0xcd, sizeof(ntag_emu.ntag.data));
    reject_switch = reject_write = reject_crypto = false;
    switches = writes = 0;
    app.amiibolink_mode = BLE_AMIIBOLINK_MODE_NTAG;
    ble_amiibolink_set_event_handler(amiibolink_scene_ble_event_handler, &app);
    ble_amiibolink_set_version(protocol);
    ble_amiibolink_set_mode(app.amiibolink_mode);
    ble_work_set_handlers(ble_amiibolink_received_data, NULL);
    ble_work_connected();
    ble_work_process(ble_amiibolink_reset_transfer);
}
static void check_data(unsigned n) {
    assert(writes == !!n && ntag_emu.generation == !!n);
    for (unsigned i = 0; i < sizeof(slot); ++i) {
        uint8_t expected = n ? (i < n ? 0xa5 : 0) : 0xcd;
        assert(slot[i] == expected && ntag_emu.ntag.data[i] == expected);
    }
}
static void rejected(void) {
    assert(finish() == (loop() ? LOOP_REJECT : NO_REPLY));
    check_data(0);
}
static void sizes(ble_amiibolink_ver_t protocol) {
    static const unsigned cases[][2] = {
        {532, 0}, {540, 0}, {572, 0}, {532, 41}, {540, 33}, {572, 1}, {572, 16}
    };
    for (unsigned i = 0; i < sizeof(cases) / sizeof(*cases); ++i) {
        setup(protocol);
        begin(0);
        unsigned n = cases[i][0], extra = cases[i][1];
        prefix(n);
        if (extra) {
            assert(append(extra) == (loop() ? LOOP_REJECT : NO_REPLY));
            rejected();
            begin(0);
            prefix(540);
            n = 540;
        }
        assert(finish() == (loop() ? LOOP_OK : 0xCCDD));
        check_data(n);
    }
}
static void amiloop(void) {
    for (unsigned first = 0; first <= 1; ++first) {
        for (unsigned fault = 0; fault < 6; ++fault) {
            setup(BLE_AMILOOP);
            begin(first);
            prefix(532);
            switch (fault) {
            case 0: assert(loop_frame(1, 1, false) == LOOP_REJECT); break;     /* 533 */
            case 1: assert(loop_frame(41, 1, false) == LOOP_REJECT); break;    /* 573 */
            case 2: assert(loop_frame(8, 2, false) == LOOP_REJECT); break;
            case 3: assert(loop_frame(8, 1, true) == LOOP_REJECT); break;
            case 4: ++seq; assert(loop_frame(8, 1, false) == LOOP_REJECT); break;
            case 5: --seq; assert(loop_frame(8, 1, false) == LOOP_REJECT); break;
            }
            rejected();
            assert(append(240) == LOOP_REJECT && append(240) == LOOP_REJECT);
            assert(loop_frame(60, 1, false) == LOOP_REJECT);
            check_data(0);
            begin(first);
            assert(append(240) == LOOP_OK && append(240) == LOOP_OK);
            assert(loop_frame(60, 1, false) == LOOP_OK);
            check_data(540);
        }
    }
}
static void frame(ble_amiibolink_ver_t protocol) {
    for (int fault = 0; fault < (protocol == BLE_AMIIBOLINK_VER_V2 ? 4 : 2); ++fault) {
        setup(protocol);
        begin(0);
        prefix(532);
        const uint8_t bad[20] = {41, 87, 15, 2};
        switch (fault) {
        case 0: assert(command(0xAADD, 8, 9) == NO_REPLY); break;
        case 1: assert(deliver(bad, 1) == NO_REPLY); break;
        case 2: assert(deliver(bad, sizeof(bad)) == NO_REPLY); break;
        case 3:
            reject_crypto = true;
            assert(command(0xAADD, 8, 8) == NO_REPLY);
            reject_crypto = false;
            break;
        }
        rejected();
        assert(command(0xBCBC, 0, 0) == NO_REPLY);
        assert(append(8) == NO_REPLY);
        rejected();
    }
}
static void owner(ble_amiibolink_ver_t protocol) {
    for (int fault = 0; fault < 3; ++fault) {
        setup(protocol);
        begin(0);
        prefix(540);
        if (fault == 2) {
            ble_work_disconnected();
            ble_work_connected();
            ble_work_process(ble_amiibolink_reset_transfer);
        } else {
            reject_switch = fault == 0;
            if (loop()) {
                const uint8_t mode[] = {2, 2, 0x8A, 0, 0x88, 3};
                assert(deliver(mode, sizeof(mode)) == (reject_switch ? LOOP_REJECT : LOOP_OK));
            } else assert(command(0xB1A1, 0, 0) == (reject_switch ? NO_REPLY : 0xA1B1));
            assert(switches == 1);
        }
        rejected();
    }
    setup(protocol);
    begin(0);
    prefix(540);
    reject_write = true;
    assert(finish() == (loop() ? LOOP_REJECT : NO_REPLY));
    assert(writes == 1 && ntag_emu_save_pending() && ntag_emu.dirty && ntag_emu.paused);
    assert(!m_transfer_active && ntag_emu.ntag.data[539] == 0xa5 && slot[539] == 0xcd);
    ble_amiibolink_reset_transfer();
    assert(ntag_emu_save_pending() && ntag_emu.ntag.data[539] == 0xa5);
    reject_write = false;
    assert(ntag_update(&app, DEFAULT_NTAG_INDEX, &ntag_emu.ntag));
    assert(writes == 2 && slot[539] == 0xa5);
}
int main(int argc, char **argv) {
    assert(argc == 2);
    if (!strcmp(argv[1], "loop")) amiloop();
    else for (unsigned v = BLE_AMIIBOLINK_VER_V1; v <= BLE_AMILOOP; ++v) {
        if (!strcmp(argv[1], "sizes")) sizes(v);
        else if (!strcmp(argv[1], "frame")) { if (v != BLE_AMILOOP) frame(v); }
        else if (!strcmp(argv[1], "owner")) owner(v);
        else assert(0);
    }
    return 0;
}
