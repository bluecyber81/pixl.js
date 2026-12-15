"""App731 host regression tests. Compile real source with fake peripherals."""
import os
from pathlib import Path
import tempfile
import unittest
import subprocess

APP = Path(__file__).resolve().parents[2] / "application/src"


def part(name, start, end=None):
    text = (APP / name).read_text(encoding="utf-8")
    a = text.index(start)
    return text[a: text.index(end, a) if end else len(text)]


def exercise(code):
    with tempfile.TemporaryDirectory() as work:
        source = Path(work) / "probe.c"
        source.write_text(r'''
#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#define BOARD_LCD 1
#define CRITICAL_REGION_ENTER()
#define CRITICAL_REGION_EXIT()
''' + code, encoding="utf-8")
        exe = source.with_suffix(".out")
        arm = os.getenv("PIXL_ARM32") == "1"
        flags = ["-static"] if arm else ["-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-no-pie"]
        subprocess.run(["arm-linux-gnueabihf-gcc" if arm else "gcc", "-std=c11", "-O1",
                        "-Wall", "-Wextra", "-Werror", *flags, "-I", APP, source, "-o", exe],
                       check=True, timeout=40)
        subprocess.run((["qemu-arm"] if arm else []) + [exe], check=True, timeout=30)


class App731(unittest.TestCase):
    def test_import_staging_and_failed_save(self):
        tag = "ntag/ntag_emu_v2.c"
        link = "mod/ble/ble_amiibolink.c"
        exercise(r'''
#include "ntag/ntag_def.h"
#include "mod/ble/ble_amiibolink.h"
typedef void *ntag_update_cb_t;
''' + part(tag, "typedef struct {", "static const uint8_t NTAG215_Version") + r'''
static bool refuse;
static bool ntag_emu_prepare_change(void) { return !refuse; }
static bool ntag_emu_save_pending(void) { return ntag_emu.save_failed; }
static void ntag_emu_set_uuid_only(const ntag_t *tag) { assert(tag == &ntag_emu.ntag); }
''' + part(tag, "static void publish_tag(", "void ntag_emu_set_uuid_only(")
            + part(link, "#ifdef AMIIBOLINK_COMPACT_215", "/* The buffer helpers")
            + part(link, "void ble_amiibolink_reset_transfer(", "void ble_amiibolink_set_event_handler(")
            + r'''
static unsigned callbacks;
static bool save_failure;
static bool event(void *ctx, ble_amiibolink_event_type_t t, uint8_t *bytes, size_t size) {
    (void)ctx;
    assert(t==BLE_AMIIBOLINK_EVENT_TAG_UPDATED && size==540);
    assert(!m_transfer_active && !m_data_pos && bytes!=ntag_emu.ntag.data);
    assert(memcmp(bytes,ntag_emu.ntag.data,size)==0);
    callbacks++;
    if (save_failure) ntag_emu.save_failed=true;
    return !save_failure;
}
int main(void) {
    uint8_t wire[2048];
    memset(wire, 0xa5, sizeof(wire));
    assert(sizeof(m_link_bytes)==572 && sizeof(ntag_emu.ntag.data)==2048);
    m_event_handler=event;
    for (size_t len=0;len<=573;len++) {
        memset(&ntag_emu.ntag,0xcd,sizeof(ntag_t));
        unsigned saved=callbacks;
        link_begin_transfer();
        if (len>572) {assert(!link_append(wire,len)); continue;}
        size_t half=len/2;
        assert(link_append(wire,half) && link_append(wire+half,len-half));
        bool valid=len==532 || len==540 || len==572;
        assert(link_commit_transfer()==valid && callbacks==saved+(unsigned)valid);
        if (!valid) {assert(ntag_emu.ntag.data[0]==0xcd);continue;}
        assert(!link_commit_transfer());
        assert(!memcmp(ntag_emu.ntag.data,wire,len));
        for(size_t i=len;i<2048;i++) assert(!ntag_emu.ntag.data[i]);
        for(size_t i=0;i<128;i++) assert(!ntag_emu.ntag.notes[i]);
        assert(!ntag_emu.ntag.read_only && ntag_emu.ntag.type==NTAG_215);
    }
    link_begin_transfer();
    assert(!link_append(wire,2048) && !link_append(wire,SIZE_MAX));
    assert(!ntag_emu_import_215(wire,2048) && !ntag_emu_import_215(NULL,540));
    ntag_t full={.type=NTAG_I2C_PLUS_2K};
    full.data[2047]=22;
    assert(ntag_emu_set_tag(&full) && ntag_emu.ntag.data[2047]==22);
    assert(link_append(wire,540));
    refuse=true;
    assert(!link_commit_transfer() && m_transfer_active && ntag_emu.ntag.data[2047]==22);
    refuse=false;
    save_failure=true;
    assert(!link_commit_transfer() && !m_transfer_active && ntag_emu_save_pending());
    ble_amiibolink_reset_transfer();
    assert(!link_append(wire,1));
}
''')

    def test_ble_queue_copy_and_reset(self):
        exercise(r'''
#include "mod/ble/ble_work.h"
#define RUNTIME_DIAG_QUEUE_OVERFLOW 1
#define RUNTIME_DIAG_PROTOCOL 2
static unsigned abort_reason, rx_calls, tx_calls;
static void runtime_diag_ble_abort(unsigned reason) {abort_reason=reason;}
''' + part("mod/ble/ble_work.c", "typedef struct {") + r'''
static void tx(void) {tx_calls++;}
static void rx(const uint8_t *p,size_t n) {
    rx_calls++;
    for (size_t i=0;i<n;i++) assert(p[i]==(uint8_t)i);
    if(n==247) {
        uint8_t next[247]={0};
        ble_work_disconnected(); ble_work_connected();
        assert(ble_work_receive(next,247));
        for(size_t i=0;i<n;i++) assert(p[i]==(uint8_t)i);
        ble_work_disconnected();
    }
}
int main(void) {
    uint8_t b[248]; for(size_t i=0;i<248;i++)b[i]=(uint8_t)i;
    ble_work_set_handlers(rx,tx); ble_work_connected(); ble_work_process(NULL);
    for(size_t i=0;i<=247;i++) {
        assert(ble_work_receive(b,i)); assert(ble_work_tx_ready());
        ble_work_process(NULL);
    }
    assert(rx_calls==248 && tx_calls==247);
    ble_work_connected();
    assert(!ble_work_receive(b,248) && abort_reason==2);
    ble_work_process(NULL); ble_work_connected();
    for(unsigned i=0;i<4;i++) assert(ble_work_receive(b,1));
    assert(!ble_work_tx_ready() && abort_reason==1);
}
''')

    def test_sfdp_valid_missing_and_malformed(self):
        exercise(r'''
#define NRF_SUCCESS 0
static bool m_read_ready;
static uint32_t m_cached_jedec;
static unsigned calls, fail;
static uint8_t raw[32]={'S','F','D','P',6,1,0,255,0,6,1,9,16,0,0,255,
    0,0,0,0,255,255,255,0};
static int hal_spi_flash_write_read(uint8_t *cmd,unsigned n,uint8_t *out,unsigned count) {
    ++calls;
    assert(n==5 && cmd[0]==0x5a && !cmd[1] && !cmd[2] && !cmd[4]);
    assert(cmd[3]+count<=32);
    if(calls==fail) return 1;
    memcpy(out, raw+cmd[3],count);
    return 0;
}
''' + part("hal/hal_spi_flash.c", "static bool sfdp_read(", "#endif") + r'''
int main(void) {
    assert(!hal_spi_flash_sfdp_bytes() && !calls);
    m_cached_jedec=0x03eb6015;
    assert(!hal_spi_flash_sfdp_bytes() && !calls);
    m_read_ready=true;
    assert(hal_spi_flash_sfdp_bytes()==2097152 && calls==2);
    fail=calls+2; assert(!hal_spi_flash_sfdp_bytes());
    raw[20]=24; raw[21]=raw[22]=0; raw[23]=128;
    assert(hal_spi_flash_sfdp_bytes()==2097152);
    raw[20]=255; assert(!hal_spi_flash_sfdp_bytes());
    raw[12]=1; unsigned before=calls;
    assert(!hal_spi_flash_sfdp_bytes() && calls==before+1);
    raw[0]=0; assert(!hal_spi_flash_sfdp_bytes());
}
''')

    def test_ten_second_wait_with_rtc_wrap(self):
        exercise(r'''
static uint32_t ticks;
#define app_timer_cnt_get() ticks
#define app_timer_cnt_diff_compute(a,b) (((a)-(b))&0xffffffu)
#define APP_TIMER_TICKS(ms) ((ms)*16u)
''' + part("mod/runtime_diag.c", "/* The 10 s sample", "#endif") + r'''
int main(void) {
    assert(runtime_diag_wait_percent()==255 && !runtime_diag_wait_end());
    ticks=0xffff00;
    runtime_diag_wait_start();
    for(unsigned i=0;i<10;i++) {
        ticks=(ticks+4000)&0xffffff;
        runtime_diag_wait_begin();
        ticks=(ticks+12000)&0xffffff;
        assert(runtime_diag_wait_end()==(i==9));
    }
    assert(runtime_diag_wait_percent()==75 && !runtime_diag_wait_end());
    runtime_diag_wait_start(); runtime_diag_wait_begin(); ticks+=16*16000;
    assert(runtime_diag_wait_end() && runtime_diag_wait_percent()==255);
}
''')

    def test_lcd_temperature_hysteresis_and_recovery(self):
        exercise(r'''
static bool m_settings_slider, m_temperature_auto, m_temperature_page, fail;
static uint8_t m_contrast_step;
static uint32_t m_temperature_tick, now, redraws, samples;
static uint8_t sent;
typedef struct { int u8g2; } mui_t;
static mui_t ui;
#define mui() (&ui)
#define u8g2_SetContrast(p,c) do { assert((p)==&ui.u8g2); sent=(c)>>2; } while(0)
#define mui_update(p) do { assert((p)==&ui); ++redraws; } while(0)
#define app_timer_cnt_diff_compute(a,b) (((a)-(b))&0xffffffu)
#define APP_TIMER_TICKS(ms) ((ms)*16u)
static int16_t m_temperature_c;
static int8_t m_contrast_offset;
static int32_t temp;
#define app_timer_cnt_get() now
#define nrf_sdh_is_enabled() true
#define NRF_SUCCESS 0
static int sd_temp_get(int32_t *p) {++samples;*p=temp;return fail;}
static struct {uint8_t oled_contrast;} config={60};
#define settings_get_data() (&config)
#define MUI_CONTRAST_MIN_PERCENT 45
void mui_u8g2_set_contrast_level(uint8_t);
''' + part("mui/mui_contrast.h","static inline uint8_t mui_contrast_percent", "#endif")
            + part("mui/mui_u8g2.c","static int8_t temperature_offset(", "#endif")
            + part("mui/mui_u8g2.c","void mui_u8g2_set_contrast_level(", "void mui_u8g2_set_flip_display(")
            + part("mui/mui_u8g2.c","void mui_u8g2_poll_dim(", "    static uint32_t failed_tick;")
            + r'''
}
static void advance(bool sleep) {
    now=(now+APP_TIMER_TICKS(30000)) & 0xffffffu;
    mui_u8g2_poll_dim(sleep);
}
int main(void) {
    int16_t degrees; uint8_t step;
    mui_u8g2_set_contrast_level(60);
    temp=4*3; mui_lcd_temperature_mode(false);
    assert(!mui_lcd_temperature_status(&degrees,&step) && step==37 && degrees==3);
    mui_lcd_temperature_mode(true);
    assert(mui_lcd_temperature_status(&degrees,&step) && step==39 && m_contrast_offset==2);
    temp=4*7; refresh_temperature(); assert(m_contrast_offset==2);
    temp=4*8; refresh_temperature(); assert(m_contrast_offset==1);
    temp=4*18; refresh_temperature(); assert(!m_contrast_offset);
    temp=4*46; refresh_temperature(); assert(m_contrast_offset==-2);
    temp=4*43; refresh_temperature(); assert(m_contrast_offset==-2);
    temp=4*41; refresh_temperature(); assert(m_contrast_offset==-1);
    fail=true; refresh_temperature();
    assert(!m_contrast_offset && m_temperature_c==INT16_MIN);
    fail=false; temp=-12; mui_lcd_temperature_mode(true);
    assert(m_contrast_offset==2);
    mui_lcd_temperature_mode(false); assert(!m_contrast_offset);

    /* The displayed value is the clipped 6-bit command, including plateaus. */
    const int degrees_c[]={-40,10,24,36,85};
    for (unsigned base=45;base<=100;++base) {
        config.oled_contrast=base;
        for (int d=2;d>=-2;--d) {
            mui_lcd_temperature_mode(false);
            mui_u8g2_set_contrast_level(base);
            temp=4*degrees_c[2-d];
            mui_lcd_temperature_mode(true);
            assert(mui_lcd_temperature_status(&degrees,&step) && m_contrast_offset==d);
            int clipped=(int)base+d;
            if(clipped<45) clipped=45;
            if(clipped>100) clipped=100;
            assert(step==sent && step==((clipped-1)*255/99)/4);
        }
    }

    /* Refresh only changing readings on the visible page, also across RTC wrap. */
    config.oled_contrast=80;
    temp=4*24; now=0xffff00u;
    mui_lcd_temperature_page(true);
    assert(m_contrast_step==50);
    unsigned count=samples;
    temp=4*36;
    now=(now+APP_TIMER_TICKS(30000)-1)&0xffffffu;
    mui_u8g2_poll_dim(false); assert(samples==count && !redraws);
    ++now; mui_u8g2_poll_dim(false);
    assert(samples==count+1 && redraws==1 && m_contrast_step==50 && m_contrast_offset==-1);
    advance(false); assert(redraws==1);
    temp=4*46;
    advance(true); assert(redraws==1);
    m_settings_slider=true; advance(false); assert(redraws==1);
    m_settings_slider=false; mui_u8g2_poll_dim(false); assert(redraws==2 && sent==49);
    fail=true; advance(false); assert(redraws==3 && sent==50);
    advance(false); assert(redraws==3);
    fail=false; advance(false); assert(redraws==4 && sent==49);
    mui_lcd_temperature_page(false);
    temp=4*2; advance(false); assert(redraws==4 && sent==52);
    mui_lcd_temperature_mode(false);
    count=samples; advance(false);
    assert(!m_contrast_offset && sent==50 && redraws==4 && samples==count);
}
''')


if __name__ == "__main__":
    unittest.main()
