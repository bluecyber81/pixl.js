/*
 * ble.h
 *
 *  Created on: 2021年9月28日
 *      Author: solos
 */

#ifndef BLE_H_
#define BLE_H_

//#define DEVICE_NAME "amiibolink" /**< Name of device. Will be included in the advertising data. */

#define MAX_MTU_DAT_SIZE (NRF_SDH_BLE_GATT_MAX_MTU_SIZE-3)

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>


typedef enum {
    BLE_DEVICE_MODE_PIXLJS,
    BLE_DEVICE_MODE_AMIIBOLINK,
    BLE_DEVICE_MODE_AMIIBOLINK_V2,
    BLE_DEVICE_MODE_AMILOOP,
    BLE_DEVICE_MODE_REMOTE
} ble_device_mode_t;

typedef enum {
    BLE_LINK_INACTIVE,
    BLE_LINK_ADVERTISING,
    BLE_LINK_CONNECTED,
    BLE_LINK_HOST_CONNECTED,
    BLE_LINK_DISCONNECTING,
    BLE_LINK_REMOTE_FAILED /* Local status bar only. */
} ble_link_state_t;

typedef void (*ble_link_state_handler_t)(ble_link_state_t state);

typedef void (*nus_rx_data_handler_t)(const uint8_t *data, size_t data_len);
typedef void (*nus_tx_ready_handler_t)(void);


/* Session snapshots; foreground policy never treats a disconnect request as completion. */
void ble_set_standby_timeout(uint16_t seconds);
uint32_t ble_session_generation(void);
uint32_t ble_link_generation(void);
bool ble_remote_mode_active(void);
bool ble_remote_mode_owned(void);
bool ble_remote_transport_ready(void);
bool ble_transport_idle(void);
bool ble_mode_transition_pending(void);
/* Cached foreground startup diagnosis; no radio query or permission change.
 * A retryable failure retains its stage/code until the next setup attempt. */
typedef enum {
    BLE_REMOTE_INIT_IDLE, BLE_REMOTE_INIT_WAIT, BLE_REMOTE_INIT_ADDRESS,
    BLE_REMOTE_INIT_NAME, BLE_REMOTE_INIT_MTU, BLE_REMOTE_INIT_ADVDATA,
    BLE_REMOTE_INIT_START, BLE_REMOTE_INIT_READY
} ble_remote_init_phase_t;
uint8_t ble_remote_init_phase(void);
uint32_t ble_remote_init_result(void);
void ble_hold_advertising_after_disconnect(void);
void ble_release_advertising_hold(void);
/* Foreground remote handoff: submit the final ACK and switch NUS ownership
 * atomically. No GAP/address/MTU change on the retained connection. */
uint32_t ble_remote_open_file_link(const uint8_t *reply, size_t length, uint32_t generation);
/* Called only by the newly opened file UI; consumes its one-shot adoption. */
bool ble_file_link_adopt(void);
void ble_init(void);
/* Main loop only: dispatch queued NUS work and disconnect cleanup. */
void ble_process_pending(void);
void ble_device_mode_prepare(ble_device_mode_t mode);
void ble_adv_start(void);
void ble_disable();
bool ble_is_connected(void);
/* Foreground UI: callbacks run only from ble_process_pending(), never an IRQ.
 * Unregister before freeing the owning view. No packets trigger a callback
 * unless the connection/advertising state actually changed. */
ble_link_state_t ble_link_state_get(void);
void ble_link_state_observe(ble_link_state_handler_t handler);
/* Independent status-bar snapshot/listener: CONNECTED means an enabled NUS
 * channel in every mode, including Remote/AmiLoop; HOST_CONNECTED is GAP only.
 * No radio query or state mutation. Delivery shares the existing foreground
 * dispatch, and does not replace the file-transfer view's listener. */
ble_link_state_t ble_status_state_get(void);
void ble_status_state_observe(ble_link_state_handler_t handler);
/* Foreground only; resumes visibility without restarting services or an
 * established link. A concurrent connection is a harmless false result. */
bool ble_restart_advertising(void);
#if defined(BOARD_LCD) && defined(VFS_PACKED_LFS_ENABLE)
/* Recovery file UI only: resume an expired advertisement or queue the normal
 * PIXLJS setup after explicit Off. Active owners/links/cleanup are untouched. */
bool ble_file_restart(void);
#endif


void ble_nus_set_handler(nus_rx_data_handler_t rx_data_handler, nus_tx_ready_handler_t tx_ready_handler);
uint32_t ble_nus_tx_data(void *data, size_t length);
size_t ble_nus_max_data_length(void);
/* Foreground-only diagnostic. requested_mtu=0 reads; 23/250 sets the
 * peripheral preference for the NEXT link. Never changes the current link,
 * disconnects, writes settings, or alters the configured SoftDevice maximum.
 * Snapshot: MTUD, version, flags, effective/next/max/value-capacity (u16 LE),
 * two reserved zero bytes. Setting requires an active Pixl.js session. */
#define BLE_MTU_DIAGNOSTIC_SIZE 16u
bool ble_mtu_diagnostic(uint16_t requested_mtu, uint8_t *snapshot, size_t capacity);
#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
/* INFO05 selector 1: read-only MTUD v2. First 14 bytes retain v1 layout.
 * Byte14: GAP connected/parameters valid/PHY valid/local request pending bits.
 * Byte15: last PHY_UPDATE HCI status, FF if none. LE u16 at16/18/20:
 * interval (1.25 ms), slave latency, supervision timeout (10 ms).
 * Bytes22/23: observed RX/TX PHY (0 unknown,1 1M,2 2M). Byte24: local
 * request attempts. Bytes25..27 reserved0. LE u32 at28: last local request
 * result, FFFFFFFF if none. Disconnect clears all current-link observations.
 * No radio query, new negotiation, flash I/O, or throughput claim on read. */
#define BLE_LINK_DIAGNOSTIC_SIZE 32u
bool ble_link_diagnostic(uint8_t *snapshot, size_t capacity);
#if defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_BLE_EVENT_LAB)
/* INFO05 selector 2: MTUDv3, v2 prefix (version=3), byte32 flags
 * test-profile=1/configured-event-extension-enabled=2; byte33 reserved0;
 * LEu16 at34 nominal event_length in 1.25ms units, LEu32 at36 last explicit
 * option API result (FFFFFFFF before a request). No negotiated airtime claim.
 * requested_extension=-1 reads,0 disables,1 enables; caller must gate mutations
 * on VFS idle. An API rejection is reported without changing the last successful
 * setting. The global SoftDevice option survives reconnects until changed or
 * the stack/application restarts; it is never a persistent setting. */
#define BLE_TEST_DIAGNOSTIC_SIZE 40u
bool ble_test_diagnostic(int8_t requested_extension, uint8_t *snapshot, size_t capacity);
#endif
#endif
/* Fail a foreground file-transfer session without retaining a lost TX frame. */
void ble_nus_abort_transfer(void);
void ble_get_addr_str(char addr_fmt[]);




/* LCD miniapps use the existing S112 stack. Callbacks run only in the
 * foreground. Stop cancels callbacks; busy includes deferred restoration. */
#include "../../app/switch2_wake/switch2_protocol.h"
typedef void (*ble_raw_adv_done_cb_t)(uint32_t result);
typedef void (*ble_switch2_scan_cb_t)(bool found, const ble_switch2_scan_result_t *result);
uint32_t ble_raw_adv_start(const uint8_t mac[6], const uint8_t *data, uint8_t length,
                          bool connectable, uint16_t duration, ble_raw_adv_done_cb_t callback);
void ble_raw_adv_stop(void);
bool ble_raw_adv_is_active(void);
bool ble_miniapp_radio_busy(void);
uint32_t ble_switch2_scan_start(uint16_t seconds, ble_switch2_scan_cb_t callback);
void ble_switch2_scan_stop(void);
bool ble_switch2_scan_is_active(void);
void ble_switch2_scan_process(void);
/* Stream-only foreground probe; starts RSSI sampling when not yet active. */
bool ble_stream_rssi(int8_t *rssi);

#endif /* BLE_H_ */
