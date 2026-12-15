#include "df_core.h"

#include "ble_df_driver.h"
#include "ble_main.h"
#include "df_driver.h"

#include "df_proto_info.h"
#ifdef PIXL_SMALL_CREATE_ENABLE
#include "boards.h"
#endif
#include "df_proto_vfs.h"
#include "../runtime_diag.h"
#if defined(PIXL_RUNTIME_DIAGNOSTICS)
#include "ble_work.h"
#endif

#include "nrf_log.h"
#include "nrf_pwr_mgmt.h"

#define PROTO_HANDLER_MAX_GROUP 2

typedef struct {
    df_driver_t *driver;
    df_cmd_entry_t const *cmd;
    df_cmd_entry_t const *cmd_entries[PROTO_HANDLER_MAX_GROUP];
} df_context_t;

static df_context_t m_df_ctx;

static const df_cmd_entry_t *df_core_find_proto_handler_entry(uint8_t cmd, uint16_t chunk) {
    for (int32_t i = 0; i < PROTO_HANDLER_MAX_GROUP; i++) {
       const df_cmd_entry_t *e = m_df_ctx.cmd_entries[i];
        while (e->cmd > 0) {
            if (e->cmd == cmd) {
                if (i == 1) runtime_diag_wire_begin(cmd, chunk);
                return e;
            }
            e++;
        }
    }

    return NULL;
}

static void df_core_default_handler(df_event_t *evt) {
    if (evt->type == DF_EVENT_DATA_RECEVIED) {
        df_frame_t out;
        out.cmd = evt->df->cmd;
        out.chunk = 0;
        out.status = 255;
        out.length = 0;

        df_core_send_frame(&out);
    }
}

static void df_core_on_event(df_event_t *evt) {
    if (evt->type == DF_EVENT_LINK_DISCONNECTED) {
        runtime_diag_wire_disconnect();
        df_proto_info_cancel_pending();
        // Close all VFS state, not only the handler of the last command (which
        // may have been GET_VERSION while a file was still open).
        df_proto_vfs_cleanup();
        m_df_ctx.cmd = NULL;
    } else if (evt->type == DF_EVENT_DATA_RECEVIED) {
        /* Replacement cleanup is not an error of the new request. */
        runtime_diag_wire_suspend();
#if defined(PIXL_SMALL_CREATE_ENABLE) && defined(VFS_PACKED_LFS_ENABLE)
#ifdef PIXL_GROUP_CREATE_ENABLE
        if (m_df_ctx.cmd &&
            (m_df_ctx.cmd->cmd == DF_PROTO_CMD_VFS_GROUP_CREATE || m_df_ctx.cmd->cmd == DF_PROTO_CMD_VFS_GUARD_CREATE
#ifdef PIXL_GROUP_WINDOW_ENABLE
             || m_df_ctx.cmd->cmd == DF_PROTO_CMD_VFS_WINDOW_CREATE
#ifdef PIXL_STAGE_WINDOW_ENABLE
             || m_df_ctx.cmd->cmd == DF_PROTO_CMD_VFS_STAGE_WINDOW_CREATE
             || m_df_ctx.cmd->cmd == DF_PROTO_CMD_VFS_STAGE_LARGE_CREATE
#endif
#endif
            ) &&
            evt->df->cmd != m_df_ctx.cmd->cmd) df_proto_vfs_cancel_group();
#endif
        if (m_df_ctx.cmd && (m_df_ctx.cmd->cmd == DF_PROTO_CMD_VFS_SMALL_READ ||
                            m_df_ctx.cmd->cmd == DF_PROTO_CMD_VFS_BATCH_READ))
            df_proto_vfs_cancel_small_read();
#endif
        /* Any replacement command invalidates an older reset reservation. */
        df_proto_info_cancel_pending();
        df_proto_vfs_cancel_restart();
        m_df_ctx.cmd = df_core_find_proto_handler_entry(evt->df->cmd, evt->df->chunk);
        NRF_LOG_INFO("cmd entry:%X", m_df_ctx.cmd);
        if (m_df_ctx.cmd) {
            m_df_ctx.cmd->handler(evt);
        } else {
            df_core_default_handler(evt);
        }
    } else {
        if (m_df_ctx.cmd) {
            m_df_ctx.cmd->handler(evt);
        } else {
            df_core_default_handler(evt);
        }
    }
}

void df_core_init() {
    m_df_ctx.driver = ble_get_df_driver();
    m_df_ctx.driver->init(df_core_on_event);
    m_df_ctx.cmd_entries[0] = df_proto_handler_info_entries;
    m_df_ctx.cmd_entries[1] = df_proto_handler_vfs_entries;
    // m_df_ctx.handler_entries[2] = df_proto_handler_amii_entries;
}
size_t df_core_max_payload(void) {
    size_t length = ble_nus_max_data_length();
    if (length <= DF_HEADER_LEN) return 0;
    length -= DF_HEADER_LEN;
    return length < DF_PAYLOAD_LEN ? length : DF_PAYLOAD_LEN;
}

void df_core_send_frame(df_frame_t *out) {
    /* The driver copies a complete logical frame into its existing RX/TX
     * buffer and segments large one-shot replies at the negotiated capacity. */
    if (m_df_ctx.driver->send(out) != 0) {
#if defined(PIXL_RUNTIME_DIAGNOSTICS)
        /* A cancelled generation cannot submit a reply. Preserve the earlier
         * queue/timeout cause instead of relabelling that cleanup as TX error. */
        if (ble_work_can_send()) runtime_diag_ble_abort(RUNTIME_DIAG_TX_FAILURE);
#endif
        /* The stack frame cannot be retried asynchronously. End this session
         * before TX_READY could consume the next file/directory chunk. */
        ble_nus_abort_transfer();
    }
}
