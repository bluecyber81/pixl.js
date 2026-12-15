"""Run production battery code against a fake ADC, CHRG pin, drive and clock."""
import subprocess
import tempfile
import unittest
from pathlib import Path

SRC = Path(__file__).resolve().parents[2] / "application/src"

STUBS = r"""
#include <stdint.h>
#include <stdbool.h>
#include <string.h>
#include <assert.h>
#include "bat.h"
#define APP_TIMER_DEF(n) int n
#define APP_TIMER_TICKS(x) (x)
#define APP_TIMER_CLOCK_FREQ 1000
#define APP_TIMER_CONFIG_RTC_FREQUENCY 0
#define APP_TIMER_MODE_REPEATED 1
#define APP_ERROR_CHECK(rc) assert((rc)==0)
#define NRF_SUCCESS 0
#define NRF_ERROR_INVALID_PARAM 7
#define NRF_ERROR_INVALID_STATE 8
#define VFS_OK 0
#define VFS_ERR_NOOBJ -90
#define VFS_ERR_CRPT -7
#define VFS_ERR_READONLY -30
#define CRITICAL_REGION_ENTER()
#define CRITICAL_REGION_EXIT()
#define CHRG_PIN 4
#define NRF_GPIO_PIN_PULLUP 1
#define NRF_DRV_SAADC_DEFAULT_CONFIG {0}
#define NRF_DRV_SAADC_DEFAULT_CHANNEL_CONFIG_SE(x) {0}
#define NRF_SAADC_OVERSAMPLE_8X 3
#define NRF_SAADC_BURST_ENABLED 1
typedef int ret_code_t;
typedef int16_t nrf_saadc_value_t;
typedef int nrf_drv_saadc_evt_t;
typedef struct { int burst; } nrf_saadc_channel_config_t;
typedef struct { int oversample; } nrf_drv_saadc_config_t;
static uint32_t now;
static int pin=1, adc=2648, samples, reported, cached, writes, removes, recover, readonly;
static struct { int bat_mode, sleep_timeout_sec; } cfg={1,180};
#define settings_get_data() (&cfg)
#define app_timer_cnt_get() now
#define app_timer_cnt_diff_compute(a,b) ((uint32_t)((a)-(b)))
#define nrf_gpio_cfg_input(a,b) ((void)0)
#define nrf_gpio_pin_read(p) pin
#define nrf_drv_saadc_init(c,cb) ((c)->oversample!=3)
#define nrf_drv_saadc_channel_init(a,c) ((c)->burst!=1)
#define nrfx_saadc_sample_convert(a,p) (*(p)=adc,0)
#define nrfx_saadc_channel_uninit(a) ((void)0)
#define nrf_drv_saadc_uninit() ((void)0)
#define app_timer_create(a,b,c) 0
#define app_timer_start(a,b,c) 0
#define runtime_diag_power_sample(v,ok,l,c,s) do { cached=(v); reported=(ok); } while (0)
#define runtime_diag_power_sample_ex(v,ok,l,c,s,r,i) do { samples++; cached=(v); reported=(ok); } while (0)
static int length=VFS_ERR_NOOBJ;
static uint8_t bytes[10];
static int read_file(const char *p,void *b,size_t n){
    assert(!strcmp(p,"/battery.cal"));
    if(length<0)return length;
    if(n>(size_t)length)n=length;
    memcpy(b,bytes,n);
    return n;
}
static bool mounted(void){return true;}
static int erase(const char *p){removes++; length=VFS_ERR_NOOBJ; return 0;}
typedef struct {
    bool (*mounted)(void);
    int (*read_file_data)(const char*,void*,size_t);
    int (*remove_file)(const char*);
} vfs_driver_t;
static vfs_driver_t drive={mounted,read_file,erase};
#define vfs_get_default_driver() (&drive)
#define vfs_packed_read_only() readonly
#define vfs_packed_recovery_required() false
#define vfs_persist_recover(d) recover
static int vfs_persist_write_meta(vfs_driver_t*d,const char*p,const void*b,size_t n,void*m){
    assert(n==8); memcpy(bytes,b,n); length=n; writes++; return n;
}
static int game,exits,flushed,sleeps,boundaries,redraws,after;
static bool game_session_request_exit(void){if(!game)return false; exits++;return true;}
#define mui() NULL
#define mui_update_now(m) do {assert(!game); flushed++; now+=25;} while(0)
#define mui_update(m) redraws++
#define mui_input_modal_boundary() boundaries++
#define mui_fence_input_after_frame() after++
#define go_sleep() sleeps++
typedef struct {unsigned device_test_page, bat_cal_target_mv; bool bat_cal_hold; int bat_cal_state;} app_settings_t;
typedef struct {int key,type;} mui_input_event_t;
enum {INPUT_KEY_LEFT,INPUT_KEY_CENTER,INPUT_KEY_RIGHT,INPUT_TYPE_LONG,INPUT_TYPE_SHORT,INPUT_TYPE_RELEASE,INPUT_TYPE_REPEAT};
#define mui_view_dispatcher_switch_to_view(a,b) ((void)0)
"""

TEST = r"""
static void tick(void){now+=1000;chrg_read(NULL);}
static void press(app_settings_t *a,int key,int type){
    mui_input_event_t event={key,type};
    settings_battery_cal_input(a,&event);
}
int main(int argc,char **argv){
    assert(argc==2);
    chrg_init();
    if(!strcmp(argv[1],"sleep")){
        assert(voltage_mv==3299 && low_count==1);
        for(int i=1;i<29;i++)tick();
        assert(!bat_shutdown_due()); tick(); assert(bat_shutdown_due());
        game=1; app_power_poll(); assert(exits==1 && !flushed && !sleeps);
        now=UINT32_MAX-400; game=0; app_power_poll(); assert(flushed==1 && boundaries==1);
        now+=2999; app_power_poll(); assert(!sleeps);
        now++; app_power_poll(); assert(sleeps==1);
        now+=3000; pin=0; app_power_poll(); assert(sleeps==1);
        tick(); assert(!bat_shutdown_due() && !get_stats());
        app_power_poll(); assert(redraws==1 && boundaries==2 && after==1);
        tick(); assert(get_stats());
    } else if(!strcmp(argv[1],"counter")){
        adc=0; tick(); assert(!sample_valid && !low_count);
        adc=2649; for(int i=0;i<34;i++)tick();
        assert(voltage_mv==3300 && !bat_shutdown_due() && !low_count);
        adc=2648; for(int i=0;i<40;i++)tick();
        assert(bat_shutdown_due());
        cfg.bat_mode=0; tick(); assert(!bat_shutdown_due() && !low_count);
        cfg.bat_mode=1; adc=4096; tick(); assert(!sample_valid && !reported);
        adc=4095; tick(); assert(sample_valid && voltage_mv==5102);
    } else if(!strcmp(argv[1],"protect")){
        assert(!bat_calibration_save(0) && !removes);
        assert(!bat_calibration_save(12810) && writes==1);
        uint8_t valid[8]; memcpy(valid,bytes,8);
        for(int mode=0;mode<7;mode++){
            memcpy(bytes,valid,8);
            length=mode==0?0:mode==1?7:mode==2?9:mode==3?-1:8;
            if(mode==4)bytes[0]^=1;
            if(mode==5)bytes[6]^=1;
            if(mode==6){bytes[4]=bytes[5]=0;bytes[6]=bytes[7]=255;}
            assert(bat_calibration_save(0)!=0 && bat_calibration_save(12000)!=0);
            assert(!removes && writes==1 && bat_calibration_num()==12810);
        }
        memcpy(bytes,valid,8); length=8;
        readonly=1; assert(bat_calibration_save(0)==VFS_ERR_READONLY);
        readonly=0; recover=-1; assert(bat_calibration_save(0)==-1 && !removes);
        recover=0; assert(!bat_calibration_save(12810) && writes==1);
        assert(!bat_calibration_save(0) && removes==1 && !bat_calibration_custom());
    } else if(!strcmp(argv[1],"calibrate")){
        app_settings_t a={.bat_cal_target_mv=3300};
        press(&a,INPUT_KEY_LEFT,INPUT_TYPE_SHORT); assert(a.bat_cal_target_mv==3290);
        press(&a,INPUT_KEY_RIGHT,INPUT_TYPE_SHORT); assert(a.bat_cal_target_mv==3300);
        now+=3001;
        press(&a,INPUT_KEY_CENTER,INPUT_TYPE_SHORT); assert(a.bat_cal_state==BAT_CAL_WAIT && !writes);
        tick(); pin=0;
        press(&a,INPUT_KEY_CENTER,INPUT_TYPE_SHORT); assert(a.bat_cal_state==BAT_CAL_USB && !writes);
        pin=1; int before=samples;
        press(&a,INPUT_KEY_CENTER,INPUT_TYPE_SHORT); assert(a.bat_cal_state==BAT_CAL_SAVED && writes==1);
        assert(samples==before && !reported && !cached && !bat_has_reading());
        tick(); assert(reported && cached==3300);
        bytes[0]=0;
        press(&a,INPUT_KEY_LEFT,INPUT_TYPE_LONG); assert(a.bat_cal_state==BAT_CAL_FILE && !removes);
        adc=0; tick(); press(&a,INPUT_KEY_CENTER,INPUT_TYPE_SHORT);
        assert(a.bat_cal_state==BAT_CAL_WAIT && writes==1);
    } else assert(0);
}
"""


class PowerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        tree = Path(temp.name)
        cls.exe = tree / "power"
        # Compile the actual translation unit with only SDK/platform headers stubbed.
        source = (SRC / "bat.c").read_text()
        for header in source.splitlines():
            if header.startswith('#include "') and header != '#include "bat.h"':
                path = tree / header.split('"')[1]
                path.parent.mkdir(exist_ok=True, parents=True)
                path.touch()
        main = (SRC / "main.c").read_text()
        handler = main[main.index("void app_power_poll(void) {"):]
        ui = (SRC / "app/settings/scene/settings_scene_version.c").read_text()
        states = ui[ui.index("enum { BAT_CAL_IDLE"):ui.index("static void settings_battery_cal_draw")]
        keys = ui[ui.index("static void settings_battery_cal_input"):ui.index("static void settings_battery_draw")]
        code = STUBS + source + "\n#undef BAT_CAL_FILE\n" + handler[:handler.index("\n}") + 2] + "\n" + states + keys + TEST
        subprocess.run(["gcc", "-std=c11", "-O1", "-Werror=implicit-function-declaration",
                        "-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-no-pie",
                        "-DBOARD_LCD", "-DPIXL_RUNTIME_DIAGNOSTICS", "-DVFS_PACKED_LFS_ENABLE",
                        "-I", tree, "-I", SRC, "-x", "c", "-", "-o", cls.exe],
                       input=code, text=True, check=True)

    def test_game_warning_wraparound_sleep_and_charger(self):
        subprocess.run([self.exe, "sleep"], check=True)

    def test_threshold_adc_faults_and_mode_switch(self):
        subprocess.run([self.exe, "counter"], check=True)

    def test_file_ownership_errors_and_idempotence(self):
        subprocess.run([self.exe, "protect"], check=True)

    def test_calibration_ui_and_snapshot(self):
        subprocess.run([self.exe, "calibrate"], check=True)


if __name__ == "__main__":
    unittest.main()
