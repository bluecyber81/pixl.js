#include "app_chameleon.h"
#include "chameleon_scene.h"

#include "mini_app_launcher.h"
#include "mini_app_registry.h"

#include "amiibo_helper.h"
#include "nrf_log.h"
#include "nrf_log_ctrl.h"

#include "i18n/language.h"
#include "settings.h"

#include "mui_icons.h"
#include "tag_helper.h"
#include <stdint.h>

void chameleon_scene_menu_card_write_mode_select_on_event(mui_list_view_event_t event, mui_list_view_t *p_list_view,
                                                          mui_list_item_t *p_item) {
    app_chameleon_t *app = p_list_view->user_data;
    switch (p_item->icon) {
    case ICON_DATA: {
        uint32_t mode = mui_list_view_get_focus(p_list_view);
        if (tag_helper_get_tag_group_type(tag_helper_get_active_tag_type()) == TAG_GROUP_NTAG) {
            nfc_tag_mf0_ntag_set_write_mode((nfc_tag_mf0_ntag_write_mode_t)mode);
        } else {
            nfc_tag_mf1_set_write_mode((nfc_tag_mf1_write_mode_t)mode);
        }
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
    } break;

    case ICON_BACK:
        mui_scene_dispatcher_previous_scene(app->p_scene_dispatcher);
        break;
    }
}

void chameleon_scene_menu_card_write_mode_select_on_enter(void *user_data) {
    app_chameleon_t *app = user_data;
    bool is_ntag = tag_helper_get_tag_group_type(tag_helper_get_active_tag_type()) == TAG_GROUP_NTAG;
    for (uint32_t i = 0; i < 4; i++) {
        const char *name = is_ntag ? tag_helper_get_ntag_write_mode_name((nfc_tag_mf0_ntag_write_mode_t)i)
                                   : tag_helper_get_mf_write_mode_name((nfc_tag_mf1_write_mode_t)i);
        mui_list_view_add_item(app->p_list_view, ICON_DATA, name, (void *)(uintptr_t)i);
    }
    mui_list_view_add_item(app->p_list_view, ICON_BACK, _T(MAIN_RETURN), NULL_USER_DATA);

    if (is_ntag) {
        nfc_tag_mf0_ntag_write_mode_t mode = nfc_tag_mf0_ntag_get_write_mode();
        if (mode == NFC_TAG_MF0_NTAG_WRITE_SHADOW_REQ) mode = NFC_TAG_MF0_NTAG_WRITE_SHADOW;
        mui_list_view_set_focus(app->p_list_view, mode);
    } else {
        nfc_tag_mf1_write_mode_t mode = nfc_tag_mf1_get_write_mode();
        if (mode == NFC_TAG_MF1_WRITE_SHADOW_REQ) {
            mode = NFC_TAG_MF1_WRITE_SHADOW;
        }
        mui_list_view_set_focus(app->p_list_view, mode);
    }

    mui_list_view_set_selected_cb(app->p_list_view, chameleon_scene_menu_card_write_mode_select_on_event);
    mui_view_dispatcher_switch_to_view(app->p_view_dispatcher, CHAMELEON_VIEW_ID_LIST);
}

void chameleon_scene_menu_card_write_mode_select_on_exit(void *user_data) {
    app_chameleon_t *app = user_data;
    mui_list_view_clear_items(app->p_list_view);
}
