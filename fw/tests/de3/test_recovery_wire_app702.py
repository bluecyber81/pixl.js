"""Complete VFS protocol TU plus actual runtime: PXRO/import and DFU guards."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
from test_spi_transactions import function

HERE=Path(__file__).resolve().parent
FW=HERE.parents[1]
SRC=FW/'application/src'

MAIN=r'''
#include "df_proto_info.h"
static bool hal_locked,retained;
static unsigned inspection_calls;
static uint8_t inspection_state=1;
static int32_t inspection_result;
void hal_spi_flash_lock_writes(void){hal_locked=true;}
bool hal_spi_flash_writes_locked(void){return hal_locked;}
bool cache_read_only_requested(void){return retained;}
int32_t vfs_persist_inspect(vfs_driver_t*d,uint8_t*s){CHECK(d==&vfs_driver_fs);*s=inspection_state;inspection_calls++;return inspection_result;}
bool vfs_packed_gc_diagnostic(uint8_t*p,size_t n){(void)p;(void)n;return false;}
static bool dfu_pending;
@DFU@
int main(void) {
 reset();df_frame_t q={.cmd=0x1c,.length=2,.data={'E',3}};
 request(q);CHECK(response.status==0 && response.length==16 && !memcmp(response.data,"PXRO",4));
 CHECK(response.data[4]==1&&response.data[5]==16&&response.data[6]==6&&response.data[7]==0);
 for(unsigned i=8;i<16;i++)CHECK(response.data[i]==0);
 CHECK(!vfs_packed_read_only_diagnostic(NULL,16));
 CHECK(!vfs_packed_read_only_diagnostic(response.data,15));
 CHECK(vfs_packed_begin_read_only()!=0&&!hal_locked);
 mounted=false;handles_idle=false;CHECK(vfs_packed_begin_read_only()!=0&&!hal_locked);
 handles_idle=true;CHECK(vfs_packed_begin_read_only()==0&&hal_locked&&vfs_packed_read_only());
 CHECK(vfs_packed_begin_read_only()==0);retained=true;request(q);CHECK(response.data[6]==13&&response.data[12]==1);
 mounted=true;
 for(unsigned s=1;s<=5;s++) {
  inspection_state=s;inspection_result=s>=4?-84:0;
  vfs_packed_probe_read_only_journal();unsigned before=inspection_calls;
  request(q);CHECK(inspection_calls==before&&response.data[6]==(31|(s==2||s==3?32:0)|(s>=4?64:0)));
  CHECK(response.data[7]==s && (int32_t)read32(response.data+8)==inspection_result);
  CHECK(response.data[12]==1&&!response.data[13]&&!response.data[14]&&!response.data[15]);
 }
 df_frame_t info={.cmd=0x1c,.length=1,.data={'E'}};request(info);CHECK(response.data[4]==5);
 info.length=2;info.data[1]=1;request(info);CHECK(response.data[4]==5);
 for(unsigned op=1;op<=3;op++){request(state(op));CHECK(response.status==DF_STATUS_ERR&&last_error==-30);ready();}
 CHECK(!finish_calls&&!bind_calls&&!reboot_calls&&!reset_reserved);
 request(state(0));CHECK(response.status==0&&response.length==40);
 /* Block update ACK as well as late transmit-ready, without flag preparation. */
 df_frame_t update={.cmd=DF_PROTO_CMD_INFO_ENTER_DFU};
 df_event_t event={.type=DF_EVENT_DATA_RECEVIED,.df=&update};df_proto_handler_info_enter_dfu(&event);
 CHECK(response.status==DF_STATUS_ERR&&!dfu_pending&&!reset_reserved&&!dfu_calls);
 event.type=DF_EVENT_DATA_TRANSMIT_READY;df_proto_handler_info_enter_dfu(&event);CHECK(!dfu_calls);
 df_frame_t bad=q;bad.data[0]='X';expect_bad(bad);bad=q;bad.length=3;expect_bad(bad);
 bad=q;bad.status=1;expect_bad(bad);bad=q;bad.chunk=1;expect_bad(bad);
 CHECK(!stat_calls&&!update_calls&&!format_calls&&!mount_calls);
 puts("PASS actual PXRO v1 byte layout, cached journal states, malformed requests, read-only capabilities, import/restart and DFU refusal");
}
'''

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);args=ap.parse_args()
    with tempfile.TemporaryDirectory(prefix='ro-wire702-') as name:
        tmp=Path(name)
        for n,b in {'boards.h':'','nrf_log.h':'#define NRF_LOG_INFO(...) ((void)0)\n','ble_main.h':'void ble_disable(void);\n',
            'utils2.h':'#pragma once\n#include <stdbool.h>\nbool enter_dfu(void);bool system_reboot(void);bool system_prepare_reset(void);bool system_reset_prepared(void);void system_cancel_reset(void);\n',
            'cache.h':'#include <stdbool.h>\nbool cache_read_only_requested(void);\n',
            'hal_spi_flash.h':'#include <stdbool.h>\nvoid hal_spi_flash_lock_writes(void);bool hal_spi_flash_writes_locked(void);\n'}.items():
            (tmp/n).write_text(b)
        module=(SRC/'mod/df/df_proto_vfs.c').read_text().replace('#include "../runtime_diag.h"','#include "'+str(SRC/'mod/runtime_diag.h')+'"')
        (tmp/'module.c').write_text(module)
        prefix=(HERE/'storage_metadata_protocol.c.in').read_text().split('int main(')[0].replace('@PROTOCOL@','#include "'+str(tmp/'module.c')+'"')
        extra=(HERE/'packed_recovery_protocol.c.in').read_text().split('int main(')[0].replace('@RUNTIME@','#include "'+str(SRC/'mod/vfs/vfs_packed_runtime.c')+'"')
        info=(SRC/'mod/df/df_proto_info.c').read_text()
        code=prefix+extra+MAIN.replace('@DFU@',function(info,'df_proto_info_cancel_pending')+function(info,'df_proto_handler_info_enter_dfu'))
        (tmp/'test.c').write_text(code)
        cmd=['gcc','-std=c11','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-parameter','-Wno-unused-function','-Wno-sign-compare','-Wno-misleading-indentation',
             '-DBOARD_LCD','-DVFS_LFS_ENABLE','-DVFS_PACKED_LFS_ENABLE','-DPIXL_RUNTIME_DIAGNOSTICS']
        for p in (tmp,SRC/'mod/df',SRC/'mod/vfs',FW/'components/littlefs'):cmd+=['-I',str(p)]
        r=subprocess.run(cmd+[str(tmp/'test.c'),'-o',str(tmp/'test')],capture_output=True,text=True);assert not r.returncode,r.stdout+r.stderr
        r=subprocess.run([str(tmp/'test')],capture_output=True,text=True);assert not r.returncode,r.stdout+r.stderr
        report=dict(deviceAccess=False,passed=True,output=r.stdout,sourceHashes={str(p.relative_to(FW)):hashlib.sha256(p.read_bytes()).hexdigest()
            for p in [SRC/'mod/df/df_proto_vfs.c',SRC/'mod/df/df_proto_info.c',SRC/'mod/vfs/vfs_packed_runtime.c']})
        args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(report,indent=2)+'\n');print(r.stdout)
