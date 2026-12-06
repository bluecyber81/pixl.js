#include "cu_ops.h"

#include "cu_client.h"
#include "cu_proto.h"
#include "cu_scene.h"

#include "app_scheduler.h"
#include "i18n/language.h"
#include "mini_app_launcher.h"
#include "mui_icons.h"
#include "vfs.h"

#include <stdio.h>
#include <string.h>

#define CU_READ_KIND_HF 0
#define CU_READ_KIND_LF 1

#define CU_LF_ID_LEN 5

enum {
    OP_NONE,
    OP_CONNECT,
    OP_PUSH,
    OP_READ_HF,
    OP_READ_LF,
    OP_ANIM_GET,
    OP_ANIM_SET,
    OP_SLEEP_GET,
    OP_SLEEP_SET,
};

/* Posted from BLE event context to the main loop; must stay <= APP_SCHED_MAX_EVENT_SIZE (4). */
typedef struct {
    uint8_t type;
    uint8_t arg;
    uint16_t cmd;
} cu_evt_t;

enum { CU_EVT_STATE, CU_EVT_REPLY };

static app_cu_t *m_app;
static uint8_t m_op;
static uint8_t m_step;
static uint8_t m_slot;
static size_t m_off;   /* byte offset for batched NTAG reads/writes */
static size_t m_pages; /* pages in the last NTAG batch */
static uint8_t m_src[CU_NTAG_DUMP_SIZE];
static size_t m_src_len;
static uint8_t m_read[CU_NTAG_DUMP_SIZE];
static size_t m_read_len;
static uint8_t m_read_kind;
static uint8_t m_uid[8];
static uint8_t m_uid_len;
static uint8_t m_anim_current;
static uint16_t m_sleep_current;
static uint16_t m_param; /* value carrier for ANIM_SET / SLEEP_SET */

static uint16_t m_reply_cmd;
static uint16_t m_reply_status;
static uint8_t m_reply[CU_PROTO_MAX_DATA_LEN];
static size_t m_reply_len;

static const char *m_progress_msg;

static void cu_sched_handler(void *p_evt, uint16_t size);

/* ------------------------------------------------------------------ */
/* BLE context callbacks: only copy data + post a scheduler event.    */
/* ------------------------------------------------------------------ */

static void cu_state_cb(void *p_ctx, cu_client_state_t state, uint32_t err_code) {
    (void)p_ctx;
    (void)err_code;
    cu_evt_t evt = {.type = CU_EVT_STATE, .arg = (uint8_t)state, .cmd = 0};
    app_sched_event_put(&evt, sizeof(evt), cu_sched_handler);
}

static void cu_reply_cb(void *p_ctx, uint16_t cmd, uint16_t status, const uint8_t *p_data, size_t len) {
    (void)p_ctx;
    m_reply_cmd = cmd;
    m_reply_status = status;
    m_reply_len = len > sizeof(m_reply) ? sizeof(m_reply) : len;
    if (m_reply_len > 0 && p_data != NULL) {
        memcpy(m_reply, p_data, m_reply_len);
    }
    cu_evt_t evt = {.type = CU_EVT_REPLY, .arg = 0, .cmd = cmd};
    app_sched_event_put(&evt, sizeof(evt), cu_sched_handler);
}

/* ------------------------------------------------------------------ */
/* Navigation helpers                                                  */
/* ------------------------------------------------------------------ */

static void go_progress(void) {
    if (mui_scene_dispatcher_current_scene(m_app->p_scene_dispatcher) != CU_SCENE_PROGRESS) {
        mui_scene_dispatcher_next_scene(m_app->p_scene_dispatcher, CU_SCENE_PROGRESS);
    } else {
        mui_msg_box_set_message(m_app->p_msg_box, m_progress_msg);
    }
}

static void leave_progress(void) {
    if (mui_scene_dispatcher_current_scene(m_app->p_scene_dispatcher) == CU_SCENE_PROGRESS) {
        mui_scene_dispatcher_previous_scene(m_app->p_scene_dispatcher);
    }
}

static void op_fail(const char *p_msg) {
    m_op = OP_NONE;
    mui_toast_view_show(m_app->p_toast_view, p_msg);
    leave_progress();
}

static void op_done(const char *p_msg) {
    m_op = OP_NONE;
    mui_toast_view_show(m_app->p_toast_view, p_msg);
    leave_progress();
}

/* ------------------------------------------------------------------ */
/* Request plumbing                                                    */
/* ------------------------------------------------------------------ */

static bool cu_send(uint16_t cmd, const uint8_t *p_data, size_t len) {
    uint32_t err = cu_client_request(cmd, p_data, len, cu_reply_cb, NULL);
    return err == NRF_SUCCESS;
}

/* ------------------------------------------------------------------ */
/* Push-to-CU chain: 1003 -> 1004 -> 1005 -> 4024 -> 4032 -> 4020 ->   */
/* 4026 -> 4022 (batches) -> 4001 -> 1006 -> 1009 -> 1007 -> 1009       */
/* ------------------------------------------------------------------ */

static void push_step(void) {
    uint8_t buf[80];
    switch (m_step) {
    case 0:
        buf[0] = m_slot;
        cu_send(CU_CMD_SET_SLOT, buf, 1);
        break;
    case 1:
        buf[0] = m_slot;
        cu_proto_put_u16(&buf[1], CU_SLOT_TYPE_NTAG215);
        cu_send(CU_CMD_SET_SLOT_TYPE, buf, 3);
        break;
    case 2:
        /* 1005: [slot, tag_type u16 BE], same shape as 1004. */
        buf[0] = m_slot;
        cu_proto_put_u16(&buf[1], CU_SLOT_TYPE_NTAG215);
        cu_send(CU_CMD_SET_DEFAULT_DATA, buf, 3);
        break;
    case 3: {
        /* NTAG215 version data is 8 bytes (see the CU GUI's version reply). */
        static const uint8_t version[8] = {0x00, 0x04, 0x04, 0x02, 0x01, 0x00, 0x11, 0x03};
        cu_send(CU_CMD_NTAG_VERSION, version, sizeof(version));
        break;
    }
    case 4:
        buf[0] = 0;
        cu_send(CU_CMD_SET_WRITE_MODE, buf, 1);
        break;
    case 5:
        buf[0] = 0;
        cu_send(CU_CMD_SET_MAGIC_MODE, buf, 1);
        break;
    case 6:
        memset(buf, 0, 32);
        cu_send(CU_CMD_NTAG_SIGNATURE, buf, 32);
        break;
    case 7: {
        size_t remain = m_src_len - m_off;
        size_t pages = remain / 4;
        if (pages > 16) {
            pages = 16; /* <=16 pages (64B) per 4022 batch */
        }
        if (pages == 0) {
            m_step = 8;
            push_step();
            return;
        }
        m_pages = pages;
        buf[0] = (uint8_t)(m_off / 4); /* start page */
        buf[1] = (uint8_t)pages;        /* page count */
        memcpy(&buf[2], &m_src[m_off], pages * 4);
        cu_send(CU_CMD_NTAG_WRITE, buf, 2 + pages * 4);
        break;
    }
    case 8: {
        /* anticollision: [uidlen, uid7, atqa2, sak, atslen, ats]; uid7 = dump bytes 0,1,2,4,5,6,7 */
        static const uint8_t uid_idx[7] = {0, 1, 2, 4, 5, 6, 7};
        buf[0] = 7;
        for (uint8_t i = 0; i < 7; i++) {
            buf[1 + i] = m_src[uid_idx[i]];
        }
        buf[8] = 0x44;
        buf[9] = 0x00;
        buf[10] = 0;
        buf[11] = 0;
        cu_send(CU_CMD_HF_ANTICOLL, buf, 12);
        break;
    }
    case 9:
        buf[0] = m_slot;
        buf[1] = CU_SENSE_HF;
        buf[2] = 1;
        cu_send(CU_CMD_SET_SLOT_ENABLE, buf, 3);
        break;
    case 10:
        /* 1009 has no payload. */
        cu_send(CU_CMD_SAVE_SLOT, NULL, 0);
        break;
    case 11:
        /* 1007: [slot, sense, ...nick]; min 3, max 34. */
        buf[0] = m_slot;
        buf[1] = CU_SENSE_HF;
        memcpy(&buf[2], "Pixl.js", 7);
        cu_send(CU_CMD_SET_NICKNAME, buf, 9);
        break;
    case 12:
        cu_send(CU_CMD_SAVE_SLOT, NULL, 0);
        break;
    default:
        break;
    }
}

static void push_reply(bool ok) {
    if (!ok) {
        op_fail(_T(APP_CU_PUSH_FAIL));
        return;
    }
    if (m_step == 7) {
        m_off += m_pages * 4;
        if (m_off < m_src_len) {
            push_step(); /* next batch */
            return;
        }
        m_step = 8;
    } else {
        m_step++;
    }
    if (m_step > 12) {
        op_done(_T(APP_CU_PUSH_OK));
        return;
    }
    push_step();
}

/* ------------------------------------------------------------------ */
/* HF read: 1001 reader mode -> 2000 scan -> 2010 raw 0x30 reads        */
/* ------------------------------------------------------------------ */

/* HF14A_RAW options byte is a C bitfield, LSB first:
 * bit0 activate_rf_field, bit1 wait_response, bit2 append_crc,
 * bit3 auto_select, bit4 keep_rf_field, bit5 check_response_crc.
 * Always keep the field on so the selected tag stays selected across pages;
 * auto_select on the first read performs anticollision + SELECT. */
#define CU_RAW_OPT_FIRST 0x3F
#define CU_RAW_OPT_NEXT  0x36
#define CU_RAW_OPT_LAST  0x26
#define CU_RAW_RESP_TIMEOUT_MS 300
#define CU_RAW_READ_BATCH_PAGES 4 /* one 0x30 reply carries 4 pages */

static void hf_raw_read_cmd(uint8_t start_page, bool first, bool last) {
    uint8_t buf[7];
    buf[0] = first ? CU_RAW_OPT_FIRST : (last ? CU_RAW_OPT_LAST : CU_RAW_OPT_NEXT);
    cu_proto_put_u16(&buf[1], CU_RAW_RESP_TIMEOUT_MS);
    cu_proto_put_u16(&buf[3], 16); /* 0x30 + page = 2 bytes */
    buf[5] = 0x30;                 /* NTAG/MFU READ */
    buf[6] = start_page;
    cu_send(CU_CMD_HF_RAW, buf, sizeof(buf));
}

static void read_hf_step(void) {
    uint8_t buf[2];
    switch (m_step) {
    case 0:
        buf[0] = 1; /* reader mode */
        cu_send(CU_CMD_SET_MODE, buf, 1);
        break;
    case 1:
        cu_send(CU_CMD_HF_SCAN, NULL, 0);
        break;
    case 2: {
        size_t remain = CU_NTAG_DUMP_SIZE - m_off;
        size_t pages = remain / 4;
        if (pages > CU_RAW_READ_BATCH_PAGES) {
            pages = CU_RAW_READ_BATCH_PAGES;
        }
        m_pages = pages;
        bool last = (m_off + pages * 4) >= CU_NTAG_DUMP_SIZE;
        hf_raw_read_cmd((uint8_t)(m_off / 4), m_off == 0, last);
        break;
    }
    default:
        break;
    }
}

static void read_hf_reply(bool ok) {
    if (!ok) {
        if (m_reply_status == 0x69 && m_step >= 2) {
            op_fail(_T(APP_CU_NOT_SUPPORTED)); /* 2010 not implemented on this CU firmware */
        } else {
            op_fail(_T(APP_CU_READ_FAIL));
        }
        return;
    }
    if (m_step == 1) {
        /* HF scan reply: [uid_len, uid...] */
        m_uid_len = m_reply_len > 0 ? m_reply[0] : 0;
        if (m_uid_len > sizeof(m_uid)) {
            m_uid_len = sizeof(m_uid);
        }
        if (m_uid_len > 0 && m_reply_len >= 1 + m_uid_len) {
            memcpy(m_uid, &m_reply[1], m_uid_len);
        } else {
            m_uid_len = 0;
        }
        m_step = 2;
        m_off = 0;
        read_hf_step();
        return;
    }
    if (m_step == 2) {
        size_t got = m_reply_len;
        if (got > CU_NTAG_DUMP_SIZE - m_off) {
            got = CU_NTAG_DUMP_SIZE - m_off;
        }
        memcpy(&m_read[m_off], m_reply, got);
        m_off += got;
        if (m_off >= CU_NTAG_DUMP_SIZE || got < m_pages * 4) {
            m_read_len = m_off;
            m_read_kind = CU_READ_KIND_HF;
            m_op = OP_NONE;
            mui_scene_dispatcher_next_scene(m_app->p_scene_dispatcher, CU_SCENE_READ_RESULT);
            return;
        }
        read_hf_step();
        return;
    }
    m_step++;
    read_hf_step();
}

/* ------------------------------------------------------------------ */
/* LF read: 1001 -> 3000 scan -> 3010/3004/3002/3014 ID                 */
/* ------------------------------------------------------------------ */

static void read_lf_step(void) {
    uint8_t buf[1];
    switch (m_step) {
    case 0:
        buf[0] = 1;
        cu_send(CU_CMD_SET_MODE, buf, 1);
        break;
    case 1:
        cu_send(CU_CMD_LF_SCAN, NULL, 0);
        break;
    case 2:
        cu_send(CU_CMD_LF_DATA_READ, NULL, 0);
        break;
    case 3:
        cu_send(CU_CMD_LF_T5577_READ, NULL, 0);
        break;
    case 4:
        cu_send(CU_CMD_LF_EM4100_READ, NULL, 0);
        break;
    case 5:
        cu_send(CU_CMD_LF_SAMPLE, NULL, 0);
        break;
    default:
        break;
    }
}

static void read_lf_reply(bool ok) {
    if (m_step == 1) {
        if (!ok) {
            op_fail(_T(APP_CU_READ_FAIL));
            return;
        }
        /* LF scan reply: [id_len, id...] */
        m_uid_len = m_reply_len > 0 ? m_reply[0] : 0;
        if (m_uid_len > sizeof(m_uid)) {
            m_uid_len = sizeof(m_uid);
        }
        if (m_uid_len > 0 && m_reply_len >= 1 + m_uid_len) {
            memcpy(m_uid, &m_reply[1], m_uid_len);
        }
        m_step = 2;
        read_lf_step();
        return;
    }
    if (m_step >= 2) {
        if (ok && m_reply_len > 0) {
            size_t n = m_reply_len > CU_LF_ID_LEN ? CU_LF_ID_LEN : m_reply_len;
            memset(m_read, 0, sizeof(m_read));
            memcpy(m_read, m_reply, n);
            m_read_len = CU_LF_ID_LEN; /* 5B LF dump */
            m_read_kind = CU_READ_KIND_LF;
            m_op = OP_NONE;
            mui_scene_dispatcher_next_scene(m_app->p_scene_dispatcher, CU_SCENE_READ_RESULT);
            return;
        }
        if (m_step < 5) {
            m_step++;
            read_lf_step();
            return;
        }
        op_fail(_T(APP_CU_READ_FAIL));
        return;
    }
    m_step++;
    read_lf_step();
}

/* ------------------------------------------------------------------ */
/* Main-loop event handlers                                            */
/* ------------------------------------------------------------------ */

static void cu_kick(void);

static void cu_on_state(cu_client_state_t state) {
    switch (state) {
    case CU_CLIENT_STATE_SCANNING:
        m_progress_msg = _T(APP_CU_SCANNING);
        go_progress();
        break;
    case CU_CLIENT_STATE_CONNECTING:
    case CU_CLIENT_STATE_DISCOVERING:
        m_progress_msg = _T(APP_CU_CONNECTING);
        go_progress();
        break;
    case CU_CLIENT_STATE_READY:
        if (m_op == OP_CONNECT) {
            m_op = OP_NONE;
            mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_CONNECTED));
            leave_progress();
        } else if (m_op != OP_NONE) {
            cu_kick(); /* a pending op was waiting for the link */
        } else {
            mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_CONNECTED));
        }
        break;
    case CU_CLIENT_STATE_FAILED:
        if (m_op != OP_NONE) {
            op_fail(_T(APP_CU_CONNECT_FAILED));
        } else {
            mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_CONNECT_FAILED));
            leave_progress();
        }
        break;
    case CU_CLIENT_STATE_IDLE:
        if (m_op == OP_CONNECT) {
            m_op = OP_NONE;
            leave_progress();
        } else if (m_op != OP_NONE) {
            op_fail(_T(APP_CU_DISCONNECTED));
        }
        break;
    default:
        break;
    }
}

static void cu_on_reply(void) {
    bool ok = CU_STATUS_IS_OK(m_reply_status);
    switch (m_op) {
    case OP_PUSH:
        push_reply(ok);
        break;
    case OP_READ_HF:
        read_hf_reply(ok);
        break;
    case OP_READ_LF:
        read_lf_reply(ok);
        break;
    case OP_ANIM_GET:
        if (!ok || m_reply_len < 1) {
            op_fail(_T(APP_CU_READ_FAIL));
        } else {
            m_anim_current = m_reply[0];
            m_op = OP_NONE;
            mui_scene_dispatcher_next_scene(m_app->p_scene_dispatcher, CU_SCENE_ANIM_LIST);
        }
        break;
    case OP_ANIM_SET:
        if (!ok) {
            op_fail(_T(APP_CU_SAVE_FAIL));
        } else if (m_step == 0) {
            m_step = 1;
            cu_send(CU_CMD_SAVE_SETTINGS, NULL, 0);
        } else {
            op_done(_T(APP_CU_SAVED));
        }
        break;
    case OP_SLEEP_GET:
        if (!ok || m_reply_len < 1) {
            op_fail(_T(APP_CU_READ_FAIL));
        } else {
            /* 1039 replies with a single u8 seconds value. */
            m_sleep_current = m_reply[0];
            m_op = OP_NONE;
            mui_scene_dispatcher_next_scene(m_app->p_scene_dispatcher, CU_SCENE_SLEEP_LIST);
        }
        break;
    case OP_SLEEP_SET:
        if (!ok) {
            op_fail(_T(APP_CU_SAVE_FAIL));
        } else if (m_step == 0) {
            m_step = 1;
            cu_send(CU_CMD_SAVE_SETTINGS, NULL, 0);
        } else {
            op_done(_T(APP_CU_SAVED));
        }
        break;
    default:
        break;
    }
}

static void cu_sched_handler(void *p_evt, uint16_t size) {
    (void)size;
    if (m_app == NULL || p_evt == NULL) {
        return;
    }
    cu_evt_t *p = (cu_evt_t *)p_evt;
    if (p->type == CU_EVT_STATE) {
        cu_on_state((cu_client_state_t)p->arg);
    } else {
        cu_on_reply();
    }
}

static void cu_kick(void) {
    uint8_t buf[2];
    switch (m_op) {
    case OP_PUSH:
        push_step();
        break;
    case OP_READ_HF:
        read_hf_step();
        break;
    case OP_READ_LF:
        read_lf_step();
        break;
    case OP_ANIM_GET:
        cu_send(CU_CMD_GET_ANIMATION, NULL, 0);
        break;
    case OP_ANIM_SET:
        if (m_step == 0) {
            buf[0] = (uint8_t)m_param;
            cu_send(CU_CMD_SET_ANIMATION, buf, 1);
        }
        break;
    case OP_SLEEP_GET:
        cu_send(CU_CMD_GET_SLEEP, NULL, 0);
        break;
    case OP_SLEEP_SET:
        if (m_step == 0) {
            /* 1040 takes a single u8 seconds value. */
            buf[0] = (uint8_t)m_param;
            cu_send(CU_CMD_SET_SLEEP, buf, 1);
        }
        break;
    default:
        break;
    }
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

static void start_op(uint8_t op, const char *p_msg) {
    m_op = op;
    m_step = 0;
    m_off = 0;
    m_progress_msg = p_msg;
    go_progress();
    if (cu_client_is_ready()) {
        cu_kick();
    } else {
        cu_client_connect();
    }
}

void cu_ops_init(app_cu_t *p_app) {
    m_app = p_app;
    m_op = OP_NONE;
    m_anim_current = 0xff;
    m_sleep_current = 0xffff;
    m_progress_msg = _T(APP_CU_WORKING);
    cu_client_init();
    cu_client_set_state_cb(cu_state_cb, NULL);
}

void cu_ops_deinit(void) {
    cu_client_cancel_request();
    cu_client_disconnect();
    m_op = OP_NONE;
    m_app = NULL;
}

const char *cu_ops_progress_msg(void) { return m_progress_msg; }

void cu_ops_connect(void) {
    if (cu_client_is_ready()) {
        mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_CONNECTED));
        return;
    }
    start_op(OP_CONNECT, _T(APP_CU_SCANNING));
}

void cu_ops_disconnect(void) {
    cu_client_disconnect();
}

void cu_ops_cancel(void) {
    cu_client_cancel_request();
    m_op = OP_NONE;
    leave_progress();
}

void cu_ops_push(uint8_t slot, const uint8_t *p_data, size_t len) {
    if (len > CU_NTAG_DUMP_SIZE) {
        mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_NEED_540));
        return;
    }
    memcpy(m_src, p_data, len);
    m_src_len = len;
    cu_ops_push_loaded(slot);
}

void cu_ops_push_loaded(uint8_t slot) {
    if (m_src_len == 0 || m_src_len > CU_NTAG_DUMP_SIZE) {
        mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_NEED_540));
        return;
    }
    m_slot = slot;
    start_op(OP_PUSH, _T(APP_CU_PUSHING));
}

bool cu_ops_load_bin(const char *p_path) {
    vfs_driver_t *p_driver = vfs_get_default_driver();
    vfs_obj_t obj;
    if (p_driver->stat_file(p_path, &obj) < 0) {
        return false;
    }
    if (obj.size != CU_NTAG_DUMP_SIZE) {
        mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_NEED_540));
        return false;
    }
    if (p_driver->read_file_data(p_path, m_src, CU_NTAG_DUMP_SIZE) < 0) {
        return false;
    }
    m_src_len = CU_NTAG_DUMP_SIZE;
    return true;
}

void cu_ops_read_hf(void) {
    m_read_len = 0;
    m_read_kind = CU_READ_KIND_HF;
    start_op(OP_READ_HF, _T(APP_CU_READING));
}

void cu_ops_read_lf(void) {
    m_read_len = 0;
    m_read_kind = CU_READ_KIND_LF;
    start_op(OP_READ_LF, _T(APP_CU_READING));
}

const uint8_t *cu_ops_read_data(void) { return m_read; }
size_t cu_ops_read_len(void) { return m_read_len; }
uint8_t cu_ops_read_kind(void) { return m_read_kind; }

void cu_ops_read_save_pixl(void) {
    vfs_driver_t *p_driver = vfs_get_default_driver();
    char path[VFS_MAX_PATH_LEN];

    p_driver->create_dir("/cu");
    p_driver->create_dir(CU_DUMP_FOLDER);

    if (m_read_kind == CU_READ_KIND_HF) {
        uint8_t id[4] = {m_read[0], m_read[1], m_read[2], m_read[3]};
        if (m_uid_len >= 4) {
            memcpy(id, m_uid, 4);
        }
        snprintf(path, sizeof(path), "%s/hf_%02x%02x%02x%02x.bin", CU_DUMP_FOLDER, id[0], id[1], id[2], id[3]);
    } else {
        snprintf(path, sizeof(path), "%s/lf_%02x%02x%02x%02x%02x.bin", CU_DUMP_FOLDER, m_read[0], m_read[1], m_read[2],
                 m_read[3], m_read[4]);
    }

    if (p_driver->write_file_data(path, m_read, m_read_len) < 0) {
        mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_SAVE_FAIL));
    } else {
        mui_toast_view_show(m_app->p_toast_view, _T(APP_CU_SAVED));
    }
}

void cu_ops_anim_get(void) { start_op(OP_ANIM_GET, _T(APP_CU_WORKING)); }

void cu_ops_anim_set(uint8_t anim) {
    m_param = anim;
    start_op(OP_ANIM_SET, _T(APP_CU_WORKING));
}

uint8_t cu_ops_anim_current(void) { return m_anim_current; }

void cu_ops_sleep_get(void) { start_op(OP_SLEEP_GET, _T(APP_CU_WORKING)); }

void cu_ops_sleep_set(uint16_t sec) {
    m_param = sec;
    start_op(OP_SLEEP_SET, _T(APP_CU_WORKING));
}

uint16_t cu_ops_sleep_current(void) { return m_sleep_current; }
