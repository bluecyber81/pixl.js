"""Actual read-only PXST v5 profile state machine; no hardware timing claim."""
from pathlib import Path
import tempfile, subprocess
HERE = Path(__file__).resolve().parent
SRC = HERE.parents[1] / 'application/src/mod'

def main():
    with tempfile.TemporaryDirectory() as temp:
        p = Path(temp)
        (p/'app_util_platform.h').write_text('#define CRITICAL_REGION_ENTER() do {\n#define CRITICAL_REGION_EXIT() } while(0)\n')
        (p/'mui_mem.h').write_text('#include <stdint.h>\ntypedef struct {uint32_t total_size,free_size,free_biggest_size;} mui_mem_monitor_t;\nstatic inline void mui_mem_monitor(mui_mem_monitor_t *m){*m=(mui_mem_monitor_t){0};}\n')
        (p/'app_timer.h').write_text('#include <stdint.h>\n#define APP_TIMER_CONFIG_RTC_FREQUENCY 1u\n#define APP_TIMER_CLOCK_FREQ 32768u\nextern uint32_t now;\nstatic inline uint32_t app_timer_cnt_get(void){return now;}\nstatic inline uint32_t app_timer_cnt_diff_compute(uint32_t a,uint32_t b){return (a-b)&0xffffffu;}\n')
        (p/'check.c').write_text(r'''
#include <assert.h>
#include <stdio.h>
#include <string.h>
#include "runtime_diag.h"
uint32_t now;
#include "runtime_diag.c"
static uint32_t word(const uint8_t*p){return (uint32_t)p[0]|(uint32_t)p[1]<<8|(uint32_t)p[2]<<16|(uint32_t)p[3]<<24;}
int main(void){
 uint8_t out[113], before[113];
 memset(out,0xa5,sizeof out);
 assert(!runtime_diag_startup_profile_snapshot(out,111));
 assert(out[0]==0xa5 && out[112]==0xa5);
 assert(runtime_diag_startup_profile_snapshot(out,112));
 assert(out[4]==5 && out[5]==112 && word(out+84)==4 && word(out+88)==16384);
 assert(out[112]==0xa5 && runtime_diag_profile_begin()==UINT32_MAX);
 runtime_diag_mount_begin(); runtime_diag_mount_scan_begin();
 now=0xfffff0; uint32_t t=runtime_diag_profile_begin();
 now=0x10; runtime_diag_profile_end(MOUNT_PROFILE_FLASH_READ,t);
 now=0x20; t=runtime_diag_profile_begin();now+=11;runtime_diag_profile_end(MOUNT_PROFILE_CRC,t);
 now=0x40; t=runtime_diag_profile_begin();now+=7;runtime_diag_profile_end(MOUNT_PROFILE_INDEX,t);
 now=0x50; t=runtime_diag_profile_begin();now+=3;runtime_diag_profile_end(MOUNT_PROFILE_FLASH_WAIT,t);
 runtime_diag_profile_end(MOUNT_PROFILE_COUNT,t);
 runtime_diag_profile_end(MOUNT_PROFILE_FLASH_READ,UINT32_MAX);
 assert(runtime_diag_startup_profile_snapshot(out,112) && word(out+84)==4);
 runtime_diag_mount_complete(0,100,26,26,256);
 assert(runtime_diag_startup_profile_snapshot(out,112) && word(out+84)==5);
 assert(word(out+92)==3 && word(out+96)==32 && word(out+100)==11 && word(out+104)==7 && word(out+108)==1);
 memcpy(before,out,sizeof out);
 runtime_diag_profile_end(MOUNT_PROFILE_FLASH_READ,t);
 assert(runtime_diag_startup_profile_snapshot(out,112) && !memcmp(before,out,112));
 runtime_diag_mount_begin();runtime_diag_mount_scan_begin();
 mount_profile.ticks[MOUNT_PROFILE_FLASH_READ]=UINT32_MAX-1;
 mount_profile.read_calls=UINT32_MAX;
 now=100;t=runtime_diag_profile_begin();now=103;runtime_diag_profile_end(MOUNT_PROFILE_FLASH_READ,t);
 runtime_diag_mount_complete(-5,5,0,0,0);
 assert(runtime_diag_startup_profile_snapshot(out,112) && word(out+84)==7);
 assert(word(out+96)==UINT32_MAX && word(out+108)==UINT32_MAX);
 assert(word(out+100)==0 && word(out+104)==0);
 runtime_diag_mount_begin();runtime_diag_mount_complete(-4,0,0,0,0);
 assert(runtime_diag_startup_profile_snapshot(out,112) && word(out+84)==4 && word(out+108)==0);
 puts("PASS PXST v5: bounds, RTC wrap, overlapping metrics, saturation, incomplete/reset/failure and read-only snapshot");
 return 0;
}
''')
        subprocess.run(['gcc','-std=c11','-O1','-g','-Wall','-Wextra','-Werror','-fsanitize=address,undefined','-fno-sanitize-recover=all','-no-pie','-DBOARD_LCD','-DPIXL_RUNTIME_DIAGNOSTICS=1','-DPIXL_MOUNT_PROFILE_DIAGNOSTICS=1','-I'+str(p),'-I'+str(SRC),str(p/'check.c'),'-o',str(p/'check')],check=True)
        subprocess.run([str(p/'check')],check=True)
if __name__=='__main__':main()
