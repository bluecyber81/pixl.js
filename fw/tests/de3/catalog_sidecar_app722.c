/* Exercise the normal search API and actual PackedFS media revision. */
#define main persistence_test_main
#include "packed_vfs_persistence_de344.c"
#undef main
#include "amiidb_api_db.h"
#include "catalog_fixture.h"

static bool chinese;
bool isChineseLanguage(void) { return chinese; }
int getLanguage(void) { return 0; }

static void put(const unsigned char *data, size_t n) {
    pfs_file_t *out;
    REQUIRE(pfs_open(store, "/amiidb.pxc", LFS_O_CREAT | LFS_O_TRUNC | LFS_O_WRONLY, &out) == 0);
    REQUIRE(pfs_write(out, data, n) == (int)n);
    REQUIRE(pfs_close(out) == 0);
}

static uint16_t results(const char *text) {
    const db_amiibo_t *page[AMIIDB_RESULT_PAGE_SIZE];
    uint16_t total = 0;
    REQUIRE(amiidb_api_db_search_page(text, 0, 0, page, &total) >= 0);
    REQUIRE(vfs_packed_handles_idle());
    return total;
}

int main(void) {
    nor_init(&media);
    REQUIRE(driver()->format() == 0);
    uint8_t identity[32] = {1};
    REQUIRE(vfs_packed_bind_import(identity) == 0);
    REQUIRE(vfs_packed_finish_import() == 0);
    char out[160];
    chinese = true;
    const unsigned alias_figure = CATALOG_TEST_ALIAS_INDEX;
    uint16_t offset = amiibo_list[alias_figure].name_cn_offset;
    REQUIRE(!strcmp(get_amiibo_display_name(&amiibo_list[alias_figure]), figure_en[alias_figure]));
    REQUIRE(!results(figure_cn[alias_figure]));
    REQUIRE(!*db_sidecar_note(1,3,out,sizeof(out)));
    put(catalog_bytes, sizeof(catalog_bytes));
    drop();
    REQUIRE(driver()->mount() == 0);
    nor_reset_observation(&media);

    db_sidecar_cursor_t cursor = {0};
    for (size_t i = 0; i < amiibo_list_size; ++i) {
        const db_amiibo_t *figure = &amiibo_list[i];
        REQUIRE(!strcmp(db_amiibo_name_en(figure), figure_en[i]));
        const char *alias = db_sidecar_alias(&cursor, figure->name_cn_offset, out, sizeof(out));
        REQUIRE(!strcmp(*alias ? alias : figure_en[i], *figure_cn[i] ? figure_cn[i] : figure_en[i]));
    }
    db_sidecar_end(&cursor);
    uint64_t scan_bytes = media.stats.read_bytes;
    REQUIRE(scan_bytes < 4419072 && vfs_packed_handles_idle());
    for (size_t i = 0; game_list[i].game_id; ++i) {
        REQUIRE(!strcmp(db_game_name_en(&game_list[i]), game_en[i]));
        REQUIRE(!strcmp(db_game_name_cn(&game_list[i]), *game_cn[i] ? game_cn[i] : game_en[i]));
    }
    REQUIRE(!strcmp(get_amiibo_display_name(&amiibo_list[alias_figure]), figure_cn[alias_figure]));
    for (unsigned i = 0; i < sizeof(notes)/sizeof(notes[0]); ++i)
        REQUIRE(!strcmp(db_sidecar_note(i / 4, i % 4, out, sizeof(out)), notes[i]));
    REQUIRE(!*db_sidecar_note(111,0,out,sizeof(out)));
    REQUIRE(!*db_sidecar_note(0,4,out,sizeof(out)));
    REQUIRE(!*db_sidecar_alias(NULL, UINT16_MAX, out, sizeof(out)));
    REQUIRE(!*db_sidecar_alias(NULL, offset, out, 1));
    REQUIRE(!*db_sidecar_alias(NULL, offset, NULL, 0));
    REQUIRE(vfs_packed_handles_idle());
    REQUIRE(results(figure_cn[alias_figure]) > 0);
    REQUIRE(results("Link") > 0);
    REQUIRE(media.stats.programs == 0 && media.stats.erases == 0);
    unsigned char wrong[sizeof(catalog_bytes) + 1];
    memcpy(wrong, catalog_bytes, sizeof(catalog_bytes));
    for (unsigned i = 0; i < 3; ++i) {
        size_t n = sizeof(catalog_bytes);
        if (i == 0) n--;
        if (i == 1) wrong[n++] = 0;
        if (i == 2) wrong[n-1] ^= 0x80;
        put(wrong, n);
        REQUIRE(!*db_sidecar_alias(NULL, offset, out, sizeof(out)));
        uint64_t first = media.stats.reads;
        REQUIRE(!results(figure_cn[alias_figure]));
        REQUIRE(media.stats.reads == first);
        REQUIRE(!strcmp(get_amiibo_display_name(&amiibo_list[alias_figure]), figure_en[alias_figure]));
        REQUIRE(!*db_sidecar_note(0,0,out,sizeof(out)));
    }
    put(catalog_bytes, sizeof(catalog_bytes));
    REQUIRE(results(figure_cn[alias_figure]) > 0);
    REQUIRE(vfs_packed_handles_idle());
    drop();
    printf("956 figures, 83 games, 444 note fields passed; cold 956-name scan = %llu NOR bytes\n",
           (unsigned long long)scan_bytes);
    return 0;
}
