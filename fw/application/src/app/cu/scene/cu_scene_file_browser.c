#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "mui_icons.h"
#include "i18n/language.h"
#include "vfs.h"

#include <string.h>

typedef enum {
    CU_FILE_BACK,
    CU_FILE_ITEM,
    CU_FILE_FOLDER,
    CU_FILE_PARENT,
} cu_file_item_t;

static char m_current_dir[VFS_MAX_PATH_LEN] = {0};

static bool cu_is_bin_file(const char *p_name) {
    size_t len = strlen(p_name);
    return len > 4 && strcmp(p_name + len - 4, ".bin") == 0;
}

static void cu_scene_file_browser_reload(app_cu_t *app) {
    vfs_dir_t dir;
    vfs_obj_t obj;

    mui_list_view_clear_items(app->p_list_view);

    vfs_driver_t *p_driver = vfs_get_default_driver();
    const char *browse_dir = strlen(m_current_dir) == 0 ? "/" : m_current_dir;

    if (p_driver->open_dir(browse_dir, &dir) < 0) {
        m_current_dir[0] = '\0';
        mui_toast_view_show(app->p_toast_view, _T(OPEN_FOLDER_FAILED));
        return;
    }

    if (strlen(m_current_dir) > 0) {
        mui_list_view_add_item(app->p_list_view, ICON_FOLDER, "..", (void *)CU_FILE_PARENT);
    }

    while (p_driver->read_dir(&dir, &obj) == VFS_OK) {
        if (obj.type == VFS_TYPE_DIR) {
            mui_list_view_add_item(app->p_list_view, ICON_FOLDER, obj.name, (void *)CU_FILE_FOLDER);
        } else if (obj.type == VFS_TYPE_REG && cu_is_bin_file(obj.name)) {
            mui_list_view_add_item(app->p_list_view, ICON_FILE, obj.name, (void *)CU_FILE_ITEM);
        }
    }
    p_driver->close_dir(&dir);

    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), (void *)CU_FILE_BACK);
}

static void cu_scene_file_browser_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                           mui_list_item_t *p_item) {
    app_cu_t *app = p_list_view->user_data;
    const char *p_name = string_get_cstr(p_item->text);
    uint32_t item = (uint32_t)p_item->user_data;

    switch (item) {
    case CU_FILE_ITEM: {
        char path[VFS_MAX_PATH_LEN];
        if (strlen(m_current_dir) == 0) {
            snprintf(path, sizeof(path), "/%s", p_name);
        } else {
            snprintf(path, sizeof(path), "%s/%s", m_current_dir, p_name);
        }
        if (cu_ops_load_bin(path)) {
            snprintf(app->file_path, sizeof(app->file_path), "%s", path);
            app->slot_purpose = CU_SLOT_PURPOSE_PUSH_BIN;
            mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CU_SCENE_SLOT_SELECT);
        }
        break;
    }
    case CU_FILE_FOLDER: {
        char temp[VFS_MAX_PATH_LEN];
        if (strlen(m_current_dir) == 0) {
            snprintf(temp, sizeof(temp), "/%s", p_name);
        } else {
            snprintf(temp, sizeof(temp), "%s/%s", m_current_dir, p_name);
        }
        strcpy(m_current_dir, temp);
        cu_scene_file_browser_reload(app);
        break;
    }
    case CU_FILE_PARENT: {
        char *p_last = strrchr(m_current_dir, '/');
        if (p_last != NULL) {
            *p_last = '\0';
        }
        cu_scene_file_browser_reload(app);
        break;
    }
    case CU_FILE_BACK:
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        break;
    }
}

void cu_scene_file_browser_on_enter(void *user_data) {
    app_cu_t *app = user_data;
    m_current_dir[0] = '\0';
    cu_scene_file_browser_reload(app);
    mui_list_view_set_selected_cb(app->p_list_view, cu_scene_file_browser_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_LIST);
}

void cu_scene_file_browser_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
    mui_list_view_clear_items(app->p_list_view);
    m_current_dir[0] = '\0';
}
