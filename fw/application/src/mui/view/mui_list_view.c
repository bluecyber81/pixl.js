#include "mui_list_view.h"
#include "nrf_log.h"
#include "settings.h"
#include "boards.h"
#include "mui_nav_diag.h"
#include "mui_alloc.h"

#define LIST_ITEM_HEIGHT 13

#define LIST_ANIM_SHORT_TIME 150
#define LIST_ANIM_LONG_TIME 300

#ifdef LCD_SCREEN
#define LIST_TEXT_STEP_MS 500u
#define LIST_TEXT_HOLD_MS 3000u

/* Move continuously at two integer pixels per second, with a reading pause
 * before each leg. The first pixel moves after 3500 ms; the 20-ms dispatcher
 * reversal adds one tick, giving 3520 ms at the opposite end.
 * Keep this local to list text: other animations and OLED timing are unchanged. */
static int32_t mui_list_view_lcd_text_path(const mui_anim_t *anim) {
    if (anim->act_time <= LIST_TEXT_HOLD_MS) return anim->start_value;
    int32_t delta = anim->end_value - anim->start_value;
    uint32_t distance = delta < 0 ? (uint32_t)-delta : (uint32_t)delta;
    uint32_t step = (anim->act_time - LIST_TEXT_HOLD_MS) / LIST_TEXT_STEP_MS;
    if (step >= distance) return anim->end_value;
    return anim->start_value + (delta < 0 ? -(int32_t)step : (int32_t)step);
}
#endif

static bool mui_list_view_anim_enabled() { return settings_get_data()->anim_enabled; }

static uint16_t mui_list_view_get_utf8_width(const char *str) { return u8g2_GetUTF8Width(&(mui()->u8g2), str); }

/* A short value gets a fixed right column, leaving at least half of the
 * row for the name. Long values (e.g. firmware IDs) scroll in full. */
static uint16_t mui_list_view_value_x(uint16_t width, uint16_t value_width) {
    return width > 20 && value_width && value_width <= (width - 20) / 2 ?
               width - 5 - value_width : 0;
}

static void mui_list_view_start_text_anim(mui_list_view_t *p_view) {
    if (p_view->focus_index >= mui_list_item_array_size(p_view->items) || p_view->canvas_width <= 13) {
        p_view->text_offset = 0;
        mui_anim_stop(&p_view->text_anim);
        return;
    }
    mui_list_item_t *p_item = mui_list_item_array_get(p_view->items, p_view->focus_index);
#ifdef LCD_SCREEN
    /* Input events may follow a status bar or toast drawn in a smaller font.
     * Always measure in the font used for the row, preserving the caller's. */
    u8g2_t *fb = &mui()->u8g2;
    const uint8_t *saved = u8g2_GetFont(fb);
    u8g2_SetFont(fb, MUI_FONT_NORMAL);
#endif
    uint16_t value_width = mui_list_view_get_utf8_width(string_get_cstr(p_item->sub_text));
    uint16_t value_x = mui_list_view_value_x(p_view->canvas_width, value_width);
    if (value_x || mui_list_view_anim_enabled()) {
        int32_t title_width = mui_list_view_get_utf8_width(string_get_cstr(p_item->text));
#ifdef LCD_SCREEN
        /* The scrollbar clears four columns on the right. Leave a fifth
         * column as a gutter, as for right-aligned values. A trailing value
         * starts at the label advance, which can differ from its ink width. */
        if (!value_x && value_width)
            title_width = mui_canvas_get_utf8_advance(&mui()->canvas, string_get_cstr(p_item->text));
        int32_t overflowed_width = value_x ? title_width - (value_x - 2 - 13) :
            title_width + value_width - (p_view->canvas_width - 5 - 13);
        if (overflowed_width > 0) {
#else
        int32_t overflowed_width = value_x ? title_width - (value_x - 2 - 13) :
            title_width + value_width - p_view->canvas_width + 20;
        if (overflowed_width > (value_x ? 0 : 7)) {
#endif
            p_view->text_offset = 0;
#ifdef LCD_SCREEN
            /* text_offset is int16_t; do not wrap on an unusually long title. */
            if (overflowed_width > INT16_MAX) overflowed_width = INT16_MAX;
            mui_anim_set_path_cb(&p_view->text_anim, mui_list_view_lcd_text_path);
            mui_anim_set_time(&p_view->text_anim, LIST_TEXT_HOLD_MS + overflowed_width * LIST_TEXT_STEP_MS);
#else
            mui_anim_set_time(&p_view->text_anim, overflowed_width * 100);
#endif
            mui_anim_set_values(&p_view->text_anim, 0, -overflowed_width);
            mui_anim_set_auto_restart(&p_view->text_anim, true);
            mui_anim_start(&p_view->text_anim);
        } else {
            p_view->text_offset = 0;
            mui_anim_stop(&p_view->text_anim);
        }
    } else {
        p_view->text_offset = 0;
        mui_anim_stop(&p_view->text_anim);
    }
#ifdef LCD_SCREEN
    if (saved) u8g2_SetFont(fb, saved);
#endif
}

static void mui_list_view_update_canvas(mui_list_view_t *view, const mui_canvas_t *canvas) {
#ifdef LCD_SCREEN
    bool width_changed = view->first_draw && view->canvas_width != canvas->width;
#endif
    view->canvas_height = canvas->height;
    view->canvas_width = canvas->width;
#ifdef LCD_SCREEN
    if (width_changed) mui_list_view_start_text_anim(view);
#endif
}

static void mui_list_view_start_gap_anim(mui_list_view_t *p_view) {
    if (mui_list_view_anim_enabled()) {
        mui_anim_start(&p_view->gap_anim);
    } else {
        p_view->item_gap = LIST_ITEM_HEIGHT;
    }
}

static void mui_list_view_anim_exec(void *p, int32_t value) {
    mui_list_view_t *p_view = (mui_list_view_t *)p;
    p_view->anim_value = value;
}

static void mui_list_view_text_anim_exec(void *p, int32_t value) {
    mui_list_view_t *p_view = (mui_list_view_t *)p;
    p_view->text_offset = value;
}
static void mui_list_view_gap_anim_exec(void *p, int32_t value) {
    mui_list_view_t *p_view = (mui_list_view_t *)p;
    p_view->item_gap = value;
}

static void mui_list_view_draw_row_text(mui_canvas_t *p_canvas, int32_t actual_y, int32_t text_offset,
                                        const char *label, const char *value) {
    u8g2_t *fb = p_canvas->fb;
    u8g2_uint_t x0 = fb->clip_x0, x1 = fb->clip_x1, y0 = fb->clip_y0, y1 = fb->clip_y1;
    int left = LV_MAX(x0, p_canvas->offset_x + 13);
    int right = LV_MIN(x1, p_canvas->offset_x + p_canvas->width);
    int top = LV_MAX(y0, p_canvas->offset_y + actual_y);
    int bottom = LV_MIN(y1, p_canvas->offset_y + actual_y + LIST_ITEM_HEIGHT);
    uint16_t w = *value ? mui_canvas_get_utf8_width(p_canvas, value) : 0;
    uint16_t value_x = mui_list_view_value_x(p_canvas->width, w);
    int title_right = value_x ? LV_MIN(right, p_canvas->offset_x + value_x - 2) : right;
    int32_t title_width = 0;
    if (top < bottom && left < title_right) {
        u8g2_SetClipWindow(fb, left, top, title_right, bottom);
        title_width = mui_canvas_draw_utf8_clip(p_canvas, 13 + text_offset, actual_y + 10,
                                                label);
    }
    if (w && top < bottom && left < right) {
        u8g2_SetClipWindow(fb, left, top, right, bottom);
        if (value_x || title_width + w + 18 <= p_canvas->width) {
            mui_canvas_draw_utf8(p_canvas, p_canvas->width - w - 5, actual_y + 10, value);
        } else {
            mui_canvas_draw_utf8_clip(p_canvas, 13 + text_offset + title_width, actual_y + 10, value);
        }
    }
    u8g2_SetClipWindow(fb, x0, y0, x1, y1);
}

static void mui_list_view_on_draw(mui_view_t *p_view, mui_canvas_t *p_canvas) {
    mui_canvas_set_font(p_canvas, MUI_FONT_NORMAL);
    mui_list_view_t *p_mui_list_view = p_view->user_data;
    mui_list_view_update_canvas(p_mui_list_view, p_canvas);

    int32_t offset_y = p_mui_list_view->scroll_offset;
    if (p_mui_list_view->anim_type == LIST_ANIM_SCROLL) {
        offset_y += p_mui_list_view->anim_value;
    }
    /* Retain both partially visible edge rows, including a row starting
     * exactly one height above the window during the gap animation. */
    int32_t first = offset_y > 0 ? (offset_y - 1) / LIST_ITEM_HEIGHT : 0;
    int32_t bottom = offset_y + mui_canvas_get_height(p_canvas);
    size_t count = mui_list_item_array_size(p_mui_list_view->items);
    for (int32_t index = first; (size_t)index < count && index * LIST_ITEM_HEIGHT <= bottom; ++index) {
        mui_list_item_t *item = mui_list_item_array_get(p_mui_list_view->items, index);
        int32_t actual_y = index * p_mui_list_view->item_gap - offset_y;
        int32_t text_offset = index == p_mui_list_view->focus_index ? p_mui_list_view->text_offset : 0;
        mui_canvas_set_font(p_canvas, u8g2_font_siji_t_6x10);
        mui_canvas_draw_glyph(p_canvas, 0, actual_y + 10, item->icon);
        mui_canvas_set_font(p_canvas, MUI_FONT_NORMAL);
        mui_list_view_draw_row_text(p_canvas, actual_y, text_offset, string_get_cstr(item->text),
                                    string_get_cstr(item->sub_text));
    }
    int32_t focus_yi = p_mui_list_view->focus_index * LIST_ITEM_HEIGHT - offset_y;
    if (p_mui_list_view->anim_type == LIST_ANIM_FOCUS) {
        focus_yi = focus_yi + p_mui_list_view->anim_value;
    }
    const int32_t focus_h = 12;
#ifdef LCD_SCREEN
    /* 51 px below the status bar: the fourth 12-pixel band starts at
     * y=39, not 38. Keep the descenders inside the inverted band. */
    focus_yi = LV_MIN(LV_MAX(focus_yi, 0), mui_canvas_get_height(p_canvas) - focus_h);
#else
    focus_yi = LV_MIN(LV_MAX(focus_yi, 0), mui_canvas_get_height(p_canvas) - LIST_ITEM_HEIGHT);
#endif
    mui_canvas_set_draw_color(p_canvas, 2);
    mui_canvas_draw_box(p_canvas, 0, focus_yi, mui_canvas_get_width(p_canvas), focus_h);
    mui_canvas_set_draw_color(p_canvas, 1);

    mui_element_scrollbar(p_canvas, p_mui_list_view->focus_index, mui_list_item_array_size(p_mui_list_view->items));

    if (!p_mui_list_view->first_draw) {
        p_mui_list_view->first_draw = 1;
        mui_list_view_start_text_anim(p_mui_list_view);
        mui_list_view_start_gap_anim(p_mui_list_view);
    }
}

static void mui_list_view_on_input(mui_view_t *p_view, mui_input_event_t *event) {
    mui_list_view_t *p_mui_list_view = p_view->user_data;
    if (mui_list_item_array_size(p_mui_list_view->items) == 0) return;
    if (event->type == INPUT_TYPE_SHORT || event->type == INPUT_TYPE_REPEAT || event->type == INPUT_TYPE_LONG) {
        switch (event->key) {
        case INPUT_KEY_LEFT:

            if (p_mui_list_view->focus_index > 0) {
                p_mui_list_view->focus_index--;
                uint16_t focus_offset = p_mui_list_view->focus_index * LIST_ITEM_HEIGHT;
                if (focus_offset < p_mui_list_view->scroll_offset) { // scroll up
                    p_mui_list_view->scroll_offset -= LIST_ITEM_HEIGHT;
                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_type = LIST_ANIM_SCROLL;
                        p_mui_list_view->anim_value = LIST_ITEM_HEIGHT;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_SHORT_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, LIST_ITEM_HEIGHT, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                } else {
                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_value = LIST_ITEM_HEIGHT;
                        p_mui_list_view->anim_type = LIST_ANIM_FOCUS;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_SHORT_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, LIST_ITEM_HEIGHT, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                }
            } else {
                p_mui_list_view->focus_index = mui_list_item_array_size(p_mui_list_view->items) - 1;
                uint16_t focus_offset = p_mui_list_view->focus_index * LIST_ITEM_HEIGHT;
                uint16_t max_item_num = p_mui_list_view->canvas_height / LIST_ITEM_HEIGHT;
                if (focus_offset >
                    p_mui_list_view->scroll_offset + p_mui_list_view->canvas_height) { // scroll to bottom
                    uint32_t cur_scroll_offset = p_mui_list_view->scroll_offset;
                    p_mui_list_view->scroll_offset = (p_mui_list_view->focus_index - max_item_num) * LIST_ITEM_HEIGHT;
                    uint32_t diff_scroll_offset = p_mui_list_view->scroll_offset - cur_scroll_offset;
                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_type = LIST_ANIM_SCROLL;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_LONG_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, -diff_scroll_offset, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                } else {
                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_value = -p_mui_list_view->focus_index * LIST_ITEM_HEIGHT;
                        p_mui_list_view->anim_type = LIST_ANIM_FOCUS;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_LONG_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, p_mui_list_view->anim_value, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                }
            }

            mui_list_view_start_text_anim(p_mui_list_view);

            break;

        case INPUT_KEY_RIGHT:
            if (p_mui_list_view->focus_index < mui_list_item_array_size(p_mui_list_view->items) - 1) {
                p_mui_list_view->focus_index++;
                uint16_t focus_offset = p_mui_list_view->focus_index * LIST_ITEM_HEIGHT;
                if (focus_offset > p_mui_list_view->scroll_offset + p_mui_list_view->canvas_height) { // scroll down
                    p_mui_list_view->scroll_offset += LIST_ITEM_HEIGHT;

                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_type = LIST_ANIM_SCROLL;
                        p_mui_list_view->anim_value = -LIST_ITEM_HEIGHT;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_SHORT_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, -LIST_ITEM_HEIGHT, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                    // todo scroll anim
                } else {
                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_value = -LIST_ITEM_HEIGHT;
                        p_mui_list_view->anim_type = LIST_ANIM_FOCUS;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_SHORT_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, -LIST_ITEM_HEIGHT, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                }
            } else {
                // scroll to first
                uint16_t cur_focus_index = p_mui_list_view->focus_index;
                p_mui_list_view->focus_index = 0;
                if (p_mui_list_view->scroll_offset > 0) {
                    uint32_t cur_scroll_offset = p_mui_list_view->scroll_offset;
                    p_mui_list_view->scroll_offset = 0;

                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_value = cur_scroll_offset;
                        p_mui_list_view->anim_type = LIST_ANIM_SCROLL;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_LONG_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, cur_scroll_offset, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                } else {
                    if (mui_list_view_anim_enabled()) {
                        p_mui_list_view->anim_value = cur_focus_index * LIST_ITEM_HEIGHT;
                        p_mui_list_view->anim_type = LIST_ANIM_FOCUS;
                        mui_anim_set_time(&p_mui_list_view->anim, LIST_ANIM_LONG_TIME);
                        mui_anim_set_values(&p_mui_list_view->anim, p_mui_list_view->anim_value, 0);
                        mui_anim_start(&p_mui_list_view->anim);
                    }
                }
            }
            mui_list_view_start_text_anim(p_mui_list_view);
            break;

        case INPUT_KEY_CENTER:
            if (p_mui_list_view->selected_cb) {
                if (event->type == INPUT_TYPE_SHORT) {
                    mui_nav_diag_list(event->type,
                        (uint32_t)(uintptr_t)mui_list_item_array_get(p_mui_list_view->items,
                            p_mui_list_view->focus_index)->user_data, p_mui_list_view->focus_index);
                    p_mui_list_view->selected_cb(
                        MUI_LIST_VIEW_EVENT_SELECTED, p_mui_list_view,
                        mui_list_item_array_get(p_mui_list_view->items, p_mui_list_view->focus_index));
                } else if (event->type == INPUT_TYPE_LONG) {
                    mui_nav_diag_list(event->type,
                        (uint32_t)(uintptr_t)mui_list_item_array_get(p_mui_list_view->items,
                            p_mui_list_view->focus_index)->user_data, p_mui_list_view->focus_index);
                    p_mui_list_view->selected_cb(
                        MUI_LIST_VIEW_EVENT_LONG_SELECTED, p_mui_list_view,
                        mui_list_item_array_get(p_mui_list_view->items, p_mui_list_view->focus_index));
                }
            }
            break;
        }
    }
}

static void mui_list_view_on_enter(mui_view_t *p_view) {
    mui_list_view_t *p_mui_list_view = p_view->user_data;
    p_mui_list_view->first_draw = 0;
}

static void mui_list_view_on_exit(mui_view_t *p_view) {
    mui_list_view_t *list = p_view->user_data;
    mui_anim_stop(&list->anim);
    mui_anim_stop(&list->text_anim);
    mui_anim_stop(&list->gap_anim);
    list->anim_value = 0;
    list->text_offset = 0;
    list->item_gap = LIST_ITEM_HEIGHT;
}

mui_list_view_t *mui_list_view_create() {
    mui_list_view_t *p_mui_list_view = mui_mem_malloc(sizeof(mui_list_view_t));
    if (!p_mui_list_view) return NULL;
    memset(p_mui_list_view, 0, sizeof(*p_mui_list_view));

    mui_view_t *p_view = mui_view_create();
    if (!p_view) {
        mui_mem_free(p_mui_list_view);
        return NULL;
    }
    p_view->user_data = p_mui_list_view;
    p_view->draw_cb = mui_list_view_on_draw;
    p_view->input_cb = mui_list_view_on_input;
    p_view->enter_cb = mui_list_view_on_enter;
    p_view->exit_cb = mui_list_view_on_exit;

    p_mui_list_view->p_view = p_view;
    p_mui_list_view->focus_index = 0;
    p_mui_list_view->scroll_offset = 0;
    p_mui_list_view->canvas_width = 0;
    p_mui_list_view->canvas_height = 0;
    p_mui_list_view->first_draw = 0;
    p_mui_list_view->selected_cb = NULL;
    p_mui_list_view->anim_value = 0;
    p_mui_list_view->anim_type = LIST_ANIM_FOCUS;

    mui_anim_init(&p_mui_list_view->anim);
    mui_anim_set_var(&p_mui_list_view->anim, p_mui_list_view);
    mui_anim_set_path_cb(&p_mui_list_view->gap_anim, lv_anim_path_ease_in_out);
    mui_anim_set_exec_cb(&p_mui_list_view->anim, mui_list_view_anim_exec);
    mui_anim_set_values(&p_mui_list_view->anim, 0, LIST_ITEM_HEIGHT);
    mui_anim_set_time(&p_mui_list_view->anim, 200);

    p_mui_list_view->text_offset = 0;

    mui_anim_init(&p_mui_list_view->text_anim);
    mui_anim_set_var(&p_mui_list_view->text_anim, p_mui_list_view);
    mui_anim_set_path_cb(&p_mui_list_view->text_anim, lv_anim_path_linear);
    mui_anim_set_exec_cb(&p_mui_list_view->text_anim, mui_list_view_text_anim_exec);
    mui_anim_set_time(&p_mui_list_view->text_anim, 200);

    mui_anim_init(&p_mui_list_view->gap_anim);
    mui_anim_set_var(&p_mui_list_view->gap_anim, p_mui_list_view);
    mui_anim_set_path_cb(&p_mui_list_view->gap_anim, lv_anim_path_ease_in_out);
    mui_anim_set_values(&p_mui_list_view->gap_anim, 0, LIST_ITEM_HEIGHT);
    mui_anim_set_exec_cb(&p_mui_list_view->gap_anim, mui_list_view_gap_anim_exec);
    mui_anim_set_time(&p_mui_list_view->gap_anim, 200);
    p_mui_list_view->item_gap = mui_list_view_anim_enabled() ? 0 : LIST_ITEM_HEIGHT;

    mui_list_item_array_init(p_mui_list_view->items);

    return p_mui_list_view;
}

void mui_list_view_free(mui_list_view_t *p_view) {
    if (!p_view) return;
    mui_list_item_array_it_t it;

    mui_anim_stop(&p_view->anim);
    mui_anim_stop(&p_view->text_anim);
    mui_anim_stop(&p_view->gap_anim);

    mui_list_item_array_it(it, p_view->items);
    while (!mui_list_item_array_end_p(it)) {
        mui_list_item_t *item = mui_list_item_array_ref(it);
        string_clear(item->text);
        string_clear(item->sub_text);
        mui_list_item_array_next(it);
    }
    mui_list_item_array_clear(p_view->items);
    mui_mem_free(p_view->p_view);
    mui_mem_free(p_view);
}

mui_view_t *mui_list_view_get_view(mui_list_view_t *p_view) { return p_view->p_view; }

//// view functions //
void mui_list_view_add_item(mui_list_view_t *p_view, uint32_t icon, const char *text, void *user_data) {
    mui_list_view_add_item_ext(p_view, icon, text, NULL, user_data);
}

void mui_list_view_add_item_ext(mui_list_view_t *p_view, uint32_t icon, const char *text, const char *sub_text,
                                void *user_data) {
    if (!mui_list_view_try_add_item_ext(p_view, icon, text, sub_text, user_data))
        mui_show_memory_error(mui());
}

bool mui_list_view_try_add_item_ext(mui_list_view_t *p_view, uint32_t icon, const char *text,
                                   const char *sub_text, void *user_data) {
    if (!p_view || !text || p_view->items->size == SIZE_MAX) return false;
    mui_list_item_t item;
    memset(&item, 0, sizeof(item));
    string_init(item.text);
    string_init(item.sub_text);
    if (!mui_string_try_set_str(item.text, text) ||
        (sub_text && !mui_string_try_set_str(item.sub_text, sub_text))) {
        string_clear(item.text);
        string_clear(item.sub_text);
        return false;
    }
    mui_list_item_t *grown = mui_array_try_grow(p_view->items->ptr, &p_view->items->alloc,
                                               p_view->items->size + 1, sizeof(item));
    if (!grown) {
        string_clear(item.text);
        string_clear(item.sub_text);
        return false;
    }
    item.icon = icon;
    item.user_data = user_data;
    p_view->items->ptr = grown;
    memcpy(&grown[p_view->items->size], &item, sizeof(item));
    p_view->items->size++;
    return true;
}

void mui_list_view_set_item(mui_list_view_t *p_view, uint16_t index, uint32_t icon, char *text, void *user_data) {
    if (index >= mui_list_item_array_size(p_view->items)) return;
    mui_list_item_t *p_item = mui_list_item_array_get(p_view->items, index);
    if (p_item != NULL) {
        p_item->icon = icon;
        p_item->user_data = user_data;
        string_set_str(p_item->text, text);
    }
}

uint32_t mui_list_view_item_size(mui_list_view_t *p_view) { return mui_list_item_array_size(p_view->items); }

void mui_list_view_clear_items(mui_list_view_t *p_view) {
    mui_list_item_array_it_t it;

    mui_list_item_array_it(it, p_view->items);
    while (!mui_list_item_array_end_p(it)) {
        mui_list_item_t *item = mui_list_item_array_ref(it);
        string_clear(item->text);
        string_clear(item->sub_text);
        mui_list_item_array_next(it);
    }
    /* Keep a small reusable page, but do not pin a former large directory's
     * backing array while the next scene reads a tag or commits a file. */
    if (p_view->items->alloc > 32u) {
        mui_list_item_array_clear(p_view->items);
        mui_list_item_array_init(p_view->items);
    } else {
        mui_list_item_array_reset(p_view->items);
    }
    mui_list_view_set_focus(p_view, 0);
}

void mui_list_view_clear_items_with_cb(mui_list_view_t *p_view, mui_list_view_item_clear_cb clear_cb) {
    mui_list_item_array_it_t it;

    mui_list_item_array_it(it, p_view->items);
    while (!mui_list_item_array_end_p(it)) {
        mui_list_item_t *item = mui_list_item_array_ref(it);
        string_clear(item->text);
        string_clear(item->sub_text);
        clear_cb(item);
        mui_list_item_array_next(it);
    }
    if (p_view->items->alloc > 32u) {
        mui_list_item_array_clear(p_view->items);
        mui_list_item_array_init(p_view->items);
    } else {
        mui_list_item_array_reset(p_view->items);
    }
    mui_list_view_set_focus(p_view, 0);
}

void mui_list_view_set_selected_cb(mui_list_view_t *p_view, mui_list_view_selected_cb selected_cb) {
    p_view->selected_cb = selected_cb;
}

void mui_list_view_set_user_data(mui_list_view_t *p_view, void *user_data) { p_view->user_data = user_data; }

void mui_list_view_set_focus(mui_list_view_t *p_view, uint16_t focus_index) {
    if (focus_index >= 0 && focus_index < mui_list_item_array_size(p_view->items)) {
        p_view->focus_index = focus_index;
        uint32_t offset_y = p_view->focus_index * LIST_ITEM_HEIGHT;
        p_view->scroll_offset = offset_y;
    } else {
        p_view->focus_index = 0;
        p_view->scroll_offset = 0;
    }
}

uint16_t mui_list_view_get_focus(mui_list_view_t *p_view) { return p_view->focus_index; }

void mui_list_view_sort(mui_list_view_t *p_view, mui_list_view_item_cmp_cb cmp_cb) {
    mui_list_item_array_special_sort(p_view->items, cmp_cb);
}
