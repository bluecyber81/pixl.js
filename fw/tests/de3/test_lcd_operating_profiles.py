"""LCD profiles: actual production policy, failure atomicity and field scope."""
from pathlib import Path
import re, subprocess, tempfile, unittest
from root_host import SRC, function
class OperatingProfiles(unittest.TestCase):
    def test_profile_apply(self):
        text=(SRC/'app/settings/scene/settings_scene_lcd_backlight.c').read_text()
        table=re.search(r'typedef struct \{\s*uint8_t brightness, sleep_seconds, dim_tag;.*?lcd_operating_profiles\[\] = \{.*?\};',text,re.S).group()
        apply=function(text,'apply_lcd_operating_profile')
        code=r'''
#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#define NRF_SUCCESS 0
#define SETTINGS_LOAD_PENDING 0
static int load=1, pwm_error, pwm_calls, standby;
static unsigned updates;
typedef struct {uint8_t lcd_backlight,sleep_timeout_sec,backlight;bool no_sleep_mode;uint8_t unrelated;} data_t;
static data_t d;
typedef struct {unsigned changed_fields;} app_settings_t;
static int settings_load_state(void){return load;}
static int mui_u8g2_set_backlight_level(uint8_t value){(void)value;pwm_calls++;return pwm_error;}
static void ble_set_standby_timeout(uint8_t value){standby=value;}
#define SETTINGS_SET(f,v) do{d.f=(v);updates++;}while(0)
#define APP_SETTINGS_CHANGED(a,f) ((a)->changed_fields|=1u<<offsetof(data_t,f))
'''+table+apply+r'''
int main(void){
app_settings_t a={0}; d=(data_t){99,45,0,false,77}; data_t before=d;
assert(!apply_lcd_operating_profile(&a,3)&&!pwm_calls&&!updates&&!a.changed_fields);
load=0;assert(!apply_lcd_operating_profile(&a,0)&&!pwm_calls&&!updates&&!a.changed_fields);
load=1;pwm_error=1;assert(!apply_lcd_operating_profile(&a,1)&&pwm_calls==1&&!updates&&!a.changed_fields);
assert(!memcmp(&before,&d,sizeof(d)));
pwm_error=0;
const unsigned b[]={30,10,20},s[]={180,60,180},t[]={0xd5,0xd4,0xd4};
for(unsigned i=0;i<3;i++){
a.changed_fields=0;unsigned prev=updates;
assert(apply_lcd_operating_profile(&a,i));
assert(d.lcd_backlight==b[i]&&d.sleep_timeout_sec==s[i]&&d.backlight==t[i]);
assert(d.no_sleep_mode==(i==2)&&d.unrelated==77&&standby==(int)s[i]);
assert(updates==prev+4&&a.changed_fields==15);
}
return 0;}
'''
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'test.c'; path.write_text(code); exe=Path(tmp)/'test'
            subprocess.run(['gcc','-std=c11','-Wall','-Wextra','-Werror','-fsanitize=address,undefined','-fno-omit-frame-pointer','-no-pie',str(path),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
if __name__=='__main__': unittest.main()
