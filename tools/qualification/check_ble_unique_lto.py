#!/usr/bin/env python3
"""Run unchanged BLE assertions with one verified unique GCC LTO symbol alias."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'fw/tests/de3'))
import check_ble_link_elf as checker

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('build',type=Path);p.add_argument('--json',type=Path,required=True);a=p.parse_args()
 assert __debug__; original=checker.firmware; aliases={}
 def load(folder):
  metadata,symbols,image,commands=original(folder)
  for wanted in ('file_chunk_state',):
   if wanted not in symbols:
    names=[n for n in symbols if n.startswith(wanted+'.lto_priv.')]
    assert len(names)==1,(wanted,names)
    symbols[wanted]=symbols[names[0]];aliases[wanted]={'actual':names[0],'address':hex(symbols[wanted])}
  return metadata,symbols,image,commands
 checker.firmware=load;result=checker.verify(a.build.resolve());result['uniqueLtoAliases']=aliases
 result['unchangedCheckerSha256']=hashlib.sha256(Path(checker.__file__).read_bytes()).hexdigest()
 result['adapterSha256']=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
 a.json.parent.mkdir(parents=True,exist_ok=True);a.json.write_text(json.dumps(result,indent=2)+'\n')
 print('PASS unchanged BLE checker:',len(result['cases']),'cases; aliases',aliases)
if __name__=='__main__':main()
