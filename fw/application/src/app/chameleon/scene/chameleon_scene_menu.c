#include "app_chameleon.h"
#include "chameleon_scene.h"

#include "mini_app_launcher.h"
#include "mini_app_registry.h"

#include "amiibo_helper.h"
#include "nrf_log.h"

#include "i18n/language.h"
#include "settings.h"

#include "mui_icons.h"

#include "tag_helper.h"

#include "settings.h"

typedef enum {
    CHAMELEON_MENU_HOME,
    CHAMELEON_MENU_BACK,
    CHAMELEON_MENU_SLOT,
    CHAMELEON_MENU_CARD_NAME,
    CHAMELEON_MENU_SLOT_SELECT,
    CHAMELEON_MENU_DEFAULT_CARD,
    CHAMELEON_MENU_CARD_DATA,
    CHAMELEON_MENU_CARD_TYPE,
    CHAMELEON_MENU_CARD_ADVANCED,
    CHAMELEON_MENU_DISNEY_PROFILE,
    CHAMELEON_MENU_WRITE_MODE,
} chameleon_menu_item_t;

#define CHAMELEON_MENU_CARD_ID ((void *)UINTPTR_MAX)

void chameleon_scene_menu_on_enter(void *user_data);

static void chameleon_scene_disney_profile_cb(mui_msg_box_event_t event, mui_msg_box_t *box) {
    app_chameleon_t *app = box->user_data;
    if (event == MUI_MSG_BOX_EVENT_SELECT_LEFT) {
        bool saved = tag_helper_apply_disney_profile();
        mui_toast_view_show(app->p_toast_view, saved ? _T(APP_CHAMELEON_CARD_DATA_SAVE_SUCCESS)
                                                   : _T(APP_CHAMELEON_CARD_DATA_SAVE_FAILED));
        if (saved) {
            mui_list_view_clear_items(app->p_list_view);
            chameleon_scene_menu_on_enter(app);
        }
    }
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CHAMELEON_VIEW_ID_LIST);
}

static void chameleon_scene_disney_profile_confirm(app_chameleon_t *app) {
    if (tag_helper_get_active_tag_type() != TAG_TYPE_MIFARE_Mini) {
        mui_toast_view_show(app->p_toast_view, _T(APP_CHAMELEON_DISNEY_NEEDS_MINI));
        return;
    }
    if (nfc_tag_mf1_get_write_mode() >= NFC_TAG_MF1_WRITE_SHADOW) {
        mui_toast_view_show(app->p_toast_view, _T(APP_CHAMELEON_DISNEY_SHADOW));
        return;
    }
    mui_msg_box_set_header(app->p_msg_box, _T(APP_CHAMELEON_DISNEY_PROFILE));
    mui_msg_box_set_message(app->p_msg_box, _T(APP_CHAMELEON_DISNEY_CONFIRM));
    mui_msg_box_set_btn_text(app->p_msg_box, _T(CONFIRM), NULL, _T(CANCEL));
    mui_msg_box_set_btn_focus(app->p_msg_box, 2);
    mui_msg_box_set_event_cb(app->p_msg_box, chameleon_scene_disney_profile_cb);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CHAMELEON_VIEW_ID_MSG_BOX);
}

void chameleon_scene_menu_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view, mui_list_item_t *p_item) {
    app_chameleon_t *app = p_list_view->user_data;
    if (p_item->user_data == CHAMELEON_MENU_CARD_ID) return;
    chameleon_menu_item_t item = (chameleon_menu_item_t)(uintptr_t)p_item->user_data;
    /* Save before a scene transition can discard this menu; exit_cb cannot
     * veto a transition. Home uses the launcher's app preparation instead. */
    if (item != CHAMELEON_MENU_HOME && item != CHAMELEON_MENU_DEFAULT_CARD &&
        item != CHAMELEON_MENU_DISNEY_PROFILE && !app_chameleon_save(app)) return;
    switch (item) {
    case CHAMELEON_MENU_DISNEY_PROFILE:
        chameleon_scene_disney_profile_confirm(app);
        break;
    case CHAMELEON_MENU_HOME:
        mini_app_launcher_exit(mini_app_launcher());
        break;

    case CHAMELEON_MENU_BACK:
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        break;

    case CHAMELEON_MENU_SLOT:
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CHAMELEON_SCENE_MENU_CARD_SLOT);
        break;

    case CHAMELEON_MENU_DEFAULT_CARD: {
        settings_data_t *settings = settings_get_data();
        uint8_t slot = tag_emulation_get_slot();
        if (settings->chameleon_default_slot_index == slot) {
            SETTINGS_SET(chameleon_default_slot_index, INVALID_SLOT_INDEX);
        } else {
            SETTINGS_SET(chameleon_default_slot_index, slot);
        }

        mui_list_view_item_set_sub_text(p_item, slot == settings->chameleon_default_slot_index ? _T(ON_F) : _T(OFF_F));
        if (!app_chameleon_save(app)) return;
    } break;

    case CHAMELEON_MENU_SLOT_SELECT:
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CHAMELEON_SCENE_MENU_CARD_SLOT_SELECT);
        break;

    case CHAMELEON_MENU_CARD_DATA:
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CHAMELEON_SCENE_MENU_CARD_DATA);
        break;

    case CHAMELEON_MENU_CARD_ADVANCED:
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CHAMELEON_SCENE_MENU_CARD_ADVANCED);
        break;

    case CHAMELEON_MENU_CARD_TYPE:
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CHAMELEON_SCENE_MENU_CARD_TYPE);
        break;

    case CHAMELEON_MENU_CARD_NAME:
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CHAMELEON_SCENE_MENU_CARD_SET_NAME);
        break;

    case CHAMELEON_MENU_WRITE_MODE:
        mui_scene_dispatcher_next_scene(app->p_scene_dispatcher, CHAMELEON_SCENE_MENU_CARD_WRITE_MODE_SELECT);
        break;
    }
}

void chameleon_scene_menu_on_enter(void *user_data) {
    app_chameleon_t *app = user_data;
    char buff[64];
    uint8_t slot = tag_emulation_get_slot();
    tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
    const tag_specific_type_name_t *tag_name = tag_helper_get_tag_type_name(tag_type);
    const nfc_tag_14a_coll_res_reference_t *coll_res = tag_helper_get_active_coll_res_ref();

    sprintf(buff, "[%02d]", slot + 1);
    mui_list_view_add_item_ext(app->p_list_view, ICON_VIEW, _T(APP_CHAMELEON_CARD_SLOT), buff,
                               (void *)CHAMELEON_MENU_SLOT_SELECT);
    strcpy(buff, "[");
    tag_helper_get_nickname(buff + 1, sizeof(buff) - 3);
    strcat(buff, "]");
    mui_list_view_add_item_ext(app->p_list_view, ICON_KEY, _T(APP_CHAMELEON_CARD_NICK), buff,
                               (void *)CHAMELEON_MENU_CARD_NAME);

    strcpy(buff, "[");
    tag_helper_format_uid(buff + 1, coll_res->uid, *(coll_res->size));
    strcat(buff, "]");
    mui_list_view_add_item_ext(app->p_list_view, ICON_DATA, _T(APP_CHAMELEON_CARD_ID), buff, CHAMELEON_MENU_CARD_ID);

    sprintf(buff, "[%s]", tag_name->long_name);
    mui_list_view_add_item_ext(app->p_list_view, ICON_FAVORITE, _T(APP_CHAMELEON_CARD_TYPE), buff,
                               (void *)CHAMELEON_MENU_CARD_TYPE);

    tag_group_type_t tag_group = tag_helper_get_tag_group_type(tag_type);
    if (tag_group == TAG_GROUP_MIFARE || tag_group == TAG_GROUP_NTAG) {
        const char *mode_name = tag_group == TAG_GROUP_NTAG
            ? tag_helper_get_ntag_write_mode_name(nfc_tag_mf0_ntag_get_write_mode())
            : tag_helper_get_mf_write_mode_name(nfc_tag_mf1_get_write_mode());
        sprintf(buff, "[%s]", mode_name);
        mui_list_view_add_item_ext(app->p_list_view, ICON_PAGE, _T(APP_CHAMELEON_CARD_WRITE_MODE), buff,
                                   (void *)CHAMELEON_MENU_WRITE_MODE);
    }

    settings_data_t *settings = settings_get_data();
    mui_list_view_add_item_ext(app->p_list_view, ICON_SLOT, _T(APP_CHAMELEON_CARD_DEFAULT_CARD),
                               settings->chameleon_default_slot_index == slot ? _T(ON_F) : _T(OFF_F),
                               (void *)CHAMELEON_MENU_DEFAULT_CARD);

    static const chameleon_menu_row_t rows[] = {
        {ICON_FILE, _L_APP_CHAMELEON_CARD_DATA, CHAMELEON_MENU_CARD_DATA},
        {ICON_PAGE, _L_APP_CHAMELEON_CARD_ADVANCED, CHAMELEON_MENU_CARD_ADVANCED},
        {ICON_PAGE, _L_APP_CHAMELEON_DISNEY_PROFILE, CHAMELEON_MENU_DISNEY_PROFILE},
        {ICON_SLOT, _L_APP_CHAMELEON_CARD_SLOT_SETTINGS, CHAMELEON_MENU_SLOT},
        {ICON_BACK, _L_TAG_DETAILS, CHAMELEON_MENU_BACK},
        {ICON_HOME, _L_MAIN_MENU, CHAMELEON_MENU_HOME},
    };
    chameleon_add_menu_rows(app->p_list_view, rows, ARRAY_SIZE(rows));
    mui_list_view_set_selected_cb(app->p_list_view, chameleon_scene_menu_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CHAMELEON_VIEW_ID_LIST);
}

void chameleon_scene_menu_on_exit(void *user_data) {
    app_chameleon_t *app = user_data;
    mui_list_view_clear_items(app->p_list_view);
}
