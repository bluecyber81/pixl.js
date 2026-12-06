#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "mui_icons.h"
#include "i18n/language.h"

#include <stdio.h>

typedef enum {
    CU_RESULT_SAVE_PIXL,
    CU_RESULT_SAVE_CU,
    CU_RESULT_BACK,
} cu_result_item_t;

static void cu_scene_read_result_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                          mui_list_item_t *p_item) {
    app_cu_t *app = p_list_view->user_data;
    switch ((cu_result_item_t)(uint32_t)p_item->user_data) {
    case CU_RESULT_SAVE_PIXL:
        cu_ops_read_save_pixl();
        break;
    case CU_RESULT_SAVE_CU:
        app->slot_purpose = CU_SLOT_PURPOSE_SAVE_READ;
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CU_SCENE_SLOT_SELECT);
        break;
    case CU_RESULT_BACK:
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        break;
    }
}

void cu_scene_read_result_on_enter(void *user_data) {
    app_cu_t *app = user_data;
    const uint8_t *p_data = cu_ops_read_data();
    size_t len = cu_ops_read_len();
    char buff[40];

    if (cu_ops_read_kind() == 0) { /* HF */
        snprintf(buff, sizeof(buff), "%02x%02x%02x%02x", p_data[0], p_data[1], p_data[2], p_data[3]);
    } else { /* LF */
        snprintf(buff, sizeof(buff), "%02x%02x%02x%02x%02x", p_data[0], p_data[1], p_data[2], p_data[3], p_data[4]);
    }
    mui_list_view_add_item_ext(app->p_list_view, ICON_KEY, _T(APP_CU_READ_OK), buff, NULL_USER_DATA);

    mui_list_view_add_item(app->p_list_view, ICON_SAVE, _T(APP_CU_SAVE_PIXL), (void *)CU_RESULT_SAVE_PIXL);
    if (cu_ops_read_kind() == 0 && len == CU_NTAG_DUMP_SIZE) {
        mui_list_view_add_item(app->p_list_view, ICON_SLOT, _T(APP_CU_SAVE_CU), (void *)CU_RESULT_SAVE_CU);
    }
    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), (void *)CU_RESULT_BACK);

    mui_list_view_set_selected_cb(app->p_list_view, cu_scene_read_result_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_LIST);
}

void cu_scene_read_result_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
    mui_list_view_clear_items(app->p_list_view);
}
