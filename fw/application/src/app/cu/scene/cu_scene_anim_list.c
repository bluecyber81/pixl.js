#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "mui_icons.h"
#include "i18n/language.h"

typedef enum {
    CU_ANIM_FULL = 0,
    CU_ANIM_MINIMAL = 1,
    CU_ANIM_NONE = 2,
    CU_ANIM_SYMMETRIC = 3,
    CU_ANIM_BACK = 0xff,
} cu_anim_item_t;

static void cu_scene_anim_list_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                        mui_list_item_t *p_item) {
    app_cu_t *app = p_list_view->user_data;
    uint32_t item = (uint32_t)p_item->user_data;

    if (item == CU_ANIM_BACK) {
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        return;
    }
    cu_ops_anim_set((uint8_t)item);
}

void cu_scene_anim_list_on_enter(void *user_data) {
    app_cu_t *app = user_data;
    uint8_t current = cu_ops_anim_current();

    mui_list_view_add_item_ext(app->p_list_view, ICON_VIEW, _T(APP_CU_ANIM_FULL),
                               current == CU_ANIM_FULL ? _T(ON_F) : NULL, (void *)CU_ANIM_FULL);
    mui_list_view_add_item_ext(app->p_list_view, ICON_VIEW, _T(APP_CU_ANIM_MINIMAL),
                               current == CU_ANIM_MINIMAL ? _T(ON_F) : NULL, (void *)CU_ANIM_MINIMAL);
    mui_list_view_add_item_ext(app->p_list_view, ICON_VIEW, _T(APP_CU_ANIM_NONE),
                               current == CU_ANIM_NONE ? _T(ON_F) : NULL, (void *)CU_ANIM_NONE);
    mui_list_view_add_item_ext(app->p_list_view, ICON_VIEW, _T(APP_CU_ANIM_SYMMETRIC),
                               current == CU_ANIM_SYMMETRIC ? _T(ON_F) : NULL, (void *)CU_ANIM_SYMMETRIC);
    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), (void *)CU_ANIM_BACK);

    mui_list_view_set_selected_cb(app->p_list_view, cu_scene_anim_list_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_LIST);
}

void cu_scene_anim_list_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
    mui_list_view_clear_items(app->p_list_view);
}
