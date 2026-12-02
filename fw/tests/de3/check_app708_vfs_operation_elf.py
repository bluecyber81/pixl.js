"""Linked App708 DF dispatcher/PXVO binding; transport and hardware are modeled."""
import argparse
import hashlib
import json
from pathlib import Path
import struct

from unicorn.arm_const import UC_ARM_REG_R0
from lcd_device_model import Model


def verify(build):
    model = Model(build / 'pixljs.out', build / 'pixljs.bin')
    model.gpio = 1 << 27  # idle chip select at the modeled critical-region boundary
    model.call('mui_mem_init')
    symbols = model.symbols
    model.cpu.mem_write(symbols['m_df_ctx'], struct.pack('<4I', 0, 0,
                        symbols['df_proto_handler_info_entries'], symbols['df_proto_handler_vfs_entries']))
    event = symbols['__HeapBase']
    replies, cases = [], []

    def capture():
        raw = bytes(model.cpu.mem_read(model.cpu.reg_read(UC_ARM_REG_R0), 248))
        replies.append((raw[:4], raw[4:4 + raw[247]]))
        model.respond()

    model.hook('df_core_send_frame', capture)

    def dispatch(command=6, data=b'\1', chunk=0, status=0, kind=2):
        assert len(data) <= 243
        model.cpu.mem_write(event, struct.pack('<II', kind, event + 8 if kind == 2 else 0))
        model.cpu.mem_write(event + 8, struct.pack('<BBH', command, status, chunk)
                            + data.ljust(243, b'\0') + bytes((len(data),)))
        replies.clear()
        model.call('df_core_on_event', event)
        return replies.copy()

    def snapshot(label, flags, command, session, operation, failed_session=0,
                 failed_operation=0, error=0, failed_chunk=0, failed_command=0):
        expected = struct.pack('<4s4B5IHBB', b'PXVO', 1, 32, flags, command,
                               session, operation, failed_session, failed_operation,
                               error & 0xffffffff, failed_chunk, failed_command, 0)
        assert dispatch() == [(b'\x06\0\0\0', expected)], (label, replies, expected.hex())
        assert dispatch() == [(b'\x06\0\0\0', expected)], 'read-only query changed counters'
        cases.append(dict(name=label, payloadHex=expected.hex()))

    legacy = dispatch(data=b'')
    assert len(legacy) == 1 and legacy[0][0] == b'\x06\0\0\0'
    assert len(legacy[0][1]) == 64 and legacy[0][1][:6] == b'PXDG\x01\x40'
    snapshot('initial, legacy query did not count', 0, 0, 0, 0)
    # Actual VFS parser reports an empty FILE_OPEN as BAD_REQUEST. Its generic
    # on-wire error is deliberately unchanged; PXVO provides optional context.
    assert dispatch(0x12, b'', 7) == [(b'\x12\1\0\0', b'')]
    snapshot('first VFS request with chunk 7', 7, 0x12, 1, 1, 1, 1, -1000, 7, 0x12)
    assert dispatch(0x99, b'') == [(b'\x99\xff\0\0', b'')]
    snapshot('unknown command not counted', 7, 0x12, 1, 1, 1, 1, -1000, 7, 0x12)
    for data, chunk, status in ((b'\0', 0, 0), (b'\1\0', 0, 0), (b'\1', 1, 0), (b'\1', 0, 1)):
        assert dispatch(data=data, chunk=chunk, status=status) == [(b'\x06\1\0\0', b'')]
    snapshot('malformed INFO queries not counted', 7, 0x12, 1, 1, 1, 1, -1000, 7, 0x12)
    # The preceding INFO query suspended command ownership. An independent
    # cleanup error must not inherit the previous request's session/operation.
    model.call('runtime_diag_vfs_error', 0x13, (-91) & 0xffffffff)
    snapshot('unbound cleanup', 3, 0x12, 1, 1, error=-91, failed_command=0x13)
    assert dispatch(0x15, b'', 11) == [(b'\x15\1\0\0', b'')]
    snapshot('second VFS request', 7, 0x15, 1, 2, 1, 2, -1000, 11, 0x15)
    assert dispatch(kind=1) == []
    snapshot('disconnect preserves old error provenance', 6, 0, 2, 0, 1, 2, -1000, 11, 0x15)
    assert dispatch(0x12, b'') == [(b'\x12\1\0\0', b'')]
    snapshot('new connection operation 1', 7, 0x12, 2, 1, 2, 1, -1000, 0, 0x12)
    state = next(value for name, value in symbols.items() if name.startswith('vfs_operation.'))
    # Only the unreachable-in-practice starting counter is injected. Increment,
    # saturated binding refusal and wire serialization execute in the linked code.
    model.write32(state + 4, 0xfffffffe)
    assert dispatch(0x12, b'', 9) == [(b'\x12\1\0\0', b'')]
    snapshot('operation saturation unbound', 11, 0x12, 2, 0xffffffff, error=-1000, failed_command=0x12)
    model.write32(state, 0xffffffff)
    assert dispatch(kind=1) == []
    snapshot('session saturation on disconnect', 10, 0, 0xffffffff, 0, error=-1000, failed_command=0x12)
    assert dispatch(0x12, b'', 9) == [(b'\x12\1\0\0', b'')]
    snapshot('saturated session cannot bind', 11, 0x12, 0xffffffff, 1, error=-1000, failed_command=0x12)
    return dict(passed=True, binarySha256=hashlib.sha256((build / 'pixljs.bin').read_bytes()).hexdigest(),
                cases=cases, legacyPxDgBytes=64, physicalDeviceAccess=False,
                scope='Actual linked DF dispatcher, VFS malformed-request parser, lifecycle, error recording and serializer. '
                      'Logical frame transport and hardware critical regions modeled; saturation counters injected. '
                      'No file storage, BLE radio or physical device test.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build', type=Path)
    parser.add_argument('--json', type=Path, required=True)
    args = parser.parse_args()
    report = verify(args.build)
    args.json.write_text(json.dumps(report, indent=2) + '\n')
    print('PASS linked App708 DF/PXVO:', len(report['cases']), 'states, legacy 64B, malformed requests and saturation')
