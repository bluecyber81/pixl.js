#include "app_settings.h"
#include "mini_app_launcher.h"
#include "ble_main.h"
#include "nrf_log.h"
#include "nrf_pwr_mgmt.h"
#include "settings.h"
#include "settings_scene.h"
#include "utils2.h"
#include "version2.h"

#include "mui_u8g2.h"
#include "i18n/language.h"

#ifdef LCD_SCREEN

static void settings_scene_lcd_backlight_event_cb(mui_progress_bar_event_t event, mui_progress_bar_t *p_progress_bar) {
    app_settings_t *app = p_progress_bar->user_data;
    settings_data_t *p_settings = settings_get_data();
    int32_t value = mui_progress_bar_get_current_value(p_progress_bar);
    if (value < 0) value = 0;
    if (value > 100) value = 100;
    mui_progress_bar_set_current_value(p_progress_bar, value);
    if (event != MUI_PROGRESS_BAR_EVENT_DECREMENT && event != MUI_PROGRESS_BAR_EVENT_INCREMENT &&
        event != MUI_PROGRESS_BAR_EVENT_CONFIRMED) return;
    ret_code_t result = mui_u8g2_set_backlight_level(value);
    if (result != NRF_SUCCESS) {
        int8_t actual = mui_u8g2_get_backlight_level();
        mui_progress_bar_set_current_value(p_progress_bar, actual >= 0 ? actual : p_settings->lcd_backlight);
        NRF_LOG_WARNING("Backlight change failed: %u", result);
        mui_toast_view_show(app->p_toast_view, _T(ERR));
        return;
    }
    if (event == MUI_PROGRESS_BAR_EVENT_CONFIRMED) {
        SETTINGS_SET(lcd_backlight, value);
        APP_SETTINGS_CHANGED(app, lcd_backlight);
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
    }
}

void settings_scene_lcd_backlight_on_enter(void *user_data) {
    mui_u8g2_settings_slider(true);
    app_settings_t *app = user_data;
    settings_data_t *p_settings = settings_get_data();
    mui_progress_bar_set_header(app->p_progress_bar, getLangString(_L_APP_SET_LCD_BACKLIGHT_TITLE));
    mui_progress_bar_set_min_value(app->p_progress_bar, 0);
    mui_progress_bar_set_max_value(app->p_progress_bar, 100);
    mui_progress_bar_set_current_value(app->p_progress_bar, p_settings->lcd_backlight);
    mui_progress_bar_set_event_cb(app->p_progress_bar, settings_scene_lcd_backlight_event_cb);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_PROGRESS_BAR);
}

void settings_scene_lcd_backlight_on_exit(void *user_data) {
    mui_u8g2_settings_slider(false);
    app_settings_t *app = user_data;
    mui_progress_bar_reset(app->p_progress_bar);
}

#endif

#if defined(BOARD_LCD) && defined(LCD_SCREEN)
/* Presets only use existing persisted fields. The Settings owner retains
 * save/retry/discard authority. No independent record or automatic switch. */
typedef struct {
    uint8_t brightness, sleep_seconds, dim_tag;
    bool keep_active;
} lcd_operating_profile_t;
static const lcd_operating_profile_t lcd_operating_profiles[] = {
    {30, 180, 0xd5, false}, /* normal: dim 15 s */
    {10, 60,  0xd4, false}, /* economy: dim 5 s */
    {20, 180, 0xd4, true},  /* transfer: existing active-use sleep protection */
};
const char *settings_active_profile_label(void) {
    const settings_data_t *s = settings_get_data();
    bool de = s->language == LANGUAGE_DE_DE;
    for (unsigned i = 0; i < sizeof(lcd_operating_profiles)/sizeof(lcd_operating_profiles[0]); ++i) {
        const lcd_operating_profile_t *p = &lcd_operating_profiles[i];
        if (s->lcd_backlight == p->brightness && s->sleep_timeout_sec == p->sleep_seconds &&
            s->backlight == p->dim_tag && !!s->no_sleep_mode == p->keep_active) {
            if (i == 0) return "Normal";
            if (i == 1) return de ? "Sparen" : "Eco";
            return "Transfer";
        }
    }
    return de ? "Individuell" : "Custom";
}
static bool apply_lcd_operating_profile(app_settings_t *app, unsigned choice) {
    if (choice >= sizeof(lcd_operating_profiles)/sizeof(lcd_operating_profiles[0])) return false;
    if (settings_load_state() == SETTINGS_LOAD_PENDING) return false;
    const lcd_operating_profile_t *p = &lcd_operating_profiles[choice];
    /* Apply the fallible peripheral operation before touching the preferences.
     * On failure the old Settings choices and dirty masks remain intact. */
    if (mui_u8g2_set_backlight_level(p->brightness) != NRF_SUCCESS) return false;
    SETTINGS_SET(lcd_backlight, p->brightness);
    SETTINGS_SET(sleep_timeout_sec, p->sleep_seconds);
    SETTINGS_SET(backlight, p->dim_tag);
    SETTINGS_SET(no_sleep_mode, p->keep_active);
    APP_SETTINGS_CHANGED(app, lcd_backlight);
    APP_SETTINGS_CHANGED(app, sleep_timeout_sec);
    APP_SETTINGS_CHANGED(app, backlight);
    APP_SETTINGS_CHANGED(app, no_sleep_mode);
    ble_set_standby_timeout(p->sleep_seconds);
    return true;
}
static void profile_selected(mui_list_view_event_t event, mui_list_view_t *list, mui_list_item_t *item) {
    if (event != MUI_LIST_VIEW_EVENT_SELECTED) return;
    app_settings_t *app = list->user_data;
    unsigned choice = (unsigned)(uintptr_t)item->user_data;
    if (choice < sizeof(lcd_operating_profiles)/sizeof(lcd_operating_profiles[0]) &&
        !apply_lcd_operating_profile(app, choice)) {
        mui_toast_view_show(app->p_toast_view, _T(ERR));
        return;
    }
    mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
}
void settings_scene_profiles_on_enter(void *user_data) {
    app_settings_t *app = user_data;
    const bool de = settings_get_data()->language == LANGUAGE_DE_DE;
    mui_list_view_add_item(app->p_list_view, 0xe1c9, de ? "Normal 30% 3m" : "Normal 30% 3m", (void *)0);
    mui_list_view_add_item(app->p_list_view, 0xe1c9, de ? "Sparen 10% 1m" : "Eco 10% 1m", (void *)1);
    mui_list_view_add_item(app->p_list_view, 0xe1d0, de ? "Transfer 20% 3m" : "Transfer 20% 3m", (void *)2);
    mui_list_view_add_item(app->p_list_view, 0xe069, _T(BACK), (void *)3);
    /* Opening a submenu never changes a preference. Default to Back. */
    mui_list_view_set_focus(app->p_list_view, 3);
    mui_list_view_set_selected_cb(app->p_list_view, profile_selected);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_MAIN);
}
void settings_scene_profiles_on_exit(void *user_data) {
    app_settings_t *app = user_data;
    mui_list_view_clear_items(app->p_list_view);
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
}
#endif
