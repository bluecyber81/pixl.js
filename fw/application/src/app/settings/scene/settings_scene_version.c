#include "app_settings.h"
#include "i18n/language.h"
#include "mini_app_launcher.h"
#include "settings_scene.h"
#include "settings_device_info.h"
#include "utils2.h"
#include "version2.h"
#include "runtime_diag.h"
#include "ble_main.h"
#include "ble_remote.h"
#include "bat.h"
#include "nrf_error.h"

#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
#include "nrf.h"
#include "vfs.h"
#include "mui_mem.h"
#include "hal_spi_flash.h"
#include "fault_note.h"

enum { TEST_RAM = 4, TEST_FAULT, TEST_FLASH }; /* 3 reserved for battery calibration. */

static const char *device_test_remote_status(bool de) {
    uint8_t phase = ble_remote_init_phase();
    uint32_t result = ble_remote_init_result();
    if (result && phase >= BLE_REMOTE_INIT_ADDRESS && phase <= BLE_REMOTE_INIT_START) {
        static const char *const steps[] = {"GAP", "Name", "MTU", "ADV", "Start"};
        static char text[16];
        snprintf(text, sizeof(text), "%s/%08lX", steps[phase - BLE_REMOTE_INIT_ADDRESS], (unsigned long)result);
        return text;
    }
    if (!ble_remote_enabled()) return de ? "Remote: aus" : "Remote: off";
    if (!ble_remote_mode_active() || ble_mode_transition_pending())
        return de ? "Remote: wartet" : "Remote: waiting";
    switch (ble_status_state_get()) {
    case BLE_LINK_ADVERTISING: return "BLE: Pixl.Remote";
    case BLE_LINK_CONNECTED: return de ? "Remote: verbunden" : "Remote: connected";
    case BLE_LINK_HOST_CONNECTED: return de ? "Remote: nur Link" : "Remote: link only";
    case BLE_LINK_DISCONNECTING: return de ? "Remote: trennt" : "Remote: closing";
    default: return de ? "Remote: inaktiv" : "Remote: idle";
    }
}

void settings_device_test_restore(app_settings_t *app) {
    if (!app) return;
    if (app->device_test_page == TEST_FLASH) mui_lcd_temperature_page(false);
    else if (app->device_test_page == 2) app->backlight_error = mui_u8g2_backlight_restore();
    else return;
    app->device_test_page = 0;
}

static void device_test_exit(mui_view_t *view) {
    settings_device_test_restore(view->user_data);
}

static void device_test_footer(mui_canvas_t *canvas, bool de) {
    mui_canvas_set_font(canvas, MUI_FONT_SMALL);
    mui_canvas_draw_utf8(canvas, 4, 61, de ? "Mitte:weiter; lang:Ende" : "Center:next; hold:back");
    mui_canvas_draw_rframe(canvas, 0, 0, 128, 64, 0);
}

static void device_test_light_draw(app_settings_t *app, mui_canvas_t *canvas, bool de) {
    char text[32];
    mui_canvas_set_font(canvas, MUI_FONT_NORMAL);
    mui_canvas_draw_utf8(canvas, 4, 11, de ? "Lichttest" : "Backlight test");
    int8_t actual = mui_u8g2_get_backlight_level();
    if (actual < 0) snprintf(text, sizeof(text), "PWM: --");
    else snprintf(text, sizeof(text), "%s %u%% / %s %u%%", de ? "Soll" : "Set",
                  (unsigned)app->backlight_target, de ? "Ist" : "PWM", (unsigned)actual);
    mui_canvas_draw_utf8(canvas, 4, 23, text);
    /* Same physical pixels for both PWM levels; LCD contrast stays unchanged. */
    for (uint8_t y = 28; y < 42; ++y)
        for (uint8_t x = 8 + (y & 1); x < 32; x += 2) mui_canvas_draw_dot(canvas, x, y);
    mui_canvas_draw_box(canvas, 40, 28, 24, 14);
    for (uint8_t x = 72; x < 96; x += 2) mui_canvas_draw_box(canvas, x, 28, 1, 14);
    mui_canvas_draw_rframe(canvas, 104, 28, 16, 14, 0);
    if (app->backlight_error) {
        snprintf(text, sizeof(text), "PWM %08lX", (unsigned long)app->backlight_error);
        mui_canvas_draw_utf8(canvas, 4, 53, text);
    } else mui_canvas_draw_utf8(canvas, 4, 53, de ? "L: Dunkel  R: Hell" : "L: Dim  R: Bright");
    device_test_footer(canvas, de);
}

static void device_more_draw(app_settings_t *app, mui_canvas_t *canvas, bool de) {
    char text[32];
    mui_canvas_set_font(canvas, MUI_FONT_NORMAL);
    if (app->device_test_page == TEST_RAM) {
        mui_mem_monitor_t mem;
        mui_mem_monitor(&mem);
        uint32_t stack = runtime_diag_stack_free();
        uint8_t wait = runtime_diag_wait_percent();
        snprintf(text, sizeof(text), de ? "Heap frei %lu B" : "Heap free %lu B", (unsigned long)mem.free_size);
        mui_canvas_draw_utf8(canvas, 4, 11, text);
        snprintf(text, sizeof(text), "Max. Block %lu B", (unsigned long)mem.free_biggest_size);
        mui_canvas_draw_utf8(canvas, 4, 23, text);
        if (stack == UINT32_MAX) snprintf(text, sizeof(text), "Stack min --");
        else snprintf(text, sizeof(text), "Stack min %lu B", (unsigned long)stack);
        mui_canvas_draw_utf8(canvas, 4, 35, text);
        if (wait == UINT8_MAX) snprintf(text, sizeof(text), de ? "Warten --  R:10s" : "Wait --  R:10s");
        else snprintf(text, sizeof(text), de ? "Warten %u%%  R:10s" : "Wait %u%%  R:10s", (unsigned)wait);
    } else if (app->device_test_page == TEST_FAULT) {
        const fault_note_t *note = fault_note_previous();
        const char *kind = note->kind == FAULT_NOTE_SDK ? "SDK" :
                           note->kind == FAULT_NOTE_HARD ? "HardFault" :
                           note->kind == FAULT_NOTE_EXIT ? "Exit" : "--";
        if (note->kind == FAULT_NOTE_SDK)
            snprintf(text, sizeof(text), "SDK ID %08lX", (unsigned long)note->sdk_id);
        else snprintf(text, sizeof(text), de ? "Fehler %s" : "Fault %s", kind);
        mui_canvas_draw_utf8(canvas, 4, 11, text);
        if (note->kind == FAULT_NOTE_SDK)
            snprintf(text, sizeof(text), "PC %05lX", (unsigned long)note->pc);
        else snprintf(text, sizeof(text), "Reset %08lX", (unsigned long)runtime_diag_reset_flags());
        mui_canvas_draw_utf8(canvas, 4, 23, text);
        snprintf(text, sizeof(text), "CFSR %08lX", (unsigned long)note->cfsr);
        mui_canvas_draw_utf8(canvas, 4, 35, text);
        snprintf(text, sizeof(text), "HFSR %08lX", (unsigned long)note->hfsr);
    } else {
        uint8_t id[3];
        int16_t c;
        uint8_t step;
        bool active = mui_lcd_temperature_status(&c, &step);
        if (hal_spi_flash_cached_jedec(id) & 1u)
            snprintf(text, sizeof(text), "JEDEC %02X %02X %02X", (unsigned)id[0], (unsigned)id[1], (unsigned)id[2]);
        else snprintf(text, sizeof(text), "JEDEC --");
        mui_canvas_draw_utf8(canvas, 4, 11, text);
        if (app->sfdp_bytes) snprintf(text, sizeof(text), "SFDP %lu KiB", (unsigned long)(app->sfdp_bytes / 1024));
        else snprintf(text, sizeof(text), "SFDP --");
        mui_canvas_draw_utf8(canvas, 4, 23, text);
        if (c == INT16_MIN) snprintf(text, sizeof(text), "Chip -- LCD %u/63", (unsigned)step);
        else snprintf(text, sizeof(text), "Chip %d C LCD %u/63", (int)c, (unsigned)step);
        mui_canvas_draw_utf8(canvas, 4, 35, text);
        snprintf(text, sizeof(text), de ? "Auto %s L:aus R:an" : "Auto %s L:off R:on",
                 active ? (de ? "an" : "on") : (de ? "aus" : "off"));
    }
    mui_canvas_draw_utf8(canvas, 4, 47, text);
    device_test_footer(canvas, de);
}

static void device_test_draw(mui_view_t *view, mui_canvas_t *canvas) {
    app_settings_t *app = view->user_data;
    bool de = getLanguage() == LANGUAGE_DE_DE;
    char text[28];

    if (app->device_test_page == 2) {
        device_test_light_draw(app, canvas, de);
        return;
    }
    if (app->device_test_page >= TEST_RAM) {
        device_more_draw(app, canvas, de);
        return;
    }
    mui_canvas_set_font(canvas, MUI_FONT_NORMAL);
    if (app->device_test_page == 1) {
        mui_canvas_draw_utf8(canvas, 4, 11, de ? "Fernbedienung" : "Remote control");
        mui_canvas_draw_utf8(canvas, 4, 23, device_test_remote_status(de));
        mui_canvas_set_font(canvas, MUI_FONT_SMALL);
        mui_canvas_draw_utf8(canvas, 4, 34, de ? "Einstellungen > Remote" : "Settings > Remote");
        /* Read the running peripheral, not just the configured timeout.
         * DOG is a retained flag, not proof of the most recent cause. */
        const char *dog = (runtime_diag_reset_flags() & POWER_RESETREAS_DOG_Msk) ? " + DOG" : "";
        if (NRF_WDT->RUNSTATUS & WDT_RUNSTATUS_RUNSTATUS_Msk) {
            uint32_t crv = NRF_WDT->CRV;
            if ((crv & 32767u) == 32767u)
                snprintf(text, sizeof(text), "WDT: %lu s%s", (unsigned long)(crv / 32768u + 1u), dog);
            else snprintf(text, sizeof(text), "WDT: %s%s", de ? "aktiv" : "active", dog);
        } else snprintf(text, sizeof(text), "WDT: %s%s", de ? "aus" : "off", dog);
        mui_canvas_set_font(canvas, MUI_FONT_NORMAL);
        mui_canvas_draw_utf8(canvas, 4, 48, text);
        device_test_footer(canvas, de);
        return;
    }
    mui_canvas_draw_rframe(canvas, 0, 0, 128, 64, 0);
    /* Distinct inner-corner marks, clockwise from top left: a horizontal
     * line, a vertical line, a square and a single pixel. */
    mui_canvas_draw_box(canvas, 1, 1, 3, 1);
    mui_canvas_draw_box(canvas, 126, 1, 1, 3);
    mui_canvas_draw_box(canvas, 125, 61, 2, 2);
    mui_canvas_draw_dot(canvas, 1, 62);
    mui_canvas_draw_utf8(canvas, 4, 11, version_get_version(NULL));
    for (uint8_t x = 101; x < 106; x += 2)
        mui_canvas_draw_box(canvas, x, 4, 1, 7);
    for (uint8_t y = 0; y < 8; ++y)
        for (uint8_t x = y & 1; x < 8; x += 2)
            mui_canvas_draw_dot(canvas, 107 + x, 4 + y);
    /* A T on clear and solid backgrounds checks both pixel polarities. */
    mui_canvas_draw_box(canvas, 116, 5, 3, 1);
    mui_canvas_draw_box(canvas, 117, 6, 1, 4);
    mui_canvas_draw_box(canvas, 120, 4, 5, 7);
    uint8_t color = mui_canvas_get_draw_color(canvas);
    mui_canvas_set_draw_color(canvas, 0);
    mui_canvas_draw_box(canvas, 121, 5, 3, 1);
    mui_canvas_draw_box(canvas, 122, 6, 1, 4);
    mui_canvas_set_draw_color(canvas, color);
    snprintf(text, sizeof(text), "ID %.12s", version_get_source_id());
    mui_canvas_draw_utf8(canvas, 4, 23, text);
    int32_t error = runtime_diag_last_vfs_error();
    const char *status = de ? "VFS: kein Fehler" : "VFS: no error";
    if (error) {
        snprintf(text, sizeof(text), "VFS: %ld", (long)error);
        status = text;
    }
    mui_canvas_draw_utf8(canvas, 4, 35, status);

    const char *labels[] = {de ? "Links" : "Left", de ? "Mitte" : "Center", de ? "Rechts" : "Right"};
    for (uint8_t k = INPUT_KEY_LEFT; k <= INPUT_KEY_RIGHT; ++k) {
        uint8_t x = 4 + 41 * k;
        mui_canvas_draw_utf8(canvas, x, 47, labels[k]);
        if (app->tested_keys & (1u << k))
            mui_canvas_draw_box(canvas, x, 49, 32, app->held_keys & (1u << k) ? 3 : 1);
    }
    device_test_footer(canvas, de);
}

static void device_test_input(mui_view_t *view, mui_input_event_t *event) {
    app_settings_t *app = view->user_data;
    if ((unsigned)event->key > INPUT_KEY_RIGHT) return;
    uint8_t bit = 1u << event->key;
    if (event->type == INPUT_TYPE_PRESS) {
        app->tested_keys |= bit;
        app->held_keys |= bit;
        app->released_keys &= ~bit;
    } else if (event->type == INPUT_TYPE_RELEASE) {
        if (app->held_keys & bit) app->released_keys |= bit;
        app->held_keys &= ~bit;
    } else if (event->key == INPUT_KEY_CENTER && event->type == INPUT_TYPE_LONG) {
        app->released_keys = 0;
        mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_MAIN);
    } else if (event->type == INPUT_TYPE_SHORT && (app->released_keys & bit)) {
        app->released_keys &= ~bit;
        if (event->key == INPUT_KEY_CENTER) {
            app->released_keys = 0; /* A new page needs a new complete gesture. */
            if (app->device_test_page == 2) {
                settings_device_test_restore(app);
                app->device_test_page = TEST_RAM;
            } else if (app->device_test_page == TEST_FLASH) {
                settings_device_test_restore(app);
            } else if (++app->device_test_page == TEST_FLASH) {
                app->sfdp_bytes = hal_spi_flash_sfdp_bytes();
                mui_lcd_temperature_page(true);
            } else if (app->device_test_page == 2) {
                app->backlight_target = 5;
                app->backlight_error = mui_u8g2_backlight_preview(5);
            }
        } else if (app->device_test_page == TEST_RAM && event->key == INPUT_KEY_RIGHT) {
            runtime_diag_wait_start();
        } else if (app->device_test_page == TEST_FLASH) {
            mui_lcd_temperature_mode(event->key == INPUT_KEY_RIGHT);
        } else if (app->device_test_page == 2) {
            app->backlight_target = event->key == INPUT_KEY_LEFT ? 5 : 100;
            app->backlight_error = mui_u8g2_backlight_preview(app->backlight_target);
        }
    }
}

/* A cached snapshot, refreshed by normal redraw/input. Its age is the age at
 * that draw, not a live elapsed-time counter. No extra sample or timer is made. */
#define BAT_PAGE_CAL 3u /* Not 2: settings_device_test_restore owns page 2 of the key test. */
/* Right-align the numerical column so that units and digits stay put
 * between refreshes. The longest labels and values are raster-tested. */
static void settings_battery_row(mui_canvas_t *canvas, uint8_t y, const char *label, const char *value) {
    mui_canvas_draw_utf8(canvas, 4, y, label);
    uint16_t width = mui_canvas_get_utf8_width(canvas, value);
    if (width <= 120) mui_canvas_draw_utf8(canvas, 124 - width, y, value);
}

enum { BAT_CAL_IDLE, BAT_CAL_SAVED, BAT_CAL_DEFAULT, BAT_CAL_USB, BAT_CAL_RANGE,
       BAT_CAL_WAIT, BAT_CAL_FILE, BAT_CAL_ERROR };

static int8_t battery_save_state(uint16_t num) {
    int32_t result = bat_calibration_save(num);
    if (result == VFS_ERR_CRPT) return BAT_CAL_FILE;
    if (result != NRF_SUCCESS) return BAT_CAL_ERROR;
    return num ? BAT_CAL_SAVED : BAT_CAL_DEFAULT;
}

static void settings_battery_cal_draw(app_settings_t *app, mui_canvas_t *canvas, const bat_details_t *s, bool de) {
    char text[32];
    mui_canvas_set_font(canvas, MUI_FONT_NORMAL);
    mui_canvas_draw_utf8(canvas, 4, 10, de ? "Akku kalibrieren" : "Calibrate battery");
    if (!s->lipo) {
        mui_canvas_draw_utf8(canvas, 4, 31, de ? "Nur im LiPo-Modus" : "LiPo mode only");
    } else {
        if (s->valid) snprintf(text, sizeof(text), "%s: %u mV", de ? "Anzeige" : "Shown", (unsigned)s->filtered_mv);
        else snprintf(text, sizeof(text), "%s: --", de ? "Anzeige" : "Shown");
        mui_canvas_draw_utf8(canvas, 4, 21, text);
        snprintf(text, sizeof(text), "%s: <%u> mV", de ? "Messwert" : "Meter", (unsigned)app->bat_cal_target_mv);
        mui_canvas_draw_utf8(canvas, 4, 31, text);
        static const char *const state_text[][2] = {
            {NULL, NULL}, {"Gespeichert", "Saved"}, {"Standard", "Default"},
            {"USB abziehen", "Unplug USB"}, {"Wert zu weit ab", "Out of range"},
            {"Messung abwarten", "Wait for reading"},
            {"battery.cal prüfen", "Check battery.cal"}, {"Speicherfehler", "Save failed"}};
        unsigned state = (unsigned)app->bat_cal_state;
        if (state && state <= BAT_CAL_ERROR) {
            mui_canvas_draw_utf8(canvas, 4, 41, state_text[state][!de]);
        } else {
            snprintf(text, sizeof(text), "%s %u%s", de ? "Faktor" : "Factor", (unsigned)bat_calibration_num(),
                     bat_calibration_custom() ? "*" : "");
            mui_canvas_draw_utf8(canvas, 4, 41, text);
        }
    }
    mui_canvas_set_font(canvas, MUI_FONT_SMALL);
    mui_canvas_draw_utf8(canvas, 4, 52, de ? "L:-10 R:+10 M:Sichern" : "L:-10 R:+10 C:save");
    mui_canvas_draw_utf8(canvas, 4, 61, de ? "Lang L:Werk M:Ende" : "Hold L:default C:end");
}

static void settings_battery_cal_input(app_settings_t *app, mui_input_event_t *event) {
    if (event->key == INPUT_KEY_CENTER && event->type == INPUT_TYPE_LONG) {
        app->device_test_page = 0;
        mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_MAIN);
        return;
    }
    if (!settings_get_data()->bat_mode) return;
    if (event->key == INPUT_KEY_LEFT && event->type == INPUT_TYPE_RELEASE) app->bat_cal_hold = false;
    if (event->key == INPUT_KEY_LEFT && event->type == INPUT_TYPE_LONG) {
        app->bat_cal_hold = true; /* Its auto-repeat must not move the target. */
        app->bat_cal_state = battery_save_state(0);
    } else if ((event->key == INPUT_KEY_LEFT || event->key == INPUT_KEY_RIGHT) &&
               (event->type == INPUT_TYPE_SHORT || event->type == INPUT_TYPE_REPEAT)) {
        if (event->key == INPUT_KEY_LEFT && app->bat_cal_hold) return;
        uint16_t target = app->bat_cal_target_mv;
        if (event->key == INPUT_KEY_LEFT && target > 2500u) target -= 10u;
        if (event->key == INPUT_KEY_RIGHT && target < 4500u) target += 10u;
        app->bat_cal_target_mv = target;
        app->bat_cal_state = BAT_CAL_IDLE;
    } else if (event->key == INPUT_KEY_CENTER && event->type == INPUT_TYPE_SHORT) {
        bat_details_t s;
        bat_get_details(&s);
        if (!s.valid || !s.lipo || s.age_ms == UINT16_MAX) {
            app->bat_cal_state = BAT_CAL_WAIT;
            return;
        }
        if (s.charging || bat_charge_active_now()) {
            app->bat_cal_state = BAT_CAL_USB;
            return;
        }
        uint16_t num = bat_lipo_calibrated_num(bat_calibration_num(), s.filtered_mv, app->bat_cal_target_mv);
        if (!num) app->bat_cal_state = BAT_CAL_RANGE;
        else app->bat_cal_state = battery_save_state(num);
    }
}

static void settings_battery_draw(mui_view_t *view, mui_canvas_t *canvas) {
    app_settings_t *app = view->user_data;
    bool adc_page = app->device_test_page == 1;
    bat_details_t sample;
    bat_get_details(&sample);
    bool de = getLanguage() == LANGUAGE_DE_DE;
    char text[32];
    if (app->device_test_page == BAT_PAGE_CAL) {
        settings_battery_cal_draw(app, canvas, &sample, de);
        return;
    }
    mui_canvas_set_font(canvas, MUI_FONT_NORMAL);
    if (!adc_page && sample.valid && sample.lipo) {
        /* Approximate charge from the resting-voltage curve (bat.h). */
        snprintf(text, sizeof(text), "%s %u %%", de ? "Akku ca." : "Battery ~",
                 (unsigned)bat_lipo_percent(sample.filtered_mv));
        mui_canvas_draw_utf8(canvas, 4, 10, text);
    } else {
        mui_canvas_draw_utf8(canvas, 4, 10, adc_page ? (sample.lipo ? "ADC / AIN0" : "ADC / VDD") :
                             (de ? "Akku-Momentbild" : "Battery snapshot"));
    }
    const char *names[] = {adc_page ? "ADC" : (de ? "Filter" : "Filtered"),
                           adc_page ? (de ? "Eingang" : "Input") : (de ? "Roh" : "Raw")};
    const uint16_t values[] = {adc_page ? sample.adc_counts : sample.filtered_mv,
                               adc_page ? sample.input_mv : sample.raw_mv};
    for (unsigned row = 0; row < 2; ++row) {
        if (sample.valid) snprintf(text, sizeof(text), "%u%s", (unsigned)values[row],
                                   adc_page && row == 0 ? " / 4095" : " mV");
        settings_battery_row(canvas, 21 + 10 * row, names[row], sample.valid ? text : "--");
    }
    if (sample.age_ms != UINT16_MAX)
        snprintf(text, sizeof(text), "%u ms", (unsigned)sample.age_ms);
    settings_battery_row(canvas, 41, de ? "Alter" : "Age", sample.age_ms != UINT16_MAX ? text : "--");
    const char *charge = !sample.valid ? "--" : !sample.lipo ? "n/a" :
        sample.charging ? (de ? "an" : "on") : (de ? "aus" : "off");
    snprintf(text, sizeof(text), "%s / %s", sample.lipo ? "LiPo" : "VDD",
             de ? "Laden" : "Charge");
    settings_battery_row(canvas, 51, text, charge);
    mui_canvas_draw_utf8(canvas, 4, 62, adc_page ?
                         (de ? "L:Zurück R:Abgleich" : "L:Back R:Calibrate") :
                         (de ? "L:Zurück  R:ADC" : "L:Back  R:ADC"));
}

static void settings_battery_input(mui_view_t *view, mui_input_event_t *event) {
    app_settings_t *app = view->user_data;
    if (app->device_test_page == BAT_PAGE_CAL) {
        settings_battery_cal_input(app, event);
        return;
    }
    if (event->type != INPUT_TYPE_SHORT) return;
    if (event->key == INPUT_KEY_LEFT)
        mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_MAIN);
    else if (event->key == INPUT_KEY_RIGHT && app->device_test_page == 1) {
        /* Page 3: start the target at the shown voltage, rounded to 10 mV. */
        bat_details_t s;
        bat_get_details(&s);
        app->bat_cal_target_mv = s.valid && s.age_ms != UINT16_MAX && s.filtered_mv >= 2500u &&
            s.filtered_mv <= 4500u ? (uint16_t)((s.filtered_mv + 5u) / 10u * 10u) : 3800u;
        app->bat_cal_state = BAT_CAL_IDLE;
        app->bat_cal_hold = false;
        app->device_test_page = BAT_PAGE_CAL;
    } else if (event->key == INPUT_KEY_RIGHT)
        app->device_test_page = 1;
    /* The normal input dispatcher redraws the current view, including center.
     * A redraw is deliberately not a measurement request or settings change. */
}

void settings_battery_open(app_settings_t *app) {
    settings_device_test_restore(app);
    app->device_test_page = 0;
    app->device_test = (mui_view_t){.user_data = app, .draw_cb = settings_battery_draw,
                                    .input_cb = settings_battery_input};
    mui_view_dispatcher_add_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_DEVICE_TEST, &app->device_test);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_DEVICE_TEST);
}

void settings_device_test_open(app_settings_t *app) {
    settings_device_test_restore(app);
    app->tested_keys = app->held_keys = app->released_keys = app->device_test_page = 0;
    app->backlight_error = 0;
    app->device_test = (mui_view_t){.user_data = app, .draw_cb = device_test_draw,
                                    .input_cb = device_test_input, .exit_cb = device_test_exit};
    mui_view_dispatcher_add_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_DEVICE_TEST, &app->device_test);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_DEVICE_TEST);
}
#endif

static void settings_scene_version_list_view_on_selected(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                                         mui_list_item_t *p_item) {
    app_settings_t *app = p_list_view->user_data;
    mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
}

void settings_scene_version_on_enter(void *user_data) {

    app_settings_t *app = user_data;
    char txt[32];
    settings_device_info_format_text(txt, sizeof(txt), version_get_version(NULL));
    mui_list_view_add_item_ext(app->p_list_view, 0xe1c7, "Version", txt, (void *)0xFF);

    settings_device_info_format_text(txt, sizeof(txt), version_get_builddate(NULL));
    mui_list_view_add_item_ext(app->p_list_view, 0xe1c8, "BuildDate", txt, (void *)0xFF);

    settings_device_info_format_text(txt, sizeof(txt), version_get_githash(NULL));
    mui_list_view_add_item_ext(app->p_list_view, 0xe1c9, "GitHash", txt, (void *)0xFF);

    settings_device_info_format_text(txt, sizeof(txt), version_get_gitbranch(NULL));
    mui_list_view_add_item_ext(app->p_list_view, 0xe1ca, "Branch", txt, (void *)0xFF);

#if defined(LCD_SCREEN) && defined(LCD_ST7567)
    settings_device_info_format_text(txt, sizeof(txt), "LCD/ST7567");
#elif defined(OLED_SCREEN) && defined(OLED_SH1106)
    settings_device_info_format_text(txt, sizeof(txt), "OLED/SH1106");
#else
    snprintf(txt, sizeof(txt), "[%u]", (unsigned)version_get_target(NULL));
#endif
    mui_list_view_add_item_ext(app->p_list_view, 0xe1cb, _T(DE39_INFO_BUILD_TARGET), txt, (void *)0xFF);

    settings_device_info_format_chip(txt, sizeof(txt), NRF_FICR->INFO.PART);
    mui_list_view_add_item_ext(app->p_list_view, 0xe1cb, "Chip", txt, (void *)0xFF);

    settings_softdevice_info_t sd_info;
    bool sd_valid = settings_device_info_read_softdevice(&sd_info);
    if (sd_valid) {
        settings_device_info_format_softdevice(txt, sizeof(txt), &sd_info);
    } else {
        settings_device_info_format_text(txt, sizeof(txt), _T(DE39_INFO_UNKNOWN));
    }
    mui_list_view_add_item_ext(app->p_list_view, 0xe1cb, "SoftDevice", txt, (void *)0xFF);

    if (sd_valid) {
        snprintf(txt, sizeof(txt), "[0x%04X]", (unsigned)sd_info.fwid);
    } else {
        settings_device_info_format_text(txt, sizeof(txt), _T(DE39_INFO_UNKNOWN));
    }
    mui_list_view_add_item_ext(app->p_list_view, 0xe1cb, "SD-FWID", txt, (void *)0xFF);

    snprintf(txt, sizeof(txt), "[%u]", (unsigned)version_get_dirty_flag(NULL));
    mui_list_view_add_item_ext(app->p_list_view, 0xe1cc, "Dirty", txt, (void *)0xFF);

    snprintf(txt, sizeof(txt), "[%.12s]", version_get_source_id());
    mui_list_view_add_item_ext(app->p_list_view, 0xe1c9, "Source-ID", txt, (void *)0xFF);

    mui_list_view_add_item(app->p_list_view, 0xe1cd, getLangString(_L_BACK), (void *)0);

    mui_list_view_set_selected_cb(app->p_list_view, settings_scene_version_list_view_on_selected);

    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, SETTINGS_VIEW_ID_MAIN);
}

void settings_scene_version_on_exit(void *user_data) {
    app_settings_t *app = user_data;
    mui_list_view_clear_items(app->p_list_view);
    mui_list_view_set_selected_cb(app->p_list_view, NULL);
}
