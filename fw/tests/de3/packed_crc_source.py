"""Extract the real shared CRC declarations; portable focused C test runner."""
from pathlib import Path
import os
import re
import shutil
import subprocess
import tempfile
from root_host import FW, function


def crc_function(source, name):
    # The generic extractor uses substring matching. Anchor the declaration so
    # crc() cannot accidentally select the earlier lfs_crc() implementation.
    declaration = re.search(r'^[ \t]*(?:static\s+)?uint32_t\s+' +
                            re.escape(name) + r'\s*\(', source, re.M)
    assert declaration is not None, 'Missing CRC function: ' + name
    return function(source[declaration.start():], name)


def crc_declarations(source, *names):
    tables = re.findall(r'^[ \t]*static const uint32_t table\[256\] = \{.*?^[ \t]*\};',
                        source, re.M | re.S)
    assert len(tables) == 1, 'Expected exactly one production CRC table'
    table = tables[0]
    assert len(re.findall(r'0x[0-9a-fA-F]+u', table)) == 256
    # Older source keeps the same table inside crc(); do not duplicate it.
    bodies = [crc_function(source, name) for name in names]
    # LCD may use the production byte-wise core for both PackedFS and LittleFS.
    # Keep the legacy fixture usable for historical sources and the OLED path.
    if re.search(r'^uint32_t lfs_crc\(', source, re.M):
        bodies.insert(0, '#if defined(PIXL_PACKED_LFS_CRC)\n' +
                      crc_function(source, 'lfs_crc') + '\n#endif')
    return '\n'.join(([] if any(table in body for body in bodies) else [table]) + bodies)


def packed_type_prefix(source):
    """Only includes, constants and types, before file-scope static storage/code."""
    match = re.search(r'^[ \t]*static\s', source, re.M)
    assert match is not None and '} change_t;' in source[:match.start()]
    return source[:match.start()]


def run_harness(source, shared_crc=False):
    arm = os.environ.get('PIXL_ARM32') == '1'
    sanitize = os.environ.get('PIXL_SANITIZE') == '1' and not arm
    compiler = shutil.which('arm-linux-gnueabihf-gcc' if arm else 'gcc')
    assert compiler, 'Required C compiler is unavailable'
    with tempfile.TemporaryDirectory(prefix='packed-crc-de355-') as temp:
        folder = Path(temp)
        path = folder / 'test.c'
        path.write_text(source, encoding='utf8')
        binary = folder / 'test.exe'
        command = [compiler, '-std=c11', '-O2', '-Wall', '-Wextra', '-Werror',
                   '-Wno-unused-parameter', '-Wno-unused-function',
                   '-I', str(FW / 'components/littlefs'), str(path), '-o', str(binary)]
        if shared_crc:
            command += ['-DPIXL_PACKED_LFS_CRC=1']
        if arm:
            command += ['-static']
        elif sanitize:
            command += ['-fsanitize=address,undefined', '-fno-sanitize-recover=all',
                        '-fno-omit-frame-pointer', '-fno-pie', '-no-pie']
        build = subprocess.run(command, capture_output=True, text=True, timeout=60)
        assert build.returncode == 0, build.stdout + build.stderr
        return subprocess.run((['qemu-arm'] if arm else []) + [str(binary)],
                              capture_output=True, text=True, timeout=120)
