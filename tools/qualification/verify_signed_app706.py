#!/usr/bin/env python3
"""Read-only qualification of signed LCD App706 using explicit public test inputs.

No signing key, target device, radio transfer or target flash writes. Original
Z21 helper modules are kept byte-identical; their hidden default paths are unused.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import struct
import sys
import zlib
from cryptography.hazmat.primitives.asymmetric import ec
from run_app706_arm import PINS

ROOT=Path(__file__).resolve().parents[2]
MODELS=Path(__file__).resolve().parent/'z21_models'
BOOT_SHA='d3f9da7c477ce56a38d4458585222bffca793fddf614f54937012e4819d717fb'
PREVIOUS={701:'3a258d1ed646f4e04ab110d741ce12f93007192751ec2e4112b74bbfe7911270',702:'f374c034bbcdcb3f92b79b9a72d85a3202060498ae368982f627b52c7eb720bf'}
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(name,path):
 spec=importlib.util.spec_from_file_location(name,path);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod

def main():
 p=argparse.ArgumentParser(description=__doc__)
 for name in ('ota','build','boot-elf','boot-bin','softdevice-zip','installed-app701','installed-app702','out'):p.add_argument('--'+name,type=Path,required=True)
 p.add_argument('--expected-ota-sha256',required=True);a=p.parse_args();assert __debug__;out=a.out.resolve();assert not(out/'RESULTS.json').exists(),'use a new output directory';out.mkdir(parents=True,exist_ok=True)
 def save(name,value):(out/name).write_text(json.dumps(value,indent=2)+'\n')
 binary=(a.build/'pixljs.bin').read_bytes();assert len(binary)==PINS['binBytes']and sha(binary)==PINS['binSha256']
 ota=a.ota.read_bytes();assert re.fullmatch('[a-f0-9]{64}',a.expected_ota_sha256)and sha(ota)==a.expected_ota_sha256
 meta=json.loads((a.build/'BUILD_RESULT.json').read_text());assert(meta['board'],meta['version'],meta['counter'],meta['source_id_sha256'])==('LCD',PINS['version'],706,PINS['sourceId'])
 inputs=json.loads((a.build/'production-inputs.json').read_text());assert len(inputs)==PINS['productionInputFiles']
 for name,digest in inputs.items():assert sha((ROOT/name).read_bytes())==digest,name
 binding=json.loads((MODELS/'SOURCE_BINDING.json').read_text());assert binding['bootRegionSha256']==BOOT_SHA
 for name,item in binding['files'].items():assert sha((MODELS/name).read_bytes())==item['sha256'],name
 public_source=(MODELS/'dfu_public_key.c').read_bytes();assert sha(public_source)=='0fb84691d29063af5175f67b3ec730ad32f23c3929f6083bd9360766739da6e3'
 initializer=re.search(r'pk\[64\]\s*=\s*\{([^}]+)\}',public_source.decode()).group(1)
 public=bytes(int(v,16)for v in re.findall(r'0x([0-9a-fA-F]{2})',initializer));assert len(public)==64
 key=ec.EllipticCurvePublicNumbers(int.from_bytes(public[:32],'little'),int.from_bytes(public[32:],'little'),ec.SECP256R1()).public_key()
 checkerpaths=[ROOT/'tools/check_release_ota.py',*(MODELS/name for name in ('dfu_signature_validator.py','elf_crypto_regression.py','arm_update_model.py'))]
 before={str(v.relative_to(ROOT)):sha(v.read_bytes())for v in checkerpaths}
 release=load('app706_release_validator',checkerpaths[0]);standalone=load('app706_standalone_validator',checkerpaths[1])
 one=release.verify_zip(a.ota,binary,{'counter':706,'hardware_version':52,'softdevice_requirements':['0x0126']},key)
 standalone.vector(binary,0x19000,0x74000);two=standalone.verify_zip(a.ota,'application','app_706',binary,706,key);assert one==two
 save('HOST_VALIDATORS.json',{'passed':True,'evidence':one,'productionInputsRechecked':len(inputs),'sourceId':PINS['sourceId'],'publicKeySourceSha256':sha(public_source),'validators':before,'scope':'Two separate existing host validators; both use cryptography.','deviceAccess':False,'privateKeyRead':False,'signingPerformed':False})
 print('PASS two unchanged host validators, vectors and',len(inputs),'production hashes',flush=True)
 sys.path.insert(0,str(MODELS));import elf_crypto_regression as crypto;import arm_update_model as update
 compiled=crypto.elf_load(a.boot_elf,a.boot_bin);assert sha(compiled[0].ljust(28672,b'\xff'))==BOOT_SHA
 package=update.package(a.ota,'application');assert package['counter']==706 and package['payload']==binary
 signature,init=crypto.signed_input(package['dat']);cases=[]
 def run(label,function,args,expected,writes):
  m=crypto.Machine(compiled[1],compiled[2])
  for addr,data in writes:m.u.mem_write(addr,data)
  r=m.call(function,args);r.update(name=label,expected=expected,passed=r['return_value']==expected);cases.append(r);assert r['passed'],r;print('PASS ARM',label,flush=True)
 for label,sig,dat,wanted in [('signed App706 init',signature,init,1),('changed signature',bytes([signature[0]^1])+signature[1:],init,5),('changed init',signature,bytes([init[0]^1])+init[1:],5)]:
  run(label,'nrf_dfu_validation_signature_check',[0,crypto.SIG_ADDR,64,crypto.DATA_ADDR,len(dat)],wanted,[(crypto.SIG_ADDR,sig),(crypto.DATA_ADDR,dat)])
 for changed in (False,True):
  content=bytes([binary[0]^1])+binary[1:]if changed else binary
  run('changed full BIN hash'if changed else'full BIN hash','nrf_dfu_validation_hash_ok',[crypto.SIG_ADDR,0x19000,len(content),1],int(not changed),[(crypto.SIG_ADDR,package['expected_hash']),(0x19000,content)])
  record=bytes([1])+struct.pack('<I',zlib.crc32(binary)).ljust(64,b'\0')
  run('changed BIN CRC'if changed else'full BIN CRC','nrf_dfu_validation_boot_validate',[crypto.VALID_ADDR,0x19000,len(content)],int(not changed),[(crypto.VALID_ADDR,record),(0x19000,content)])
 assert any('uECC_verify'in c['executed_functions']for c in cases)and any('sha256_transform'in c['executed_functions']for c in cases)
 save('Z21_APP706_CRYPTO.json',{'passed':True,'signedZipSha256':sha(ota),'applicationBinSha256':PINS['binSha256'],'paddedBootloaderSha256':BOOT_SHA,'bootloaderElfBinding':compiled[3],'counter':706,'bytes':len(binary),'cases':cases,'deviceAccess':False,'limits':'Actual linked Nordic/Micro-ECC, SHA256 and CRC; simulated memory and function calls. No RF or physical flash.'})
 previous={701:a.installed_app701.read_bytes(),702:a.installed_app702.read_bytes()}
 for counter,data in previous.items():assert sha(data)==PREVIOUS[counter]
 update.SOFTDEVICE=a.softdevice_zip.resolve();sd=update.sd_image()
 mutated=package['dat'].replace(signature,bytes([signature[0]^1])+signature[1:]);assert mutated!=package['dat']and len(mutated)==len(package['dat']);initcases=[]
 for label,counter,app,fwid,dat,accept in [('App701 installed',701,previous[701],0x126,package['dat'],True),('App702 installed',702,previous[702],0x126,package['dat'],True),('empty bank',0,b'',0x126,package['dat'],True),('wrong S112 FWID',702,previous[702],0x125,package['dat'],False),('changed signature in full init command',702,previous[702],0x126,mutated,False)]:
  m=update.Machine(compiled,sd,21,app,fwid);m.put(m.settings+8,counter)
  if not app:m.put(m.settings+32,0)
  r=m.execute(dat)
  if accept:assert r=={'code':1,'destination':update.COPY_START,'dataBytes':len(binary),'bank0Code':0},r
  else:assert r['code']!=1 and r['bank0Code']==1,r
  initcases.append({'name':label,'previousAppCounter':counter,'expectedAccepted':accept,'passed':True,**r});print('PASS init',label,flush=True)
 save('Z21_APP706_INIT_ACCEPTANCE.json',{'passed':True,'bootCounter':21,'appCounter':706,'softDeviceFwid':294,'bootRegionSha256':BOOT_SHA,'applicationSha256':PINS['binSha256'],'cases':initcases,'deviceAccess':False,'limits':'Actual init execute and bank selection, modeled RAM and installed flash. No complete transport, erase/program, settings commit or handover test.'})
 after={str(v.relative_to(ROOT)):sha(v.read_bytes())for v in checkerpaths};assert before==after
 assert all(sha((ROOT/n).read_bytes())==d for n,d in inputs.items())
 save('RESULTS.json',{'schema':1,'passed':True,'sourceId':PINS['sourceId'],'otaSha256':sha(ota),'otaBytes':len(ota),'binSha256':PINS['binSha256'],'hostValidators':2,'productionInputsRechecked':len(inputs),'armCryptoCases':len(cases),'armInitCases':len(initcases),'unchangedCheckerHashes':before,'wrapperSha256':sha(Path(__file__).read_bytes()),'privateKeyRead':False,'deviceAccess':False,'signingPerformed':False,'inputPaths':{n:str(getattr(a,n).resolve())for n in ('ota','build','boot_elf','boot_bin','softdevice_zip','installed_app701','installed_app702')},'limitations':['Both host validators share cryptography; linked Z21 uses its separate Nordic/Micro-ECC implementation.','Compatibility signature does not establish an exclusive publisher identity.','No physical device or radio transfer; hardware acceptance remains separate.']})
 print('PASS exact signed App706 independently qualified',flush=True)
if __name__=='__main__':main()
