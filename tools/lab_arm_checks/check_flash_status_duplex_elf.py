#!/usr/bin/env python3
"""Exercise the linked LCD status helper, HAL and Nordic SPIM using MMIO."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--source-root',type=Path,required=True)
p.add_argument('build',type=Path)
p.add_argument('--json',type=Path,required=True)
a=p.parse_args()
sys.path.insert(0,str(a.source_root.resolve()/'fw/tests/de3'))
from lcd_device_model import Model
from unicorn.arm_const import UC_ARM_REG_R0

class FlashModel(Model):
    def __init__(self,elf,binary):
        self.status=0
        self.command_dummy=0xff
        self.failure=None
        self.starts=[]
        self.stops=0
        self.critical_stack=[]
        super().__init__(elf,binary)

    def enter(self):
        # Real SDK nesting: inner fault bookkeeping must retain the outer guard.
        was_masked=self.masked
        self.critical_stack.append(was_masked)
        self.cpu.mem_write(self.cpu.reg_read(UC_ARM_REG_R0),bytes((int(was_masked),)))
        self.masked=True
        self.respond()

    def leave(self):
        assert self.masked and self.critical_stack
        nested=self.cpu.reg_read(UC_ARM_REG_R0)
        assert nested==int(self.critical_stack.pop())
        if not nested:
            assert self.gpio & (1<<18), 'Flash CS must be released before IRQs'
            self.masked=False
        self.respond()

    def mmio_read(self,cpu,offset,size,base):
        if base+offset in (0x40003118,0x40003104):
            self.rtc+=512  # explicit modeled time advance for the timeout path
        return super().mmio_read(cpu,offset,size,base)

    def memory_write(self,cpu,access,address,size,value,data):
        if address==0x40003014 and value==1:
            self.stops+=1
            if self.failure!='no_end_or_stop':self.write32(0x40003104,1)
            return
        if address!=0x40003010 or value!=1:
            return super().memory_write(cpu,access,address,size,value,data)
        assert self.masked and not self.gpio & (1<<18)
        assert self.gpio & (1<<27), 'LCD must remain deselected'
        assert self.u32(0x40003524)==0x80000000
        assert self.u32(0x40003508)==26 and self.u32(0x4000350c)==25
        assert self.u32(0x40003554)==0
        tx,ntx=self.u32(0x40003544),self.u32(0x40003548)
        rx,nrx=self.u32(0x40003534),self.u32(0x40003538)
        payload=bytes(cpu.mem_read(tx,ntx)) if ntx else b''
        self.starts.append({'tx':payload.hex(),'rx_len':nrx})
        if payload==b'\xab':
            assert nrx==0  # normal public flash-init wake command
        else:
            assert payload==b'\x05\xff' and nrx==2
            cpu.mem_write(rx,bytes((self.command_dummy,self.status)))
        self.write32(0x4000354c,ntx-(self.failure=='short_tx'))
        self.write32(0x4000353c,nrx-(self.failure=='short_rx'))
        if self.failure not in ('no_end','no_end_or_stop'):self.write32(0x40003118,1)

def ready():
    m=FlashModel(a.build/'pixljs.out',a.build/'pixljs.bin')
    m.call('hal_spi_bus_init')
    scratch=m.symbols['__HeapBase']
    m.write32(scratch,27);m.call('hal_spi_bus_attach',scratch)
    assert m.call('hal_spi_flash_init')==0
    assert m.starts==[{'tx':'ab','rx_len':0}]
    names=[n for n in m.symbols if n=='hal_spi_flash_read_status.constprop.0']
    assert len(names)==1
    return m,scratch+32,names[0]

m,out,name=ready()
cases=0
for dummy in (0,255):
    for status in range(256):
        m.status=status;m.command_dummy=dummy;m.starts.clear()
        m.cpu.mem_write(out-1,b'\x13\xa5\x37')
        assert m.call(name,out)==0
        assert bytes(m.cpu.mem_read(out-1,3))==bytes((0x13,status,0x37))
        assert m.starts==[{'tx':'05ff','rx_len':2}]
        assert not m.masked and m.gpio & (1<<18)
        cases+=1

failures=[]
for fault in ('short_tx','short_rx','no_end'):
    m,out,name=ready();m.starts.clear();m.failure=fault
    m.cpu.mem_write(out-1,b'\x13\xa5\x37')
    m.cpu.mem_write(m.symbols['m_read_ready'],b'\x01')
    generation=m.u32(m.symbols['m_io_fault_generation'])
    result=m.call(name,out)
    assert result!=0 and bytes(m.cpu.mem_read(out-1,3))==b'\x13\xa5\x37'
    assert bytes(m.cpu.mem_read(m.symbols['m_read_ready'],1))==b'\0'
    assert m.u32(m.symbols['m_io_fault_generation'])==generation+1
    assert not m.masked and m.gpio & (1<<18)
    if fault=='no_end':assert m.stops==1
    failures.append({'fault':fault,'return_code':result,'stop_requests':m.stops,
                     'readiness_invalidated_and_fault_epoch_advanced':True})

m,out,name=ready();m.failure='no_end_or_stop';m.cpu.mem_write(out,b'\xa5')
rejected=False
try:m.call(name,out)
except AssertionError as e:rejected='firmware fatal error' in str(e)
assert rejected and m.masked and m.gpio & (1<<18)
assert bytes(m.cpu.mem_read(out,1))==b'\xa5'

# Test-boundary negative control: wrong MOSI must fail before accepted DMA.
m,out,name=ready();m.write32(0x4000350c,24)
bad_pin=False
try:m.call(name,out)
except AssertionError:bad_pin=True
assert bad_pin

report={'passed':True,'status_and_dummy_cases':cases,'recoverable_errors':failures,
        'missing_end_and_stop_fatal_ownership_preserved':True,
        'negative_controls':['incorrect MOSI rejected at actual TASKS_START'],
        'application_bin_sha256':hashlib.sha256((a.build/'pixljs.bin').read_bytes()).hexdigest(),
        'script_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        'scope':'Actual linked status helper, HAL bus and Nordic SPIM; only IRQ/RTC/MMIO completion modeled. No physical chip, electrical timing or BLE time measured.'}
a.json.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
