#ifndef AMIIBO_UID_NOTICE_H
#define AMIIBO_UID_NOTICE_H

/* LCD-only, allocation-free error state owned by the existing active view.
 * No toast timeout, heap string or retained application pointer is needed. */
#if defined(BOARD_LCD)
#include "mui_include.h"
#include "ntag_emu.h"
#include "i18n/language.h"

typedef struct {
    uint32_t generation;
    uint8_t visible; /* 0 hidden, 1 first frame pending, 2 frame presented */
    bool retry_requested;
} amiibo_uid_notice_t;

static inline void amiibo_uid_notice_clear(amiibo_uid_notice_t *notice) {
    notice->visible = 0;
    notice->retry_requested = false;
}

static inline bool amiibo_uid_notice_active(amiibo_uid_notice_t *notice) {
    if (notice->visible && notice->generation != ntag_emu_get_generation())
        amiibo_uid_notice_clear(notice);
    return notice->visible != 0;
}

static inline void amiibo_uid_notice_show(amiibo_uid_notice_t *notice) {
    notice->generation = ntag_emu_get_generation();
    notice->visible = 1;
    notice->retry_requested = false;
    mui_input_modal_boundary();
    mui_update(mui());
}

static inline bool amiibo_uid_notice_draw(amiibo_uid_notice_t *notice, mui_canvas_t *canvas) {
    if (!amiibo_uid_notice_active(notice)) return false;
    mui_canvas_set_draw_color(canvas, 1);
    mui_canvas_set_font(canvas, u8g2_font_wqy12_t_gb2312a);
    static const uint16_t labels[] = {
        _L_UID_UPDATE_FAILED, _L_UID_OLD_TAG_KEPT, _L_UID_RETRY, _L_UID_KEEP
    };
    for (uint8_t row = 0; row < 4; ++row)
        mui_canvas_draw_utf8(canvas, 0, 12 + 16 * row, getLangString(labels[row]));
    if (notice->visible == 1) {
        notice->visible = 2;
        /* Also fence a gesture which arrived while the error frame was sent. */
        mui_fence_input_after_frame();
    }
    return true;
}

/* Return true only for a fresh center-short after the first error frame.
 * All notice input is consumed by the caller, including repeated/long keys. */
static inline bool amiibo_uid_notice_retry_input(amiibo_uid_notice_t *notice,
                                                mui_input_event_t *event) {
    if (notice->visible != 2 || event->type != INPUT_TYPE_SHORT) return false;
    if (event->key == INPUT_KEY_LEFT) {
        amiibo_uid_notice_clear(notice);
        mui_input_modal_boundary();
    } else if (event->key == INPUT_KEY_CENTER) {
        /* A canceled action (e.g. NFC write/save veto) must not prevent
         * another fresh retry press. The engine coalesces queued actions. */
        notice->retry_requested = true;
        return true;
    }
    return false;
}
#endif
#endif
