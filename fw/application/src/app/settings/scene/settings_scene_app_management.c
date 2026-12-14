#include "app_settings.h"
#include "i18n/language.h"
#include "mini_app_launcher.h"
#include "mini_app_registry.h"
#include "mui_icons.h"
#include "settings.h"
#include "settings_scene.h"
#include "settings_scene_app_management.h"
#include "utils2.h"

static void settings_scene_app_management_reload(void *user_data);


static void settings_scene_app_management_list_view_on_selected(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                                      mui_list_item_t *p_item) {
    app_settings_t *app = p_list_view->user_data;

#ifdef BOARD_LCD
    if (app->quick_menu_config && event != MUI_LIST_VIEW_EVENT_SELECTED) return;
#endif
    // Check if the item is the back button (icon ICON_BACK)
    if (p_item->icon == ICON_BACK) {
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
    } else {
        uint32_t app_id = (uint32_t)(uintptr_t)p_item->user_data;
#ifdef BOARD_LCD
        if (app->quick_menu_config) {
            if (!settings_toggle_quick_app(app_id))
                mui_toast_view_show(app->p_toast_view, _T(APP_SET_QUICK_LIMIT));
            else app->changed_fields |= SETTINGS_FIELD_MASK(quick_app_bits) | (SETTINGS_FIELD_MASK(quick_app_bits) << 1);
        } else
#endif
        // Settings app cannot be disabled
        if (app_id != MINI_APP_ID_SETTINGS) {
            settings_toggle_app(app_id);
            if (app_id < 16) app->changed_apps |= (uint16_t)(1u << app_id);
        }
        settings_scene_app_management_reload(app);
    }
}

static void settings_scene_app_management_reload(void *user_data) {
    app_settings_t *app = user_data;
    settings_data_t *p_settings = settings_get_data();

    uint16_t scroll_offset = mui_list_view_get_scroll_offset(app->p_list_view);
    uint16_t foucs_index = mui_list_view_get_focus(app->p_list_view);

    mui_list_view_clear_items(app->p_list_view);

    const mini_app_t *p_app;
    uint32_t app_count = mini_app_registry_get_app_num();
    for (uint32_t i = 0; i < app_count; i++) {
        p_app = mini_app_registry_find_by_index(i);
        uint32_t app_id = p_app->id;
        bool is_enabled = (p_settings->app_enable_bits & (1 << app_id)) != 0;
#ifdef BOARD_LCD
        if (app->quick_menu_config) {
            /* Pins are independent of normal carousel visibility. */
            if (app_id >= 16 || !(SETTINGS_QUICK_ALLOWED_MASK & (1u << app_id))) continue;
            is_enabled = (p_settings->quick_app_bits & (1u << app_id)) != 0;
        } else
#endif
        // Settings app cannot be disabled
        if (p_app->id == MINI_APP_ID_SETTINGS) continue;
        if (!p_app->sys) {
            mui_list_view_add_item_ext(app->p_list_view, 0xe1d0, getLangString(p_app->name_i18n_key),is_enabled ? _T(ON_F) : _T(OFF_F), (void *)(uintptr_t)app_id);
        }
    }

    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(BACK), (void *)0);
    mui_list_view_set_focus(app->p_list_view, foucs_index);
    mui_list_view_set_scroll_offset(app->p_list_view, scroll_offset);
}

void settings_scene_app_management_on_enter(void *user_data) {
    app_settings_t *app = user_data;
#ifdef BOARD_LCD
    app->quick_menu_config = false;
#endif
    settings_scene_app_management_reload(user_data);
    mui_list_view_set_selected_cb(app->p_list_view, settings_scene_app_management_list_view_on_selected);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_MAIN);
}

void settings_scene_app_management_on_exit(void *user_data) {
    app_settings_t *app = user_data;
    settings_storage_snapshot_invalidate(&app->storage_snapshot);
    if (settings_save() != NRF_SUCCESS)
        mui_toast_view_show(app->p_toast_view, _T(DE3_STORAGE_IO_ERROR));
    mui_list_view_clear_items(app->p_list_view);
}

#if defined(BOARD_LCD) && defined(LCD_SCREEN)
void settings_scene_quick_menu_on_enter(void *user_data) {
    app_settings_t *app = user_data;
    app->quick_menu_config = true;
    settings_scene_app_management_reload(app);
    mui_list_view_set_selected_cb(app->p_list_view, settings_scene_app_management_list_view_on_selected);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_MAIN);
}
void settings_scene_quick_menu_on_exit(void *user_data) {
    settings_scene_app_management_on_exit(user_data);
    ((app_settings_t *)user_data)->quick_menu_config = false;
}
#endif
