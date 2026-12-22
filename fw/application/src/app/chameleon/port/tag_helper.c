#include "tag_helper.h"
#include "fds_ids.h"
#include "fds_utils.h"
#include "i18n/language.h"
#include "nrf_log.h"
#include "settings.h"
#include "tag_emulation.h"
#include "utils2.h"
#include <string.h>
#include <stddef.h>
#include "boards.h"
#if defined(LCD_SCREEN) && defined(VFS_PACKED_LFS_ENABLE)
#include "vfs_driver_fs.h"
#include "vfs_packed_runtime.h"
#endif

#define NFC_TAG_NTAG_DATA_SIZE 4

static const tag_specific_type_name_t tag_type_names[] = {
    {TAG_TYPE_UNDEFINED, "-", "-", 0},
    // MiFare series
    {TAG_TYPE_MIFARE_Mini, "MF Mini", "MiFare Mini", 20 * NFC_TAG_MF1_DATA_SIZE},
    {TAG_TYPE_MIFARE_1024, "MF 1K", "MiFare 1K", 64 * NFC_TAG_MF1_DATA_SIZE},
    {TAG_TYPE_MIFARE_2048, "MF 2K", "MiFare 2K", 128 * NFC_TAG_MF1_DATA_SIZE},
    {TAG_TYPE_MIFARE_4096, "MF 4K", "MiFare 4K", 256 * NFC_TAG_MF1_DATA_SIZE},
    // NTAG series
    {TAG_TYPE_NTAG_210, "N210", "NTAG 210", NTAG210_PAGES *NFC_TAG_NTAG_DATA_SIZE},
    {TAG_TYPE_NTAG_212, "N212", "NTAG 212", NTAG212_PAGES *NFC_TAG_NTAG_DATA_SIZE},
    {TAG_TYPE_NTAG_213, "N213", "NTAG 213", NTAG213_PAGES *NFC_TAG_NTAG_DATA_SIZE},
    {TAG_TYPE_NTAG_215, "N215", "NTAG 215", NTAG215_PAGES *NFC_TAG_NTAG_DATA_SIZE},
    {TAG_TYPE_NTAG_216, "N216", "NTAG 216", NTAG216_PAGES *NFC_TAG_NTAG_DATA_SIZE},

    {TAG_TYPE_MF0ICU1, "MFUL", "Mifare Ultralight", MF0ICU1_PAGES *NFC_TAG_NTAG_DATA_SIZE},
    {TAG_TYPE_MF0ICU2, "MFULC", "Mifare Ultralight C", MF0ICU2_PAGES *NFC_TAG_NTAG_DATA_SIZE},
    {TAG_TYPE_MF0UL11, "MFEV11", "Mifare Ultralight EV1 (640 bit)", MF0UL11_PAGES *NFC_TAG_NTAG_DATA_SIZE},
    {TAG_TYPE_MF0UL21, "MFEV21", "Mifare Ultralight EV1 (1312 bit)", MF0UL21_PAGES *NFC_TAG_NTAG_DATA_SIZE},

};

// typedef enum {
//     NFC_TAG_MF1_WRITE_NORMAL    = 0u,
//     NFC_TAG_MF1_WRITE_DENIED    = 1u,
//     NFC_TAG_MF1_WRITE_DECEIVE   = 2u,
//     NFC_TAG_MF1_WRITE_SHADOW    = 3u,
// } nfc_tag_mf1_write_mode_t;

static const uint32_t mf1_write_mode_names[4] = {
    [NFC_TAG_MF1_WRITE_NORMAL] = _L_APP_CHAMELEON_TAG_MF1_WRITE_NORMAL,
    [NFC_TAG_MF1_WRITE_DENIED] = _L_APP_CHAMELEON_TAG_MF1_WRITE_DENIED,
    [NFC_TAG_MF1_WRITE_DECEIVE] = _L_APP_CHAMELEON_TAG_MF1_WRITE_DECEIVE,
    [NFC_TAG_MF1_WRITE_SHADOW] = _L_APP_CHAMELEON_TAG_MF1_WRITE_SHADOW,
};

const tag_specific_type_t hf_tag_specific_types[] = {
    // Specific and necessary signs do not exist
    TAG_TYPE_UNDEFINED,
    // MiFare series
    TAG_TYPE_MIFARE_Mini, TAG_TYPE_MIFARE_1024, TAG_TYPE_MIFARE_2048, TAG_TYPE_MIFARE_4096,
    // NTAG series
    TAG_TYPE_NTAG_210, TAG_TYPE_NTAG_212, TAG_TYPE_NTAG_213, TAG_TYPE_NTAG_215, TAG_TYPE_NTAG_216,

    TAG_TYPE_MF0ICU1, TAG_TYPE_MF0ICU2, TAG_TYPE_MF0UL11, TAG_TYPE_MF0UL21};

tag_group_type_t tag_helper_get_tag_group_type(tag_specific_type_t tag_type) {
    if (tag_type == TAG_TYPE_MIFARE_Mini || tag_type == TAG_TYPE_MIFARE_1024 || tag_type == TAG_TYPE_MIFARE_2048 ||
        tag_type == TAG_TYPE_MIFARE_4096) {
        return TAG_GROUP_MIFARE;
    } else if (tag_type == TAG_TYPE_NTAG_210 || tag_type == TAG_TYPE_NTAG_212 || tag_type == TAG_TYPE_NTAG_213 ||
               tag_type == TAG_TYPE_NTAG_215 || tag_type == TAG_TYPE_NTAG_216 || tag_type == TAG_TYPE_MF0ICU1 ||
               tag_type == TAG_TYPE_MF0ICU2 || tag_type == TAG_TYPE_MF0UL11 || tag_type == TAG_TYPE_MF0UL21) {
        return TAG_GROUP_NTAG;
    } else {
        return TAG_GROUP_UNKNOWN;
    }
}

const tag_specific_type_name_t *tag_helper_get_tag_type_name(tag_specific_type_t tag_type) {
    for (uint32_t i = 0; i < ARRAY_SIZE(tag_type_names); i++) {
        if (tag_type_names[i].tag_type == tag_type) {
            return &(tag_type_names[i]);
        }
    }
    return NULL;
}

nfc_tag_14a_coll_res_reference_t *tag_helper_get_active_coll_res_ref() {
    tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
    tag_data_buffer_t *tag_buffer = get_buffer_by_tag_type(tag_type);
    tag_group_type_t tag_group_type = tag_helper_get_tag_group_type(tag_type);
    if (tag_group_type == TAG_GROUP_MIFARE) {
        return get_mifare_coll_res();
        // nfc_tag_mf1_information_t *m_tag_information = (nfc_tag_mf1_information_t *)tag_buffer->buffer;
        // return &m_tag_information->res_coll;
    } else {
        // nfc_tag_mf0_ntag_information_t *m_tag_information = (nfc_tag_mf0_ntag_information_t *)tag_buffer->buffer;
        // return &m_tag_information->res_coll;
        return nfc_tag_mf0_ntag_get_coll_res();
    }
}

void tag_helper_load_coll_res_from_block0() {
    tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
    tag_data_buffer_t *tag_buffer = get_buffer_by_tag_type(tag_type);
    tag_group_type_t tag_group_type = tag_helper_get_tag_group_type(tag_type);
    if (tag_group_type == TAG_GROUP_MIFARE && !nfc_tag_mf1_is_use_mf1_coll_res()) {
        nfc_tag_mf1_information_t *m_tag_information = (nfc_tag_mf1_information_t *)tag_buffer->buffer;
        nfc_tag_14a_coll_res_reference_t *coll_res = tag_helper_get_active_coll_res_ref();
        nfc_tag_14a_uid_size uid_size = *(coll_res->size);
        if (uid_size == NFC_TAG_14A_UID_SINGLE_SIZE) {
            nfc_tag_mf1_factory_info_t *block0_factory_info = (nfc_tag_mf1_factory_info_t *)m_tag_information->memory[0];
            memcpy(coll_res->sak, block0_factory_info->sak, 1);
            memcpy(coll_res->atqa, block0_factory_info->atqa, 2);
            memcpy(coll_res->uid, block0_factory_info->uid, uid_size);

        } else if (uid_size == NFC_TAG_14A_UID_DOUBLE_SIZE) {
            nfc_tag_mf1_factory_info_t *block0_factory_info = (nfc_tag_mf1_factory_info_t *)m_tag_information->memory[0];
            memcpy(coll_res->atqa, block0_factory_info->manufacturer, 2);
            memcpy(coll_res->uid, block0_factory_info->uid, uid_size);

            //sak is not stored in block0, hardcoded sak according to tag type
            //reference: https://www.nxp.com/docs/en/application-note/AN10833.pdf
            if (tag_type == TAG_TYPE_MIFARE_Mini) {
                coll_res->sak[0] = 0x09;
            } else if (tag_type == TAG_TYPE_MIFARE_1024) {
                coll_res->sak[0] = 0x08;
            } else if (tag_type == TAG_TYPE_MIFARE_2048) {
                coll_res->sak[0] = 0x19;
            } else if (tag_type == TAG_TYPE_MIFARE_4096) {
                coll_res->sak[0] = 0x18;
            } else {
                coll_res->sak[0] = 0x08;
            }
        }
    }else if(tag_group_type == TAG_GROUP_NTAG){
        nfc_tag_mf0_ntag_information_t *m_tag_information = (nfc_tag_mf0_ntag_information_t *)tag_buffer->buffer;
        nfc_tag_14a_coll_res_reference_t *coll_res = tag_helper_get_active_coll_res_ref();
        nfc_tag_14a_uid_size uid_size = *(coll_res->size);
        if(uid_size == NFC_TAG_14A_UID_DOUBLE_SIZE){
            coll_res->uid[0] = m_tag_information->memory[0][0];
            coll_res->uid[1] = m_tag_information->memory[0][1];
            coll_res->uid[2] = m_tag_information->memory[0][2];
            coll_res->uid[3] = m_tag_information->memory[1][0];
            coll_res->uid[4] = m_tag_information->memory[1][1];
            coll_res->uid[5] = m_tag_information->memory[1][2];
            coll_res->uid[6] = m_tag_information->memory[1][3];
        }
    }
}

bool tag_helper_factory_data(uint8_t slot) {
    tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
    return tag_emulation_factory_data(slot, tag_type) && tag_emulation_save_config();
}

/* Explicit profile for an already loaded Mini dump. Never change its type,
 * block data or unrelated options. Shadow data must remain nonpersistent. */
bool tag_helper_apply_disney_profile(void) {
    if (tag_helper_get_active_tag_type() != TAG_TYPE_MIFARE_Mini || !tag_emulation_active_data_ready()) return false;
    tag_data_buffer_t *buffer = get_buffer_by_tag_type(TAG_TYPE_MIFARE_Mini);
    if (!buffer || !buffer->buffer || !buffer->crc ||
        buffer->length < offsetof(nfc_tag_mf1_information_t, memory) + 20 * NFC_TAG_MF1_DATA_SIZE) return false;
    nfc_tag_mf1_information_t *data = (nfc_tag_mf1_information_t *)buffer->buffer;
    if (data->config.mode_block_write >= NFC_TAG_MF1_WRITE_SHADOW) return false;
    /* ATS is untouched: retain only the small identity prefix, not 256 ATS bytes. */
    uint8_t old_identity[offsetof(nfc_tag_14a_coll_res_entity_t, ats)];
    memcpy(old_identity, &data->res_coll, sizeof(old_identity));
    bool old_custom = data->config.use_mf1_coll_res;

    data->config.use_mf1_coll_res = false;
    data->res_coll.size = NFC_TAG_14A_UID_DOUBLE_SIZE;
    tag_helper_load_coll_res_from_block0();
    data->res_coll.sak[0] = 0x09;
    data->res_coll.atqa[0] = 0x44;
    data->res_coll.atqa[1] = 0x00;
    /* The general dirty tracker is only CRC16. Decide the profile no-op by
     * exact bytes, then request a real commit even if changed bytes collide. */
    if (old_custom == data->config.use_mf1_coll_res &&
        memcmp(old_identity, &data->res_coll, sizeof(old_identity)) == 0) return true;
    if (tag_emulation_save_active_data()) return true;

    memcpy(&data->res_coll, old_identity, sizeof(old_identity));
    data->config.use_mf1_coll_res = old_custom;
    return false;
}

    tag_specific_type_t tag_helper_get_active_tag_type() {
        tag_slot_specific_type_t tag_types = {0};
        uint8_t slot = tag_emulation_get_slot();
        tag_emulation_get_specific_types_by_slot(slot, &tag_types);
        return tag_types.tag_hf;
    }

void tag_helper_format_hex(char *out, const uint8_t *bytes, uint8_t length, char separator) {
    static const char hex[] = "0123456789abcdef";
    for (uint8_t i = 0; i < length; ++i) {
        if (i) *out++ = separator;
        *out++ = hex[bytes[i] >> 4];
        *out++ = hex[bytes[i] & 15];
    }
    *out = '\0';
}

void tag_helper_format_uid(char *out, const uint8_t *uid, uint8_t length) {
    if (length != NFC_TAG_14A_UID_SINGLE_SIZE && length != NFC_TAG_14A_UID_DOUBLE_SIZE &&
        length != NFC_TAG_14A_UID_TRIPLE_SIZE) length = 0;
    tag_helper_format_hex(out, uid, length, ':');
}

    const char *tag_helper_get_mf_write_mode_name(nfc_tag_mf1_write_mode_t write_mode) {
        if (write_mode == NFC_TAG_MF1_WRITE_SHADOW_REQ) {
            write_mode = NFC_TAG_MF1_WRITE_SHADOW;
        }
        if (write_mode >= 0 && write_mode < 4) {
            return getLangString(mf1_write_mode_names[write_mode]);
        }
        return "";
    }

    const char *tag_helper_get_ntag_write_mode_name(nfc_tag_mf0_ntag_write_mode_t write_mode) {
        if (write_mode == NFC_TAG_MF0_NTAG_WRITE_SHADOW_REQ) {
            write_mode = NFC_TAG_MF0_NTAG_WRITE_SHADOW;
        }
        if (write_mode >= 0 && write_mode < 4) {
            return getLangString(mf1_write_mode_names[write_mode]);
        }
        return "";
    }

    void tag_helper_get_nickname(char *buff, size_t buff_len) {
        if (!buff || buff_len == 0) {
            return;
        }
        uint8_t slot = tag_emulation_get_slot();
        int32_t err = 0;
#if defined(LCD_SCREEN) && defined(VFS_PACKED_LFS_ENABLE)
        /* Only committed metadata is cached. The mount epoch and manifest
         * generation change on remount/format and published file/metadata edits.
         * Keep the decoded record, since callers use different output lengths.
         * Hits need neither another metadata read nor a temporary record copy. */
        static struct {
            uint64_t revision;
            vfs_meta_t meta;
            uint8_t slot;
        } cached;
        vfs_meta_t *meta = &cached.meta;
        vfs_driver_t *driver = vfs_get_default_driver();
        uint64_t revision = driver == &vfs_driver_fs ? vfs_packed_revision() : 0;
        if (!(revision && cached.revision == revision && cached.slot == slot)) {
            cached.revision = 0;
            memset(meta, 0, sizeof(*meta));
            err = fds_read_meta(FDS_SLOT_TAG_DUMP_FILE_ID_BASE + slot, TAG_SENSE_HF, meta);
            if (err == 0 && revision && driver == vfs_get_default_driver() &&
                revision == vfs_packed_revision()) {
                cached.slot = slot;
                cached.revision = revision;
            }
        }
#else
        vfs_meta_t local_meta = {0};
        vfs_meta_t *meta = &local_meta;
        err = fds_read_meta(FDS_SLOT_TAG_DUMP_FILE_ID_BASE + slot, TAG_SENSE_HF, meta);
#endif
        memset(buff, 0, buff_len);
        if (err == 0 && meta->has_notes) {
            size_t length = 0;
            while (length < sizeof(meta->notes) && meta->notes[length]) length++;
            if (length >= buff_len) length = buff_len - 1;
            memcpy(buff, meta->notes, length);
            buff[length] = '\0';
        }

        if (buff[0] == '\0') {
            snprintf(buff, buff_len, "%s %02d", _T(APP_CHAMELEON_CARD_SLOT), slot + 1);
        }
    }

    int32_t tag_helper_set_nickname(const char *nickname) {
        uint8_t slot = tag_emulation_get_slot();
        vfs_meta_t meta = {0};

        if (!nickname) return -1;
        size_t length = 0;
        while (length < sizeof(meta.notes) && nickname[length]) length++;
        if (length >= sizeof(meta.notes)) return -1;

        int32_t err = fds_read_meta(FDS_SLOT_TAG_DUMP_FILE_ID_BASE + slot, TAG_SENSE_HF, &meta);
        if (err != 0) {
            return err;
        }
        meta.has_notes = 1;
        memcpy(meta.notes, nickname, length + 1);
        return fds_write_meta(FDS_SLOT_TAG_DUMP_FILE_ID_BASE + slot, TAG_SENSE_HF, &meta);
    }

    size_t tag_helper_get_active_tag_data_size() {
        tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
        const tag_specific_type_name_t *tag_type_name = tag_helper_get_tag_type_name(tag_type);
        return tag_type_name ? tag_type_name->data_size : 0;
    }

    uint8_t *tag_helper_get_active_tag_memory_data() {
        tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
        tag_data_buffer_t *tag_buffer = get_buffer_by_tag_type(tag_type);
        tag_group_type_t tag_group_type = tag_helper_get_tag_group_type(tag_type);
        if (!tag_buffer || !tag_buffer->buffer) return NULL;
        size_t data_size = tag_helper_get_active_tag_data_size();
        if (data_size == 0) return NULL;
        if (tag_group_type == TAG_GROUP_MIFARE) {
            if (tag_buffer->length < offsetof(nfc_tag_mf1_information_t, memory) + data_size) return NULL;
            nfc_tag_mf1_information_t *m_tag_information = (nfc_tag_mf1_information_t *)tag_buffer->buffer;
            return &m_tag_information->memory[0][0];
        } else if (tag_group_type == TAG_GROUP_NTAG) {
            if (tag_buffer->length < offsetof(nfc_tag_mf0_ntag_information_t, memory) + data_size) return NULL;
            nfc_tag_mf0_ntag_information_t *m_tag_information = (nfc_tag_mf0_ntag_information_t *)tag_buffer->buffer;
            return &m_tag_information->memory[0][0];
        }
        return NULL;
    }

    bool tag_helper_is_active_tag_writable() {
        tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
        tag_group_type_t tag_group_type = tag_helper_get_tag_group_type(tag_type);
        if (tag_group_type == TAG_GROUP_MIFARE) {
            return nfc_tag_mf1_get_write_mode() != NFC_TAG_MF1_WRITE_DENIED;
        } else if (tag_group_type == TAG_GROUP_NTAG) {
            if (nfc_tag_mf0_ntag_get_write_mode() == NFC_TAG_MF0_NTAG_WRITE_DENIED) return false;
            uint8_t *memory = tag_helper_get_active_tag_memory_data();
            return memory && (memory[2 * NFC_TAG_NTAG_DATA_SIZE + 2] & 0x07) != 0x07;
        }
        return false;
    }

    bool tag_helper_generate_uid(void) {
        tag_specific_type_t tag_type = tag_helper_get_active_tag_type();
        tag_group_type_t tag_group_type = tag_helper_get_tag_group_type(tag_type);
        tag_data_buffer_t *tag_buffer = get_buffer_by_tag_type(tag_type);
        if (tag_group_type == TAG_GROUP_NTAG && tag_buffer && tag_buffer->buffer &&
            tag_buffer->length >= offsetof(nfc_tag_mf0_ntag_information_t, memory) + 3 * NFC_TAG_NTAG_DATA_SIZE) {
            nfc_tag_mf0_ntag_information_t *m_tag_information = (nfc_tag_mf0_ntag_information_t *)tag_buffer->buffer;
            uint8_t uuid[7];
            ret_code_t err_code = utils_rand_bytes(uuid, sizeof(uuid));
            if (err_code == NRF_SUCCESS) {
                uuid[0] = 04; // fixed
                m_tag_information->memory[0][0] = uuid[0];
                m_tag_information->memory[0][1] = uuid[1];
                m_tag_information->memory[0][2] = uuid[2];
                // BCC 0 is always equal to UID0 ⊕ UID 1 ⊕ UID 2 ⊕ 0x88
                m_tag_information->memory[0][3] = m_tag_information->memory[0][0] ^ m_tag_information->memory[0][1] ^
                                                  m_tag_information->memory[0][2] ^ 0x88;

                m_tag_information->memory[1][0] = uuid[3];
                m_tag_information->memory[1][1] = uuid[4];
                m_tag_information->memory[1][2] = uuid[5];
                m_tag_information->memory[1][3] = uuid[6];

                // BCC 1 is always equal to UID3 ⊕ UID 4 ⊕ UID 5 ⊕ UID6
                m_tag_information->memory[2][0] = m_tag_information->memory[1][0] ^ m_tag_information->memory[1][1] ^
                                                  m_tag_information->memory[1][2] ^ m_tag_information->memory[1][3];

                memcpy(m_tag_information->res_coll.uid, uuid, sizeof(uuid));
                return true;
            }
        }
        return false;
    }

    bool tag_helper_is_defult_slot() {
        settings_data_t *settings = settings_get_data();
        return settings->chameleon_default_slot_index == tag_emulation_get_slot();
    }

    bool tag_helper_valid_default_slot() {
        settings_data_t *settings = settings_get_data();
        return settings->chameleon_default_slot_index != INVALID_SLOT_INDEX;
    }

    bool tag_helper_set_slot_num(uint8_t slot_num, bool *pending) {
        *pending = false;
        if (!tag_emulation_prepare_slot_count(slot_num)) return false;
        if (tag_helper_get_active_tag_type() != TAG_TYPE_UNDEFINED && !tag_emulation_active_data_ready()) return false;

        settings_data_t *settings = settings_get_data();
        SETTINGS_SET(chameleon_slot_num, slot_num);
        if (settings->chameleon_default_slot_index >= slot_num) {
            SETTINGS_SET(chameleon_default_slot_index, INVALID_SLOT_INDEX);
        }
        for (uint8_t i = slot_num; i < TAG_MAX_SLOT_NUM; i++) {
            tag_emulation_slot_set_enable(i, TAG_SENSE_HF, false);
        }
        /* The active card is already saved. The count controls the config file length.
         * Keep the pending choice in RAM if either write fails, so Retry can finish both. */
        *pending = !tag_emulation_save_config() || !chameleon_save_settings();
        return !*pending;
    }
