#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "mui_icons.h"
#include "i18n/language.h"

#include <stdio.h>

typedef enum {
    CU_SLOT_BACK = CU_MAX_SLOTS,
} cu_slot_extra_item_t;

static void cu_scene_slot_select_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                          mui_list_item_t *p_item) {
    app_cu_t *app = p_list_view->user_data;
    uint32_t sel = (uint32_t)p_item->user_data;

    if (sel == CU_SLOT_BACK) {
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        return;
    }

    app->slot = (uint8_t)sel;
    switch (app->slot_purpose) {
    case CU_SLOT_PURPOSE_PUSH_AMIIBO:
        cu_ops_push(app->slot, app->p_pending_dump, CU_NTAG_DUMP_SIZE);
        break;
    case CU_SLOT_PURPOSE_PUSH_BIN:
        cu_ops_push_loaded(app->slot);
        break;
    case CU_SLOT_PURPOSE_SAVE_READ:
        cu_ops_push(app->slot, cu_ops_read_data(), cu_ops_read_len());
        break;
    default:
        break;
    }
}

void cu_scene_slot_select_on_enter(void *user_data) {
    app_cu_t *app = user_data;
    char buff[24];

    for (uint8_t i = 0; i < CU_MAX_SLOTS; i++) {
        snprintf(buff, sizeof(buff), "%s %d", _T(APP_CU_SLOT), i);
        mui_list_view_add_item(app->p_list_view, ICON_SLOT, buff, (void *)(uint32_t)i);
    }
    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), (void *)CU_SLOT_BACK);

    mui_list_view_set_selected_cb(app->p_list_view, cu_scene_slot_select_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_LIST);
}

void cu_scene_slot_select_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
    mui_list_view_clear_items(app->p_list_view);
}
