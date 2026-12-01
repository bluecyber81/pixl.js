#!/usr/bin/env python3
"""Verify exact unsigned LCD App704 build and public DFU signing prerequisites.

No signing key, signature creation/check, DFU command execution or device access.
This produces a signing handoff, never a flashable/accepted-OTA claim.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import struct
import subprocess
import sys
import tempfile
import zipfile
from cryptography.hazmat.primitives.asymmetric import ec
from run_app704_arm import PINS

ROOT=Path(__file__).resolve().parents[2]
MODELS=Path(__file__).resolve().parent/'z21_models'
sys.path.insert(0,str(ROOT/'fw/scripts'))
from production_id import source_hashes,fingerprint
from application_budget import check_budget
sha=lambda b:hashlib.sha256(b).hexdigest()
BOOT_SHA='d3f9da7c477ce56a38d4458585222bffca793fddf614f54937012e4819d717fb'
OLD_OTA_SHA='da0e3c3e1bddc2066a9a2f186df2e39e898e1769e2fbe2a13b1b457e403ca3dd'
SD_ZIP_SHA='af3e558dd752311fb71e3623d12c37711b9664d485b8bc5cd9164620c0ae1ca4'
def load(name,path):
 spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def main():
 p=argparse.ArgumentParser(description=__doc__)
 for n in ('build','toolchain','boot-elf','boot-bin','softdevice-zip','historical-app703-ota','out'):p.add_argument('--'+n,type=Path,required=True)
 a=p.parse_args();assert __debug__;out=a.out.resolve();assert not(out/'RESULTS.json').exists(),'use a new output directory';out.mkdir(parents=True,exist_ok=True)
 tools=a.toolchain.resolve();tools=tools/'bin'if(tools/'bin').is_dir()else tools
 meta=json.loads((a.build/'BUILD_RESULT.json').read_text());binary=(a.build/'pixljs.bin').read_bytes();elf=(a.build/'pixljs.out').read_bytes()
 assert meta['status']=='unsigned_development' and not meta['signed'] and not meta['device_access']
 assert (meta['board'],meta['version'],meta['counter'],meta['source_id_sha256'])==('LCD',PINS['version'],704,PINS['sourceId'])
 assert len(binary)==PINS['binBytes'] and sha(binary)==PINS['binSha256'] and sha(elf)==PINS['originalElfSha256']
 artifacts={n:sha((a.build/n).read_bytes())for n in ('pixljs.bin','pixljs.hex','pixljs.out','pixljs.map')}
 assert artifacts==meta['artifacts_sha256']
 saved=json.loads((a.build/'production-inputs.json').read_text());current=source_hashes(ROOT/'fw')
 assert current==saved and len(current)==PINS['productionInputFiles']==732
 assert fingerprint(current)==PINS['sourceId'] and binary.count(PINS['sourceId'].encode()+b'\0')==1
 assert binary.count(PINS['version'].encode()+b'\0')==1
 budget=check_budget((a.build/'pixljs.map').read_text(),len(binary),min_flash_reserve=12288)
 assert budget==meta['linker_budget']
 assert budget['observed']=={'flash_reserve_bytes':12956,'heap_stack_gap_bytes':1600,'stack_reserved_bytes':8192}
 binding=json.loads((MODELS/'SOURCE_BINDING.json').read_text());assert binding['bootRegionSha256']==BOOT_SHA
 for n,r in binding['files'].items():assert sha((MODELS/n).read_bytes())==r['sha256']
 original=load('unsigned_app704_original_validator',MODELS/'dfu_signature_validator.py')
 original.vector(binary,0x19000,0x74000)
 assert original.hex_bytes(a.build/'pixljs.hex',0x19000,0x74000)==binary
 assert elf[:7]==b'\x7fELF\x01\x01\x01' and struct.unpack_from('<HH',elf,16)==(2,40)
 with tempfile.TemporaryDirectory(prefix='unsigned-app704-') as name:
  extracted=Path(name)/'application.bin'
  subprocess.check_call([tools/'arm-none-eabi-objcopy','-O','binary',a.build/'pixljs.out',extracted])
  assert extracted.read_bytes()==binary
 def symbols(path):
  result=subprocess.check_output([tools/'arm-none-eabi-nm','-n',path],text=True)
  return {r[2]:int(r[0],16)for line in result.splitlines()if len(r:=line.split())==3}
 sym=symbols(a.build/'pixljs.out');stack,reset=struct.unpack_from('<II',binary)
 assert sym['__isr_vector']==0x19000 and sym['__StackTop']==stack==0x20010000
 assert sym['__StackTop']-sym['__StackLimit']==8192 and sym['__StackLimit']-sym['__HeapLimit']==1600
 public_source=(MODELS/'dfu_public_key.c').read_bytes()
 assert sha(public_source)=='0fb84691d29063af5175f67b3ec730ad32f23c3929f6083bd9360766739da6e3'
 initializer=re.search(r'pk\[64\]\s*=\s*\{([^}]+)\}',public_source.decode()).group(1)
 key=bytes(int(v,16)for v in re.findall(r'0x([0-9a-fA-F]{2})',initializer));assert len(key)==64
 ec.EllipticCurvePublicNumbers(int.from_bytes(key[:32],'little'),int.from_bytes(key[32:],'little'),ec.SECP256R1()).public_key()
 boot=a.boot_bin.read_bytes();assert sha(boot.ljust(28672,b'\xff'))==BOOT_SHA
 boot_sym=symbols(a.boot_elf);start=boot_sym['pk']-0x77000;assert 0<=start and boot[start:start+64]==key
 crypto=load('unsigned_app704_boot_binding',MODELS/'elf_crypto_regression.py');bound=crypto.elf_load(a.boot_elf,a.boot_bin)
 assert bound[0]==boot
 config=(ROOT/'fw/bootloader/config/sdk_config.h').read_text();assert re.search(r'^#define\s+NRF_DFU_HW_VERSION\s+52\s*$',config,re.M)
 assert sha(a.softdevice_zip.read_bytes())==SD_ZIP_SHA
 with zipfile.ZipFile(a.softdevice_zip)as z:
  path,=[n for n in z.namelist()if n.endswith('.hex')];sd_hex=z.read(path)
 assert sha(sd_hex)=='92bcdc1aa51142ed212bb0dbcdf57093a1bad391f1cf5adca60effe14bdb7ec6'
 with tempfile.TemporaryDirectory(prefix='s112-public-')as name:
  path=Path(name)/'s112.hex';path.write_bytes(sd_hex);softdevice=original.hex_bytes(path,0,0x19000)
 assert struct.unpack_from('<H',softdevice,0x300c)[0]==0x126
 old=a.historical_app703_ota.read_bytes();assert len(old)==260284 and sha(old)==OLD_OTA_SHA
 handoff={'schema':1,'artifactStatus':'unsigned-application-awaiting-signature','board':'LCD','firmwareVersion':PINS['version'],'applicationCounter':704,'hardwareVersion':52,'softDeviceRequirements':['0x0126'],'applicationType':'application-only','applicationBytes':len(binary),'applicationBinSha256':sha(binary),'applicationHexSha256':artifacts['pixljs.hex'],'sourceId':PINS['sourceId'],'bootloaderRegionSha256':BOOT_SHA,'publicVerificationKeySourceSha256':sha(public_source),'signatureVerified':False,'signingPerformed':False,'deviceAccess':False,'otaSha256':None,'otaBytes':None}
 (out/'SIGNING_INPUTS.json').write_text(json.dumps(handoff,indent=2)+'\n')
 report={'schema':1,'passed':True,'scope':'Unsigned artifact, ELF/HEX/BIN identity, source inputs, resources and public signing prerequisites only','pins':PINS,'artifactHashes':artifacts,'productionInputsRechecked':len(current),'productionSourceFingerprint':fingerprint(current),'linkerBudget':budget,'ELFPhysicalBINByteIdentical':True,'HEXPhysicalBINByteIdentical':True,'vectors':{'origin':hex(sym['__isr_vector']),'initialStack':hex(stack),'resetThumb':hex(reset),'imageEndExclusive':hex(0x19000+len(binary)),'applicationPartitionEndExclusive':'0x74000'},'publicKey':{'curve':'secp256r1','sourceSha256':sha(public_source),'rawKeySha256':sha(key),'presentInBoundZ21ELFAndBIN':True},'bootloaderELFBinding':bound[3],'softDeviceArchiveSha256':SD_ZIP_SHA,'softDeviceFwid':294,'hardwareVersion':52,'historicalApp703Zip':{'bytes':len(old),'sha256':sha(old),'unchanged':True},'signatureVerificationRun':False,'signedOTAAvailableToThisCheck':False,'initCommandAcceptanceRun':False,'privateKeyRead':False,'signingPerformed':False,'deviceAccess':False,'wrapperSha256':sha(Path(__file__).read_bytes()),'limitations':['No App704 signature or DFU acceptance result exists in this report.','Counter/HW/FWID are required inputs for a later signed application package, not verified contents of an App704 DAT.','No physical device, radio transfer, erase/program, settings commit or handover test.']}
 (out/'RESULTS.json').write_text(json.dumps(report,indent=2)+'\n')
 print('PASS unsigned App704: exact BIN/ELF/HEX, 732 inputs, full SourceID, resource gates, public Z21 key, HW52/FWID0x0126 and unchanged historical App703 ZIP')
 print('NO App704 signature verification, DFU init acceptance or signed OTA claimed')
if __name__=='__main__':main()
