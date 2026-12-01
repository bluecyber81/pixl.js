#!/usr/bin/env python3
"""LCD compact template against the bytes from the linked, delivered App702 ELF.

This test consumes actual LCD constructors and full NFC engine code. It proves
byte identity and ownership/lifecycle behavior, not physical RF acceptance.
The non-LCD legacy initializer is also compiled and compared to the same golden.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

HERE=Path(__file__).resolve().parent
SRC=HERE.parents[1]/'application/src'
GOLDEN_SHA='b9bceeb8a50210940bf1fe6718a166df7832b3e47c3d8742b121a5a2ae5f7777'

CONSTRUCTORS=r'''
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include "ntag_default.h"
/*OLD_DEFAULT*/
int main(int argc,char**argv){
 assert(argc==2);FILE*f=fopen(argv[1],"rb");assert(f);
 uint8_t expected[2178];assert(fread(expected,1,sizeof(expected),f)==sizeof(expected));assert(fgetc(f)==EOF);fclose(f);
 _Static_assert(sizeof(ntag_t)==sizeof(expected),"use the production short-enum ABI");
 for(unsigned dirty=0;dirty<256;++dirty){
  struct {uint8_t left[16];ntag_t tag;uint8_t right[16];} guarded;
  memset(&guarded,dirty,sizeof(guarded));ntag_store_default(&guarded.tag);
  assert(!memcmp(&guarded.tag,expected,sizeof(expected)));
  for(unsigned i=0;i<16;++i)assert(guarded.left[i]==dirty&&guarded.right[i]==dirty);
#if defined(BOARD_LCD)
  uint8_t stage[NTAG_DATA_SIZE+32];memset(stage,dirty,sizeof(stage));ntag_store_default_data(stage+16);
  assert(!memcmp(stage+16,expected,NTAG_DATA_SIZE));
  for(unsigned i=0;i<16;++i)assert(stage[i]==dirty&&stage[NTAG_DATA_SIZE+16+i]==dirty);
#endif
 }
 puts("PASS 256 dirty destination patterns: every template byte and both guard regions");
 return 0;
}
'''

LIFECYCLE=r'''
#include <stdlib.h>
static ntag_t expected, prior, saved;
static unsigned saves, actions;
static bool fail_save,reenter;
static void save_owner(ntag_event_type_t t,void*context,ntag_t*tag){
 (void)context;assert(!critical_depth);
 if(t==NTAG_EVENT_TYPE_WRITTEN){
  ++saves;saved=*tag;
  if(reenter){ntag_t before=ntag_emu.ntag;assert(ntag_emu_init_default()==NRF_ERROR_BUSY);assert(!memcmp(&before,&ntag_emu.ntag,sizeof(before)));}
  if(fail_save)ntag_emu_save_failed();
 }
}
static void action(void*ctx){(void)ctx;++actions;}
static void fresh(void){
 memset(&ntag_emu,0,sizeof(ntag_emu));saves=actions=0;fail_save=reenter=false;
 critical_depth=tx_length=parameter_writes=start_count=stop_count=0;
 prior=expected;prior.type=NTAG_I2C_PLUS_2K;memset(prior.data,0x63,sizeof(prior.data));
 memset(prior.notes,0x8e,sizeof(prior.notes));prior.read_only=true;
 assert(ntag_emu_set_tag(&prior));assert(ntag_emu_set_update_cb(save_owner,(void*)1));
 parameter_writes=0;
}
int main(int argc,char**argv){
 assert(argc==2);FILE*f=fopen(argv[1],"rb");assert(f);
 assert(fread(&expected,1,sizeof(expected),f)==sizeof(expected));assert(fgetc(f)==EOF);fclose(f);
 fresh();assert(ntag_emu_init_default()==NRF_SUCCESS);
 assert(!memcmp(&ntag_emu.ntag,&expected,sizeof(expected))&&start_count==1&&stop_count==1);
 assert(!ntag_emu.update_cb&&!ntag_emu.dirty&&!ntag_emu.save_failed&&!ntag_emu.field_on);
 assert(parameter_writes==1&&uid[0]==4&&uid[1]==0x68&&uid[6]==0x80);
 puts("PASS default startup fills the existing target, exactly one stop/start and UID install");
 fresh();ntag_emu.dirty=true;ntag_emu.pending=true;fail_save=true;
 ntag_t before=ntag_emu.ntag;assert(ntag_emu_init_default()==NRF_ERROR_BUSY);
 assert(!memcmp(&ntag_emu.ntag,&before,sizeof(before))&&!memcmp(&saved,&before,sizeof(before)));
 assert(saves==1&&stop_count==0&&start_count==0&&parameter_writes==0&&ntag_emu.save_failed);
 puts("PASS failed persistence preserves all tag data and metadata before any radio teardown");
 fresh();ntag_emu.dirty=true;ntag_emu.pending=true;ntag_emu.field_on=true;reenter=true;
 before=ntag_emu.ntag;assert(ntag_emu_init_default()==NRF_SUCCESS);
 assert(saves==1&&!memcmp(&saved,&before,sizeof(before))&&!memcmp(&ntag_emu.ntag,&expected,sizeof(expected)));
 assert(start_count==1&&stop_count==1&&!ntag_emu.field_on);
 puts("PASS field-on transition saves old data first; reentrant initialization is vetoed");
 fresh();uint32_t old_generation=ntag_emu.generation;
 ntag_emu_request_action(action,(void*)1,old_generation);
 assert(ntag_emu_init_default()==NRF_SUCCESS);ntag_emu_process_pending();
 assert(!actions&&ntag_emu.generation!=old_generation&&!ntag_emu.action);
 puts("PASS old queued action and owner cannot run against the new default");
 fresh();assert(ntag_emu_init(&prior)==NRF_SUCCESS);
 assert(!memcmp(&ntag_emu.ntag,&prior,sizeof(prior))&&start_count==1&&stop_count==1);
 puts("PASS explicit non-default NFC initialization keeps the full supplied tag");
 return 0;
}
'''

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run_case(out,name,code,include,lcd=True,negative=False):
 c=out/(name+'.c');exe=out/(name+'.test');c.write_text(code)
 cmd=['gcc','-std=c11','-O1','-g','-fshort-enums','-fno-pie','-no-pie','-Wall','-Wextra','-Werror','-Wno-unused-function','-Wno-unused-parameter','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-I',str(include),'-I',str(SRC/'ntag')]
 if lcd:cmd+=['-DBOARD_LCD=1']
 cmd+=[str(c),'-o',str(exe)]
 built=subprocess.run(cmd,capture_output=True,text=True,timeout=60);(out/(name+'.build.log')).write_text(built.stdout+built.stderr)
 if built.returncode:raise RuntimeError(name+': '+built.stderr)
 ran=subprocess.run([str(exe),str(HERE/'default_ntag215_app702.bin')],capture_output=True,text=True,timeout=30,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
 (out/(name+'.run.log')).write_text(ran.stdout+ran.stderr)
 ok=ran.returncode!=0 if negative else ran.returncode==0
 if not ok:raise RuntimeError(name+' unexpected '+str(ran.returncode)+': '+ran.stdout+ran.stderr)
 return {'name':name,'negativeControl':negative,'returncode':ran.returncode,'passed':ok,'command':cmd,'sourceSha256':sha(c),'stdout':ran.stdout,'log':str(out/(name+'.run.log'))}

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);args=ap.parse_args();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
 assert sha(HERE/'default_ntag215_app702.bin')==GOLDEN_SHA
 store=(SRC/'ntag/ntag_store.c').read_text();start=store.index('const ntag_t default_ntag215 =');old=store[start:store.index('};',start)+2]
 header=(SRC/'ntag/ntag_default.h').read_text();prefix=(HERE/'nfc_lifecycle_host.c').read_text().split('/* ACTUAL_SOURCE */')[0]
 engine=re.sub(r'(?m)^\s*#include[^\n]*\n','',(SRC/'ntag/ntag_emu_v2.c').read_text())
 cases=[run_case(out,'lcd_default_bytes',CONSTRUCTORS.replace('/*OLD_DEFAULT*/',''),SRC/'ntag'),run_case(out,'legacy_non_lcd_bytes',CONSTRUCTORS.replace('/*OLD_DEFAULT*/',old),SRC/'ntag',lcd=False),run_case(out,'actual_nfc_lifecycle',prefix+engine+LIFECYCLE,SRC/'ntag')]
 for name,oldfrag,newfrag in [('negative_missing_clear','memset(data, 0, size);','(void)size;'),('negative_wrong_offset','memcpy(data + 476,','memcpy(data + 475,')]:
  folder=out/name;folder.mkdir(exist_ok=True);assert header.count(oldfrag)==1;(folder/'ntag_default.h').write_text(header.replace(oldfrag,newfrag))
  cases.append(run_case(out,name,CONSTRUCTORS.replace('/*OLD_DEFAULT*/',''),folder,negative=True))
 oldfrag='if (!ntag_emu_set_update_cb(NULL, NULL)) return NRF_ERROR_BUSY;';assert engine.count(oldfrag)==1
 bad=engine.replace(oldfrag,'if (use_default) ntag_store_default(&ntag_emu.ntag);\n    '+oldfrag)
 cases.append(run_case(out,'negative_early_clobber',prefix+bad+LIFECYCLE,SRC/'ntag',negative=True))
 result={'schema':1,'scope':'host actual source with ASan/UBSan and production short-enum tag layout; no hardware','golden':{'sha256':GOLDEN_SHA,'bytes':2178,'source':'delivered App702 ELF 1d664eee3f17a23ea29a5ee57423cf8e07fca62655f6072163ea73b6355349a9 symbol default_ntag215'},'constructorPatterns':256,'lcdGuardedDestinationKinds':2,'lifecycleScenarios':5,'negativeControls':3,'cases':cases,'inputs':{str(p.relative_to(SRC)):sha(p) for p in [SRC/'ntag/ntag_default.h',SRC/'ntag/ntag_emu_v2.c',SRC/'ntag/ntag_def.h',SRC/'ntag/ntag_store.c']},'passed':all(c['passed']for c in cases)}
 (out/'RESULT.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k not in ['cases','inputs']},indent=2))
if __name__=='__main__':main()
