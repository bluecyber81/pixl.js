"""Sign the immutable, fully qualified LCD App697 test binary only.

The additional linked page-DMA check must pass on the same binary first.
Uses the established historical public compatibility-key model of this project.
No device access, normal release, key export or bootloader replacement.
"""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import urllib.request

SOURCE_COMMIT = '52781c9cb0f4dfd1e74fe4898c678b7e04e95504'
SOURCE_ID = 'aa60c554a98b8e50f9263ed4b6be1f7c200237fcede335c3252bda9b9e48bae9'
BIN_SHA = '11faa59c6dac8844c02fca74e28395e25afcaad4bacfdc28b94cbab033b20d94'
ENGINE_SHA = '019cc5bde051dd1128747d6fea83be2492eee7ed5282e357f4f1ae0566ce57c2'
ARM_RUN = 46424181272
VERSION = '2.22.0-DE4.4-t3'
COUNTER = 697


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


root = Path(__file__).resolve().parents[1]
build, nrfutil, output = map(Path, sys.argv[1:])
report = json.loads((build / 'BUILD_RESULT.json').read_text())
binary = (build / 'pixljs.bin').read_bytes()
require(sha(binary) == BIN_SHA and len(binary) == 357876, 'BIN binding')
require(report['source_id_sha256'] == SOURCE_ID, 'Source identity')
require(report['packed_engine_identity']['engine_sha256'] == ENGINE_SHA, 'Engine identity')
require(report['version'] == VERSION and report['counter'] == COUNTER
        and report['board'] == 'LCD' and report['exit_code'] == 0, 'LCD build identity')
for name, digest in report['artifacts_sha256'].items():
    require(sha((build / name).read_bytes()) == digest, 'Build artifact: ' + name)
inputs = json.loads((build / 'production-inputs.json').read_text())
require(len(inputs) == report['source_input_count'] == 729, 'Production input count')
for name, digest in inputs.items():
    require(sha((root / name).read_bytes()) == digest, 'Production source: ' + name)
for name, minimum in {'flash_reserve_bytes': 12288, 'heap_stack_gap_bytes': 1536,
                      'stack_reserved_bytes': 8192}.items():
    require(report['linker_budget']['observed'][name] >= minimum, 'Resource gate: ' + name)
host = json.loads((build / 'host-tests/FIRMWARE_TESTS.json').read_text())
require(host['passed'] and host['source_id_sha256'] == SOURCE_ID
        and host['passed_count'] == host['executed_count'] == host['available_count'] == 205,
        'Complete source-bound host suite')
stage = json.loads((build / 'host-tests/STAGE_WINDOW.json').read_text())
require(stage['passed'] and stage['sourcesUnchanged'], 'Stage/window regression')
arm = json.loads((build / 'arm-tests/RESULTS.json').read_text())
require(arm['passed'] and len(arm['cases']) == 9
        and all(case['exit_code'] == 0 for case in arm['cases']), 'Nine linked ARM groups')
for name in ('CRC_LINKED_ARM.json', 'STATUS_DUPLEX_ARM.json', 'PAGE_DUPLEX_ARM.json'):
    check = json.loads((build / 'arm-tests' / name).read_text())
    require(check['passed'] and check['application_bin_sha256'] == BIN_SHA, 'ARM binding: ' + name)
page_check = json.loads((build / 'arm-tests/PAGE_DUPLEX_ARM.json').read_text())
require(page_check['script_sha256'] == sha((root / 'tools/lab_arm_checks/check_flash_page_duplex_elf.py').read_bytes()),
        'Linked page checker identity')
require(sha(nrfutil.read_bytes()) == 'f45cf2f552d2ccbe5dc045a1e0725415d7e65c7ebd813ad4555f21c448cf8065',
        'Official nrfutil identity')

key_source = root / 'bootloader-z19/fw/bootloader/src/dfu_public_key.c'
require(sha(key_source.read_bytes()) == '0fb84691d29063af5175f67b3ec730ad32f23c3929f6083bd9360766739da6e3',
        'Same public key as bound Z21')
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
public = bytes(int(x, 16) for x in re.findall(r'0x([0-9a-fA-F]{2})\b', key_source.read_text()))
require(len(public) == 64, 'Public key size')
expected = ec.EllipticCurvePublicNumbers(int.from_bytes(public[:32], 'little'),
                                       int.from_bytes(public[32:], 'little'), ec.SECP256R1())
validator_path = root / 'bootloader-z19/tests/dfu_signature_validator.py'
require(sha(validator_path.read_bytes()) == 'b8824577521f52541a432c02dbd741e1f43efa7597c81d2900172ceefac8b05b',
        'Read-only verifier identity')
spec = importlib.util.spec_from_file_location('dfu_validator', validator_path)
validator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(validator)
validator.vector(binary, 0x19000, 0x74000)
output.mkdir(parents=True, exist_ok=False)
ota = output.resolve() / 'Allmiibo_LCD_DE4_4_t3_App697_NUR_APP_TEST.zip'
with tempfile.TemporaryDirectory(prefix='pixl-compat-') as directory:
    temp = Path(directory)
    req = urllib.request.Request(
        'https://raw.githubusercontent.com/solosky/pixl.js/5521e315b62afe25289ce656e536202f7df8f89a/fw/bootloader/priv.pem',
        headers={'User-Agent': 'allmiibo-qualified-test/1'})
    with urllib.request.urlopen(req, timeout=30) as response:
        key_bytes = response.read(4096)
    require(len(key_bytes) == 227 and hashlib.sha1(b'blob ' + str(len(key_bytes)).encode() + b'\0' + key_bytes).hexdigest()
            == '4979d5dd54885ce942585f53739eb62379acced7', 'Historical compatibility key binding')
    private = serialization.load_pem_private_key(key_bytes, password=None)
    require(private.public_key().public_numbers() == expected, 'Z21 public key match')
    key_path = temp / 'compat.pem'
    key_path.touch(mode=0o600)
    key_path.write_bytes(key_bytes)
    del private, key_bytes
    app = temp / 'app_697.bin'
    app.write_bytes(binary)
    proc = subprocess.run([
        str(nrfutil.resolve()), 'pkg', 'generate', '--application', str(app),
        '--application-version', str(COUNTER), '--hw-version', '52', '--sd-req', '0x0126',
        '--app-boot-validation', 'VALIDATE_GENERATED_CRC', '--key-file', str(key_path), str(ota)
    ], cwd=temp, capture_output=True, text=True)
    require(proc.returncode == 0, 'nrfutil exit ' + str(proc.returncode))
    evidence = validator.verify_zip(ota, 'application', 'app_697', binary, COUNTER, expected.public_key())
require(not temp.exists(), 'Temporary key directory cleanup')
evidence.update(sourceCommit=SOURCE_COMMIT, sourceId=SOURCE_ID, engineSha256=ENGINE_SHA,
                firmwareVersion=VERSION, board='LCD', armRun=ARM_RUN,
                signingCommit=os.environ.get('GITHUB_SHA'), releaseChannel='test-only',
                hardwareTested=False, exclusivePublisherTrust=False,
                publicHistoricalCompatibilityKey=True, privateKeyExported=False,
                temporaryKeyDirectoryRemoved=True, nrfutilVersion='6.1.7',
                nrfutilSha256=sha(nrfutil.read_bytes()), publicKeySourceSha256=sha(key_source.read_bytes()),
                linkedPageCheckSha256=sha((build / 'arm-tests/PAGE_DUPLEX_ARM.json').read_bytes()),
                productionInputsVerified=len(inputs))
(output / 'APP697_OTA_VERIFICATION.json').write_text(json.dumps(evidence, indent=2) + '\n')
print(json.dumps(evidence, indent=2))
