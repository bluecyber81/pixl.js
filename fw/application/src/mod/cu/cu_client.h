#ifndef CU_CLIENT_H
#define CU_CLIENT_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

typedef enum {
    CU_CLIENT_STATE_IDLE,
    CU_CLIENT_STATE_SCANNING,
    CU_CLIENT_STATE_CONNECTING,
    CU_CLIENT_STATE_DISCOVERING,
    CU_CLIENT_STATE_READY,
    CU_CLIENT_STATE_FAILED
} cu_client_state_t;

typedef void (*cu_client_state_cb_t)(void *p_ctx, cu_client_state_t state, uint32_t err_code);
typedef void (*cu_client_reply_cb_t)(void *p_ctx, uint16_t cmd, uint16_t status, const uint8_t *p_data, size_t len);

void cu_client_init(void);
void cu_client_set_state_cb(cu_client_state_cb_t cb, void *p_ctx);

/* Scans for a ChameleonUltra and connects to its NUS service. */
uint32_t cu_client_connect(void);
void cu_client_disconnect(void);
bool cu_client_is_ready(void);

/* One request in flight at a time. The callback runs in the BLE event context. */
uint32_t cu_client_request(uint16_t cmd, const uint8_t *p_data, size_t len, cu_client_reply_cb_t cb, void *p_ctx);
void cu_client_cancel_request(void);

#endif
