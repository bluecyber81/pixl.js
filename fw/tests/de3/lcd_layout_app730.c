/* Real u8g2 renderer, app list, scrollbar and battery view over fixed host data. */
#include <assert.h>
#include <stdio.h>
#include "mui_conf.h"
#include "mui_canvas.h"
#include "mui_icons.h"
#include "db_header.h"
extern const uint8_t allmiibo_song12_de_en[];

#define LV_MIN(x,y) ((x)<(y)?(x):(y))
#define LV_MAX(x,y) ((x)>(y)?(x):(y))
#define LIST_ANIM_SCROLL 1
#define LIST_ANIM_FOCUS 0
#define LANGUAGE_DE_DE 1
#define BAT_PAGE_CAL 3u
typedef struct { int32_t start_value,end_value; uint32_t act_time,time; bool active; } mui_anim_t;
#define mui_anim_set_path_cb(a,f) ((void)0)
#define mui_anim_set_auto_restart(a,b) ((void)0)
#define mui_anim_set_time(a,t) ((a)->time=(t))
#define mui_anim_set_values(a,b,c) ((a)->start_value=(b),(a)->end_value=(c))
#define mui_anim_start(a) ((a)->active=true)
#define mui_anim_stop(a) ((a)->active=false)
typedef struct { unsigned icon; const char *text, *sub_text; } mui_list_item_t;
typedef struct { void *user_data; } mui_view_t;
typedef struct {
    mui_list_item_t items[4];
    int focus_index, canvas_width, canvas_height, text_offset, item_gap;
    int first_draw, scroll_offset, anim_value, anim_type;
    mui_anim_t text_anim, gap_anim;
} mui_list_view_t;
#define mui_list_item_array_size(a) 4
#define mui_list_item_array_get(a,i) (&(a)[i])
#define string_get_cstr(a) (a)
static struct { bool anim_enabled; } prefs = {true};
#define settings_get_data() (&prefs)
static struct { u8g2_t u8g2; mui_canvas_t canvas; } dev;
#define mui() (&dev)
typedef struct { unsigned device_test_page; } app_settings_t;
typedef struct { bool valid, lipo, charging; uint16_t filtered_mv, raw_mv, adc_counts, input_mv, age_ms; } bat_details_t;
static bat_details_t sample_data = {true, true, false, 3799, 3798, 3037, 2669, 241};
static int language = LANGUAGE_DE_DE;
#define getLanguage() language
#define bat_get_level() 4
#define bat_get_voltage_mv() sample_data.filtered_mv
#define bat_get_details(p) (*(p)=sample_data)
#define settings_battery_cal_draw(a,b,c,d) assert(0)
#include "lcd_draw.inc"

static const u8x8_display_info_t display = {
    .tile_width=16, .tile_height=8, .pixel_width=128, .pixel_height=64
};
static uint8_t pixels[1024];
static unsigned pixel(unsigned x, unsigned y) {
    return (pixels[128*(y/8)+x] >> (y&7)) & 1;
}
static void reset(void) {
    memset(pixels, 0, sizeof(pixels));
    mui_canvas_set_draw_color(&dev.canvas, 1);
    mui_canvas_set_frame(&dev.canvas, 0, 0, 128, 64);
    mui_canvas_set_font(&dev.canvas, MUI_FONT_NORMAL);
}
static void check_sources(void) {
    assert(MUI_FONT_NORMAL == &allmiibo_song12_de_en[0]);
    unsigned old=0, fallback=0;
    for (unsigned i=32;i<259;++i) {
        uint16_t code=i<256 ? i : i==256 ? 0x14d : i==257 ? 0x201c : 0x201d;
        reset();
        u8g2_SetFont(&dev.u8g2,u8g2_font_wqy12_t_gb2312a);
        if (code>255 || !u8g2_IsGlyph(&dev.u8g2,code)) {
            ++fallback;
            u8g2_SetFont(&dev.u8g2,u8g2_font_profont12_tf);
        } else ++old;
        uint8_t advance=u8g2_DrawGlyph(&dev.u8g2,18,23+(code=='/'),code);
        uint8_t reference[1024];
        memcpy(reference,pixels,sizeof(pixels));
        reset();
        assert(u8g2_IsGlyph(&dev.u8g2,code));
        assert(u8g2_DrawGlyph(&dev.u8g2,18,23,code)==advance);
        if(memcmp(reference,pixels,sizeof(pixels))) fprintf(stderr,"glyph mismatch U+%04x\n",code);
        assert(!memcmp(reference,pixels,sizeof(pixels)));
        for(unsigned y=0;y<64;y++) if (y<13||y>=25)
            for(unsigned x=0;x<40;x++) assert(!pixel(x,y));
    }
    assert(old==104 && fallback==123 && !u8g2_IsGlyph(&dev.u8g2,0x4e00));
}
static void check_name(const char *text) {
    assert(text && *text);
    for (const char *p = text; *p; ) {
        char one[5] = {0};
        unsigned size = mui_canvas_get_utf8_bytes(p);
        assert(size && size < sizeof(one));
        memcpy(one, p, size);
        assert(mui_canvas_get_utf8_advance(&dev.canvas, one)>0);
        p += size;
    }
}
static void check_catalog(void) {
    reset();
    assert(amiibo_list_size == 956);
    for (size_t i = 0; i < amiibo_list_size; ++i)
        check_name(db_amiibo_name_en(&amiibo_list[i]));
    size_t games = 0;
    while (game_list[games].game_id) {
        check_name(db_game_name_en(&game_list[games]));
        ++games;
    }
    assert(games == 83);

    /* Compare every offset with u8g2 despite the different glyph advances. */
    const char *line = "Tatsuhisa “Luke” Kamijō - (II) ! :   3,82 V";
    int advance = mui_canvas_get_utf8_advance(&dev.canvas, line);
    u8g2_SetClipWindow(&dev.u8g2, 13, 13, 123, 26);
    for (int x = 13; x >= 123 - advance; --x) {
        uint8_t reference[sizeof(pixels)];
        memset(pixels, 0, sizeof(pixels));
        assert(u8g2_DrawUTF8(&dev.u8g2, x, 23, line) == advance);
        memcpy(reference, pixels, sizeof(pixels));
        memset(pixels, 0, sizeof(pixels));
        assert(mui_canvas_draw_utf8_clip(&dev.canvas, x, 23, line) == advance);
        assert(!memcmp(reference, pixels, sizeof(pixels)));
    }
    u8g2_SetMaxClipWindow(&dev.u8g2);
}
static mui_list_view_t list = {
    .items = {{ICON_FILE,"Open-Source-Projekt",""}, {ICON_FILE,"GPL-2.0-Lizenz",""},
              {ICON_FOLDER,"ÄÖÜ äöü ß · Sōgetsu",""}, {ICON_SETTINGS,"Menüanzeige","45%"}},
    .canvas_width=128,.canvas_height=51,.first_draw=1,.item_gap=13
};
static void draw_list(int focus, bool at_end) {
    reset();
    mui_canvas_draw_xbm(&dev.canvas,0,0,13,11,ble_status_bitmap[0]);
    draw_voltage(&dev.canvas,true);
    draw_battery(&dev.canvas,true);
    mui_canvas_set_frame(&dev.canvas,0,13,128,51);
    list.focus_index=focus;
    list.text_offset=0;
    mui_list_view_start_text_anim(&list);
    if (at_end && list.text_anim.active) {
        list.text_anim.act_time=list.text_anim.time;
        list.text_offset=mui_list_view_lcd_text_path(&list.text_anim);
    }
    mui_view_t v={&list};
    mui_list_view_on_draw(&v,&dev.canvas);
}
static void battery(unsigned page) {
    reset();
    app_settings_t app={page};
    mui_view_t view={&app};
    settings_battery_draw(&view,&dev.canvas);
}
static void check_rows(void) {
    for(int f=0;f<4;++f) {
        draw_list(f,true);
        for(unsigned y=13;y<64;y++)
            assert(pixel(12,y)==(y>=13+f*13 && y<25+f*13));
    }
    reset();
    list.focus_index=0;
    for(int i=1;i<=80;i++) {
        char label[81];
        memset(label,'u',i); label[i]=0;
        list.items[0].text=label;
        mui_canvas_set_font(&dev.canvas,MUI_FONT_NORMAL);
        int w=mui_canvas_get_utf8_width(&dev.canvas,label);
        mui_canvas_set_font(&dev.canvas,MUI_FONT_SMALL);
        mui_list_view_start_text_anim(&list);
        list.items[0].text="";
        assert(u8g2_GetFont(&dev.u8g2)==MUI_FONT_SMALL);
        assert(list.text_anim.active==(w>110));
        if(w>110) assert(list.text_anim.end_value==110-w);
    }
    for(language=0;language<=1;language++) for(int state=0;state<4;state++) {
        sample_data.valid = state!=0;
        sample_data.lipo = state!=1;
        sample_data.charging = state==3;
        sample_data.age_ms = state ? 65534 : 65535;
        sample_data.adc_counts=4095;
        sample_data.filtered_mv=4200;
        for(unsigned page=0;page<=1;page++) {
            battery(page);
            for(unsigned y=0;y<64;y++)
                for(unsigned x=124;x<128;x++) assert(!pixel(x,y));
            for(unsigned y=0;y<64;y++)
                for(unsigned x=0;x<4;x++) assert(!pixel(x,y));
        }
    }
}

int main(int argc, char **argv) {
    dev.canvas.fb=&dev.u8g2;
    u8g2_GetU8x8(&dev.u8g2)->display_info=&display;
    u8g2_SetupBuffer(&dev.u8g2,pixels,8,u8g2_ll_hvline_vertical_top_lsb,U8G2_R0);
    if(argc>1) {
        if(!strcmp(argv[1],"list")) draw_list(3,false);
        else if(!strcmp(argv[1],"title")) draw_list(0,true);
        else if(!strcmp(argv[1],"catalog")) {
            list.items[0]=(mui_list_item_t){ICON_FILE,"Gakuto Sōgetsu",""};
            list.items[1]=(mui_list_item_t){ICON_FILE,"Tatsuhisa “Luke” Kamijō",""};
            list.items[2]=(mui_list_item_t){ICON_FILE,"Yoshi",""};
            list.items[3]=(mui_list_item_t){ICON_BACK,"[Zurück zu Details]",""};
            draw_list(1,true);
        } else battery(!strcmp(argv[1],"adc"));
        fwrite(pixels,1,sizeof(pixels),stdout);
        return 0;
    }
    check_sources();
    check_catalog();
    check_rows();
    return 0;
}
