#include "amiibo_helper.h"
#include "amiibo_scene.h"
#include "app_amiibo.h"
#include "app_timer.h"
#include "cwalk2.h"
#include "db_header.h"
#include "i18n/language.h"
#include "mui_list_view.h"
#include "mui_alloc.h"
#if defined(BOARD_LCD)
#include "mini_app_launcher.h"
#include "mini_app_registry.h"
#endif
#include "nrf_log.h"
#include "ntag_emu.h"
#include "ntag_store.h"
#include "settings.h"
#include "vfs.h"
#include "vfs_meta.h"
#include "vfs_persist.h"
#include <stdio.h>

#define NRF_ERR_NOT_AMIIBO -1000
#define NRF_ERR_READ_ERROR -1001
#define NRF_ERR_WRITE_ERROR -1002

APP_TIMER_DEF(m_amiibo_gen_delay_timer);
static uint32_t m_generate_generation;
#if defined(BOARD_LCD)
static bool m_generate_timer_ready;
static volatile bool m_generate_armed;
#endif

static bool amiibo_scene_amiibo_detail_reload_files(app_amiibo_t *app);

static void amiibo_scene_amiibo_detail_msg_box_error_cb(mui_msg_box_event_t event, mui_msg_box_t *p_msg_box) {
    app_amiibo_t *app = p_msg_box->user_data;
    mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, AMIIBO_SCENE_FILE_BROWSER);
}

static void amiibo_scene_amiibo_detail_reload_error(app_amiibo_t *app, const char *path, int32_t err_code) {

    char msg[VFS_MAX_PATH_LEN + 64];
    const char *reason = err_code == NRF_ERR_NOT_AMIIBO ? getLangString(_L_NOT_AMIIBO_FILE)
                        : err_code == NRF_ERR_WRITE_ERROR ? getLangString(_L_APP_AMIIDB_SLOT_SAVE_FAILED)
                                                           : getLangString(_L_READ_FILE_FAILED);
    if (err_code == VFS_ERR_NOSPC) reason = getLangString(_L_DE3_STORAGE_FULL);
    else if (err_code == VFS_ERR_CRPT) reason = getLangString(_L_DE3_STORAGE_CORRUPT);
    else if (err_code == VFS_ERR_MAXNM) reason = getLangString(_L_DE3_PATH_TOO_LONG);
    else if (err_code == VFS_ERR_NODEV) reason = getLangString(_L_DE3_STORAGE_UNAVAILABLE);
    else if (err_code == VFS_ERR_FAIL) reason = getLangString(_L_DE3_STORAGE_IO_ERROR);
    snprintf(msg, sizeof(msg), "%s\n%s", path, reason);

    mui_msg_box_set_header(app->p_msg_box, getLangString(_L_ERR));
    mui_msg_box_set_message(app->p_msg_box, msg);
    mui_msg_box_set_btn_text(app->p_msg_box, NULL, getLangString(_L_BACK), NULL);
    mui_msg_box_set_btn_focus(app->p_msg_box, 1);
    mui_msg_box_set_event_cb(app->p_msg_box, amiibo_scene_amiibo_detail_msg_box_error_cb);

    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, AMIIBO_VIEW_ID_MSG_BOX);
}

static int32_t ntag_read(vfs_driver_t *p_vfs_driver, const char *path, ntag_t *ntag) {

    vfs_obj_t obj;
    int32_t res;

    memset(ntag, 0, sizeof(ntag_t));
    int32_t recovery = vfs_persist_recover(p_vfs_driver);
    if (recovery != VFS_OK) return recovery;
    res = p_vfs_driver->stat_file(path, &obj);
    if (res != VFS_OK) {
        return NRF_ERR_READ_ERROR;
    }

    if (obj.type != VFS_TYPE_REG || !is_valid_amiibo_ntag_by_size(obj.size)) {
        return NRF_ERR_NOT_AMIIBO;
    }

    vfs_meta_t meta;
    memset(&meta, 0, sizeof(vfs_meta_t));
    vfs_meta_decode((uint8_t *)obj.meta, sizeof(obj.meta), &meta);
    if (meta.has_notes) {
        size_t length = 0;
        while (length < sizeof(meta.notes) && length < sizeof(ntag->notes) - 1 && meta.notes[length]) length++;
        memcpy(ntag->notes, meta.notes, length);
        ntag->notes[length] = '\0';
    }

    NRF_LOG_INFO("has_flag:%d flag:%d", meta.has_flags, meta.flags);
    if (meta.has_flags && (meta.flags & VFS_OBJ_FLAG_READONLY)) {
        ntag->read_only = true;
    }

    ntag_type_t tag_type = _ntag_type(obj.size);
    ntag->type = tag_type;

    /* Preserve legacy 532-byte files and the 32-byte signature suffix in 572-byte
       files. A short read of a larger selected format is never accepted. */
    res = p_vfs_driver->read_file_data(path, ntag->data, obj.size);
    if (res != (int32_t)obj.size) {
        return NRF_ERR_READ_ERROR;
    }
    return NRF_SUCCESS;
}

static int32_t ntag_write(vfs_driver_t *driver, const char *path, ntag_t *ntag) {
    int32_t recovery = vfs_persist_recover(driver);
    if (recovery != VFS_OK) return recovery;
    vfs_obj_t obj;
    if (driver->stat_file(path, &obj) != VFS_OK || obj.type != VFS_TYPE_REG ||
        !is_valid_amiibo_ntag_by_size(obj.size) || _ntag_type(obj.size) != ntag->type) {
        return NRF_ERR_WRITE_ERROR;
    }
    int32_t result = vfs_persist_write(driver, path, ntag->data, obj.size);
    return result == (int32_t)obj.size ? NRF_SUCCESS : result < 0 ? result : NRF_ERR_WRITE_ERROR;
}

static void ntag_gen(void *p_context) {
    ret_code_t err_code;
    app_amiibo_t *app = p_context;
    ntag_t *ntag_current = &app->ntag;

    if (!ntag_emu_prepare_change()) return;
    err_code = amiibo_helper_rand_amiibo_uuid(ntag_current);
    if (err_code == NRF_SUCCESS) {
        ntag_emu_set_tag(&app->ntag);
#if defined(BOARD_LCD)
        amiibo_uid_notice_clear(&app->p_amiibo_detail_view->uid_notice);
#endif
        mui_update(mui());
    } else {
        ntag_emu_set_tag(&app->ntag);
#if defined(BOARD_LCD)
        amiibo_uid_notice_show(&app->p_amiibo_detail_view->uid_notice);
#endif
    }
}

#if defined(BOARD_LCD)
static void ntag_gen_retry(void *context) {
    app_amiibo_t *app = context;
    amiibo_uid_notice_t *notice = &app->p_amiibo_detail_view->uid_notice;
    if (!amiibo_uid_notice_active(notice) || !notice->retry_requested) return;
    notice->retry_requested = false;
    ntag_gen(app);
}

static void ntag_gen_timer(void *token) {
    /* The timer carries the immutable owner generation, never a freed app
     * pointer. An old callback cannot borrow a later arm's generation. */
    uint32_t generation = (uint32_t)(uintptr_t)token;
    if (!m_generate_armed || generation != m_generate_generation) return;
    m_generate_armed = false;
    void *context = mini_app_launcher_get_app_handle(mini_app_launcher(), MINI_APP_ID_AMIIBO);
    ntag_emu_request_action(ntag_gen, context, generation);
}

static void ntag_gen_timer_init(void) {
    m_generate_armed = false;
    m_generate_timer_ready = app_timer_create(&m_amiibo_gen_delay_timer,
        APP_TIMER_MODE_SINGLE_SHOT, ntag_gen_timer) == NRF_SUCCESS;
}

static void ntag_gen_stop(void) {
    m_generate_armed = false;
    /* Failure to cancel a timer cannot re-enable its guarded callback. */
    if (m_generate_timer_ready) (void)app_timer_stop(m_amiibo_gen_delay_timer);
}

static void ntag_gen_schedule(app_amiibo_t *app) {
    m_generate_armed = false;
    if (!m_generate_timer_ready || app_timer_stop(m_amiibo_gen_delay_timer) != NRF_SUCCESS) {
        amiibo_uid_notice_show(&app->p_amiibo_detail_view->uid_notice);
        return;
    }
    m_generate_generation = ntag_emu_get_generation();
    m_generate_armed = true;
    if (app_timer_start(m_amiibo_gen_delay_timer, APP_TIMER_TICKS(1000),
                        (void *)(uintptr_t)m_generate_generation) != NRF_SUCCESS) {
        m_generate_armed = false;
        amiibo_uid_notice_show(&app->p_amiibo_detail_view->uid_notice);
    }
}
#else
static void ntag_gen_timer(void *context) { ntag_emu_request_action(ntag_gen, context, m_generate_generation); }
#endif

static void ntag_update(app_amiibo_t *app, ntag_t *p_ntag) {
    amiibo_detail_view_t *p_amiibo_detail_view = app->p_amiibo_detail_view;
    memcpy(p_amiibo_detail_view->ntag, p_ntag, sizeof(ntag_t));

    vfs_driver_t *p_driver = vfs_get_driver(app->current_drive);

    char path[VFS_MAX_PATH_LEN];
    if (!cwalk_append_segment(path, string_get_cstr(app->current_folder), string_get_cstr(app->current_file))) {
        ntag_emu_save_failed();
        mui_update(mui());
        return;
    }

    // save to fs
    int32_t res = ntag_write(p_driver, path, p_ntag);
    if (res == NRF_SUCCESS) {
        uint32_t head = to_little_endian_int32(&p_ntag->data[84]);
        uint32_t tail = to_little_endian_int32(&p_ntag->data[88]);

        const db_amiibo_t *amd = get_amiibo_by_id(head, tail);

        if (amd && strncmp(string_get_cstr(app->current_file), "new", 3) == 0) {
            char new_path[VFS_MAX_PATH_LEN];
            char new_name[VFS_MAX_NAME_LEN];
            snprintf(new_name, sizeof(new_name), "%s.bin", db_amiibo_name_en(amd));
            if (!cwalk_append_segment(new_path, string_get_cstr(app->current_folder), new_name)) {
                mui_toast_view_show(app->p_toast_view, _T(FAILED));
                mui_update(mui());
                return;
            }
            res = p_driver->rename_file(path, new_path);

            if (res == VFS_OK) {
                // todo ..
                if (!mui_string_try_set_str(app->current_file, new_name) ||
                    !mui_string_try_set_str(p_amiibo_detail_view->file_name, new_name)) {
                    mui_show_memory_error(mui());
                    return;
                }
                amiibo_scene_amiibo_detail_reload_files(app);
            }
        }
    } else {
        ntag_emu_save_failed();
        /* The allocation-free save overlay owns retry/discard input. */
    }

    mui_update(mui());
}

static void amiibo_nfc_return_to_list(void *context) {
    app_amiibo_t *app = context;
    if (!ntag_emu_session_used() || settings_get_data()->auto_gen_amiibo ||
        mui_scene_dispatcher_current_scene(app->p_scene_dispatcher) != AMIIBO_SCENE_AMIIBO_DETAIL) return;
    /* Same named parent/focus path as the manual file-browser return. This
     * also works when resume entered the detail without a parent stack row. */
    app->focus_detail_file = true;
    mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, AMIIBO_SCENE_FILE_BROWSER);
    app->focus_detail_file = false;
}

static void ntag_update_cb(ntag_event_type_t type, void *context, ntag_t *p_ntag) {

    app_amiibo_t *app = context;

    if (type == NTAG_EVENT_TYPE_WRITTEN) {
#if defined(BOARD_LCD)
        ntag_gen_stop();
#else
        app_timer_stop(m_amiibo_gen_delay_timer);
#endif
        ntag_update(app, p_ntag);
    } else if (type == NTAG_EVENT_TYPE_READ) {
        settings_data_t *p_settings = settings_get_data();
        if (p_settings->auto_gen_amiibo) {
#if defined(BOARD_LCD)
            if (!amiibo_uid_notice_active(&app->p_amiibo_detail_view->uid_notice)) ntag_gen_schedule(app);
#else
            app_timer_stop(m_amiibo_gen_delay_timer);
            m_generate_generation = ntag_emu_get_generation();
            app_timer_start(m_amiibo_gen_delay_timer, APP_TIMER_TICKS(1000), app);
#endif
        }
    }
    if (!settings_get_data()->auto_gen_amiibo && ntag_emu_session_used() && !ntag_emu_save_pending())
        ntag_emu_request_action(amiibo_nfc_return_to_list, app, ntag_emu_get_generation());
}

static bool amiibo_scene_amiibo_detail_reload_ntag(app_amiibo_t *app, const char *file_name) {
    char path[VFS_MAX_PATH_LEN];
    char selected_name[VFS_MAX_NAME_LEN];

    if (file_name[0] == '\0' || strlen(file_name) >= sizeof(selected_name)) {
        return false;
    }
    /* Saving a newly written tag can rename it and rebuild the file list. */
    memcpy(selected_name, file_name, strlen(file_name) + 1);
    file_name = selected_name;

    /* Flush A before reading B into the shared app tag or changing its path. */
    if (!ntag_emu_prepare_change()) return false;

    if (!cwalk_append_segment(path, string_get_cstr(app->current_folder), file_name)) {
        amiibo_scene_amiibo_detail_reload_error(app, file_name, NRF_ERR_READ_ERROR);
        string_set_str(app->current_file, "");
        return false;
    }

    vfs_driver_t *p_vfs_driver = vfs_get_driver(app->current_drive);
    int32_t err = ntag_read(p_vfs_driver, path, &app->ntag);
    if (err != NRF_SUCCESS) {
        amiibo_scene_amiibo_detail_reload_error(app, file_name, err);
        string_set_str(app->current_file, "");
        return false;
    }
    if (!mui_string_try_set_str(app->current_file, file_name) ||
        !mui_string_try_set_str(app->p_amiibo_detail_view->file_name, file_name)) {
        mui_show_memory_error(mui());
        return false;
    }
    amiibo_detail_view_set_ntag(app->p_amiibo_detail_view, &app->ntag);
    ntag_emu_set_tag(app->p_amiibo_detail_view->ntag);

    return true;
}

/* A single bounded scan replaces the old whole-folder string cache. Every
 * traversal error invalidates the result; hidden/non-tag entries never cycle. */
int32_t app_amiibo_file_neighbor(app_amiibo_t *app, int8_t direction, char *name,
                                 uint16_t *focus, uint16_t *total) {
    vfs_driver_t *driver = vfs_get_driver(app->current_drive);
    vfs_dir_t dir;
    vfs_obj_t obj;
    char edge[VFS_MAX_NAME_LEN] = {0};
    uint32_t count = 0, before = 0;
    bool found = false;
    name[0] = '\0'; *focus = 0; *total = 0;
    int32_t res = driver ? driver->open_dir(string_get_cstr(app->current_folder), &dir) : VFS_ERR_NODEV;
    if (res != VFS_OK) return res;
    while ((res = driver->read_dir(&dir, &obj)) == VFS_OK) {
        vfs_meta_t meta = {0};
        vfs_meta_decode(obj.meta, sizeof(obj.meta), &meta);
        if (obj.type != VFS_TYPE_REG || !is_valid_amiibo_ntag_by_size(obj.size) ||
            (meta.has_flags && (meta.flags & VFS_OBJ_FLAG_HIDDEN))) continue;
        if (!memchr(obj.name, 0, sizeof(obj.name)) || ++count > UINT16_MAX) { res = VFS_ERR_CRPT; break; }
        int cmp = strcmp(obj.name, string_get_cstr(app->current_file));
        before += cmp < 0;
        found |= cmp == 0;
        if (!direction) continue;
        bool previous = direction < 0;
        if (!edge[0] || (previous ? strcmp(obj.name, edge) > 0 : strcmp(obj.name, edge) < 0))
            memcpy(edge, obj.name, sizeof(edge));
        if ((previous ? cmp < 0 : cmp > 0) &&
            (!name[0] || (previous ? strcmp(obj.name, name) > 0 : strcmp(obj.name, name) < 0)))
            memcpy(name, obj.name, VFS_MAX_NAME_LEN);
    }
    int32_t close_res = driver->close_dir(&dir);
    if (res == VFS_ERR_EOF) res = close_res;
    if (res != VFS_OK) { name[0] = '\0'; return res; }
    *total = count;
    if (!direction) { *focus = found ? before : 0; return VFS_OK; }
    if (!count) return VFS_OK;
    if (!name[0]) {
        memcpy(name, edge, VFS_MAX_NAME_LEN);
        *focus = direction < 0 ? count - 1 : 0;
    } else {
        *focus = direction < 0 ? before - 1 : before + (found ? 1 : 0);
    }
    return VFS_OK;
}

static bool amiibo_scene_amiibo_detail_reload_files(app_amiibo_t *app) {
    char name[VFS_MAX_NAME_LEN];
    uint16_t focus, total;
    int32_t res = app_amiibo_file_neighbor(app, 0, name, &focus, &total);
    amiibo_detail_view_set_focus(app->p_amiibo_detail_view, focus);
    amiibo_detail_view_set_max_ntags(app->p_amiibo_detail_view, total);
    if (res != VFS_OK) {
        amiibo_scene_amiibo_detail_reload_error(app, string_get_cstr(app->current_folder), res);
        return false;
    }
    return true;
}

static void app_amiibo_detail_view_on_event(amiibo_detail_view_event_t event, amiibo_detail_view_t *p_view) {
    app_amiibo_t *app = p_view->user_data;
#if defined(BOARD_LCD)
    if (event == AMIIBO_DETAIL_VIEW_EVENT_UID_RETRY) {
        ntag_emu_request_action(ntag_gen_retry, app, ntag_emu_get_generation());
        return;
    }
#endif
    if (event == AMIIBO_DETAIL_VIEW_EVENT_MENU) {
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, AMIIBO_SCENE_AMIIBO_DETAIL_MENU);
    } else if (event == AMIIBO_DETAIL_VIEW_EVENT_UPDATE) {
        if (!p_view->max_ntags || !p_view->navigate_direction) return;
        char name[VFS_MAX_NAME_LEN];
        uint16_t focus, total;
        /* Flush pending writes/renames before using the current filename as
         * the ordering anchor, just as reload_ntag flushes before reading. */
        if (!ntag_emu_prepare_change()) { p_view->navigate_direction = 0; return; }
        int32_t res = app_amiibo_file_neighbor(app, p_view->navigate_direction, name, &focus, &total);
        p_view->navigate_direction = 0;
        if (res != VFS_OK) {
            amiibo_detail_view_set_max_ntags(p_view, 0);
            amiibo_scene_amiibo_detail_reload_error(app, string_get_cstr(app->current_folder), res);
            return;
        }
        if (!total) {
            amiibo_detail_view_set_focus(p_view, 0);
            amiibo_detail_view_set_max_ntags(p_view, 0);
            return;
        }
        if (total && amiibo_scene_amiibo_detail_reload_ntag(app, name)) {
            amiibo_detail_view_set_focus(p_view, focus);
            amiibo_detail_view_set_max_ntags(p_view, total);
        }
    }
}

void amiibo_scene_amiibo_detail_on_enter(void *user_data) {
    app_amiibo_t *app = user_data;
    app->p_amiibo_detail_view->ntag = &app->ntag;
    app->p_amiibo_detail_view->event_cb = app_amiibo_detail_view_on_event;
    amiibo_detail_view_set_event_cb(app->p_amiibo_detail_view, app_amiibo_detail_view_on_event);

    if (app->reload_amiibo_files) {
        if (!amiibo_scene_amiibo_detail_reload_ntag(app, string_get_cstr(app->current_file))) {
            return;
        }
        if (!amiibo_scene_amiibo_detail_reload_files(app)) return;
        app->reload_amiibo_files = false;
    }

    ntag_emu_set_update_cb(ntag_update_cb, app);

    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, AMIIBO_VIEW_ID_DETAIL);

#if defined(BOARD_LCD)
    ntag_gen_timer_init();
    amiibo_uid_notice_clear(&app->p_amiibo_detail_view->uid_notice);
    if (!m_generate_timer_ready && settings_get_data()->auto_gen_amiibo)
        amiibo_uid_notice_show(&app->p_amiibo_detail_view->uid_notice);
#else
    int32_t err_code = app_timer_create(&m_amiibo_gen_delay_timer, APP_TIMER_MODE_SINGLE_SHOT, ntag_gen_timer);
    APP_ERROR_CHECK(err_code);
#endif
}

void amiibo_scene_amiibo_detail_on_exit(void *user_data) {
    ntag_emu_set_update_cb(NULL, NULL);
#if defined(BOARD_LCD)
    ntag_gen_stop();
    m_generate_timer_ready = false;
    app_amiibo_t *app = user_data;
    amiibo_uid_notice_clear(&app->p_amiibo_detail_view->uid_notice);
#else
    app_timer_stop(m_amiibo_gen_delay_timer);
#endif
}
