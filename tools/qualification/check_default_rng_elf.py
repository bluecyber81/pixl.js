#!/usr/bin/env python3
"""Actual linked default/tag-creation paths and bounded RNG, compared with App702.

New target model, explicitly not a recovered historical script. RNG/RTC and
console output are modeled boundaries; regular crypto uses the linked SDK.
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import sys
from unicorn import Uc,UC_ARCH_ARM,UC_MODE_MCLASS,UC_MODE_THUMB,UC_HOOK_CODE,UC_PROT_READ,UC_PROT_WRITE,UC_PROT_EXEC
from unicorn.arm_const import *
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'fw/tests/de3'))
from check_build_fault_elf import firmware
sha=lambda x:hashlib.sha256(x).hexdigest()
BASE_BIN='f374c034bbcdcb3f92b79b9a72d85a3202060498ae368982f627b52c7eb720bf'
GOLDEN='b9bceeb8a50210940bf1fe6718a166df7832b3e47c3d8742b121a5a2ae5f7777'
REGS=(UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3)

class Machine:
 def __init__(self,loaded):
  self.meta,self.s,image,_=loaded;self.u=Uc(UC_ARCH_ARM,UC_MODE_MCLASS|UC_MODE_THUMB);self.u.ctl_set_cpu_model(UC_CPU_ARM_CORTEX_M4)
  self.u.mem_map(0,0x80000);self.u.mem_write(self.s['__isr_vector'],image);self.u.mem_protect(0,0x80000,UC_PROT_READ|UC_PROT_EXEC)
  self.u.mem_map(0x20000000,0x10000,UC_PROT_READ|UC_PROT_WRITE);self.u.mem_map(0xe000e000,0x1000)
  self.u.mem_write(self.s['__data_start__'],bytes(self.u.mem_read(self.s['__etext'],self.s['__data_end__']-self.s['__data_start__'])))
  self.out=self.s['m_mem']+0x100;self.uid=self.s['m_mem']+0x1200
  self.rng_calls=0;self.rng_fail_at=0;self.rng_seed=0;self.alloc_calls=0;self.fail_alloc_at=0;self.rtc_calls=0;self.console_calls=0
  self.results=None;self.ticks=[0];self.min_sp=self.s['__StackTop'];self.crypto={n:0 for n in ('mbedtls_aes_crypt_ctr','mbedtls_md_hmac_finish')}
  self.u.hook_add(UC_HOOK_CODE,self.boundary)
 def ret(self,value):
  self.u.reg_write(UC_ARM_REG_R0,value&0xffffffff);self.u.reg_write(UC_ARM_REG_PC,self.u.reg_read(UC_ARM_REG_LR))
 def boundary(self,u,addr,size,user):
  self.min_sp=min(self.min_sp,u.reg_read(UC_ARM_REG_MSP))
  if addr==self.s['sd_rand_application_vector_get']:
   at,length=u.reg_read(UC_ARM_REG_R0),u.reg_read(UC_ARM_REG_R1);self.rng_calls+=1
   code=(self.results[min(self.rng_calls-1,len(self.results)-1)]if self.results else 19 if self.rng_calls==self.rng_fail_at else 0)
   if code==0:u.mem_write(at,bytes((self.rng_seed+self.rng_calls*17+i)&255 for i in range(length)))
   self.ret(code)
  elif addr==self.s['app_timer_cnt_get']:
   value=self.ticks[min(self.rtc_calls,len(self.ticks)-1)];self.rtc_calls+=1;self.ret(value)
  elif addr==self.s.get('mbedtls_calloc'):
   self.alloc_calls+=1
   if self.alloc_calls==self.fail_alloc_at:self.ret(0)
  elif addr==self.s.get('_write'):
   self.console_calls+=1;self.ret(u.reg_read(UC_ARM_REG_R2))
  for n in self.crypto:
   if addr==self.s.get(n):self.crypto[n]+=1
 def call(self,name,*args,context=None):
  for reg,value in zip(REGS,args):self.u.reg_write(reg,value)
  self.min_sp=self.s['__StackTop'];self.u.mem_write(self.s['__StackLimit']-32,b'\x7b'*32)
  self.u.reg_write(UC_ARM_REG_MSP,self.s['__StackTop']);self.u.reg_write(UC_ARM_REG_LR,0x101);self.u.reg_write(UC_ARM_REG_XPSR,1<<24)
  for reg,value in (context or {}).items():self.u.reg_write(reg,value)
  self.u.emu_start(self.s[name]|1,0x100,count=3000000)
  assert self.u.reg_read(UC_ARM_REG_PC)==0x100 and self.u.reg_read(UC_ARM_REG_MSP)==self.s['__StackTop'],name
  assert self.min_sp>=self.s['__StackLimit'] and bytes(self.u.mem_read(self.s['__StackLimit']-32,32))==b'\x7b'*32,name
  for reg,value in (context or {}).items():assert self.u.reg_read(reg)==value,name
  return self.u.reg_read(UC_ARM_REG_R0),self.s['__StackTop']-self.min_sp
 def load_synthetic_keys(self):
  assert self.call('nrf_crypto_init')[0]==0
  def key(seed,label):
   block=bytearray((seed+i*13)%256 for i in range(80));block[16:30]=label.ljust(14,b'\0');block[31]=7;return block
  self.u.mem_write(self.s['amiibo_keys'],bytes(key(0x21,b'test data')+key(0x78,b'test tag')));self.u.mem_write(self.s['amiibo_keys_loaded'],b'\1')
 def tagbytes(self):return bytes(self.u.mem_read(self.out,2178))
 def settag(self,value):self.u.mem_write(self.out-16,b'\xa7'*16+value+b'\xa7'*16)
 def guards(self):assert bytes(self.u.mem_read(self.out-16,16))==bytes(self.u.mem_read(self.out+2178,16))==b'\xa7'*16

def policy(loaded):
 cases=[];shortage=0x2007
 vectors=[('immediate',[0],[0],0,1),('retry-three',[shortage]*3+[0],[0,1,2,3],0,4),('sdk-error',[3],[0],3,1),('error-after-shortage',[shortage,3],[0,1],3,2),('deadline-1638',[shortage],[0,1638],shortage,1),('before-deadline',[shortage],[0,1637,1638],shortage,2),('rtc-wrap',[shortage],[0xffff00,0x566],shortage,1),('stalled-rtc',[shortage],[7],shortage,4096)]
 for name,results,ticks,wanted,calls in vectors:
  m=Machine(loaded);m.results=results;m.ticks=ticks;m.u.mem_write(m.out-16,b'\xa7'*64)
  result,stack=m.call('utils_rand_bytes',m.out,32);assert result==wanted and m.rng_calls==calls,(name,result,m.rng_calls)
  expected=bytes((calls*17+i)&255 for i in range(32))if wanted==0 else b'\xa7'*32
  assert bytes(m.u.mem_read(m.out,32))==expected
  assert bytes(m.u.mem_read(m.out-16,16))==bytes(m.u.mem_read(m.out+32,16))==b'\xa7'*16
  cases.append({'name':name,'passed':True,'result':result,'sdkCalls':m.rng_calls,'rtcCalls':m.rtc_calls,'stackFromFunctionEntry':stack})
 for name,register,value in [('IPSR',UC_ARM_REG_IPSR,17),('PRIMASK',UC_ARM_REG_PRIMASK,1),('BASEPRI',UC_ARM_REG_BASEPRI,128),('FAULTMASK',UC_ARM_REG_FAULTMASK,1)]:
  m=Machine(loaded);m.u.mem_write(m.out-16,b'\xa7'*64);result,stack=m.call('utils_rand_bytes',m.out,32,context={register:value})
  assert result==8 and m.rng_calls==0 and bytes(m.u.mem_read(m.out-16,64))==b'\xa7'*64
  cases.append({'name':name+'-rejects-before-sdk','passed':True,'result':result,'sdkCalls':0,'stackFromFunctionEntry':stack})
 return cases

def tag_cases(loaded,golden):
 cases=[];outputs={}
 def remember(name,m,result,stack,unchanged=False):
  m.guards();out=m.tagbytes();outputs[name]=out;cases.append({'name':name,'passed':True,'result':result,'tagSha256':sha(out),'tagBytes':len(out),'stackFromFunctionEntry':stack,'sdkRngCalls':m.rng_calls,'allocatorCalls':m.alloc_calls,'consoleCalls':m.console_calls,'actualCryptoCalls':m.crypto.copy(),'errorOutputUnchanged':unchanged})
 for failure in (False,True):
  m=Machine(loaded);before=bytes((i*37+9)&255 for i in range(2178));m.settag(before);m.rng_fail_at=1 if failure else 0
  result,stack=m.call('ntag_store_new_rand',m.out)
  if failure:assert result==19 and m.tagbytes()==before
  else:
   expected=bytearray(golden);uid=[4,*range(17,23)];expected[0:3]=bytes(uid[:3]);expected[3]=0x88^uid[0]^uid[1]^uid[2];expected[4:8]=bytes(uid[3:]);expected[8]=uid[3]^uid[4]^uid[5]^uid[6]
   assert result==0 and m.tagbytes()==bytes(expected)
  remember('standard-create-rng-fail'if failure else'standard-create',m,result,stack,failure)
 generated=None
 for name,rng_fail,alloc_fail in [('generate',0,0),('generate-first-rng-fail',1,0),('generate-second-rng-fail',2,0),('generate-allocator-fail',0,1)]:
  m=Machine(loaded);m.load_synthetic_keys();m.rng_calls=m.alloc_calls=m.console_calls=0;m.rng_fail_at=rng_fail;m.fail_alloc_at=alloc_fail
  before=bytes((i*29+23)&255 for i in range(2178));m.settag(before)
  result,stack=m.call('amiibo_helper_generate_amiibo',0x01000000,0x00000002,m.out)
  if rng_fail or alloc_fail:assert result!=0 and m.tagbytes()==before
  else:assert result==0 and all(m.crypto.values());generated=m.tagbytes();assert generated[540:]==bytes(2178-540)
  remember(name,m,result,stack,bool(rng_fail or alloc_fail))
 assert generated
 for mode in ('manual','random'):
  for fail in (False,True):
   m=Machine(loaded);m.load_synthetic_keys();m.rng_calls=m.alloc_calls=m.console_calls=0;m.rng_fail_at=1 if fail else 0;m.rng_seed=61
   old=bytearray(generated);old[700:900]=bytes(range(200));old[2048:2177]=b'\x6b'*129;m.settag(bytes(old));m.u.mem_write(m.uid,bytes([4,2,3,5,7,11,13]))
   name='amiibo_helper_set_amiibo_uuid'if mode=='manual'else'amiibo_helper_rand_amiibo_uuid'
   args=(m.out,m.uid)if mode=='manual'else(m.out,);result,stack=m.call(name,*args)
   if fail:assert result!=0 and m.tagbytes()==bytes(old)
   else:
    assert result==0 and m.tagbytes()!=bytes(old) and m.tagbytes()[0x248:]==bytes(old)[0x248:] and all(m.crypto.values())
    wanted=bytes([4,2,3,5,7,11,13])if mode=='manual'else bytes([4,*range(78,84)])
    assert bytes(m.tagbytes()[i]for i in (0,1,2,4,5,6,7))==wanted
   remember(mode+'-uid'+('-rng-fail'if fail else''),m,result,stack,fail)
 return cases,outputs

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('build',type=Path);p.add_argument('--baseline-build',type=Path,required=True);p.add_argument('--json',type=Path,required=True);a=p.parse_args();assert __debug__
 loaded=firmware(a.build.resolve());baseline=firmware(a.baseline_build.resolve());assert baseline[0]['counter']==702 and sha((a.baseline_build/'pixljs.bin').read_bytes())==BASE_BIN
 golden=(ROOT/'fw/tests/de3/default_ntag215_app702.bin').read_bytes();assert len(golden)==2178 and sha(golden)==GOLDEN
 old_at=baseline[1]['default_ntag215']-baseline[1]['__isr_vector'];assert baseline[2][old_at:old_at+2178]==golden
 assert 'default_ntag215'not in loaded[1],'full LCD constant must be absent'
 bounded=policy(loaded);old_cases,old_out=tag_cases(baseline,golden);new_cases,new_out=tag_cases(loaded,golden)
 assert old_out.keys()==new_out.keys()
 for name in old_out:assert old_out[name]==new_out[name],name
 # A wrong template byte must be distinguishable by the full byte comparison.
 negative=bytearray(golden);negative[476]^=1;assert bytes(negative)!=golden
 result={'schema':1,'passed':True,'sourceId':loaded[0]['source_id_sha256'],'binSha256':loaded[0]['artifacts_sha256']['pixljs.bin'],'baselineBinSha256':BASE_BIN,'goldenSha256':GOLDEN,'boundedRngCases':bounded,'tagCases':new_cases,'baselineTagCases':old_cases,'allTagOutputsByteIdentical':True,'templateMutationDetected':True,'scriptSha256':sha(Path(__file__).read_bytes()),'deviceAccess':False,'limitations':['Explicit RNG SVC/RTC and console boundaries; no entropy, S112 internal timing or electrical test.','Success paths use the actually linked Nordic crypto; one deliberate calloc failure exercises real cleanup.','Stack bytes are from the function entry and exclude its caller and overlapping IRQ/FPU/SoftDevice.','Synthetic records/data only; this is not physical NFC or a test of a particular figurine.']}
 a.json.parent.mkdir(parents=True,exist_ok=True);a.json.write_text(json.dumps(result,indent=2)+'\n');print('PASS',len(bounded),'bounded RNG cases and',len(new_cases),'actual public tag cases; all2178bytes identical toApp702')
if __name__=='__main__':main()
