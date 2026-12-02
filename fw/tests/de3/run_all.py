"""Run DE2 regressions and DE3 tests; record actual output and source snapshot."""
from pathlib import Path
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
import subprocess
import sys

FW = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(FW / 'scripts'))
from production_id import fingerprint, source_hashes

BOUNDED_OMISSIONS = {
    'de2/test_cache_nfc.py': 'Extended NFC campaign',
    'de2/test_metadata.py': 'Extended metadata campaign',
    'de2/test_vfs_protocol.py': 'Extended VFS campaign',
    'de3/test_lfs_wear_de355.py': 'Extended storage-wear campaign',
    'de3/test_math_precision_de335.py': 'Extended game-trajectory sweep',
    'de3/test_nfc_frames_de346.py': 'Extended NFC frame campaign',
}

# These suites write their evidence to an explicit --out directory.  Keep the
# existing test programs and assertions unchanged, and retain their outputs
# next to the aggregate report instead of in the disposable source tree.
OUTPUT_SUITES = {
    'de3/test_battery_details_app703.py',
    'de3/test_battery_ui_app703.py',
    'de3/test_ble_disconnect_sleep_app706.py',
    'de3/test_default_ntag_compact_app703.py',
    'de3/test_recovery_ble_app704.py',
    'de3/test_recovery_boot_settings_app702.py',
    'de3/test_recovery_entry_app705.py',
    'de3/test_recovery_hal_app702.py',
    'de3/test_recovery_lifecycle_app702.py',
    'de3/test_recovery_read_only_app702.py',
    'de3/test_recovery_ui_app702.py',
    'de3/test_recovery_wire_app702.py',
    'de3/test_space_caller_costs_app703.py',
    'de3/test_uid_notice_failure.py',
}

def snapshot():
    paths = list((FW / 'application/src').rglob('*.c')) + list((FW / 'application/src').rglob('*.h'))
    for suffix in ('*.py', '*.c', '*.h', '*.json', '*.patch', '*.in', '*.inc'):
        paths += list((FW / 'tests').rglob(suffix))
    paths += list((FW / 'data').glob('*.csv')) + [FW / 'application/Makefile']
    for suffix in ('*.py', '*.sh', '*.ps1', '*.bat', '*.cmd'):
        paths += list((FW / 'scripts').glob(suffix))
    paths += list((FW / 'application/config').glob('*.h'))
    paths += list((FW / 'components/spiffs/src').glob('*.c'))
    paths += list((FW / 'components/spiffs/src').glob('*.h'))
    for suffix in ('*.c', '*.h'):
        paths += list((FW / 'components/chameleon-ultra/firmware/application/src').rglob(suffix))
    return {str(p.relative_to(FW)).replace('\\', '/'): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(set(paths))}

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--report', required=True, type=Path)
parser.add_argument('--minimum-suites', type=int, default=1)
parser.add_argument('--profile', choices=('full', 'bounded-host'), default='full')
args = parser.parse_args()
if args.report.exists():
    raise SystemExit('Use a new report path; preserve previous evidence')
if not __debug__:
    raise SystemExit('Full firmware regressions require Python assertions')
scripts = [script for folder in ('de2', 'de3') for script in sorted((FW / 'tests' / folder).glob('test_*.py'))]
if not scripts or len(scripts) < args.minimum_suites:
    raise SystemExit(f'Expected at least {args.minimum_suites} firmware suites, found {len(scripts)}')
before = snapshot()
source_id = fingerprint(source_hashes(FW))
available = {script.relative_to(FW / 'tests').as_posix(): script for script in scripts}
if OUTPUT_SUITES - available.keys():
    raise SystemExit('Review output suite registration: one or more named suites no longer exist.')
omitted = BOUNDED_OMISSIONS if args.profile == 'bounded-host' else {}
if set(omitted) - available.keys():
    raise SystemExit('Review the bounded-host profile: one or more named omissions no longer exist.')
selected = [name for name in available if name not in omitted]
artifacts = args.report.absolute().with_suffix('.artifacts')
if artifacts.exists():
    raise SystemExit('Use a new report path; preserve previous suite artifacts')
results = []
for name in selected:
    script = available[name]
    command = [sys.executable, '-B', str(script)]
    if name in OUTPUT_SUITES:
        command.extend(('--out', str(artifacts / Path(name).with_suffix(''))))
    try:
        run = subprocess.run(command, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=300)
        result = dict(script=script.relative_to(FW / 'tests').as_posix(), exit_code=run.returncode, stdout=run.stdout, stderr=run.stderr)
    except subprocess.TimeoutExpired as error:
        result = dict(script=script.relative_to(FW / 'tests').as_posix(), exit_code=-1, stdout='', stderr=str(error))
    result['command'] = command
    results.append(result)
    print(('PASS' if result['exit_code'] == 0 else 'FAIL') + ': ' + result['script'], flush=True)
    if result['exit_code']:
        print(result['stdout'] + result['stderr'], flush=True)
after = snapshot()
report = {'finished_utc': datetime.now(timezone.utc).isoformat(), 'device_access': False,
          'profile': args.profile, 'source_id_sha256': source_id,
          'available_count': len(available), 'selected_scripts': selected, 'omitted_scripts': omitted,
          'executed_count': len(results), 'passed_count': sum(r['exit_code'] == 0 for r in results),
          'limits': 'Default script arguments plus registered --out evidence paths; optional ARM32, sanitizer and separate ELF runs need their own evidence. No device or RF measurement. ASAN_OPTIONS=detect_leaks=0 means leak checking is unavailable, not passed.',
          'output_suites': sorted(OUTPUT_SUITES & set(selected)),
          'artifact_directory': str(artifacts),
          'sanitizer_environment': {name: os.environ.get(name) for name in ('ASAN_OPTIONS', 'UBSAN_OPTIONS', 'LSAN_OPTIONS')},
          'hardware_mocked': True, 'source_snapshot': after, 'sources_unchanged_during_tests': before == after,
          'scripts': results, 'passed': before == after and all(r['exit_code'] == 0 for r in results)}
args.report.parent.mkdir(exist_ok=True, parents=True)
args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
raise SystemExit(0 if report['passed'] else 1)
