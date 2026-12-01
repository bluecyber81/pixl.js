"""Actual early selection, retained marker and settings policy; no hardware."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
from test_spi_transactions import function

HERE=Path(__file__).resolve().parent
FW=HERE.parents[1]
SRC=FW/'application/src'

EARLY=r'''
#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#define BOARD_LCD 1
#define VFS_PACKED_LFS_ENABLE 1
#define VFS_OK 0
#define NRF_SUCCESS 0
#define NRF_ERROR_INVALID_STATE 8
#define BUTTON_1 5
#define BUTTON_3 7
#define BUTTON_PULL 3
#define BUTTONS_ACTIVE_STATE 0
#define READ_ONLY_MAGIC UINT32_C(0x524f4e52)
typedef int ret_code_t;
static volatile uint32_t m_read_only_magic,m_read_only_inverse;
static unsigned configured,delays,begin_calls,buttons;
static bool after_delay;
static int begin_result;
static void nrf_gpio_cfg_input(unsigned pin,unsigned pull){assert((pin==5||pin==7)&&pull==3);configured++;}
static unsigned nrf_gpio_pin_read(unsigned pin){return (buttons>>((after_delay?2:0)+(pin==7)))&1;}
static void nrf_delay_ms(unsigned ms){assert(ms==5);after_delay=true;delays++;}
static int vfs_packed_begin_read_only(void){begin_calls++;return begin_result;}
@ACTUAL@
int main(void) {
 unsigned cases=0;
 for(unsigned retained=0;retained<4;retained++)for(unsigned keys=0;keys<16;keys++)for(unsigned fail=0;fail<2;fail++) {
  m_read_only_magic=retained&1?READ_ONLY_MAGIC:0;
  m_read_only_inverse=retained&2?~READ_ONLY_MAGIC:0;
  configured=delays=begin_calls=0;buttons=keys;after_delay=false;begin_result=fail?-1:0;
  bool requested=retained||keys==0;
  int result=select_read_only_before_storage();
  assert(result==((requested&&fail)?NRF_ERROR_INVALID_STATE:NRF_SUCCESS));
  assert(configured==2&&delays==((keys&3)==0)&&begin_calls==requested);
  assert(cache_read_only_requested()==requested);
  if(requested)assert(m_read_only_magic==READ_ONLY_MAGIC&&m_read_only_inverse==~READ_ONLY_MAGIC);
  cases++;
 }
 cache_request_read_only(true);assert(cache_read_only_requested());
 /* Each intermediate aligned store stays protected until explicit full clear. */
 m_read_only_magic=0;assert(cache_read_only_requested());
 m_read_only_inverse=0;assert(!cache_read_only_requested());
 m_read_only_magic=READ_ONLY_MAGIC;assert(cache_read_only_requested());
 cache_request_read_only(false);assert(!cache_read_only_requested());
 printf("PASS %u early selection/debounce/partial-retained/reset-error combinations\n",cases);
}
'''

SETTINGS=r'''
static bool protected_mode;
static unsigned inspected,replayed,read_count,reset_count;
bool vfs_packed_read_only(void){return protected_mode;}
bool vfs_packed_recovery_required(void){return protected_mode;}
void vfs_packed_probe_read_only_journal(void){assert(protected_mode);inspected++;}
int main(void) {
 for(unsigned fail=0;fail<4;fail++) {
  reset();inspected=replayed=read_count=reset_count=0;protected_mode=true;
  available=false;mount_success=fail!=1;no_driver=fail==2;read_error=fail==3?-5:0;
  stored[1]=75;stored[12]=1;unsigned char before[64];memcpy(before,stored,64);
  int result=settings_init();assert(result!=0);
  assert(!inspected&&!replayed&&!read_count&&!writes);
  assert(!memcmp(&m_settings_data,&def_settings_data,sizeof(m_settings_data)));
  assert(!m_settings_save_allowed&&!m_settings_file_absent);
  assert(settings_save()!=0 && settings_retry_load()!=0 && settings_reset()!=0);
  assert(!writes&&!read_count&&!reset_count&&!memcmp(before,stored,64));
 }
 protected_mode=false;reset();inspected=replayed=read_count=reset_count=0;
 stored[1]=75;assert(settings_init()==0&&replayed==1&&read_count==1&&!inspected);
 assert(m_settings_data.sleep_timeout_sec==75);
 SETTINGS_SET(sleep_timeout_sec,60);assert(settings_save()==0&&writes==1);
 puts("PASS full settings.c: protected init/retry/save/reset have no settings reads, replay or writes; normal mode still persists");
}
'''

def build_run(code,headers=None):
    with tempfile.TemporaryDirectory(prefix='ro-boot702-') as name:
        tmp=Path(name)
        for path,body in (headers or {}).items():
            p=tmp/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(body)
        (tmp/'test.c').write_text(code)
        cmd=['gcc','-std=c11','-O1','-g','-fshort-enums','-Wall','-Wextra','-Werror','-Wno-unused-parameter',
             '-DBOARD_LCD','-DVFS_PACKED_LFS_ENABLE','-I',str(tmp),'-I',str(SRC),'-I',str(SRC/'mod/vfs'),'-I',str(SRC/'mod/ble'),
             str(tmp/'test.c'),'-o',str(tmp/'test')]
        result=subprocess.run(cmd,capture_output=True,text=True);assert not result.returncode,result.stdout+result.stderr
        result=subprocess.run([str(tmp/'test')],capture_output=True,text=True);assert not result.returncode,result.stdout+result.stderr
        return result.stdout

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);args=ap.parse_args()
    main=(SRC/'main.c').read_text();cache=(SRC/'mod/cache.c').read_text()
    early=EARLY.replace('@ACTUAL@','\n'.join([function(cache,'cache_read_only_requested'),function(cache,'cache_request_read_only'),function(main,'select_read_only_before_storage')]))
    entry=function(main,'main');assert entry.index('select_read_only_before_storage()')<entry.index('hal_spi_bus_init()')<entry.index('settings_init()')
    fixture=(FW/'tests/de2/test_settings.py').read_text().split("    program = r'''",1)[1].split('int main(void) {',1)[0]
    fixture=fixture.replace('SOURCE_FILE',str(SRC/'mod/settings.c'))
    fixture=fixture.replace('static int recovery_result;','static int recovery_result;\nstatic unsigned inspected,replayed,read_count,reset_count;')
    fixture=fixture.replace('(void)d;return recovery_result;','(void)d;replayed++;return recovery_result;')
    fixture=fixture.replace('    (void)name;\n    if (read_error)','    (void)name; read_count++;\n    if (read_error)')
    fixture=fixture.replace('(void)n; return remove_result;','(void)n;reset_count++;return remove_result;')
    settings=fixture+SETTINGS.replace('static unsigned inspected,replayed,read_count,reset_count;','')
    headers={'boards.h':'','tag_helper.h':'','app_amiibolink.h':'#include "ble_amiibolink.h"\n',
             'i18n/language.h':'typedef enum { LANGUAGE_DE_DE, LANGUAGE_EN_US, LANGUAGE_COUNT } Language;\n',
             'nrf_log.h':'#define NRF_LOG_INFO(...) ((void)0)\n#define NRF_LOG_WARNING(...) ((void)0)\n',
             'nrf_error.h':'#define NRF_SUCCESS 0\n#define NRF_ERROR_NOT_SUPPORTED 1\n#define NRF_ERROR_INVALID_STATE 2\n'}
    report=dict(deviceAccess=False,earlyOrderVerified=True,early=build_run(early),settings=build_run(settings,headers),passed=True,
                sourceHashes={str(p.relative_to(FW)):hashlib.sha256(p.read_bytes()).hexdigest() for p in
                              [SRC/'main.c',SRC/'mod/cache.c',SRC/'mod/settings.c']})
    args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(report,indent=2)+'\n');print(report['early']+report['settings'])
