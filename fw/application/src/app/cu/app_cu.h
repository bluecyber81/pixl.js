#ifndef APP_CU_H
#define APP_CU_H

#include "mini_app_defines.h"
#include "mui_list_view.h"
#include "mui_msg_box.h"
#include "mui_scene_dispatcher.h"
#include "mui_toast_view.h"
#include "vfs.h"

#define CU_DUMP_FOLDER "/cu/dump"
#define CU_NTAG_DUMP_SIZE 540
#define CU_MAX_SLOTS 8

typedef enum {
    CU_SLOT_PURPOSE_NONE,
    CU_SLOT_PURPOSE_PUSH_AMIIBO, /* retain data from the amiidb app */
    CU_SLOT_PURPOSE_PUSH_BIN,    /* .bin picked in the file browser */
    CU_SLOT_PURPOSE_SAVE_READ,   /* dump read from a card via the CU */
} cu_slot_purpose_t;

typedef struct {
    mui_list_view_t *p_list_view;
    mui_msg_box_t *p_msg_box;
    mui_toast_view_t *p_toast_view;
    mui_view_dispatcher_t *p_view_dispatcher;
    mui_view_dispatcher_t *p_view_dispatcher_toast;
    mui_scene_dispatcher_t *p_scene_dispatcher;

    cu_slot_purpose_t slot_purpose;
    uint8_t slot;
    const uint8_t *p_pending_dump; /* 540B amiibo dump from retain data */
    char file_path[VFS_MAX_PATH_LEN];
} app_cu_t;

typedef enum {
    CU_VIEW_ID_LIST,
    CU_VIEW_ID_MSG_BOX,
    CU_VIEW_ID_TOAST,
} cu_view_id_t;

extern mini_app_t app_cu_info;

#endif
