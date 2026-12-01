#!/usr/bin/env python3
"""Compare exact BIN/ELF/MAP and compiler frames; no worst-case-stack inference."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def read_build(folder,tools):
 meta=json.loads((folder/'BUILD_RESULT.json').read_text());raw=json.loads((folder/'STACK_USAGE.json').read_text())
 hashes={name:sha(folder/name)for name in ('pixljs.bin','pixljs.out','pixljs.map','STACK_USAGE.json')}
 for name in ('pixljs.bin','pixljs.out','pixljs.map'):assert hashes[name]==meta['artifacts_sha256'][name],name
 assert hashes['STACK_USAGE.json']==meta['stack_usage']['report_sha256']
 frames={(v['unit'],v['function']):v for v in raw['frames']};assert len(frames)==len(raw['frames'])
 nm=subprocess.check_output([tools/'arm-none-eabi-nm','-S',folder/'pixljs.out'],text=True);symbols={}
 for line in nm.splitlines():
  p=line.split()
  if len(p)==4:symbols[p[3]]={'address':int(p[0],16),'size':int(p[1],16),'type':p[2]}
  elif len(p)==3:symbols[p[2]]={'address':int(p[0],16),'size':None,'type':p[1]}
 size=subprocess.check_output([tools/'arm-none-eabi-size','-A',folder/'pixljs.out'],text=True);sections={}
 for line in size.splitlines():
  p=line.split()
  if len(p)==3 and p[0].startswith('.'):sections[p[0]]={'bytes':int(p[1]),'address':int(p[2])}
 record={'counter':meta['counter'],'version':meta['version'],'sourceId':meta['source_id_sha256'],'hashes':hashes,'binBytes':(folder/'pixljs.bin').stat().st_size,'compilerFrameRecords':len(frames),'compilerUnits':len(raw['compiler_files_sha256']),'flashReserveBytes':meta['linker_budget']['observed']['flash_reserve_bytes'],'staticHeapStackGapBytes':symbols['__StackLimit']['address']-symbols['__HeapLimit']['address'],'stackReservedBytes':symbols['__StackTop']['address']-symbols['__StackLimit']['address']}
 return record,frames,symbols,sections

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--before',type=Path,required=True);p.add_argument('--after',type=Path,required=True);p.add_argument('--toolchain',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--tag-report',type=Path);a=p.parse_args();assert __debug__;out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
 tools=a.toolchain.resolve();tools=tools/'bin'if(tools/'bin').is_dir()else tools
 left=read_build(a.before.resolve(),tools);right=read_build(a.after.resolve(),tools);lf,rf=left[1],right[1]
 changes=[{'unit':k[0],'function':k[1],'beforeBytes':lf[k]['bytes'],'afterBytes':rf[k]['bytes'],'beforeQualifier':lf[k]['qualifier'],'afterQualifier':rf[k]['qualifier']}for k in sorted(lf.keys()&rf.keys())if(lf[k]['bytes'],lf[k]['qualifier'])!=(rf[k]['bytes'],rf[k]['qualifier'])]
 selected=[{'unit':k[0],'function':k[1],'beforeBytes':lf[k]['bytes'],'afterBytes':rf[k]['bytes'],'exactSymbolBefore':k[1]in left[2],'exactSymbolAfter':k[1]in right[2]}for k in sorted(lf.keys()&rf.keys())if re.search(r'(ntag|nfc|amiibo_helper|ble_process|bat_|cache_|settings_|runtime_diag|mui_process_event|utils_rand)',k[1])]
 section_delta=[{'section':n,'before':left[3].get(n),'after':right[3].get(n),'deltaBytes':right[3].get(n,{}).get('bytes',0)-left[3].get(n,{}).get('bytes',0)}for n in sorted(left[3].keys()|right[3].keys())]
 tag=[]
 if a.tag_report:
  t=json.loads(a.tag_report.read_text());assert t['passed']and t['binSha256']==right[0]['hashes']['pixljs.bin']and t['baselineBinSha256']==left[0]['hashes']['pixljs.bin'];old={v['name']:v for v in t['baselineTagCases']}
  tag=[{'scenario':v['name'],'beforeStackBytes':old[v['name']]['stackFromFunctionEntry'],'afterStackBytes':v['stackFromFunctionEntry'],'tagBytesIdentical':old[v['name']]['tagSha256']==v['tagSha256']}for v in t['tagCases']]
 report={'schema':1,'passed':True,'builds':[left[0],right[0]],'compilerFrameChanges':changes,'newCompilerFrameRecords':[rf[k]for k in sorted(rf.keys()-lf.keys())],'removedCompilerFrameRecords':[lf[k]for k in sorted(lf.keys()-rf.keys())],'selectedCompilerFrames':selected,'elfSectionDelta':section_delta,'linkedTagStackComparison':tag,'scriptSha256':sha(Path(__file__)),'deviceAccess':False,'limitations':['Compiler .su records exclude called functions and can include unlinked functions.','Missing LTO frame records are not zero-stack values.','Linked model stack costs start at function entry; IRQ/FPU nesting and SoftDevice remain outside this measurement.','Flash savings do not establish startup time, runtime speed or battery savings.']}
 for b in report['builds']:assert b['stackReservedBytes']==8192
 (out/'FRAME_MAP_DELTA.json').write_text(json.dumps(report,indent=2)+'\n')
 labels=[('Anwendungs-BIN','binBytes'),('Flashreserve','flashReserveBytes'),('Statischer Heap-/Stack-Abstand','staticHeapStackGapBytes'),('Stackreservierung','stackReservedBytes'),('Compiler-Frame-Einträge','compilerFrameRecords')]
 rows=[f"# App{left[0]['counter']} → App{right[0]['counter']}: gebundener Rahmen-/MAP-Vergleich",'', '| Messgröße | Vorher | Nachher | Änderung |','|---|---:|---:|---:|']
 for label,key in labels:x,y=left[0][key],right[0][key];rows.append(f'|{label}|{x}|{y}|{y-x:+}|')
 rows+=['','## Tatsächliche gelinkte Tagpfade','', '| Pfad | Vorher ab Eintritt | Nachher ab Eintritt |','|---|---:|---:|']
 for v in tag:rows.append(f"|{v['scenario']}|{v['beforeStackBytes']} B|{v['afterStackBytes']} B|")
 rows+=['','## Grenzen','',f"{len(changes)} bestehende Compilerrahmen ändern sich; {len(report['newCompilerFrameRecords'])} Einträge kommen hinzu und {len(report['removedCompilerFrameRecords'])} entfallen. Die vollständigen Daten und SHA-256 stehen in FRAME_MAP_DELTA.json.",'','Diese Daten sind kein globaler Worst Case. Fehlende LTO-Einträge bedeuten nicht null Byte. Die gelinkten Messwerte schließen aufrufende Funktionen, IRQ-/FPU-Überlagerung und S112 nicht ein. Alle Firmwaregrenzen und 8.192 Byte reservierter Stack bleiben erhalten. Flashersparnis ist kein Zeit- oder Stromnachweis.']
 (out/'FRAME_MAP_DELTA.md').write_text('\n'.join(rows)+'\n');print(json.dumps({'passed':True,'before':left[0],'after':right[0],'compilerFrameChanges':changes},indent=2))
if __name__=='__main__':main()
