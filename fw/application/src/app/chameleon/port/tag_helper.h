#ifndef TAG_HELPER_H
#define TAG_HELPER_H

#include "nfc_14a.h"
#include "nfc_mf0_ntag.h"
#include "nfc_mf1.h"
#include "tag_base_type.h"

#define TAG_TYPE_HF_MAX 13
#define SLOT_MAX TAG_MAX_SLOT_NUM

typedef struct {
    tag_specific_type_t tag_type;
    const char *short_name;
    const char *long_name;
    uint16_t data_size;
} tag_specific_type_name_t;

typedef enum {
    TAG_GROUP_UNKNOWN = 0,
    TAG_GROUP_MIFARE,
    TAG_GROUP_NTAG,
} tag_group_type_t;

extern const tag_specific_type_t hf_tag_specific_types[];

const tag_specific_type_name_t *tag_helper_get_tag_type_name(tag_specific_type_t tag_type);
nfc_tag_14a_coll_res_reference_t *tag_helper_get_active_coll_res_ref();
tag_group_type_t tag_helper_get_tag_group_type(tag_specific_type_t tag_type);
tag_specific_type_t tag_helper_get_active_tag_type();
/* Output requires 3 bytes per UID byte, including the final terminator. */
/* The destination needs three bytes per input byte, or one byte for empty input. */
void tag_helper_format_hex(char *out, const uint8_t *bytes, uint8_t length, char separator);
void tag_helper_format_uid(char *out, const uint8_t *uid, uint8_t length);
const char *tag_helper_get_mf_write_mode_name(nfc_tag_mf1_write_mode_t write_mode);
const char *tag_helper_get_ntag_write_mode_name(nfc_tag_mf0_ntag_write_mode_t write_mode);
void tag_helper_load_coll_res_from_block0();

bool tag_helper_factory_data(uint8_t slot);
bool tag_helper_apply_disney_profile(void);

void tag_helper_get_nickname(char *buff, size_t buff_len);
int32_t tag_helper_set_nickname(const char *nickname);

size_t tag_helper_get_active_tag_data_size();
uint8_t *tag_helper_get_active_tag_memory_data();

bool tag_helper_is_active_tag_writable();

bool tag_helper_generate_uid(void);

bool tag_helper_is_defult_slot();

bool tag_helper_valid_default_slot();

bool tag_helper_set_slot_num(uint8_t slot_num, bool *pending);

#endif
