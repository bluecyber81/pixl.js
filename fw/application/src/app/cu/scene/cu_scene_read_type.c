#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "mui_icons.h"
#include "i18n/language.h"

typedef enum {
    CU_READ_TYPE_HF,
    CU_READ_TYPE_LF,
    CU_READ_TYPE_BACK,
} cu_read_type_item_t;

static void cu_scene_read_type_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                        mui_list_item_t *p_item) {
    app_cu_t *app = p_list_view->user_data;
    switch ((cu_read_type_item_t)(uint32_t)p_item->user_data) {
    case CU_READ_TYPE_HF:
        cu_ops_read_hf();
        break;
    case CU_READ_TYPE_LF:
        cu_ops_read_lf();
        break;
    case CU_READ_TYPE_BACK:
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        break;
    }
}

void cu_scene_read_type_on_enter(void *user_data) {
    app_cu_t *app = user_data;

    mui_list_view_add_item(app->p_list_view, ICON_DATA, _T(APP_CU_READ_HF), (void *)CU_READ_TYPE_HF);
    mui_list_view_add_item(app->p_list_view, ICON_KEY, _T(APP_CU_READ_LF), (void *)CU_READ_TYPE_LF);
    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), (void *)CU_READ_TYPE_BACK);

    mui_list_view_set_selected_cb(app->p_list_view, cu_scene_read_type_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_LIST);
}

void cu_scene_read_type_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
    mui_list_view_clear_items(app->p_list_view);
}
