"""Render the production diagnostic screens with u8g2 and fixed test values."""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from test_app730_layout import APP, U8, MUI, block


def render(folder):
    source = (APP / "app/settings/scene/settings_scene_version.c").read_text(encoding="utf-8")
    main = r'''
#include <stdio.h>
#include <assert.h>
#include "mui_conf.h"
#include "mui_canvas.h"
#include "mod/fault_note.h"
extern const uint8_t allmiibo_song12_de_en[];
typedef struct {uint32_t device_test_page, sfdp_bytes;} app_settings_t;
typedef struct {uint32_t free_size, free_biggest_size;} mui_mem_monitor_t;
#define mui_mem_monitor(x) (*(x)=(mui_mem_monitor_t){10240,9830})
static const fault_note_t sdk={FAULT_NOTE_SDK,0xdeadbeef,0x7ffff,0xf00,0x40000000};
static const fault_note_t hard={FAULT_NOTE_HARD,0,0,0xa0,0x40000000};
static const fault_note_t no_fault={0};
static unsigned which;
#define fault_note_previous() (which==0 ? &no_fault : which==1 ? &sdk : &hard)
#define runtime_diag_reset_flags() 0x1234abcd
#define runtime_diag_wait_percent() (which ? 255 : 100)
#define runtime_diag_stack_free() (which ? UINT32_MAX : 6376u)
static bool mui_lcd_temperature_status(int16_t *d,uint8_t *step){
    const int16_t samples[]={24, INT16_MIN, -40, 85, 36};
    const uint8_t steps[]={50, 50, 63, 28, 50};
    *d=samples[which]; *step=steps[which]; return which!=0;
}
static unsigned hal_spi_flash_cached_jedec(uint8_t *id){
    id[0]=0xeb;id[1]=0x60;id[2]=0x15;return which!=1;
}
static void checked_text(mui_canvas_t *c, uint8_t x, uint8_t y, const char *s) {
    unsigned w=mui_canvas_get_utf8_width(c,s);
    if(w+x>126) fprintf(stderr,"Layout overflow %s (%u)\n",s,w);
    assert(w && w+x<=126);
    mui_canvas_draw_utf8(c,x,y,s);
}
#define mui_canvas_draw_utf8 checked_text
'''
    main += block(source, "enum { TEST_RAM", "static const char *device_test_remote_status")
    main += block(source, "static void device_test_footer", "static void device_test_light_draw")
    main += block(source, "static void device_more_draw", "static void device_test_draw")
    main += r'''
int main(void) {
    u8g2_t u={0}; mui_canvas_t c={.fb=&u};
    static const u8x8_display_info_t display={.tile_width=16,.tile_height=8,.pixel_width=128,.pixel_height=64};
    uint8_t pixels[1024];
    u8g2_GetU8x8(&u)->display_info=&display;
    u8g2_SetupBuffer(&u,pixels,8,u8g2_ll_hvline_vertical_top_lsb,U8G2_R0);
    for(unsigned lang=0;lang<2;lang++)for(which=0;which<5;which++)
        for(unsigned page=TEST_RAM;page<=TEST_FLASH;page++){
            memset(pixels,0,sizeof(pixels));
            mui_canvas_set_draw_color(&c,1);
            mui_canvas_set_frame(&c,0,0,128,64);
            app_settings_t app={page,which==1 ? 0u : 2097152u};
            device_more_draw(&app,&c,lang==0);
            fwrite(pixels,1,sizeof(pixels),stdout);
        }
}
'''
    harness = folder / "test.c"
    harness.write_text(main, encoding="utf-8")
    exe = folder / "host"
    flags = ["-DMUI_COMMON_H", "-DMUI_U8G2_H", "-DBOARD_LCD", "-DLCD_SCREEN",
             "-include", "stdbool.h", "-include", "string.h", "-include", "u8g2.h",
             "-I", U8, "-I", MUI, "-I", APP]
    if os.getenv("PIXL_SANITIZE") == "1":
        flags += ["-fsanitize=address,undefined","-fno-sanitize-recover=all","-no-pie"]
    c = [U8 / (n+".c") for n in ("u8g2_font","u8g2_setup","u8g2_hvline","u8g2_ll_hvline",
                                "u8g2_box","u8g2_circle","u8g2_bitmap","u8g2_intersection","u8x8_8x8")]
    c += [MUI / (n+".c") for n in ("mui_canvas","allmiibo_song12_de_en","u8g2_font_likeminecraft_te")]
    subprocess.run(["gcc","-O1","-ffunction-sections","-fdata-sections",*flags,*c,harness,
                    "-Wl,--gc-sections","-o",exe],check=True)
    return subprocess.check_output([exe])


class DiagnosticScreens(unittest.TestCase):
    def test_temperature_page_lifecycle(self):
        from test_app731_ram import exercise, part
        path = "app/settings/scene/settings_scene_version.c"
        exercise(r'''
enum { INPUT_KEY_LEFT, INPUT_KEY_CENTER, INPUT_KEY_RIGHT };
enum { INPUT_TYPE_PRESS, INPUT_TYPE_RELEASE, INPUT_TYPE_SHORT, INPUT_TYPE_LONG };
typedef struct { unsigned key, type; } mui_input_event_t;
typedef struct { void *user_data; } mui_view_t;
typedef struct {
    unsigned tested_keys, held_keys, released_keys, device_test_page;
    unsigned backlight_target, backlight_error, sfdp_bytes;
} app_settings_t;
static unsigned subscriptions, restores, reads, starts;
static bool automatic;
static void mui_lcd_temperature_page(bool visible) {
    assert(subscriptions != visible); subscriptions=visible;
}
static void mui_lcd_temperature_mode(bool enable) { assert(subscriptions); automatic=enable; }
static unsigned mui_u8g2_backlight_restore(void) { ++restores; return 0; }
static unsigned mui_u8g2_backlight_preview(unsigned v) { assert(v==5 || v==100); return 0; }
static unsigned hal_spi_flash_sfdp_bytes(void) { ++reads; return 2097152; }
static void runtime_diag_wait_start(void) { ++starts; }
#define mui_view_dispatcher_switch_to_view(d,id) device_test_exit(view)
''' + part(path, "enum { TEST_RAM", "static const char *device_test_remote_status")
            + part(path, "void settings_device_test_restore", "static void device_test_footer")
            + part(path, "static void device_test_input", "/* A cached snapshot")
            + r'''
static app_settings_t app;
static mui_view_t view={&app};
static void tap(unsigned key) {
    device_test_input(&view,&(mui_input_event_t){key,INPUT_TYPE_PRESS});
    device_test_input(&view,&(mui_input_event_t){key,INPUT_TYPE_RELEASE});
    device_test_input(&view,&(mui_input_event_t){key,INPUT_TYPE_SHORT});
}
int main(void) {
    for(unsigned visit=0;visit<3;visit++) {
        const unsigned sequence[]={1,2,TEST_RAM,TEST_FAULT,TEST_FLASH};
        for(unsigned j=0;j<5;j++) {
            assert(!subscriptions);
            tap(INPUT_KEY_CENTER);
            assert(app.device_test_page==sequence[j]);
            if(sequence[j]==TEST_RAM) tap(INPUT_KEY_RIGHT);
        }
        assert(subscriptions==1 && starts==visit+1 && reads==visit+1 && restores==visit+1);
        device_test_input(&view,&(mui_input_event_t){INPUT_KEY_CENTER,INPUT_TYPE_SHORT});
        assert(subscriptions);
        tap(INPUT_KEY_RIGHT); assert(automatic);
        if(visit==0) tap(INPUT_KEY_CENTER);
        if(visit==1) device_test_input(&view,&(mui_input_event_t){INPUT_KEY_CENTER,INPUT_TYPE_LONG});
        if(visit==2) {
            tap(INPUT_KEY_LEFT);
            settings_device_test_restore(&app); /* App kill */
        }
        assert(!subscriptions && !app.device_test_page && automatic==(visit!=2));
    }
}
''')

    def test_device_pages(self):
        with tempfile.TemporaryDirectory() as tmp:
            pixels = render(Path(tmp))
            self.assertEqual(len(pixels), 30*1024)
            for lang in range(2):
                pages = [(lang*15 + sample*3 + 2)*1024 for sample in range(5)]
                self.assertEqual(len({pixels[i:i+1024] for i in pages}), 5)
            self.assertEqual(len(set(pixels[i:i+1024] for i in range(0,3072,1024))), 3)


if __name__ == "__main__":
    unittest.main()
