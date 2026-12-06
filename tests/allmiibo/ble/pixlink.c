/* Host Nordic-event boundary for the firmware's PixLink on_ble_evt handler. */
#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

enum {
    BLE_GAP_EVT_CONNECTED = 1, BLE_GAP_EVT_DISCONNECTED,
    BLE_GATTS_EVT_WRITE, BLE_GATTS_EVT_HVN_TX_COMPLETE
};
enum { NRF_SUCCESS = 0, NRF_ERROR_RESOURCES = 1, BLE_CONN_HANDLE_INVALID = UINT16_MAX };
typedef uint32_t ret_code_t;
typedef struct { uint16_t len, offset; uint8_t *p_value; } ble_gatts_value_t;
typedef struct { uint16_t handle, len; uint8_t data[2]; } ble_gatts_evt_write_t;
typedef struct {
    struct { uint16_t evt_id; } header;
    union {
        struct { uint16_t conn_handle; } gap_evt;
        struct { struct { ble_gatts_evt_write_t write; } params; } gatts_evt;
    } evt;
} ble_evt_t;

static uint16_t m_conn_handle = BLE_CONN_HANDLE_INVALID;
static uint16_t m_tx_char_handle = 11, m_rx_cccd_handle = 14;
static uint32_t m_conn_epoch;
static uint8_t m_cp_ready, m_notify_enabled;
static bool bonded_notifications;
enum { CP_RESP_LEN = 4 };
static uint8_t m_pending[4][CP_RESP_LEN], m_pending_count, m_flush_needed;
static uint32_t m_pending_epoch;
static unsigned notification_attempts;

static ret_code_t sd_ble_gatts_value_get(uint16_t conn, uint16_t handle, ble_gatts_value_t *out) {
    assert(conn == m_conn_handle && handle == m_rx_cccd_handle);
    assert(out->offset == 0 && out->len == 2);
    out->p_value[0] = bonded_notifications;
    out->p_value[1] = 0;
    return NRF_SUCCESS;
}
static bool ble_srv_is_notification_enabled(const uint8_t *value) { return value[0] & 1u; }
static void cp_post_flush_event(void) { assert(0 && "unexpected TX completion"); }
static void schedule_command(const uint8_t *data, uint16_t len) { assert(0 && "unexpected command"); }

static ret_code_t cp_notify(uint16_t conn, const uint8_t *data, uint16_t len) {
    assert(conn == m_conn_handle && len == CP_RESP_LEN);
    ++notification_attempts;
    return NRF_ERROR_RESOURCES;
}
#define NRF_LOG_WARNING(...) ((void)0)
#define NRF_LOG_ERROR(...) ((void)0)
#include "cp_pending_flush.inc"
#include "on_ble_evt.inc"

static void gap_event(uint16_t type, uint16_t handle) {
    ble_evt_t event = { .header.evt_id = type, .evt.gap_evt.conn_handle = handle };
    on_ble_evt(&event, NULL);
}

void test_pixlink(void) {
    m_cp_ready = 1;
    gap_event(BLE_GAP_EVT_CONNECTED, 1);
    assert(m_conn_handle == 1 && !m_notify_enabled);
    ble_evt_t subscribe = {
        .header.evt_id = BLE_GATTS_EVT_WRITE,
        .evt.gatts_evt.params.write = { .handle = m_rx_cccd_handle, .len = 2, .data = {1, 0} }
    };
    on_ble_evt(&subscribe, NULL);
    assert(m_notify_enabled);
    /* A normal TX-busy response stays queued until the foreground checks again. */
    m_pending_count = 1;
    m_pending_epoch = m_conn_epoch;
    assert(cp_pending_flush() == 1);
    assert(m_pending_count == 1 && m_flush_needed && notification_attempts == 1);
    uint32_t connected_epoch = m_conn_epoch;
    gap_event(BLE_GAP_EVT_DISCONNECTED, 1);
    assert(m_conn_handle == BLE_CONN_HANDLE_INVALID && !m_notify_enabled);
    assert(m_conn_epoch != connected_epoch);
    assert(cp_pending_flush() == 0);
    assert(!m_pending_count && !m_flush_needed && notification_attempts == 1);

    uint32_t disconnected_epoch = m_conn_epoch;
    gap_event(BLE_GAP_EVT_CONNECTED, 1);
    assert(m_conn_handle == 1 && !m_notify_enabled && m_conn_epoch != disconnected_epoch);
    gap_event(BLE_GAP_EVT_DISCONNECTED, 1);
    bonded_notifications = true;
    gap_event(BLE_GAP_EVT_CONNECTED, 2);
    assert(m_conn_handle == 2 && m_notify_enabled);
    puts("PASS PixLink subscribe, pending TX cleanup, reconnect, bonded subscription restore");
}
