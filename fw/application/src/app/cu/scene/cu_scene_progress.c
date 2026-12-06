#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "i18n/language.h"

static void cu_scene_progress_msg_box_cb(mui_msg_box_event_t event, mui_msg_box_t *p_msg_box) {
    app_cu_t *app = p_msg_box->user_data;
    if (event == MUI_MSG_BOX_EVENT_SELECT_CENTER) {
        cu_ops_cancel();
    }
}

void cu_scene_progress_on_enter(void *user_data) {
    app_cu_t *app = user_data;

    mui_msg_box_set_header(app->p_msg_box, getLangString(_L_APP_CU));
    mui_msg_box_set_message(app->p_msg_box, cu_ops_progress_msg());
    mui_msg_box_set_btn_text(app->p_msg_box, NULL, getLangString(_L_CANCEL), NULL);
    mui_msg_box_set_btn_focus(app->p_msg_box, 1);
    mui_msg_box_set_event_cb(app->p_msg_box, cu_scene_progress_msg_box_cb);

    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_MSG_BOX);
}

void cu_scene_progress_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_msg_box_set_event_cb(app->p_msg_box, NULL);
}
