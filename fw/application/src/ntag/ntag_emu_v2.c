/*
 * t2t_emu.c
 *
 *  Created on: 2021年5月30日
 *      Author: solos
 */

#include "ntag_emu.h"
#include "ntag_default.h"

#include "app_util_platform.h"
#include "app_timer.h"
#include "boards.h"
#include "nfc_platform.h"
#include "nrf52.h"
#include "nrf52_bitfields.h"
#include "nrf_log.h"
#include "nrfx.h"

#include "nrf_pwr_mgmt.h"

#include "hal_nfc_t2t.h"

typedef struct {
    ntag_t ntag;
    volatile uint8_t dirty;
    volatile uint8_t busy;
    volatile bool paused;
    volatile bool field_on;
    volatile bool pending;
    bool save_failed, delivering_write;
#if defined(BOARD_LCD)
    /* Fits the existing alignment gap before generation, no new static buffer. */
    volatile uint8_t rf_session;
#endif
    volatile uint32_t generation;
    volatile uint32_t pending_generation;
    void (*volatile action)(void *);
    void *volatile action_context;
    volatile uint32_t action_generation;
    int sector;
    bool is_selecting_sector;
    ntag_update_cb_t update_cb;
    void *cb_context;
} ntag_emu_t;

ntag_emu_t ntag_emu = {0};

static const uint8_t NTAG215_Version[8] = {0x00, 0x04, 0x04, 0x02, 0x01, 0x00, 0x11, 0x03};
static const uint8_t NTAGI2CPLUS2K_Version[8] = {0x00, 0x04, 0x04, 0x05, 0x02, 0x02, 0x15, 0x03};
// NTAG215_Version[7] mean:
// 0x0F ntag213
// 0x11 ntag215
// 0x13 ntag216

static const uint8_t NTAG215_Signature[32] = {
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
};

static const uint8_t NTAG215_PwdOK[2] = {
    0x80,
    0x80,
};

static uint8_t N2E_INFO[4] = {0x00, 0x32, 0x00, 0x03};

static const uint8_t N2E_ID[16] = {
    0x21, 0x4b, 0x87, 0x02, 0x52, 0x3d, 0x0d, 0x10, 0x16, 0x3a, 0x24, 0xff, 0xff, 0xff, 0xff, 0xff,
};

static const uint8_t N2E_SELECT_BANK[1] = {0x0a};

// NTAG COMMANDS
#define NFC_CMD_READ 0x30
#define NFC_CMD_WRITE 0xA2
#define NFC_CMD_GET_VERSION 0x60
#define NFC_CMD_READ_SIG 0x3C
#define NFC_CMD_PWD_AUTH 0x1B
#define NFC_CMD_FAST_READ 0x3A
#define NFC_CMD_FAST_WRITE 0xA6
#define NFC_CMD_SECTOR_SELECT 0xC2

// N2ELITE COMMANDS
#define N2_CMD_GET_INFO 0x55
#define N2_CMD_GET_ID 0x43
#define N2_CMD_FAST_READ 0x3B
#define N2_CMD_WRITE 0xA5
#define N2_CMD_SELECT_BANK 0xA7
#define N2_CMD_FAST_WRITE 0xAE
// see https://wiki.yobi.be/index.php/N2_Elite

/* Only a data reply with a later TX completion or an accepted data write
 * establishes use. Field loss alone and protocol/control replies do not. */
enum { RF_READ_PENDING = 1u, RF_DATA_USED = 2u, RF_SESSION_COMPLETE = 4u };
static ret_code_t ntag_read_reply(const uint8_t *data, size_t size) {
    ret_code_t result = hal_nfc_send(data, size);
#if defined(BOARD_LCD)
    if (result == NRF_SUCCESS && ntag_emu.field_on)
        ntag_emu.rf_session |= RF_READ_PENDING;
#endif
    return result;
}

/* One shared snapshot, never allocated on the limited embedded stack. */
static ntag_t m_snapshot;

static void ntag_emu_deliver(bool changing);

static void nfc_received_process(const uint8_t *p_data, size_t data_length, uint8_t *plain) {
    nrf_pwr_mgmt_feed();
#if defined(BOARD_LCD)
    /* A newer command replaces the pending reply; never credit its TX to an
     * older READ. The HAL also clears TXFRAMEEND when starting a new reply. */
    ntag_emu.rf_session &= (uint8_t)~RF_READ_PENDING;
#endif

    if (p_data == NULL || plain == NULL || data_length == 0) {
        ntag_emu.is_selecting_sector = false;
        hal_send_ack_nack(0x0);
        return;
    }

    /* Do not ACK a write which a reentrant save/selection could replace. The
     * reader can retry after the foreground callback; IRQs remain enabled. */
    if (ntag_emu.paused || (ntag_emu.busy &&
        (p_data[0] == NFC_CMD_WRITE || p_data[0] == N2_CMD_WRITE ||
         p_data[0] == N2_CMD_FAST_WRITE || p_data[0] == NFC_CMD_FAST_WRITE))) {
        hal_send_ack_nack(0x0);
        return;
    }

    if (ntag_emu.is_selecting_sector) {
        ntag_emu.is_selecting_sector = false;
        /* Packet 2 is one sector byte and three RFU bytes (CRC removed by
         * HAL). A truncated READ must not become sector 0x30. Preserve the
         * old sector on rejection so a following command can recover. */
        if (data_length != 4) {
            hal_send_ack_nack(0x0);
            return;
        }
        ntag_emu.sector = p_data[0];
        NRF_LOG_INFO("NFC Sector Select Done (switch to %d)", p_data[0]);

        // To successfully access to the requested memory sector, the tag shall issue a passive ACK, which is sending NO
        // REPLY for more than 1 ms after the CRC of the second command set.
        APP_ERROR_CHECK(hal_nfc_passive_ack());
        return;
    }

    uint8_t command = p_data[0];
    uint8_t block_num = data_length > 1 ? p_data[1] : 0;
    size_t tag_size = _ntag_data_size(&ntag_emu.ntag);

    switch (command) {
    case NFC_CMD_READ:
        if (data_length < 2) {
            hal_send_ack_nack(0x0);
            break;
        }
        NRF_LOG_INFO("NFC Read Block %d", block_num);
        int full_block = ((int) ntag_emu.sector * 256 + block_num);
        size_t read_offset = (size_t)full_block * 4;
        if (ntag_emu.ntag.type == NTAG_215 && ntag_emu.sector == 0 && block_num < NTAG_DATA_SIZE / 4) {
            uint8_t chunk_data[16];
            for (size_t i = 0; i < sizeof(chunk_data); i++) {
                size_t offset = (read_offset + i) % NTAG_DATA_SIZE;
                /* NTAG215 PWD/PACK pages are never readable over RF. */
                chunk_data[i] = offset >= 133 * 4 ? 0 : plain[offset];
            }
            APP_ERROR_CHECK(ntag_read_reply(chunk_data, sizeof(chunk_data)));
        } else if (ntag_emu.ntag.type != NTAG_215 && full_block >= 0 &&
                   read_offset <= tag_size && tag_size - read_offset >= 16) {
            static uint8_t chunk_data[16] = {0};
            memcpy(chunk_data, &plain[full_block*4], 16);

            // READ command will return 4 pages (16 bytes)
            // empirically, S2 with JC1 will poll page 0xEC to read SRAM_RF_READY (which is in ED)
            if (ntag_emu.ntag.type == NTAG_I2C_PLUS_2K && full_block == 0xEC) {
                // set NS_REG.SRAM_RF_READY (byte 2 of page ED)
                // switch 2 will poll until this is set, and *then* read sram pages
                chunk_data[6] |= 0b1000;
            }

            APP_ERROR_CHECK(ntag_read_reply(chunk_data, 16));
        } else {
            hal_send_ack_nack(0x0);
        }
        break;
    case N2_CMD_WRITE:
        // similar to write but with one extra paramter to specify the bank number
        if (data_length < 7) {
            hal_send_ack_nack(0x0);
            break;
        }
        NRF_LOG_INFO("N2E Write slot:%d:", p_data[2]);
        data_length = 6;
        p_data = p_data + 1;
        /* fall through */
    case NFC_CMD_WRITE:
        NRF_LOG_INFO("NFC Write Block %d", block_num);
        if (ntag_emu.ntag.read_only) {
            NRF_LOG_INFO("NFC Read Only");
            hal_send_ack_nack(0x0);
            return;
        }
        if (data_length == 6) {
            int full_block_num = (((int) ntag_emu.sector) * 256) + block_num;
            size_t write_offset = (size_t)full_block_num * 4;
            if (full_block_num < 0 || write_offset > tag_size || tag_size - write_offset < 4) {
                hal_send_ack_nack(0x0);
                break;
            }
            ntag_emu.dirty = true;
            if (ntag_emu.ntag.type == NTAG_215 && (full_block_num == 133 || full_block_num == 134)) {
                // ignore
            } else if (full_block_num == 2) {
                plain[full_block_num * 4 + 2] = p_data[4];
                plain[full_block_num * 4 + 3] = p_data[5];
            } else {
                for (int i = 0; i < 4; i++) {
                    plain[full_block_num * 4 + i] = p_data[i + 2];
                }
            }
#if defined(BOARD_LCD)
            if (ntag_emu.field_on) ntag_emu.rf_session |= RF_DATA_USED;
#endif
            hal_send_ack_nack(0xA);
        } else {
            hal_send_ack_nack(0x0);
        }
        break;
    case NFC_CMD_GET_VERSION:
        NRF_LOG_INFO("NFC Get Version for type %d", ntag_emu.ntag.type);
        if (ntag_emu.ntag.type == NTAG_I2C_PLUS_2K) {
            APP_ERROR_CHECK(hal_nfc_send(NTAGI2CPLUS2K_Version, 8));
        } else {
            APP_ERROR_CHECK(hal_nfc_send(NTAG215_Version, 8));
        }
        break;
    case NFC_CMD_READ_SIG:
        NRF_LOG_INFO("NFC Read Signature");
        hal_nfc_send(NTAG215_Signature, 32);
        break;
    case N2_CMD_FAST_READ: // TODO
        if (data_length < 4) {
            hal_send_ack_nack(0x0);
            break;
        }
        NRF_LOG_INFO("N2E Fast Read slot %d:", p_data[3]);
        /* fall through */
    case NFC_CMD_FAST_READ:
        if (data_length < 3) {
            hal_send_ack_nack(0x0);
            break;
        }
        int start_page = block_num + (ntag_emu.sector * 256);
        int end_page = p_data[2] + (ntag_emu.sector * 256);
        int page_count = end_page - start_page + 1;
        size_t fast_offset = (size_t)start_page * 4;
        size_t fast_length = (size_t)page_count * 4;
        // HAL TX is limited to 255 bytes; reject invalid requests before forming a pointer.
        if (start_page < 0 || end_page < start_page || fast_length > UINT8_MAX ||
            fast_offset > tag_size || fast_length > tag_size - fast_offset) {
            hal_send_ack_nack(0x0);
            break;
        }

        if (p_data[0] == NFC_CMD_FAST_READ && ntag_emu.ntag.type == NTAG_215 && end_page >= 133) {
            /* Standard NTAG215 FAST_READ must hide PWD/PACK just like READ.
             * Keep the backing tag and proprietary N2/V3 reads unchanged.
             * Bounds above limit this to 63 pages; hal_nfc_send copies the
             * response into its persistent DMA buffer before returning. */
            uint8_t response[63 * 4];
            for (size_t i = 0; i < fast_length; ++i) {
                size_t offset = fast_offset + i;
                response[i] = offset >= 133 * 4 ? 0 : plain[offset];
            }
            ntag_read_reply(response, fast_length);
        } else if (ntag_emu.ntag.type == NTAG_I2C_PLUS_2K && start_page == 0xed && end_page == 0xed) {
            static uint8_t ed_page[4] = {0};
            memcpy(ed_page, &plain[start_page*4], 4);

            // set NS_REG.SRAM_RF_READY
            // switch 2 will poll until this is set, and *then* read sram pages
            ed_page[2] |= 0b1000;
            ntag_read_reply(ed_page, 4);
        } else {
            ntag_read_reply(&plain[start_page*4], page_count*4);
        }
        break;
    case NFC_CMD_PWD_AUTH:
        if (data_length < 5) {
            hal_send_ack_nack(0x0);
            break;
        }
        NRF_LOG_INFO("NFC Password: %x %x %x %x", p_data[1], p_data[2], p_data[3], p_data[4]);
        hal_nfc_send(NTAG215_PwdOK, 2);
        break;
    case N2_CMD_GET_INFO:
        N2E_INFO[0] = 0;
        hal_nfc_send(N2E_INFO, 4);
        break;
    case N2_CMD_GET_ID:
        hal_nfc_send(N2E_ID, 16);
        break;
    case N2_CMD_SELECT_BANK:
        // uint8_t banknum = block_num;
        hal_nfc_send(N2E_SELECT_BANK, 1);
        break;
    case N2_CMD_FAST_WRITE:
        if (data_length < 4 || ntag_emu.ntag.read_only) {
            hal_send_ack_nack(0x0);
            break;
        }
        NRF_LOG_INFO("N2E Fast Read slot %d:", p_data[2]);
        uint8_t datasize = p_data[3];
        // N2 Elite bank writes use the existing bank-local page offset, not the V3 sector.
        size_t fast_write_offset = (size_t)block_num * 4;
        if ((size_t)datasize > data_length - 4 || fast_write_offset > tag_size ||
            (size_t)datasize > tag_size - fast_write_offset) {
            hal_send_ack_nack(0x0);
            break;
        }
        ntag_emu.dirty = true;
        for (int i = 0; i < datasize; i++) {
            plain[block_num * 4 + i] = p_data[i + 4];
        }
#if defined(BOARD_LCD)
        if (datasize && ntag_emu.field_on) ntag_emu.rf_session |= RF_DATA_USED;
#endif
        hal_send_ack_nack(0xA);
        break;
    case NFC_CMD_SECTOR_SELECT:
        /* NXP NT3H2111/2211 section 10.12: packet 1 is exactly C2 FF. */
        if (data_length != 2 || p_data[1] != 0xff) {
            hal_send_ack_nack(0x0);
            break;
        }
        NRF_LOG_INFO("NFC Sector Select start");
        hal_send_ack_nack(0xA);
        ntag_emu.is_selecting_sector = true;
        break;
    case NFC_CMD_FAST_WRITE:
        // only supported for page 0xf0-0xff in sector 0 to write to sram buffer on i2c
        // for now we ignore the writes and just ack
        if (data_length < 3) {
            hal_send_ack_nack(0x0);
            break;
        }
        NRF_LOG_INFO("NFC Fast Write %x to %x", block_num, p_data[2]);
        hal_send_ack_nack(0xA);
        break;
    default:
        NRF_LOG_INFO("NFC CMD %x", p_data[0]);
        break;
    }
}

/**
 * @brief Callback function for handling NFC events.
 */

static void nfc_callback(void *p_context, hal_nfc_event_t event, const uint8_t *p_data, size_t data_length) {
    (void)p_context;

    switch (event) {
    case HAL_NFC_EVENT_FIELD_ON:
#if defined(BOARD_LCD)
        ntag_emu.rf_session = 0;
#endif
        ntag_emu.field_on = true;
        bsp_board_led_on(BSP_BOARD_LED_0);
        break;
    case HAL_NFC_EVENT_FIELD_OFF:
#if defined(BOARD_LCD)
        if (ntag_emu.field_on && (ntag_emu.rf_session & RF_DATA_USED))
            ntag_emu.rf_session |= RF_SESSION_COMPLETE;
        ntag_emu.rf_session &= (uint8_t)~RF_READ_PENDING;
#endif
        bsp_board_led_off(BSP_BOARD_LED_0);
        ntag_emu.field_on = false;
        ntag_emu.sector = 0;
        ntag_emu.is_selecting_sector = false;
        ntag_emu.pending_generation = ntag_emu.generation;
        ntag_emu.pending = true;
        break;
    case HAL_NFC_EVENT_COMMAND:
        // NRF_LOG_INFO("NFC Command Received: %x", p_data[0]);
        nfc_received_process(p_data, data_length, ntag_emu.ntag.data);
        break;
    case HAL_NFC_EVENT_DATA_TRANSMITTED:
#if defined(BOARD_LCD)
        if (ntag_emu.field_on && (ntag_emu.rf_session & RF_READ_PENDING))
            ntag_emu.rf_session = (ntag_emu.rf_session & (uint8_t)~RF_READ_PENDING) | RF_DATA_USED;
#endif
        // NRF_LOG_INFO("NFC EVENT Data Transmitted");
        break;
    default:
        // NRF_LOG_INFO("NFC EVENT %d, CMD %x", event, p_data[0]);
        break;
    }
}

bool ntag_emu_set_update_cb(ntag_update_cb_t cb, void *context) {
    if (!ntag_emu_prepare_change()) return false;
    CRITICAL_REGION_ENTER();
#if defined(BOARD_LCD)
    ntag_emu.rf_session = 0;
#endif
    ntag_emu.update_cb = cb;
    ntag_emu.cb_context = context;
    ++ntag_emu.generation;
    ntag_emu.pending = false;
    ntag_emu.action = NULL;
    ntag_emu.paused = cb == NULL;
    CRITICAL_REGION_EXIT();
    return true;
}

ntag_t *ntag_emu_get_current_tag() { return &(ntag_emu.ntag); }

static void ntag_emu_deliver(bool changing) {
    ntag_update_cb_t callback = NULL;
    void *context = NULL;
    ntag_event_type_t type = NTAG_EVENT_TYPE_READ;
    CRITICAL_REGION_ENTER();
    if (!ntag_emu.busy && (changing || !ntag_emu.save_failed) &&
        (changing ? ntag_emu.dirty : (!ntag_emu.paused && !ntag_emu.field_on && ntag_emu.pending &&
                                    ntag_emu.pending_generation == ntag_emu.generation))) {
        ntag_emu.pending = false;
        type = ntag_emu.dirty ? NTAG_EVENT_TYPE_WRITTEN : NTAG_EVENT_TYPE_READ;
        ntag_emu.save_failed = false;
        if (type == NTAG_EVENT_TYPE_WRITTEN) ntag_emu.action = NULL;
        callback = ntag_emu.update_cb;
        context = ntag_emu.cb_context;
        if (callback) {
            ntag_emu.busy = true;
            ntag_emu.delivering_write = type == NTAG_EVENT_TYPE_WRITTEN;
            memcpy(&m_snapshot, &ntag_emu.ntag, sizeof(m_snapshot));
            /* No stale scheduler entry may reprogram a later hardware owner. */
            if (!changing) ntag_emu_set_uuid_only(&m_snapshot);
        } else ntag_emu.dirty = false; /* No persistence owner: volatile tag. */
    }
    CRITICAL_REGION_EXIT();
    if (callback) {
        callback(type, context, &m_snapshot);
        /* A callback may select another tag. Never reset its flags/data here. */
        CRITICAL_REGION_ENTER();
        if (ntag_emu.delivering_write) {
            ntag_emu.dirty = ntag_emu.save_failed;
            if (ntag_emu.save_failed) {
                ntag_emu.paused = true;
                ntag_emu.pending = false;
                ntag_emu.action = NULL;
            }
        }
        ntag_emu.delivering_write = false;
        ntag_emu.busy = false;
        CRITICAL_REGION_EXIT();
    }
}

void ntag_emu_save_failed(void) {
    CRITICAL_REGION_ENTER();
    if (ntag_emu.update_cb && (!ntag_emu.busy || ntag_emu.delivering_write)) {
#if defined(BOARD_LCD)
        ntag_emu.rf_session = 0;
#endif
        ntag_emu.save_failed = true;
        ntag_emu.dirty = true;
        ntag_emu.paused = true;
        ntag_emu.pending = false;
        ntag_emu.action = NULL;
    }
    CRITICAL_REGION_EXIT();
}
bool ntag_emu_save_pending(void) { return ntag_emu.save_failed; }

bool ntag_emu_session_used(void) {
#if defined(BOARD_LCD)
    bool used;
    CRITICAL_REGION_ENTER();
    used = !ntag_emu.field_on && !ntag_emu.save_failed &&
           (ntag_emu.rf_session & RF_SESSION_COMPLETE) != 0;
    CRITICAL_REGION_EXIT();
    return used;
#else
    return false;
#endif
}

static bool ntag_emu_idle(bool pause) {
    bool safe;
    CRITICAL_REGION_ENTER();
    safe = !ntag_emu.field_on && !ntag_emu.dirty && !ntag_emu.pending &&
           !ntag_emu.busy && !ntag_emu.save_failed && !ntag_emu.delivering_write;
    if (safe && pause) ntag_emu.paused = true;
    CRITICAL_REGION_EXIT();
    return safe;
}

bool ntag_emu_remote_input_safe(void) { return ntag_emu_idle(false); }
#ifdef BOARD_LCD
/* Reserve an idle tag without delivering a pending save callback. The check
 * and pause share one critical section; subsequent RF commands cannot write. */
bool ntag_emu_prepare_idle_change(void) { return ntag_emu_idle(true); }
#endif

bool ntag_emu_retry_save(void) {
    if (!ntag_emu_prepare_change()) return false;
    CRITICAL_REGION_ENTER();
    ntag_emu.paused = ntag_emu.update_cb == NULL;
    CRITICAL_REGION_EXIT();
    return true;
}

bool ntag_emu_discard_changes(void) {
    /* Only the separately confirmed UI action may discard pending RAM. No
     * storage write, reset or delete is performed here. */
    if (ntag_emu.busy || !ntag_emu.save_failed) return false;
    CRITICAL_REGION_ENTER();
#if defined(BOARD_LCD)
    ntag_emu.rf_session = 0;
#endif
    ntag_emu.dirty = false;
    ntag_emu.save_failed = false;
    ntag_emu.pending = false;
    ntag_emu.action = NULL;
    ntag_emu.paused = true;
    ++ntag_emu.generation;
    CRITICAL_REGION_EXIT();
    return true;
}

bool ntag_emu_prepare_change(void) {
    /* A write callback has not reported success yet. It cannot recursively
     * replace its source, detach its owner or tear down the application. */
    if (ntag_emu.busy && ntag_emu.delivering_write) return false;
    CRITICAL_REGION_ENTER();
#if defined(BOARD_LCD)
    ntag_emu.rf_session = 0;
#endif
    ntag_emu.paused = true;
    ntag_emu.action = NULL;
    CRITICAL_REGION_EXIT();
    ntag_emu_deliver(true);
    /* A reentrant callback may have selected a tag. This caller still owns a
     * transition and must finish changing its app buffer before reception. */
    CRITICAL_REGION_ENTER();
    ntag_emu.paused = true;
    ntag_emu.action = NULL;
    CRITICAL_REGION_EXIT();
    return !ntag_emu.save_failed && !ntag_emu.dirty;
}

void ntag_emu_cancel_change(void) {
    CRITICAL_REGION_ENTER();
    if (!ntag_emu.busy && !ntag_emu.dirty && !ntag_emu.save_failed)
        ntag_emu.paused = ntag_emu.update_cb == NULL;
    CRITICAL_REGION_EXIT();
}

uint32_t ntag_emu_get_generation(void) { return ntag_emu.generation; }

void ntag_emu_request_action(void (*action)(void *), void *context, uint32_t generation) {
    CRITICAL_REGION_ENTER();
    if (action && !ntag_emu.paused && ntag_emu.update_cb && context == ntag_emu.cb_context &&
        generation == ntag_emu.generation) {
        ntag_emu.action = action;
        ntag_emu.action_context = context;
        ntag_emu.action_generation = generation;
    }
    CRITICAL_REGION_EXIT();
}

void ntag_emu_process_pending(void) {
    ntag_emu_deliver(false);
    void (*action)(void *) = NULL;
    void *context = NULL;
    CRITICAL_REGION_ENTER();
    if (!ntag_emu.busy && !ntag_emu.paused && !ntag_emu.field_on && !ntag_emu.dirty &&
        ntag_emu.action && ntag_emu.action_generation == ntag_emu.generation) {
        action = ntag_emu.action;
        context = ntag_emu.action_context;
        ntag_emu.action = NULL;
    }
    CRITICAL_REGION_EXIT();
    if (action) action(context);
}

#if defined(BOARD_LCD)
static ret_code_t ntag_emu_init_internal(const ntag_t *ntag, bool use_default) {
#else
ret_code_t ntag_emu_init(const ntag_t *ntag) {
#endif
    uint32_t err_code;

    if (!ntag_emu_set_update_cb(NULL, NULL)) return NRF_ERROR_BUSY;
    hal_nfc_stop();
    ntag_emu.field_on = false;

    err_code = hal_nfc_setup(nfc_callback, NULL);
    APP_ERROR_CHECK(err_code);

#if defined(BOARD_LCD)
    if (use_default) {
        /* The update owner is detached and RF stopped. Reuse its existing
         * target buffer; never allocate another full-size tag on the stack. */
        ntag_store_default(&ntag_emu.ntag);
        ntag = &ntag_emu.ntag;
    }
#endif
    ntag_emu_set_tag(ntag);
    err_code = hal_nfc_start();
    APP_ERROR_CHECK(err_code);
    return NRF_SUCCESS;
}

#if defined(BOARD_LCD)
ret_code_t ntag_emu_init(const ntag_t *ntag) {
    return ntag_emu_init_internal(ntag, false);
}
ret_code_t ntag_emu_init_default(void) {
    return ntag_emu_init_internal(NULL, true);
}
#endif

void ntag_emu_uninit(void) {
    if (!ntag_emu_set_update_cb(NULL, NULL)) return;
    hal_nfc_stop();
    ntag_emu.field_on = false;
}

/* Shared publication step, called with reception paused and IRQ guard held. */
static void publish_tag(void) {
#if defined(BOARD_LCD)
    ntag_emu.rf_session = 0;
#endif
    ntag_emu.dirty = false;
    ++ntag_emu.generation;
    ntag_emu.pending = false;
    ntag_emu.sector = 0;
    ntag_emu.is_selecting_sector = 0;
    ntag_emu_set_uuid_only(&ntag_emu.ntag);
    ntag_emu.paused = false;
}

#ifdef BOARD_LCD
bool ntag_emu_import_215(const uint8_t *bytes, size_t length) {
    if (!bytes || length > NTAG_THENAYA_DATA_SIZE ||
        !is_valid_amiibo_ntag_by_size(length) || _ntag_type(length) != NTAG_215 ||
        !ntag_emu_prepare_change()) return false;
    CRITICAL_REGION_ENTER();
    /* Keep the tag and pending-save snapshot independent. Clear all unused
     * pages, notes and flags, including the tail of a prior 2K tag. */
    memset(&ntag_emu.ntag, 0, sizeof(ntag_emu.ntag));
    memcpy(ntag_emu.ntag.data, bytes, length);
    ntag_emu.ntag.type = NTAG_215;
    publish_tag();
    CRITICAL_REGION_EXIT();
    return true;
}
#endif

bool ntag_emu_set_tag(const ntag_t *ntag) {
    if (!ntag || !ntag_emu_prepare_change()) return false;
    CRITICAL_REGION_ENTER();
    if (ntag != &ntag_emu.ntag) memcpy(&(ntag_emu.ntag), ntag, sizeof(ntag_t));
    publish_tag();
    CRITICAL_REGION_EXIT();
    return true;
}

void ntag_emu_set_uuid_only(const ntag_t *ntag) {
    uint8_t uid1[7];
    if (ntag->type == NTAG_I2C_PLUS_2K) {
        // i really don't understand why this is different
        // but we need to present the id bytes directly here
        // *without* the bcc0/bcc1 bytes, these are NOT valid for this tag type
        uid1[0] = ntag->data[0];
        uid1[1] = ntag->data[1];
        uid1[2] = ntag->data[2];
        uid1[3] = ntag->data[3];
        uid1[4] = ntag->data[4];
        uid1[5] = ntag->data[5];
        uid1[6] = ntag->data[6];
    } else {
        uid1[0] = ntag->data[0];
        uid1[1] = ntag->data[1];
        uid1[2] = ntag->data[2];
        uid1[3] = ntag->data[4];
        uid1[4] = ntag->data[5];
        uid1[5] = ntag->data[6];
        uid1[6] = ntag->data[7];
    }

    hal_nfc_parameter_set(HAL_NFC_PARAM_ID_NFCID1, uid1, sizeof(uid1));
}
