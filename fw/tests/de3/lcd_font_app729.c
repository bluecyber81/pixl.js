/* Host LCD, real u8g2 rasterizer and the compressed App729 figure/game tables. */
#include <assert.h>
#include <stdio.h>
#include "mui_canvas.h"
#include "db_header.h"

static const u8x8_display_info_t display = {
    .tile_width = 16, .tile_height = 8, .pixel_width = 128, .pixel_height = 64
};
static u8g2_t fb;
static uint8_t pixels[1024];
static mui_canvas_t canvas = { .fb = &fb, .width = 128, .height = 64 };

static unsigned pixel(unsigned x, unsigned y) {
    return (pixels[128 * (y / 8) + x] >> (y & 7)) & 1;
}

static void check_name(const char *text) {
    uint16_t expected = 0;
    for (const char *p = text; *p; p += mui_canvas_get_utf8_bytes(p)) expected += 6;
    assert(expected && mui_canvas_get_utf8_advance(&canvas, text) == expected);
}

static void check_glyph(uint16_t code, int top, const char *bitmap) {
    memset(pixels, 0, sizeof(pixels));
    assert(u8g2_IsGlyph(&fb, code));
    assert(u8g2_DrawGlyph(&fb, 13, 23, code) == 6);
    for (int y = 0; y < 64; y++)
        for (int x = 0; x < 128; x++) {
            int i = (y - top) * 5 + x - 13;
            bool on = x >= 13 && x < 18 && i >= 0 && (size_t)i < strlen(bitmap) && bitmap[i] == '#';
            assert(pixel(x, y) == on);
        }
}

static void row(unsigned n, int x, const char *text) {
    u8g2_SetClipWindow(&fb, 13, 13*n, 128, n == 4 ? 64 : 13*n+13);
    mui_canvas_draw_utf8_clip(&canvas, x, 13*n + 10, text);
}

int main(int argc, char **argv) {
    (void)argv;
    u8g2_GetU8x8(&fb)->display_info = &display;
    u8g2_SetupBuffer(&fb, pixels, 8, u8g2_ll_hvline_vertical_top_lsb, U8G2_R0);
    u8g2_SetFont(&fb, u8g2_font_profont12_tf);
    const char *luke = "Tatsuhisa “Luke” Kamijō";
    const char *gakuto = "Gakuto Sōgetsu";
    if (argc > 1) {
        row(0, 13, "ÄÖÜ äöü ß 45%");
        row(1, 13, gakuto);
        row(2, 13, luke);
        row(3, -17, luke);
        row(4, 13, "Akku 3,82 V");
        puts("P1\n128 64");
        for (unsigned y = 0; y < 64; ++y)
            for (unsigned x = 0; x < 128; ++x)
                printf("%u%c", pixel(x, y), x == 127 ? '\n' : ' ');
        return 0;
    }

    check_glyph(0x014d, 15, ".###." "....." "....." ".###." "#...#" "#...#" "#...#" ".###.");
    check_glyph(0x201c, 14, ".#..#" "#..#." "##.##");
    check_glyph(0x201d, 14, "##.##" ".#..#" "#..#.");
    assert(!u8g2_IsGlyph(&fb, 0x201e));
    check_name("ÄÖÜ äöü ß 45%");
    bool found_luke = false, found_gakuto = false;
    assert(amiibo_list_size == 956);
    for (size_t i = 0; i < amiibo_list_size; ++i) {
        const char *name = db_amiibo_name_en(&amiibo_list[i]);
        check_name(name);
        if (!strcmp(name, luke)) found_luke = true;
        if (!strcmp(name, gakuto)) found_gakuto = true;
    }
    assert(found_luke && found_gakuto);
    size_t games = 0;
    while (game_list[games].game_id) {
        check_name(db_game_name_en(&game_list[games]));
        ++games;
    }
    assert(games == 83);

    /* Compare every animation step of a line containing spaces and narrow
     * glyphs with the u8g2 reference, including the 13-pixel icon gutter. */
    const char *line = "Tatsuhisa “Luke” Kamijō - (II) ! :   3,82 V";
    int advance = mui_canvas_get_utf8_advance(&canvas, line);
    u8g2_SetClipWindow(&fb, 13, 13, 128, 26);
    for (int x = 13; x >= 128 - advance; --x) {
        uint8_t reference[sizeof(pixels)];
        memset(pixels, 0, sizeof(pixels));
        assert(u8g2_DrawUTF8(&fb, x, 23, line) == advance);
        memcpy(reference, pixels, sizeof(pixels));
        memset(pixels, 0, sizeof(pixels));
        assert(mui_canvas_draw_utf8_clip(&canvas, x, 23, line) == advance);
        assert(!memcmp(reference, pixels, sizeof(pixels)));
    }
    return 0;
}
