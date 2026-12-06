#include "cu_client.h"

#include "app_timer.h"
#include "ble_db_discovery.h"
#include "ble_gap.h"
#include "ble_nus_c.h"
#include "cu_proto.h"
#include "nrf_ble_gq.h"
#include "nrf_sdh_ble.h"
#include <string.h>

#define CU_SCAN_INTERVAL 0x50
#define CU_SCAN_WINDOW 0x30
#define CU_CHUNK_LEN 20 /* default MTU 23 minus 3 header bytes */
#define CU_REPLY_TIMEOUT_MS 8000
/* Same conn-cfg tag ble_main configures with nrf_sdh_ble_default_cfg_set(). */
#define CU_CONN_CFG_TAG 1

static void cu_client_on_ble_evt(ble_evt_t const *p_evt, void *p_ctx);

BLE_NUS_C_DEF(m_cu_nus);
BLE_DB_DISCOVERY_DEF(m_cu_db);
NRF_BLE_GQ_CUSTOM_DEF(m_cu_gq, 2, 8, 32, 8);
NRF_SDH_BLE_OBSERVER(m_cu_ble_obs, 3, cu_client_on_ble_evt, NULL);
APP_TIMER_DEF(m_cu_reply_timer);

static cu_client_state_t m_state = CU_CLIENT_STATE_IDLE;
static cu_client_state_cb_t m_state_cb;
static void *m_state_ctx;
static uint16_t m_conn_handle = BLE_CONN_HANDLE_INVALID;
static ble_gap_addr_t m_peer_addr;
static ble_gap_scan_params_t m_scan_params;

static uint8_t m_rx_buf[CU_PROTO_MAX_FRAME_LEN];
static size_t m_rx_len;

static uint16_t m_pending_cmd;
static cu_client_reply_cb_t m_pending_cb;
static void *m_pending_ctx;
static bool m_pending_active;

static void cu_set_state(cu_client_state_t state, uint32_t err_code) {
    m_state = state;
    if (m_state_cb != NULL) {
        m_state_cb(m_state_ctx, state, err_code);
    }
}

static void cu_on_reply_timeout(void *p_ctx) {
    (void)p_ctx;
    /* Deliver a synthetic timeout reply so the caller can fail cleanly. */
    cu_client_reply_cb_t cb = m_pending_cb;
    void *ctx = m_pending_ctx;
    uint16_t cmd = m_pending_cmd;
    cu_client_cancel_request();
    if (cb != NULL) {
        cb(ctx, cmd, CU_STATUS_TIMEOUT, NULL, 0);
    }
}

static bool cu_is_chameleon(const uint8_t *p_data, size_t len) {
    static const uint8_t nus_uuid[] = {0x9E, 0xCA, 0xDC, 0x24, 0x0E, 0xE5, 0xA9, 0xE0,
                                       0x93, 0xF3, 0xA3, 0xB5, 0x00, 0x00, 0x40, 0x6E};
    static const char name[] = "Chameleon";
    if (len < sizeof(nus_uuid)) {
        return false;
    }
    for (size_t i = 0; i + sizeof(nus_uuid) <= len; i++) {
        if (memcmp(&p_data[i], nus_uuid, sizeof(nus_uuid)) == 0) {
            return true;
        }
    }
    for (size_t i = 0; i + sizeof(name) - 1 <= len; i++) {
        if (memcmp(&p_data[i], name, sizeof(name) - 1) == 0) {
            return true;
        }
    }
    return false;
}

static void cu_scan_start(void) {
    memset(&m_scan_params, 0, sizeof(m_scan_params));
    m_scan_params.active = 1;
    m_scan_params.interval = CU_SCAN_INTERVAL;
    m_scan_params.window = CU_SCAN_WINDOW;
    m_scan_params.timeout = 0;
    uint32_t err_code = sd_ble_gap_scan_start(&m_scan_params, NULL);
    if (err_code == NRF_SUCCESS) {
        cu_set_state(CU_CLIENT_STATE_SCANNING, NRF_SUCCESS);
    } else {
        cu_set_state(CU_CLIENT_STATE_FAILED, err_code);
    }
}

static void cu_on_adv_report(const ble_gap_evt_t *p_gap_evt) {
    const ble_gap_evt_adv_report_t *p_adv = &p_gap_evt->params.adv_report;
    if (!cu_is_chameleon(p_adv->data.p_data, p_adv->data.len)) {
        return;
    }
    (void)sd_ble_gap_scan_stop();
    m_peer_addr = p_adv->peer_addr;

    ble_gap_conn_params_t conn_params;
    memset(&conn_params, 0, sizeof(conn_params));
    conn_params.min_conn_interval = 0x10;
    conn_params.max_conn_interval = 0x20;
    conn_params.slave_latency = 0;
    conn_params.conn_sup_timeout = 400;

    uint32_t err_code = sd_ble_gap_connect(&m_peer_addr, &m_scan_params, &conn_params, CU_CONN_CFG_TAG);
    if (err_code == NRF_SUCCESS) {
        cu_set_state(CU_CLIENT_STATE_CONNECTING, NRF_SUCCESS);
    } else {
        cu_set_state(CU_CLIENT_STATE_FAILED, err_code);
    }
}

static void cu_on_db_discovery(ble_db_discovery_evt_t *p_evt) {
    if (p_evt->evt_type == BLE_DB_DISCOVERY_ERROR || p_evt->evt_type == BLE_DB_DISCOVERY_SRV_NOT_FOUND) {
        cu_set_state(CU_CLIENT_STATE_FAILED, NRF_ERROR_NOT_FOUND);
        return;
    }
    ble_nus_c_on_db_disc_evt(&m_cu_nus, p_evt);
}

static void cu_on_nus_evt(ble_nus_c_t *p_nus, ble_nus_c_evt_t const *p_evt) {
    (void)p_nus;
    switch (p_evt->evt_type) {
    case BLE_NUS_C_EVT_DISCOVERY_COMPLETE: {
        uint32_t err_code = ble_nus_c_handles_assign(&m_cu_nus, p_evt->conn_handle, &p_evt->handles);
        if (err_code == NRF_SUCCESS) {
            err_code = ble_nus_c_tx_notif_enable(&m_cu_nus);
        }
        if (err_code == NRF_SUCCESS) {
            cu_set_state(CU_CLIENT_STATE_READY, NRF_SUCCESS);
        } else {
            cu_set_state(CU_CLIENT_STATE_FAILED, err_code);
        }
        break;
    }
    case BLE_NUS_C_EVT_NUS_TX_EVT: {
        for (size_t i = 0; i < p_evt->data_len; i++) {
            if (m_rx_len >= sizeof(m_rx_buf)) {
                m_rx_len = 0;
            }
            m_rx_buf[m_rx_len++] = p_evt->p_data[i];
            if (m_rx_len < CU_PROTO_HEADER_LEN) {
                continue;
            }
            if (m_rx_buf[0] != CU_PROTO_PREAMBLE0 || m_rx_buf[1] != CU_PROTO_PREAMBLE1) {
                m_rx_len = 0;
                continue;
            }
            size_t payload = (size_t)((m_rx_buf[6] << 8) | m_rx_buf[7]);
            size_t frame_len = CU_PROTO_HEADER_LEN + payload + CU_PROTO_FOOTER_LEN;
            if (frame_len > sizeof(m_rx_buf)) {
                m_rx_len = 0;
                continue;
            }
            if (m_rx_len < frame_len) {
                continue;
            }
            uint16_t cmd, status;
            const uint8_t *p_data;
            size_t data_len;
            bool ok = cu_proto_parse(m_rx_buf, m_rx_len, &cmd, &status, &p_data, &data_len);
            m_rx_len = 0;
            if (!ok || !m_pending_active || cmd != m_pending_cmd) {
                continue;
            }
            m_pending_active = false;
            (void)app_timer_stop(m_cu_reply_timer);
            cu_client_reply_cb_t cb = m_pending_cb;
            void *ctx = m_pending_ctx;
            m_pending_cb = NULL;
            m_pending_ctx = NULL;
            if (cb != NULL) {
                cb(ctx, cmd, status, p_data, data_len);
            }
        }
        break;
    }
    case BLE_NUS_C_EVT_DISCONNECTED:
        m_conn_handle = BLE_CONN_HANDLE_INVALID;
        m_rx_len = 0;
        cu_client_cancel_request();
        cu_set_state(CU_CLIENT_STATE_IDLE, NRF_SUCCESS);
        break;
    }
}

static void cu_client_on_ble_evt(ble_evt_t const *p_evt, void *p_ctx) {
    (void)p_ctx;
    if (p_evt->header.evt_id == BLE_GAP_EVT_ADV_REPORT) {
        if (m_state == CU_CLIENT_STATE_SCANNING) {
            cu_on_adv_report(&p_evt->evt.gap_evt);
        }
        return;
    }
    if (p_evt->header.evt_id == BLE_GAP_EVT_CONNECTED) {
        m_conn_handle = p_evt->evt.gap_evt.conn_handle;
        m_cu_nus.conn_handle = m_conn_handle;
        m_rx_len = 0;
        cu_set_state(CU_CLIENT_STATE_DISCOVERING, NRF_SUCCESS);
        (void)ble_db_discovery_start(&m_cu_db, m_conn_handle);
        return;
    }
    if (p_evt->header.evt_id == BLE_GAP_EVT_DISCONNECTED) {
        if (p_evt->evt.gap_evt.conn_handle == m_conn_handle) {
            m_conn_handle = BLE_CONN_HANDLE_INVALID;
            m_rx_len = 0;
            cu_client_cancel_request();
            cu_set_state(CU_CLIENT_STATE_IDLE, NRF_SUCCESS);
        }
        return;
    }
}

void cu_client_init(void) {
    if (m_state != CU_CLIENT_STATE_IDLE) {
        return;
    }
    static bool initialized;
    if (initialized) {
        return;
    }
    initialized = true;

    ble_nus_c_init_t nus_init;
    memset(&nus_init, 0, sizeof(nus_init));
    nus_init.evt_handler = cu_on_nus_evt;
    nus_init.error_handler = NULL;
    nus_init.p_gatt_queue = &m_cu_gq;
    uint32_t err_code = ble_nus_c_init(&m_cu_nus, &nus_init);
    if (err_code != NRF_SUCCESS) {
        return;
    }

    ble_db_discovery_init_t db_init;
    memset(&db_init, 0, sizeof(db_init));
    db_init.evt_handler = cu_on_db_discovery;
    db_init.p_gatt_queue = &m_cu_gq;
    (void)ble_db_discovery_init(&db_init);

    (void)app_timer_create(&m_cu_reply_timer, APP_TIMER_MODE_SINGLE_SHOT, cu_on_reply_timeout);
}

void cu_client_set_state_cb(cu_client_state_cb_t cb, void *p_ctx) {
    m_state_cb = cb;
    m_state_ctx = p_ctx;
}

uint32_t cu_client_connect(void) {
    if (m_state == CU_CLIENT_STATE_READY) {
        return NRF_SUCCESS;
    }
    if (m_state == CU_CLIENT_STATE_SCANNING || m_state == CU_CLIENT_STATE_CONNECTING ||
        m_state == CU_CLIENT_STATE_DISCOVERING) {
        return NRF_ERROR_BUSY;
    }
    (void)sd_ble_gap_connect_cancel();
    cu_scan_start();
    return NRF_SUCCESS;
}

void cu_client_disconnect(void) {
    if (m_conn_handle != BLE_CONN_HANDLE_INVALID) {
        (void)sd_ble_gap_disconnect(m_conn_handle, BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
    } else {
        (void)sd_ble_gap_scan_stop();
        (void)sd_ble_gap_connect_cancel();
        cu_set_state(CU_CLIENT_STATE_IDLE, NRF_SUCCESS);
    }
}

bool cu_client_is_ready(void) {
    return m_state == CU_CLIENT_STATE_READY;
}

void cu_client_cancel_request(void) {
    m_pending_active = false;
    m_pending_cb = NULL;
    m_pending_ctx = NULL;
    m_rx_len = 0;
    (void)app_timer_stop(m_cu_reply_timer);
}

uint32_t cu_client_request(uint16_t cmd, const uint8_t *p_data, size_t len, cu_client_reply_cb_t cb, void *p_ctx) {
    if (m_state != CU_CLIENT_STATE_READY) {
        return NRF_ERROR_INVALID_STATE;
    }
    if (m_pending_active) {
        return NRF_ERROR_BUSY;
    }

    uint8_t frame[CU_PROTO_MAX_FRAME_LEN];
    size_t frame_len = cu_proto_build(frame, sizeof(frame), cmd, p_data, len);
    if (frame_len == 0) {
        return NRF_ERROR_INVALID_LENGTH;
    }

    m_pending_cmd = cmd;
    m_pending_cb = cb;
    m_pending_ctx = p_ctx;
    m_pending_active = true;
    m_rx_len = 0;

    for (size_t offset = 0; offset < frame_len;) {
        size_t chunk = frame_len - offset;
        if (chunk > CU_CHUNK_LEN) {
            chunk = CU_CHUNK_LEN;
        }
        uint32_t err_code = ble_nus_c_string_send(&m_cu_nus, &frame[offset], (uint16_t)chunk);
        if (err_code != NRF_SUCCESS) {
            cu_client_cancel_request();
            return err_code;
        }
        offset += chunk;
    }

    return app_timer_start(m_cu_reply_timer, APP_TIMER_TICKS(CU_REPLY_TIMEOUT_MS), NULL);
}
