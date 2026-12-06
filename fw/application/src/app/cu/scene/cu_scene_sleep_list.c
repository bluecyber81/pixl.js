#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "mui_icons.h"
#include "i18n/language.h"

#include <stdio.h>

#define CU_SLEEP_PRESET_NUM 4
/* CU firmware accepts 5..60 seconds (u8); no "never" value is supported. */
static const uint16_t cu_sleep_presets[CU_SLEEP_PRESET_NUM] = {5, 30, 45, 60};

#define CU_SLEEP_BACK CU_SLEEP_PRESET_NUM

static void cu_scene_sleep_list_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                         mui_list_item_t *p_item) {
    app_cu_t *app = p_list_view->user_data;
    uint32_t item = (uint32_t)p_item->user_data;

    if (item == CU_SLEEP_BACK) {
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        return;
    }
    cu_ops_sleep_set(cu_sleep_presets[item]);
}

void cu_scene_sleep_list_on_enter(void *user_data) {
    app_cu_t *app = user_data;
    uint16_t current = cu_ops_sleep_current();
    char buff[24];

    for (uint32_t i = 0; i < CU_SLEEP_PRESET_NUM; i++) {
        snprintf(buff, sizeof(buff), "%d s", cu_sleep_presets[i]);
        mui_list_view_add_item_ext(app->p_list_view, ICON_SLOT, buff,
                                   current == cu_sleep_presets[i] ? _T(ON_F) : NULL, (void *)i);
    }
    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), (void *)CU_SLEEP_BACK);

    mui_list_view_set_selected_cb(app->p_list_view, cu_scene_sleep_list_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_LIST);
}

void cu_scene_sleep_list_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
    mui_list_view_clear_items(app->p_list_view);
}
