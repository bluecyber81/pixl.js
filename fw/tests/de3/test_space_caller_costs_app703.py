"""Count lfs_fs_size callers on exact source, not browser/real-device requests.

The host-only macro wraps calls made by the unedited PackedFS source. It leaves
the underlying littlefs implementation unchanged. Whole NOR images are compared
between display-query policies. No firmware image receives instrumentation.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--sanitize', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    core = FW / 'application/src/mod/vfs'
    lfs = FW / 'components/littlefs'
    sources = [core / 'packed_fs.c', core / 'packed_fs.h', lfs / 'lfs.c', lfs / 'lfs.h',
               lfs / 'lfs_util.c', lfs / 'lfs_util.h', HERE / 'packed_vfs_nor_de344.c',
               HERE / 'packed_vfs_nor_de344.h', HERE / 'space_caller_costs_app703.c', Path(__file__)]
    before = {str(p.relative_to(FW)): sha(p) for p in sources}
    flags = ['-fsanitize=address,undefined', '-fno-sanitize-recover=all',
             '-fno-omit-frame-pointer', '-fno-pie', '-no-pie'] if args.sanitize else []
    rows = []
    with tempfile.TemporaryDirectory(prefix='allmiibo-space-callers-') as name:
        tmp = Path(name)
        exe = tmp / 'space-caller-costs'
        command = [shutil.which('gcc'), '-std=c11', '-O1', '-Wall', '-Wextra', *flags,
                   '-DLFS_NO_MALLOC', '-DLFS_NO_DEBUG', '-DLFS_NO_WARN', '-DLFS_NO_ERROR',
                   '-I' + str(core), '-I' + str(lfs), '-I' + str(HERE),
                   '-DACTUAL_PACKED_SOURCE="' + str(core / 'packed_fs.c') + '"',
                   str(HERE / 'space_caller_costs_app703.c'), str(HERE / 'packed_vfs_nor_de344.c'),
                   str(lfs / 'lfs.c'), str(lfs / 'lfs_util.c'), '-o', str(exe)]
        built = subprocess.run(command, capture_output=True, text=True, timeout=60)
        (args.out / 'compile.log').write_text(built.stdout + built.stderr)
        if built.returncode:
            raise RuntimeError(built.stdout + built.stderr)
        # 12*540 + 2048 = 8528; 64-small workload is deliberately separate.
        for files in [12, 64]:
            for group in [1, 8]:
                reference = None
                for queries in [0, 1, 3]:
                    for recovery in [0, 1]:
                        label = f'f{files}-g{group}-q{queries}-r{recovery}'
                        image = tmp / (label + '.bin')
                        run = subprocess.run([str(exe), str(files), str(group), str(queries),
                                              str(recovery), str(image)], capture_output=True,
                                             text=True, timeout=90)
                        (args.out / (label + '.log')).write_text(run.stdout + run.stderr)
                        if run.returncode:
                            raise RuntimeError(label + ': ' + run.stdout + run.stderr)
                        result = json.loads(run.stdout.strip())
                        result['imageSha256'] = sha(image)
                        result['imageBytes'] = image.stat().st_size
                        if reference is None:
                            reference = (result['imageSha256'], result['writePhase']['programs'],
                                         result['writePhase']['erases'], result['writePhase']['syncs'])
                        current = (result['imageSha256'], result['writePhase']['programs'],
                                   result['writePhase']['erases'], result['writePhase']['syncs'])
                        assert current == reference, (label, current, reference)
                        assert result['imageBytes'] == 2097152 and result['liveBytesAtEnd'] == 0
                        assert all(row['programs'] == row['erases'] == row['errors'] == 0
                                   for row in result['callers'])
                        # The fresh reservation remains mandatory for each write.
                        reserve_calls = sum(row['calls'] for row in result['callers'] if row['caller'] == 'reserve')
                        assert reserve_calls == (files + group - 1) // group + 2, (label, reserve_calls)
                        display_calls = sum(row['calls'] for row in result['callers'] if row['phase'] == 'display')
                        assert display_calls == queries * ((files + group - 1) // group + 1)
                        rows.append(result)
        assert before == {str(p.relative_to(FW)): sha(p) for p in sources}
    report = {'schema': 1, 'passed': True, 'cases': len(rows), 'sanitize': args.sanitize,
              'deviceAccess': False, 'productionInstrumentation': False, 'sourcesUnchanged': True,
              'sourceHashes': before, 'observations': rows,
              'limitations': ['Synthetic known display-query policy; not measured Windows/Android or radio traffic.',
                              'NOR callbacks and inner lfs_fs_size calls; no physical time or power measurement.',
                              'Core-only NOR fixture: no extra VFS mount-page cache and no firmware TLSF heap-limit claim.',
                              'No production free-space cache, no removed reservation or CRC validation.',
                              'Raw128 and all file bytes checked; complete 2-MiB images equal within each workload/group.']}
    (args.out / 'SPACE_CALLER_COSTS.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({key: report[key] for key in ['passed', 'cases', 'sanitize', 'deviceAccess']}))


if __name__ == '__main__':
    main()
