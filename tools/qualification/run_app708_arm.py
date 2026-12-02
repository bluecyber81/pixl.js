#!/usr/bin/env python3
"""Eleven targeted ARM groups for App708; explicit portable paths, no device access.

Use a Python environment containing Unicorn 2.1.4 and cryptography, and the
pinned ARM GNU 12.2.Rel1 toolchain. The optional original ELF SHA records debug
identity; a fresh rebuild is accepted only with the exact bound BIN and inputs.
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import time

ROOT=Path(__file__).resolve().parents[2]
PINS={'counter': 708, 'version': '2.22.0-DE4.4-t14', 'sourceId': 'eb5fc7708108d30894e4a7d57f033a1160bb0cfdab9ee592b7f4137d313f3be8', 'binSha256': '05dc697ad9acbf74e95193877781497951d091898107a24aaae2e11c45888e9f', 'binBytes': 359372, 'originalElfSha256': '29dc8148e6d81e9f10cb3af6ef7c1e54584d6d654c03c1f506b702dc4982948b', 'productionInputFiles': 736}
EXPECTED_ARM_GROUPS = ('stack-watermark','first-menu','aes-ntag-amiibolink','ble-link','read-batch','uid-notice','recovery-ui','build-fault','default-and-rng','quick-menu','vfs-operation')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--build',type=Path,required=True);p.add_argument('--baseline-build',type=Path,required=True);p.add_argument('--toolchain',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 assert __debug__;build=a.build.resolve();baseline=a.baseline_build.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
 assert not(out/'RESULTS.json').exists(),'use a new output directory to preserve previous runs'
 meta=json.loads((build/'BUILD_RESULT.json').read_text());inputs=json.loads((build/'production-inputs.json').read_text())
 assert (meta['board'],meta['version'],meta['counter'],meta['source_id_sha256'])==('LCD',PINS['version'],708,PINS['sourceId'])
 assert sha(build/'pixljs.bin')==PINS['binSha256'] and (build/'pixljs.bin').stat().st_size==PINS['binBytes']
 assert sha(build/'pixljs.out')==meta['artifacts_sha256']['pixljs.out'] and len(inputs)==PINS['productionInputFiles']
 for name,digest in inputs.items():assert sha(ROOT/name)==digest,name
 tests=ROOT/'fw/tests/de3';elf=build/'pixljs.out';binary=build/'pixljs.bin';own=Path(__file__).resolve().parent
 cases=[('stack-watermark',ROOT/'tools/lab_arm_checks/check_stack_watermark_wire_elf.py',['--source-root',ROOT,elf],'Actual linked 8192-byte stack watermark and PXDG serializer'),
 ('first-menu',tests/'check_first_menu_elf.py',[elf,binary],'First-menu and return-context wire trace'),
 ('aes-ntag-amiibolink',tests/'check_aes_m4_elf.py',[elf,binary],'Actual Nordic AES/pack/unpack, fault retries and synthetic AmiiboLink-v2'),
 ('ble-link',own/'check_ble_unique_lto.py',[build,'--json',out/'ble-link.json'],'Unchanged MTUD/GAP assertions; explicit unique LTO alias only'),
 ('read-batch',tests/'check_batch_read_elf_de397.py',[build,'--expected-counter',708,'--json',out/'read-batch.json'],'Actual read parser/TLSF/SHA path; storage boundary modeled'),
 ('uid-notice',tests/'check_uid_notice_elf.py',[build,'--out',out/'uid-notice'],'Actual DE/EN UID notice with allocation denied after view setup'),
 ('recovery-ui',tests/'check_recovery_ui_elf.py',[build,'--out',out/'recovery-ui'],'Actual Recovery confirmation and input fence'),
 ('build-fault',tests/'check_build_fault_elf.py',[build,'--json',out/'build-fault.json'],'Actual retained fault/reset/cache/SourceID serializer'),
 ('default-and-rng',own/'check_default_rng_elf.py',[build,'--baseline-build',baseline,'--json',out/'default-and-rng.json'],'Actual default/public tag creation, full-byte App702 comparison, RNG failures and bounded policy'),
 ('quick-menu',tests/'check_app708_quick_menu_elf.py',[build,'--out',out/'quick-menu'],'Actual linked DE/EN menu, MUI input fences, TLSF ownership and selected target'),
 ('vfs-operation',tests/'check_app708_vfs_operation_elf.py',[build,'--json',out/'vfs-operation.json'],'Actual linked DF dispatcher, PXVO error/session/chunk binding, saturation and legacy query')]
 assert tuple(v[0] for v in cases)==EXPECTED_ARM_GROUPS
 watched=[elf,binary,build/'pixljs.map',build/'production-inputs.json',*(v[1]for v in cases)]
 before={str(x):sha(x)for x in watched};env=os.environ.copy();toolbin=a.toolchain.resolve();toolbin=toolbin/'bin'if(toolbin/'bin').is_dir()else toolbin
 env['PATH']=str(toolbin)+os.pathsep+env.get('PATH','');env.pop('PYTHONOPTIMIZE',None)
 def run(case):
  name,script,args,why=case;cmd=[sys.executable,'-B',str(script),*map(str,args)];start=time.monotonic()
  with(out/(name+'.log')).open('wb')as log:
   try:rc=subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT,env=env,timeout=300).returncode
   except subprocess.TimeoutExpired:rc=124
  return {'group':name,'reason':why,'command':cmd,'exitCode':rc,'wallSeconds':round(time.monotonic()-start,3),'scriptSha256':sha(script)}
 with concurrent.futures.ThreadPoolExecutor(max_workers=3)as pool:results=list(pool.map(run,cases))
 unchanged=all(sha(Path(n))==d for n,d in before.items());sourceunchanged=all(sha(ROOT/n)==d for n,d in inputs.items())
 report={'schema':1,'passed':unchanged and sourceunchanged and all(x['exitCode']==0 for x in results),'pins':PINS,'actualElfSha256':sha(elf),'originalElfByteIdentity':sha(elf)==PINS['originalElfSha256'],'groups':results,'inputHashes':before,'inputsUnchanged':unchanged,'productionInputsVerified':len(inputs),'productionInputsUnchanged':sourceunchanged,'deviceAccess':False,'scope':'linked Cortex-M4 model with documented peripheral boundaries; no physical acceptance'}
 (out/'RESULTS.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'passed':report['passed'],'groups':[{'name':x['group'],'exitCode':x['exitCode']}for x in results]},indent=2));return 0 if report['passed']else 1
if __name__=='__main__':raise SystemExit(main())
