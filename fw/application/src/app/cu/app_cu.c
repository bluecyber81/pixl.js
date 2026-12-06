#include "app_cu.h"
#include "mini_app_registry.h"

#include "mui_include.h"

#include "cu_ops.h"
#include "cu_scene.h"
#include "i18n/language.h"

#include <string.h>

static void app_cu_on_run(mini_app_inst_t *p_app_inst);
static void app_cu_on_kill(mini_app_inst_t *p_app_inst);
static void app_cu_on_event(mini_app_inst_t *p_app_inst, mini_app_event_t *p_event);

void app_cu_on_run(mini_app_inst_t *p_app_inst) {
    app_cu_t *p_app_handle = mui_mem_malloc(sizeof(app_cu_t));
    memset(p_app_handle, 0, sizeof(app_cu_t));
    p_app_inst->p_handle = p_app_handle;

    p_app_handle->p_view_dispatcher = mui_view_dispatcher_create();
    p_app_handle->p_scene_dispatcher = mui_scene_dispatcher_create();
    p_app_handle->p_list_view = mui_list_view_create();
    p_app_handle->p_msg_box = mui_msg_box_create();
    p_app_handle->p_toast_view = mui_toast_view_create();

    mui_list_view_set_user_data(p_app_handle->p_list_view, p_app_handle);
    mui_msg_box_set_user_data(p_app_handle->p_msg_box, p_app_handle);
    mui_toast_view_set_user_data(p_app_handle->p_toast_view, p_app_handle);

    mui_view_dispatcher_add_view(p_app_handle->p_view_dispatcher, CU_VIEW_ID_LIST,
                                 mui_list_view_get_view(p_app_handle->p_list_view));
    mui_view_dispatcher_add_view(p_app_handle->p_view_dispatcher, CU_VIEW_ID_MSG_BOX,
                                 mui_msg_box_get_view(p_app_handle->p_msg_box));
    mui_view_dispatcher_attach(p_app_handle->p_view_dispatcher, MUI_LAYER_FULLSCREEN);

    p_app_handle->p_view_dispatcher_toast = mui_view_dispatcher_create();
    mui_view_dispatcher_add_view(p_app_handle->p_view_dispatcher_toast, CU_VIEW_ID_TOAST,
                                 mui_toast_view_get_view(p_app_handle->p_toast_view));
    mui_view_dispatcher_attach(p_app_handle->p_view_dispatcher_toast, MUI_LAYER_TOAST);
    mui_view_dispatcher_switch_to_view(p_app_handle->p_view_dispatcher_toast, CU_VIEW_ID_TOAST);

    mui_scene_dispatcher_set_user_data(p_app_handle->p_scene_dispatcher, p_app_handle);
    mui_scene_dispatcher_set_scene_defines(p_app_handle->p_scene_dispatcher, cu_scene_defines, CU_SCENE_MAX);
    mui_mui_scene_dispatcher_set_default_scene_id(p_app_handle->p_scene_dispatcher, CU_SCENE_MAIN);

    cu_ops_init(p_app_handle);

    if (p_app_inst->p_retain_data != NULL) {
        /* Launched from the amiidb detail menu with an amiibo dump to push. */
        p_app_handle->p_pending_dump = p_app_inst->p_retain_data;
        p_app_handle->slot_purpose = CU_SLOT_PURPOSE_PUSH_AMIIBO;
        mui_scene_dispatcher_next_scene(p_app_handle->p_scene_dispatcher, CU_SCENE_SLOT_SELECT);
    } else {
        mui_scene_dispatcher_next_scene(p_app_handle->p_scene_dispatcher, CU_SCENE_MAIN);
    }
}

void app_cu_on_kill(mini_app_inst_t *p_app_inst) {
    app_cu_t *p_app_handle = p_app_inst->p_handle;

    cu_ops_deinit();

    mui_scene_dispatcher_exit(p_app_handle->p_scene_dispatcher);
    mui_scene_dispatcher_free(p_app_handle->p_scene_dispatcher);

    mui_view_dispatcher_detach(p_app_handle->p_view_dispatcher, MUI_LAYER_FULLSCREEN);
    mui_view_dispatcher_free(p_app_handle->p_view_dispatcher);
    mui_list_view_free(p_app_handle->p_list_view);
    mui_msg_box_free(p_app_handle->p_msg_box);

    mui_view_dispatcher_detach(p_app_handle->p_view_dispatcher_toast, MUI_LAYER_TOAST);
    mui_view_dispatcher_free(p_app_handle->p_view_dispatcher_toast);
    mui_toast_view_free(p_app_handle->p_toast_view);

    mui_mem_free(p_app_handle);

    p_app_inst->p_handle = NULL;
}

void app_cu_on_event(mini_app_inst_t *p_app_inst, mini_app_event_t *p_event) {}

mini_app_t app_cu_info = {.id = MINI_APP_ID_CU,
                          .name = "ChameleonUltra",
                          .name_i18n_key = _L_APP_CU,
                          .icon = 0xe1db,
                          .deamon = false,
                          .sys = false,
                          .hibernate_enabled = false,
                          .icon_32x32 = &app_card_emulator_32x32,
                          .run_cb = app_cu_on_run,
                          .kill_cb = app_cu_on_kill,
                          .on_event_cb = app_cu_on_event};
