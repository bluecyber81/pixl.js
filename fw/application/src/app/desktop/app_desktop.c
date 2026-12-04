#include "app_desktop.h"
#include "mini_app_registry.h"

#include "mui_include.h"

#include "app_list_view.h"
#include "i18n/language.h"
#include "mini_app_launcher.h"
#include "mui_nav_diag.h"

#include "settings.h"
#ifdef BOARD_LCD
#include "mui_list_view.h"
#include "mui_icons.h"
#endif

typedef enum { DESKTOP_VIEW_ID_MAIN, DESKTOP_VIEW_ID_QUICK } desktop_view_id_t;

static void app_desktop_on_run(mini_app_inst_t *p_app_inst);
static void app_desktop_on_kill(mini_app_inst_t *p_app_inst);
static void app_desktop_on_event(mini_app_inst_t *p_app_inst, mini_app_event_t *p_event);

typedef struct {
    app_list_view_t *p_app_list_view;
    mui_view_dispatcher_t *p_view_dispatcher;
#ifdef BOARD_LCD
    mui_list_view_t *p_quick_list;
#endif
} app_desktop_t;

static void app_desktop_launch(const mini_app_t *app) {
    if (!app) return;
    mini_app_launcher_t *launcher = mini_app_launcher();
    bool first = mui_menu_diag_select(app->id);
    mini_app_launcher_run(launcher, app->id);
    if (first) mui_menu_diag_return(launcher->p_main_app_inst && launcher->p_main_app_inst->p_app == app);
}

#ifdef BOARD_LCD
static void app_desktop_quick_selected(mui_list_view_event_t event, mui_list_view_t *view, mui_list_item_t *item) {
    if (event != MUI_LIST_VIEW_EVENT_SELECTED) return;
    app_desktop_t *desktop = view->user_data;
    if (!item->user_data) {
        mui_input_context_changed();
        mui_view_dispatcher_switch_to_view(desktop->p_view_dispatcher, DESKTOP_VIEW_ID_MAIN);
    } else app_desktop_launch(item->user_data);
}

static void app_desktop_quick_open(app_desktop_t *desktop) {
    if (!desktop->p_quick_list) {
        mui_list_view_t *list = mui_list_view_create();
        if (!list) goto no_memory;
        unsigned added = 0;
        const settings_data_t *config = settings_get_data();
        for (unsigned i = 0; i < mini_app_registry_get_app_num() && added < 3; ++i) {
            const mini_app_t *app = mini_app_registry_find_by_index(i);
            if (app->id >= 16 || app->sys ||
                !(config->quick_app_bits & SETTINGS_QUICK_ALLOWED_MASK & (1u << app->id))) continue;
            if (!mui_list_view_try_add_item_ext(list, app->icon, getLangString(app->name_i18n_key), NULL, (void *)app))
                goto failed_list;
            ++added;
        }
        /* Build the complete bounded list before switching views, including
         * its escape route. A failed allocation leaves the main menu intact. */
        if (!mui_list_view_try_add_item_ext(list, ICON_BACK, _T(BACK), NULL, NULL)) goto failed_list;
        list->user_data = desktop;
        mui_list_view_set_selected_cb(list, app_desktop_quick_selected);
        mui_view_dispatcher_add_view(desktop->p_view_dispatcher, DESKTOP_VIEW_ID_QUICK, mui_list_view_get_view(list));
        desktop->p_quick_list = list;
        goto ready;
failed_list:
        mui_list_view_free(list);
no_memory:
        mui_show_memory_error(mui());
        return;
    }
ready:
    /* The long LEFT that opened this view must not keep scrolling the new list.
     * Subsequent events from that physical press retain their old context. */
    mui_input_context_changed();
    mui_view_dispatcher_switch_to_view(desktop->p_view_dispatcher, DESKTOP_VIEW_ID_QUICK);
}
#endif

static void app_desktop_list_view_on_selected(app_list_view_event_t event, app_list_view_t *p_view) {
#ifdef BOARD_LCD
    if (event == APP_LIST_QUICK_MENU) {
        app_desktop_quick_open(p_view->user_data);
        return;
    }
#endif
    app_desktop_launch(app_list_view_get(p_view, app_list_view_get_focus(p_view)));
}

static void app_desktop_populate_list(app_list_view_t *view, uint32_t enabled_apps, uint32_t last_app_id) {
    for (uint32_t i = 0; i < mini_app_registry_get_app_num(); i++) {
        const mini_app_t *app = mini_app_registry_find_by_index(i);
        if (app->sys) continue;
        if ((enabled_apps & (1u << app->id)) || app->id == MINI_APP_ID_SETTINGS)
            app_list_view_add_app(view, app, app->id == last_app_id);
    }
}

void app_desktop_on_run(mini_app_inst_t *p_app_inst) {

    app_desktop_t *p_app_handle = mui_mem_malloc(sizeof(app_desktop_t));
    if (!p_app_handle) { p_app_inst->p_handle = NULL; return; }
    memset(p_app_handle, 0, sizeof(app_desktop_t));
    /* Construct every owned UI object before any app activation. */
    p_app_handle->p_view_dispatcher = mui_view_dispatcher_create();
    if (!p_app_handle->p_view_dispatcher) goto startup_failed;
    p_app_handle->p_app_list_view = app_list_view_create();
    if (!p_app_handle->p_app_list_view) goto startup_failed;
    p_app_inst->p_handle = p_app_handle;



    app_desktop_populate_list(p_app_handle->p_app_list_view, settings_get_data()->app_enable_bits,
                              mini_app_launcher()->last_menu_app_id);

    app_list_view_set_user_data(p_app_handle->p_app_list_view, p_app_handle);
    app_list_view_set_event_cb(p_app_handle->p_app_list_view, app_desktop_list_view_on_selected);

    mui_view_dispatcher_add_view(p_app_handle->p_view_dispatcher, DESKTOP_VIEW_ID_MAIN,
                                 app_list_view_get_view(p_app_handle->p_app_list_view));
    mui_view_dispatcher_attach(p_app_handle->p_view_dispatcher, MUI_LAYER_WINDOW);
    mui_view_dispatcher_switch_to_view(p_app_handle->p_view_dispatcher, DESKTOP_VIEW_ID_MAIN);
    mui_menu_diag_enter();

    return;

startup_failed:
    app_list_view_free(p_app_handle->p_app_list_view);
    mui_view_dispatcher_free(p_app_handle->p_view_dispatcher);
    mui_mem_free(p_app_handle);
    p_app_inst->p_handle = NULL;
}

void app_desktop_on_kill(mini_app_inst_t *p_app_inst) {
    app_desktop_t *p_app_handle = p_app_inst->p_handle;
    if (!p_app_handle) return;
    mui_menu_diag_leave();

    mui_view_dispatcher_switch_to_view(p_app_handle->p_view_dispatcher, VIEW_NONE);
    mui_view_dispatcher_detach(p_app_handle->p_view_dispatcher, MUI_LAYER_WINDOW);
    mui_view_dispatcher_free(p_app_handle->p_view_dispatcher);
#ifdef BOARD_LCD
    mui_list_view_free(p_app_handle->p_quick_list);
#endif
    app_list_view_free(p_app_handle->p_app_list_view);

    mui_mem_free(p_app_handle);

    p_app_inst->p_handle = NULL;
}

void app_desktop_on_event(mini_app_inst_t *p_app_inst, mini_app_event_t *p_event) {}

const mini_app_t app_desktop_info = {.id = MINI_APP_ID_DESKTOP,
                               .name = "desktop",
                               .icon = 0xe1f0,
                               .deamon = false,
                               .sys = true,
                               .hibernate_enabled = false,
                               .run_cb = app_desktop_on_run,
                               .kill_cb = app_desktop_on_kill,
                               .on_event_cb = app_desktop_on_event};
