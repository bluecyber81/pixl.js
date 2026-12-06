/* Host regression contracts adapted from bluecyber81/pixl.js,
 * fw/tests/de3/test_card_save_transactions_de354.c.in (GPL-2.0). */
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#include "crc_utils.h"
#include "hf/nfc_mf1.h"

#define NRF_LOG_INFO(...) ((void)0)
#define NRF_LOG_ERROR(...) ((void)0)

static nfc_tag_mf1_information_t card;
static nfc_tag_mf1_information_t *m_tag_information = &card;
static tag_specific_type_t m_tag_type = TAG_TYPE_MIFARE_1024;
static bool m_tag_data_loaded = true;
static uint16_t saved_crc;
static tag_data_buffer_t buffer = {sizeof(card), (uint8_t *)&card, &saved_crc};
static uint8_t persisted[sizeof(card)];
static unsigned writes;
static bool write_fails;

#include "mf1_functions.inc"

tag_data_buffer_t *get_buffer_by_tag_type(tag_specific_type_t type) { return &buffer; }
tag_sense_type_t get_sense_type_from_tag_type(tag_specific_type_t type) { return TAG_SENSE_HF; }
static tag_datas_savecb_t get_data_savecb_from_tag_type(tag_specific_type_t type) {
    return nfc_tag_mf1_data_savecb;
}

typedef struct { uint16_t id, key; } fds_slot_record_map_t;
static void get_fds_map_by_slot_sense_type_for_dump(uint8_t slot, tag_sense_type_t sense,
                                                   fds_slot_record_map_t *record) {
    record->id = slot;
    record->key = sense;
}

static bool fds_write_sync(uint16_t id, uint16_t key, uint16_t length, void *data) {
    ++writes;
    if (write_fails || id != 0 || key != TAG_SENSE_HF || length != get_information_size_by_tag_type(m_tag_type))
        return false;
    memcpy(persisted, data, length);
    return true;
}

static int32_t fds_compare_sync(uint16_t id, uint16_t key, uint16_t length, const uint8_t *data) {
    if (id != 0 || key != TAG_SENSE_HF || length != get_information_size_by_tag_type(m_tag_type))
        return -1;
    return memcmp(persisted, data, length) == 0;
}

#include "save_function.inc"

static unsigned card_length(void) { return get_information_size_by_tag_type(m_tag_type); }
static uint16_t ram_crc(void) {
    uint16_t crc;
    calc_14a_crc_lut(buffer.buffer, card_length(), (uint8_t *)&crc);
    return crc;
}

static void reset(void) {
    memset(&card, 0, sizeof(card));
    card.config.mode_block_write = NFC_TAG_MF1_WRITE_NORMAL;
    memcpy(persisted, &card, card_length());
    saved_crc = ram_crc();
    writes = 0;
    write_fails = false;
}

#define CHECK(expr) do { if (!(expr)) { printf("  failed: %s\n", #expr); return false; } } while (0)

static bool normal_save(void) {
    card.memory[4][0] = 0x5a;
    save_data_by_tag_type(0, m_tag_type);
    CHECK(writes == 1 && memcmp(persisted, &card, card_length()) == 0 && saved_crc == ram_crc());
    save_data_by_tag_type(0, m_tag_type);
    CHECK(writes == 1);
    return true;
}

static bool retry_save(bool request_shadow) {
    const uint16_t original_crc = saved_crc;
    uint8_t original[sizeof(card)];
    bool retryable_after_failure = true;
    bool previous_bytes_preserved = true;
    memcpy(original, persisted, card_length());
    card.memory[4][0] = 0x5a;
    if (request_shadow) card.config.mode_block_write = NFC_TAG_MF1_WRITE_SHADOW_REQ;
    write_fails = true;
    for (unsigned attempt = 1; attempt <= 2; ++attempt) {
        save_data_by_tag_type(0, m_tag_type);
        if (memcmp(original, persisted, card_length()) != 0) previous_bytes_preserved = false;
        if (saved_crc != original_crc || writes != attempt ||
            (request_shadow && card.config.mode_block_write != NFC_TAG_MF1_WRITE_SHADOW_REQ))
            retryable_after_failure = false;
    }
    write_fails = false;
    save_data_by_tag_type(0, m_tag_type);
    if (!retryable_after_failure) {
        printf("  retry issued after storage recovered: %u writes in 3 attempts, persisted bytes %s\n",
               writes, memcmp(persisted, &card, card_length()) == 0 ? "current" : "stale");
    }
    CHECK(previous_bytes_preserved);
    CHECK(retryable_after_failure);
    CHECK(writes == 3 && memcmp(persisted, &card, card_length()) == 0 && saved_crc == ram_crc());
    if (request_shadow) CHECK(card.config.mode_block_write == NFC_TAG_MF1_WRITE_SHADOW);
    save_data_by_tag_type(0, m_tag_type);
    CHECK(writes == 3);
    return true;
}

static bool normal_retry(void) { return retry_save(false); }
static bool shadow_retry(void) { return retry_save(true); }

int main(void) {
    const struct { const char *name; bool (*run)(void); } cases[] = {
        {"changed save followed by an unchanged save", normal_save},
        {"normal write failure and retry", normal_retry},
        {"shadow request across two write failures and retry", shadow_retry},
    };
    unsigned failed = 0;
    for (unsigned i = 0; i < sizeof(cases) / sizeof(cases[0]); ++i) {
        reset();
        bool passed = cases[i].run();
        printf("%s %s\n", passed ? "PASS" : "FAIL", cases[i].name);
        if (!passed) ++failed;
    }
    return failed ? 1 : 0;
}
