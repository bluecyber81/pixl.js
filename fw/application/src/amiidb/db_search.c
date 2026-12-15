#include "db_header.h"
#include "amiibo_model_details.h"

#include "settings.h"

const db_amiibo_t * get_amiibo_by_id(uint32_t head, uint32_t tail){
    int left = 0;
    int right = amiibo_list_size - 1;
    while (left <= right) {
        int mid_index = (left + right) / 2;
        const db_amiibo_t *mid = &amiibo_list[mid_index];

        // Compare by (head, tail)
        if (mid->head < head || (mid->head == head && mid->tail < tail)) {
            left = mid_index + 1;
        } else if (mid->head == head && mid->tail == tail) {
            return mid;
        } else {
            right = mid_index - 1;
        }
    }
    return 0;
}

const db_link_t* get_link_by_id(uint8_t game_id, uint32_t head, uint32_t tail){
    const db_amiibo_t *amiibo = get_amiibo_by_id(head, tail);
    if (!amiibo) return NULL;
    size_t index = (size_t)(amiibo - amiibo_list);
    const db_link_t *link = link_list;
    while(db_link_game_id(link) > 0){
        if(db_link_game_id(link) == game_id && db_link_amiibo_index(link) == index){
            return link;
        }
        link += 1;
    }
    return 0;
}

bool is_valid_amiibo_v3(uint32_t head, uint32_t tail){
    (void)head;
    return (tail & 0xFF) == 0x03;
}

#ifdef PIXL_CATALOG_COMPRESSED
#ifdef PIXL_CATALOG_SIDECAR
const char *db_game_local_name(const db_game_t *game, bool chinese, char *out, size_t capacity) {
    if (chinese) {
        const char *alias = db_sidecar_alias(NULL, game->name_cn_offset, out, capacity);
        if (*alias) return alias;
    }
    return db_catalog_decode(db_game_name_pool, DB_GAME_NAME_POOL_SIZE, game->name_en_offset, out, capacity);
}
#endif
const char* get_amiibo_display_name_into(const db_amiibo_t *amiibo, char *out, size_t capacity) {
    const char *german = amiibo_detail_german_name(amiibo->head, amiibo->tail);
    if (german && getLanguage() == LANGUAGE_DE_DE) return german;
    if (isChineseLanguage()) {
#ifdef PIXL_CATALOG_SIDECAR
        const char *cn = db_sidecar_alias(NULL, amiibo->name_cn_offset, out, capacity);
#else
        const char *cn = db_catalog_decode(db_amiibo_name_pool, DB_AMIIBO_NAME_POOL_SIZE,
                                          amiibo->name_cn_offset, out, capacity);
#endif
        if (*cn) return cn;
    }
    return db_catalog_decode(db_amiibo_name_pool, DB_AMIIBO_NAME_POOL_SIZE,
                             amiibo->name_en_offset, out, capacity);
}
#else
const char* get_amiibo_display_name(const db_amiibo_t *amiibo){
    const char *german = amiibo_detail_german_name(amiibo->head, amiibo->tail);
    if (german && getLanguage() == LANGUAGE_DE_DE) return german;
    return isChineseLanguage() && db_amiibo_name_cn(amiibo)[0] != '\0' ? db_amiibo_name_cn(amiibo) : db_amiibo_name_en(amiibo);
}

#endif
