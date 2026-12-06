/* Host boundaries for the GATT MTU event and the application DFU command. */
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include "sdk_config.h"
#include "df_proto_info.h"

enum { NRF_BLE_GATT_EVT_ATT_MTU_UPDATED = 1, OPCODE_LENGTH = 1, HANDLE_LENGTH = 2 };
typedef struct { unsigned att_mtu_desired_central, att_mtu_desired_periph; } nrf_ble_gatt_t;
typedef struct {
    uint16_t conn_handle, evt_id;
    struct { uint16_t att_mtu_effective; } params;
} nrf_ble_gatt_evt_t;

#define NRF_LOG_INFO(...) ((void)0)
#define NRF_LOG_DEBUG(...) ((void)0)
static uint16_t m_conn_handle = 7;
static uint16_t m_ble_nus_max_data_len;
#include "gatt_evt_handler.inc"

static void test_att_mtu(void) {
    const uint16_t negotiated[] = {23, 185, NRF_SDH_BLE_GATT_MAX_MTU_SIZE};
    nrf_ble_gatt_t gatt = {0};
    nrf_ble_gatt_evt_t event = {.conn_handle = 7, .evt_id = NRF_BLE_GATT_EVT_ATT_MTU_UPDATED};
    for (unsigned i = 0; i < sizeof(negotiated) / sizeof(negotiated[0]); ++i) {
        event.params.att_mtu_effective = negotiated[i];
        gatt_evt_handler(&gatt, &event);
        assert(m_ble_nus_max_data_len == negotiated[i] - 3);
    }

    /* A valid update for another link must leave this link's capacity alone. */
    uint16_t previous = m_ble_nus_max_data_len;
    event.conn_handle = 8;
    event.params.att_mtu_effective = 23;
    gatt_evt_handler(&gatt, &event);
    assert(m_ble_nus_max_data_len == previous);
    puts("PASS ATT MTU default, intermediate, configured maximum and event handle");
}

enum dfu_step { IDLE, ACK_SENT, BLE_STOPPED, DFU_ENTERED };
static enum dfu_step step;
void df_core_send_frame(df_frame_t *frame) {
    assert(step == IDLE && frame->cmd == DF_PROTO_CMD_INFO_ENTER_DFU);
    assert(frame->status == DF_STATUS_OK && frame->length == 0 && frame->chunk == 0);
    step = ACK_SENT;
}
static void ble_disable(void) {
    assert(step == ACK_SENT);
    step = BLE_STOPPED;
}
static void enter_dfu(void) {
    assert(step == BLE_STOPPED);
    step = DFU_ENTERED;
}
#include "df_proto_handler_info_enter_dfu.inc"

static void test_dfu(void) {
    df_frame_t request = {.cmd = DF_PROTO_CMD_INFO_ENTER_DFU};
    df_event_t event = {.type = DF_EVENT_LINK_CONNECTED};
    df_proto_handler_info_enter_dfu(&event);
    assert(step == IDLE);
    event.type = DF_EVENT_LINK_DISCONNECTED;
    df_proto_handler_info_enter_dfu(&event);
    assert(step == IDLE);

    event.type = DF_EVENT_DATA_RECEVIED;
    event.df = &request;
    df_proto_handler_info_enter_dfu(&event);
    assert(step == ACK_SENT);
    event.type = DF_EVENT_DATA_TRANSMIT_READY;
    event.df = NULL;
    df_proto_handler_info_enter_dfu(&event);
    assert(step == DFU_ENTERED);
    puts("PASS DFU request acknowledged before TX-ready, BLE shutdown and bootloader entry");
}

void test_pixlink(void);
int main(void) {
    test_pixlink();
    test_att_mtu();
    test_dfu();
    return 0;
}
