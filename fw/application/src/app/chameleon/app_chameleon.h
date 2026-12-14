#ifndef APP_CHAMELEON_H
#define APP_CHAMELEON_H

#include "chameleon_view.h"
#include "mini_app_defines.h"
#include "mui_list_view.h"
#include "mui_msg_box.h"
#include "mui_text_input.h"
#include "mui_toast_view.h"

typedef enum {
    APP_CHAMELEON_ID_EDIT_TYPE_NONE,
    APP_CHAMELEON_ID_EDIT_TYPE_UID,
    APP_CHAMELEON_ID_EDIT_TYPE_SAK,
    APP_CHAMELEON_ID_EDIT_TYPE_ATQA,
    APP_CHAMELEON_ID_EDIT_TYPE_ATS,
} app_chameleon_id_edit_type_t;

typedef enum {
    CHAMELEON_SAVE_ERROR,
    CHAMELEON_DISCARD_NO,
    CHAMELEON_DISCARD_YES,
    CHAMELEON_DISCARD_EXIT
} chameleon_discard_state_t;

typedef struct {
    chameleon_view_t *p_chameleon_view;
    mui_list_view_t *p_list_view;
    mui_msg_box_t *p_msg_box;
    mui_view_dispatcher_t *p_view_dispatcher;
    mui_scene_dispatcher_t *p_scene_dispatcher;

    mui_toast_view_t *p_toast_view;
    mui_view_dispatcher_t *p_view_dispatcher_toast;
    mui_text_input_t *p_text_input;

    app_chameleon_id_edit_type_t id_edit_type;
    bool initialized;
    /* Embedded error view preserves existing dialogs and needs no error-time allocation. */
    mui_view_t save_error_view;
    chameleon_discard_state_t discard_state;
    bool save_error_drawn;
    /* One-shot continuation owned by this app, never by a list item/editor. */
    bool import_return_pending;
    uint32_t exit_view_id;
    bool exit_paused, exit_prepared, exit_resume_nfc;
    bool retry_slot_count; /* count in RAM; card already saved and NFC paused */
    /* Only one sorted import page is retained in the application heap. */
    char browser_anchor[48];
    uint16_t browser_anchor_icon;
    int8_t browser_direction;
    /* Optional two-page cache; allocated only while the file picker is open. */
    struct chameleon_browser_cache_s *browser_cache;

} app_chameleon_t;

typedef enum {
    CHAMELEON_VIEW_ID_LIST,
    CHAMELEON_VIEW_ID_MAIN,
    CHAMELEON_VIEW_ID_MSG_BOX,
    CHAMELEON_VIEW_ID_TEXT_INPUT,
    CHAMELEON_VIEW_ID_TOAST,
    CHAMELEON_VIEW_ID_SAVE_ERROR
} app_chameleon_view_id_t;

extern const mini_app_t app_chameleon_info;
void app_chameleon_show_save_error(app_chameleon_t *app);
void app_chameleon_show_load_error(app_chameleon_t *app);
/* Normal menu save; failure leaves the scene/buffer alive behind a retry view. */
bool app_chameleon_save(app_chameleon_t *app);

#endif
