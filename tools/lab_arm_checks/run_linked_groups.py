#!/usr/bin/env python3
"""Run the existing linked ARM groups on a supplied isolated build."""
import argparse
import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import sys
import time

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('source',type=Path)
p.add_argument('build',type=Path)
p.add_argument('--counter',type=int,required=True)
p.add_argument('--output',type=Path,required=True)
p.add_argument('--adapters',type=Path,help='Portable wire/menu entry adapters for ordinary LTO builds')
a=p.parse_args()
a.output.mkdir(parents=True,exist_ok=True)
tests=a.source/'fw/tests/de3'
elf=a.build/'pixljs.out';binary=a.build/'pixljs.bin'
cases=[
 ('stack','check_stack_watermark_elf.py',[elf]),
 ('first-menu','check_first_menu_elf.py',[elf,binary]),
 ('aes','check_aes_m4_elf.py',[elf,binary]),
 ('flash-jedec','check_flash_jedec_elf.py',[elf,binary]),
 ('display-profile','check_display_profile_elf.py',[elf,binary]),
 ('rotation','check_lcd_game_rotation_elf.py',[a.build,'--out',a.output/'rotation.json']),
 ('lcd-device','check_lcd_device_test_elf.py',[a.build,'--out',a.output/'lcd-device.json']),
 ('build-fault','check_build_fault_elf.py',[a.build,'--json',a.output/'build-fault.json']),
 ('read-batch','check_batch_read_elf_de397.py',[a.build,'--expected-counter',a.counter,'--json',a.output/'read-batch.json']),
]
if a.adapters:
    cases[0]=('stack',a.adapters.resolve()/'check_stack_watermark_wire_elf.py',
              ['--source-root',a.source,elf])
    cases[6]=('lcd-device',a.adapters.resolve()/'check_lcd_device_menu_elf.py',
              ['--source-root',a.source,a.build,'--out',a.output/'lcd-device.json'])
def run(case):
 name,script,args=case
 cmd=[sys.executable,'-B',str(tests/script),*map(str,args)]
 start=time.monotonic()
 with (a.output/(name+'.log')).open('wb') as log:
  try:
   status=subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT,timeout=240).returncode
  except subprocess.TimeoutExpired:status=124
 return {'name':name,'command':cmd,'exit_code':status,'seconds':round(time.monotonic()-start,3)}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 result=list(pool.map(run,cases))
report={'cases':result,'passed':all(r['exit_code']==0 for r in result),'device_access':False}
(a.output/'RESULTS.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
raise SystemExit(0 if report['passed'] else 1)
