#!/usr/bin/env python3
"""Exercise unchanged linked LCD flash-read code with modeled NOR/SPIM events.

The application, HAL, memcpy, timeout logic and pinned Nordic driver execute
from the supplied ELF/BIN. Hooks provide IRQ boundaries, RTC and peripheral
registers only. This is neither physical flash nor a wall-clock benchmark.
"""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def expected(address, size):
    # Independent immutable NOR byte oracle, including all 24 address bits.
    return bytes(((a * 101) ^ (a >> 8) * 17 ^ (a >> 16) * 7) & 255
                 for a in range(address, address + size))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-root', type=Path, required=True)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--nm', default=None)
    parser.add_argument('--stream-pages', type=int, default=4096)
    parser.add_argument('build', type=Path)
    parser.add_argument('--json', type=Path, required=True)
    args = parser.parse_args()
    assert 1 <= args.stream_pages <= 4096
    sys.path.insert(0, str(args.source_root.resolve() / 'fw/tests/de3'))
    import lcd_device_model
    from unicorn import UC_HOOK_CODE
    from unicorn.arm_const import UC_ARM_REG_R0

    nm = args.nm or shutil.which('arm-none-eabi-nm') or shutil.which('arm-linux-gnueabihf-nm')
    if not nm:
        raise RuntimeError('Specify a GNU nm that can read the supplied ARM ELF')
    # nm only supplies the ELF symbol table; it does not execute/translate code.
    # An explicitly selected generic GNU nm is valid when it parses this ELF.
    lcd_device_model.tool = lambda name: nm if name == 'nm' else (_ for _ in ()).throw(
        ValueError('unexpected symbol-reader tool: ' + name))

    class FlashModel(lcd_device_model.Model):
        def hook(self, name, fn):
            # Generic GNU nm exposes ELF's Thumb bit; ARM nm usually clears it.
            # Unicorn code-hook addresses identify instructions without that bit.
            address = self.symbols[name] & ~1
            return self.cpu.hook_add(UC_HOOK_CODE, lambda *unused: fn(), begin=address, end=address)

        def __init__(self, build):
            self.starts = []
            self.reads = []
            self.current = None
            self.stops = 0
            self.critical_stack = []
            self.fault = None
            self.fault_phase = 0
            self.fault_triggered = False
            self.pending_fault = None
            self.command_dummy = 0xC7
            self.corrupt_data = False
            self.corrupted = False
            super().__init__(build / 'pixljs.out', build / 'pixljs.bin')

        def enter(self):
            previous = self.masked
            self.critical_stack.append(previous)
            self.cpu.mem_write(self.cpu.reg_read(UC_ARM_REG_R0), bytes((int(previous),)))
            self.masked = True
            self.respond()

        def leave(self):
            assert self.masked and self.critical_stack
            nested = self.cpu.reg_read(UC_ARM_REG_R0)
            assert nested == int(self.critical_stack.pop())
            if not nested:
                assert self.gpio & (1 << 18), 'Flash CS released before IRQ guard'
                self.masked = False
            self.respond()

        def mmio_read(self, cpu, offset, size, base):
            address = base + offset
            if address in (0x40003118, 0x40003104):
                self.rtc = (self.rtc + 512) & 0xFFFFFF
                if address == 0x40003118 and self.pending_fault == 'end_without_stop' and self.stops:
                    self.write32(address, 1)
            return super().mmio_read(cpu, offset, size, base)

        def memory_write(self, cpu, access, address, size, value, data):
            if address in (0x50000508, 0x5000050C):
                previous = self.gpio
                super().memory_write(cpu, access, address, size, value, data)
                if previous & (1 << 18) and not self.gpio & (1 << 18):
                    assert self.current is None, 'nested flash CS'
                    self.current = {'command': None, 'offset': 0, 'phase': 0, 'address': None}
                if not previous & (1 << 18) and self.gpio & (1 << 18):
                    if self.current and self.current['command'] == 3:
                        self.reads.append(dict(self.current))
                    self.current = None
                return
            if address == 0x40003014 and value == 1:  # TASKS_STOP
                self.stops += 1
                if self.pending_fault not in ('no_end_or_stop', 'end_without_stop'):
                    self.write32(0x40003104, 1)
                return
            if address != 0x40003010 or value != 1:  # TASKS_START
                return super().memory_write(cpu, access, address, size, value, data)
            assert self.masked and not self.gpio & (1 << 18), ('unguarded flash DMA', self.masked, hex(self.gpio), self.critical_stack, self.pin_events[-6:])
            assert self.gpio & (1 << 27), 'LCD must be deselected'
            assert self.current is not None
            assert self.u32(0x40003524) == 0x80000000, '8 MHz SPI expected'
            assert (self.u32(0x40003508), self.u32(0x4000350C), self.u32(0x40003510)) == (26, 25, 19), 'SPI pin configuration mismatch'
            assert self.u32(0x40003554) == 0, 'SPI mode 0, MSB first'
            tx, ntx = self.u32(0x40003544), self.u32(0x40003548)
            rx, nrx = self.u32(0x40003534), self.u32(0x40003538)
            assert 0 < max(ntx, nrx) <= 255, '8-bit EasyDMA MAXCNT'
            if ntx:
                assert 0x20000000 <= tx < tx + ntx <= 0x20010000
            if nrx:
                assert 0x20000000 <= rx < rx + nrx <= 0x20010000
            payload = bytes(cpu.mem_read(tx, ntx)) if ntx else b''
            item = self.current
            if item['command'] is None:
                assert payload
                item['command'] = payload[0]
                if payload[0] == 3:
                    assert ntx == 4
                    item['address'] = int.from_bytes(payload[1:4], 'big')
            elif item['command'] == 3:
                assert ntx == 0, 'read data must not resend a command'
            command = item['command']
            assert command in (3, 5, 0xAB), 'read test must not write or erase NOR'
            clocks = max(ntx, nrx)
            item['phase'] += 1
            entry = {'command': command, 'phase': item['phase'], 'tx_length': ntx,
                     'rx_length': nrx, 'wire_bytes': clocks, 'tx_hex': payload.hex()}
            self.starts.append(entry)
            if command == 3:
                received = bytearray(self.command_dummy if item['offset'] + i < 4 else
                                     expected(item['address'] + item['offset'] + i - 4, 1)[0]
                                     for i in range(nrx))
                if self.corrupt_data and item['phase'] == 2 and received:
                    received[len(received) // 2] ^= 1
                    self.corrupted = True
            elif command == 5:
                assert payload == b'\x05\xff' and nrx == 2
                received = bytearray((self.command_dummy, 0))  # NOR ready, WEL=0
            else:
                assert payload == b'\xab' and nrx == 0
                received = bytearray()
            if nrx:
                cpu.mem_write(rx, bytes(received))
            item['offset'] += clocks
            active = self.fault if command == 3 and item['phase'] == self.fault_phase else None
            if active:
                self.fault_triggered = True
            self.pending_fault = active
            assert active != 'short_tx' or ntx
            assert active != 'short_rx' or nrx
            self.write32(0x4000354C, ntx - (active == 'short_tx'))
            self.write32(0x4000353C, nrx - (active == 'short_rx'))
            if active not in ('no_end', 'no_end_or_stop', 'end_without_stop'):
                self.write32(0x40003118, 1)

        def ready(self):
            self.call('hal_spi_bus_init')
            scratch = self.symbols['__HeapBase']
            self.write32(scratch, 27)
            self.call('hal_spi_bus_attach', scratch)
            assert self.call('hal_spi_flash_init') == 0
            assert self.starts == [{'command': 0xAB, 'phase': 1, 'tx_length': 1,
                                    'rx_length': 0, 'wire_bytes': 1, 'tx_hex': 'ab'}]
            self.starts.clear()
            return scratch + 128

        def clean(self):
            assert not self.masked and not self.critical_stack
            assert self.current is None and self.gpio & (1 << 18) and self.gpio & (1 << 27)

        def checked_read(self, address, length, align=0):
            out = self.symbols['__HeapBase'] + 128 + align
            assert out + length + 1 < self.symbols['__StackLimit']
            before = len(self.starts)
            before_reads = len(self.reads)
            self.cpu.mem_write(out - 1, b'\xD3' + b'\xA5' * length + b'\x7E')
            result = self.call('hal_spi_flash_read', address, out, length)
            assert result == 0, result
            self.clean()
            observed = bytes(self.cpu.mem_read(out - 1, length + 2))
            assert observed[0] == 0xD3 and observed[-1] == 0x7E, 'caller bounds changed'
            assert observed[1:-1] == expected(address, length), 'flash byte oracle mismatch'
            current = self.starts[before:]
            read_starts = [entry for entry in current if entry['command'] == 3]
            assert len(self.reads) == before_reads + 1, 'one continuous CS transaction per read'
            assert self.reads[-1]['address'] == address
            assert sum(entry['wire_bytes'] for entry in read_starts) == length + 4
            return read_starts

    def validate_build(build, optimized):
        identity = json.loads((build / 'BUILD_RESULT.json').read_text())
        for artifact in ('pixljs.bin', 'pixljs.out'):
            assert sha(build / artifact) == identity['artifacts_sha256'][artifact]
        m = FlashModel(build)
        m.ready()
        cases = []
        for dummy in (0, 255):
            m.command_dummy = dummy
            for address, length, alignment in [
                (0, 256, 0), (256, 256, 1), (0x123400, 256, 2), (0xFFFF00, 256, 3),
                (1, 256, 0), (255, 256, 1), (0, 1, 0), (0, 2, 1), (0, 16, 2),
                (0, 127, 3), (0, 128, 0), (0, 129, 1), (0, 252, 2), (1, 252, 3),
                (0, 255, 0), (0, 257, 1), (0, 511, 2), (0, 512, 3), (0, 540, 0)]:
                descriptors = m.checked_read(address, length, alignment)
                count = (2 if optimized and (length == 252 or (length == 256 and address % 256 == 0))
                         else 1 + (length + 127) // 128)
                assert len(descriptors) == count, descriptors
                if optimized and length == 256 and address % 256 == 0:
                    assert [(d['tx_length'], d['rx_length']) for d in descriptors] == [(4, 8), (0, 252)]
                cases.append({'address': address, 'bytes': length, 'buffer_alignment': alignment,
                              'command_rx_dummy': dummy, 'dma_starts': len(descriptors)})
        invalid = []
        for address, out, length, expected_rc in [
            (0, 0, 256, 7), (0x1000000, m.symbols['__HeapBase'] + 128, 1, 7),
            (0xFFFF01, m.symbols['__HeapBase'] + 128, 256, 7),
            (1, m.symbols['__HeapBase'] + 128, 0xFFFFFFFF, 7),
            (0xFFFFFFFF, 0, 0, 0)]:
            before = len(m.starts)
            result = m.call('hal_spi_flash_read', address, out, length)
            assert result == expected_rc and len(m.starts) == before
            m.clean()
            invalid.append({'address': address, 'bytes': length, 'null_buffer': out == 0,
                            'return_code': result, 'dma_starts': 0})
        m.starts.clear()
        for page in range(args.stream_pages):
            m.checked_read(page * 256, 256, page % 4)
        data = [entry for entry in m.starts if entry['command'] == 3]
        result = {'counter': identity['counter'], 'application_bin_sha256': sha(build / 'pixljs.bin'),
                  'application_elf_sha256': sha(build / 'pixljs.out'), 'success_cases': cases,
                  'invalid_and_noop_cases': invalid, 'stream_pages': args.stream_pages,
                  'stream_data_bytes': args.stream_pages * 256, 'stream_dma_starts': len(data),
                  'stream_wire_bytes': sum(x['wire_bytes'] for x in data)}
        assert result['stream_dma_starts'] == args.stream_pages * (2 if optimized else 3)
        assert result['stream_wire_bytes'] == args.stream_pages * 260
        return result

    current = validate_build(args.build, True)
    baseline = validate_build(args.baseline, False) if args.baseline else None
    failures = []
    for phase in (1, 2):
        for fault in ('short_rx', 'no_end', 'end_without_stop', 'no_end_or_stop') + (('short_tx',) if phase == 1 else ()):
            m = FlashModel(args.build)
            out = m.ready()
            m.checked_read(0, 256)
            m.starts.clear()
            m.fault, m.fault_phase = fault, phase
            before_epoch = m.u32(m.symbols['m_io_fault_generation'])
            m.cpu.mem_write(out - 1, b'\xD3' + b'\xA5' * 256 + b'\x7E')
            if fault == 'no_end_or_stop':
                rejected = False
                try:
                    m.call('hal_spi_flash_read', 256, out, 256)
                except AssertionError as error:
                    rejected = 'firmware fatal error' in str(error)
                assert rejected and m.fault_triggered and m.masked and m.gpio & (1 << 18)
                assert m.stops == 1
                result = 'fatal-no-return'
                retry = False
            else:
                result = m.call('hal_spi_flash_read', 256, out, 256)
                expected_error = {'short_rx': 12, 'short_tx': 12, 'no_end': 13, 'end_without_stop': 3}[fault]
                assert result == expected_error and m.fault_triggered
                m.clean()
                assert bytes(m.cpu.mem_read(m.symbols['m_read_ready'], 1)) == b'\0'
                assert m.u32(m.symbols['m_io_fault_generation']) == before_epoch + 1
                assert len([x for x in m.starts if x['command'] == 3]) == phase
                if fault in ('no_end', 'end_without_stop'):
                    assert m.stops == 1
                m.fault = None
                m.pending_fault = None
                before_starts = len(m.starts)
                if fault == 'end_without_stop':
                    assert m.call('hal_spi_flash_read', 256, out, 256) != 0
                    assert len(m.starts) == before_starts
                    m.clean()
                    retry = False
                else:
                    m.checked_read(256, 256)
                    assert [x['command'] for x in m.starts[before_starts:]] == [5, 3, 3]
                    retry = True
            assert bytes(m.cpu.mem_read(out - 1, 1)) == b'\xD3'
            assert bytes(m.cpu.mem_read(out + 256, 1)) == b'\x7E'
            failures.append({'fault': fault, 'read_dma_phase': phase, 'return': result,
                             'stop_requests': m.stops, 'byte_exact_retry_after_status_read': retry})

    controls = []
    m = FlashModel(args.build)
    m.ready()
    m.corrupt_data = True
    try:
        m.checked_read(0, 256)
    except AssertionError as error:
        assert m.corrupted and 'flash byte oracle mismatch' in str(error)
        controls.append('one wrong received data byte rejected by independent byte oracle')
    else:
        raise AssertionError('byte-oracle negative control was not rejected')
    m = FlashModel(args.build)
    m.ready()
    m.write32(0x4000350C, 24)
    try:
        m.checked_read(0, 256)
    except AssertionError as error:
        assert 'SPI pin configuration mismatch' in str(error)
        controls.append('wrong MOSI rejected at actual ARM TASKS_START')
    else:
        raise AssertionError('wrong-pin negative control was not rejected')
    if baseline:
        assert baseline['stream_dma_starts'] != current['stream_dma_starts']
        assert baseline['stream_wire_bytes'] == current['stream_wire_bytes']
        controls.append('unmodified App696 baseline yields three starts per page, not two')

    report = {'passed': True, 'candidate': current, 'baseline': baseline,
              'application_bin_sha256': current['application_bin_sha256'],
              'application_elf_sha256': current['application_elf_sha256'],
              'fault_cases': failures, 'negative_controls': controls,
              'script_sha256': sha(__file__),
              'model_sha256': sha(args.source_root / 'fw/tests/de3/lcd_device_model.py'),
              'symbol_reader': subprocess.check_output([nm, '--version'], text=True).splitlines()[0],
              'scope': 'Actual linked Cortex-M4 application, HAL and Nordic SPIM; modeled immutable NOR bytes, IRQ boundaries, RTC and MMIO completion. No firmware edits, physical timing, interrupt latency, radio, OLED build or storage persistence claim.'}
    args.json.parent.mkdir(parents=True, exist_ok=True)
    args.json.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'passed': True, 'candidate_pages': current['stream_pages'],
                      'candidate_dma_starts': current['stream_dma_starts'],
                      'baseline_dma_starts': baseline['stream_dma_starts'] if baseline else None,
                      'byte_cases_per_build': len(current['success_cases']),
                      'invalid_noop_cases_per_build': len(current['invalid_and_noop_cases']),
                      'fault_cases': len(failures), 'negative_controls': controls}, indent=2))


if __name__ == '__main__':
    main()
