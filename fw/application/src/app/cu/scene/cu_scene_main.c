#include "app_cu.h"
#include "cu_ops.h"
#include "cu_scene.h"

#include "cu_client.h"
#include "mini_app_launcher.h"
#include "mui_icons.h"
#include "i18n/language.h"

typedef enum {
    CU_MENU_CONNECT,
    CU_MENU_READ,
    CU_MENU_PUSH_BIN,
    CU_MENU_ANIM,
    CU_MENU_SLEEP,
    CU_MENU_BACK,
} cu_menu_item_t;

static void cu_scene_main_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view, mui_list_item_t *p_item) {
    app_cu_t *app = p_list_view->user_data;
    cu_menu_item_t item = (cu_menu_item_t)(uint32_t)p_item->user_data;

    switch (item) {
    case CU_MENU_CONNECT:
        if (cu_client_is_ready()) {
            cu_ops_disconnect();
        } else {
            cu_ops_connect();
        }
        break;
    case CU_MENU_READ:
        if (!cu_client_is_ready()) {
            mui_toast_view_show(app->p_toast_view, _T(APP_CU_NOT_READY));
            break;
        }
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CU_SCENE_READ_TYPE);
        break;
    case CU_MENU_PUSH_BIN:
        if (!cu_client_is_ready()) {
            mui_toast_view_show(app->p_toast_view, _T(APP_CU_NOT_READY));
            break;
        }
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CU_SCENE_FILE_BROWSER);
        break;
    case CU_MENU_ANIM:
        if (!cu_client_is_ready()) {
            mui_toast_view_show(app->p_toast_view, _T(APP_CU_NOT_READY));
            break;
        }
        cu_ops_anim_get();
        break;
    case CU_MENU_SLEEP:
        if (!cu_client_is_ready()) {
            mui_toast_view_show(app->p_toast_view, _T(APP_CU_NOT_READY));
            break;
        }
        cu_ops_sleep_get();
        break;
    case CU_MENU_BACK:
        mini_app_launcher_exit(mini_app_launcher());
        break;
    }
}

void cu_scene_main_on_enter(void *user_data) {
    app_cu_t *app = user_data;
    bool ready = cu_client_is_ready();

    mui_list_view_add_item_ext(app->p_list_view, ICON_VIEW, ready ? _T(APP_CU_DISCONNECT) : _T(APP_CU_CONNECT),
                               ready ? _T(APP_CU_CONNECTED) : _T(APP_CU_DISCONNECTED), (void *)CU_MENU_CONNECT);

    mui_list_view_add_item(app->p_list_view, ICON_DATA, _T(APP_CU_READ_CARD), (void *)CU_MENU_READ);
    mui_list_view_add_item(app->p_list_view, ICON_FILE, _T(APP_CU_PUSH_BIN), (void *)CU_MENU_PUSH_BIN);
    mui_list_view_add_item(app->p_list_view, ICON_SETTINGS, _T(APP_CU_ANIM), (void *)CU_MENU_ANIM);
    mui_list_view_add_item(app->p_list_view, ICON_SLOT, _T(APP_CU_SLEEP), (void *)CU_MENU_SLEEP);

    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), (void *)CU_MENU_BACK);

    mui_list_view_set_selected_cb(app->p_list_view, cu_scene_main_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CU_VIEW_ID_LIST);
}

void cu_scene_main_on_exit(void *user_data) {
    app_cu_t *app = user_data;
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
    mui_list_view_clear_items(app->p_list_view);
}
