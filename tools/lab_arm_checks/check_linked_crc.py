#!/usr/bin/env python3
"""Run actual linked Cortex-M4 LittleFS CRC functions; counts are not cycles."""
import argparse
import hashlib
import json
from pathlib import Path
import random
import subprocess
import zlib

from unicorn import Uc, UC_ARCH_ARM, UC_MODE_MCLASS, UC_MODE_THUMB, UC_HOOK_CODE
from unicorn.arm_const import (UC_CPU_ARM_CORTEX_M4, UC_ARM_REG_R0, UC_ARM_REG_R1,
                               UC_ARM_REG_R2, UC_ARM_REG_MSP, UC_ARM_REG_LR, UC_ARM_REG_PC)

def ref(seed, payload):
    c = seed
    for x in payload:
        c ^= x
        for _ in range(8):
            c = (c >> 1) ^ (0xedb88320 if c & 1 else 0)
    assert c == (zlib.crc32(payload, seed ^ 0xffffffff) ^ 0xffffffff)
    return c

class Linked:
    def __init__(self, build, nm):
        self.build = build
        lines = subprocess.check_output([str(nm), '-n', str(build / 'pixljs.out')], text=True)
        self.symbols = {line.split()[2]: int(line.split()[0], 16)
                        for line in lines.splitlines() if len(line.split()) == 3}
        s = self.symbols
        self.cpu = Uc(UC_ARCH_ARM, UC_MODE_MCLASS | UC_MODE_THUMB)
        self.cpu.ctl_set_cpu_model(UC_CPU_ARM_CORTEX_M4)
        self.cpu.mem_map(0, 0x80000)
        self.cpu.mem_map(0x20000000, 0x10000)
        self.cpu.mem_map(0xe000e000, 0x1000)
        self.cpu.mem_write(s['__isr_vector'], (build / 'pixljs.bin').read_bytes())
        self.cpu.mem_write(s['__data_start__'], bytes(self.cpu.mem_read(
            s['__etext'], s['__data_end__'] - s['__data_start__'])))
        self.buf = s['m_mem'] + 0x100
        self.sp = s['__StackTop'] - 64
        self.instructions = 0
        self.min_sp = self.sp
        self.cpu.hook_add(UC_HOOK_CODE, self.hook)

    def hook(self, cpu, address, size, user):
        self.instructions += 1
        self.min_sp = min(self.min_sp, cpu.reg_read(UC_ARM_REG_MSP))

    def call(self, seed, payload, alignment=0, null=False):
        ptr = self.buf + alignment
        framed = b'GUAR' + payload + b'DEND'
        self.cpu.mem_write(ptr - 4, framed)
        for reg, value in ((UC_ARM_REG_R0, seed), (UC_ARM_REG_R1, 0 if null else ptr),
                           (UC_ARM_REG_R2, len(payload)), (UC_ARM_REG_MSP, self.sp),
                           (UC_ARM_REG_LR, 0x101)):
            self.cpu.reg_write(reg, value)
        self.instructions = 0
        self.min_sp = self.sp
        self.cpu.emu_start(self.symbols['lfs_crc'] | 1, 0x100, count=200000)
        assert self.cpu.reg_read(UC_ARM_REG_PC) == 0x100
        assert self.cpu.reg_read(UC_ARM_REG_MSP) == self.sp
        assert bytes(self.cpu.mem_read(ptr - 4, len(framed))) == framed
        return self.cpu.reg_read(UC_ARM_REG_R0), self.instructions, self.sp-self.min_sp

def verify(build, nm):
    arm = Linked(build, nm)
    rng = random.Random(688)
    seeds = [0, 0xffffffff, 1, 0x80000000, 0x12345678, rng.getrandbits(32)]
    sizes = [0, 1, 2, 3, 4, 7, 8, 15, 16, 31, 32, 63, 64, 127, 128,
             255, 256, 257, 540, 572, 1024, 2048, 4096]
    cases = 0
    max_stack = 0
    for seed in seeds:
        assert arm.call(seed, b'', null=True)[0] == seed
        for size in sizes:
            payload = bytes(rng.getrandbits(8) for _ in range(size))
            expected = ref(seed, payload)
            for alignment in range(4):
                actual, _, used = arm.call(seed, payload, alignment)
                assert actual == expected, (size, alignment, seed)
                max_stack = max(max_stack, used)
                # Preserve caller-owned seed across irregular unaligned chunks.
                value = seed
                for off in range(0, size, 97):
                    value, _, used = arm.call(value, payload[off:off+97], (alignment+off) % 4)
                    max_stack = max(max_stack, used)
                assert value == expected
                cases += 1
    known, _, _ = arm.call(0xffffffff, b'123456789')
    assert known == 0x340bc6d9
    measured = []
    for size in (0, 1, 16, 64, 256, 540, 572, 1024, 2048, 4096):
        payload = bytes((i*29+17) % 256 for i in range(size))
        result, instructions, stack = arm.call(0xffffffff, payload, alignment=1)
        assert result == ref(0xffffffff, payload)
        measured.append({'bytes': size, 'instructions': instructions, 'stack_bytes': stack})
    # Deliberately replace the emulated function with 'return 0'; real files stay intact.
    arm.cpu.mem_write(arm.symbols['lfs_crc'], b'\x00\x20\x70\x47')
    arm.cpu.ctl_remove_cache(arm.symbols['lfs_crc'], arm.symbols['lfs_crc']+4)
    assert arm.call(0xffffffff, b'123456789')[0] != 0x340bc6d9
    return {'application_bin_sha256': hashlib.sha256((build/'pixljs.bin').read_bytes()).hexdigest(),
            'direct_and_streaming_cases': cases, 'null_empty_cases': len(seeds),
            'known_answer_cases': 1, 'negative_controls': 1,
            'max_crc_stack_bytes': max_stack, 'instruction_measurements': measured,
            'hardware_cycles_or_time_measured': False, 'passed': True}

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--nm', type=Path, required=True)
    p.add_argument('--baseline', type=Path, required=True)
    p.add_argument('--candidate', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    result = {name: verify(getattr(a, name), a.nm) for name in ('baseline', 'candidate')}
    result['scope'] = 'Actual linked lfs_crc, fixed Cortex-M4 emulator; instructions are not hardware cycles or BLE timing.'
    a.output.write_text(json.dumps(result, indent=2)+'\n')
    print(json.dumps(result, indent=2))
