#!/usr/bin/env python3
"""Sign only the frozen, qualified App708 candidate under standing authorization.

Uses the same hash-bound historical compatibility key as App705. Key material
stays in memory, is never logged and is not included in any deliverable. This
does not operate a physical device or publish a payload.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import sys
import urllib.request
import zipfile
import zlib

import cryptography
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec, utils
from run_app708_arm import PINS, EXPECTED_ARM_GROUPS

ENGINE = '5b1173b018589cf92f66d2d99e0e408f94c83c3275702cd7d584355bd2b254f8'
BASE_OTA = 'c15eee6cb73d4ea06811716ef81939309206428cc5bd99403c010d63a7814c11'
PUBLIC_SOURCE_SHA = '0fb84691d29063af5175f67b3ec730ad32f23c3929f6083bd9360766739da6e3'
KEY_COMMIT = '5521e315b62afe25289ce656e536202f7df8f89a'
KEY_BLOB = '4979d5dd54885ce942585f53739eb62379acced7'
KEY_URL = f'https://raw.githubusercontent.com/solosky/pixl.js/{KEY_COMMIT}/fw/bootloader/priv.pem'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def varint(value):
    assert type(value) is int and value >= 0
    result = bytearray()
    while value >= 128:
        result.append((value & 127) | 128)
        value >>= 7
    result.append(value)
    return bytes(result)


def scalar(field, value):
    return varint(field << 3) + varint(value)


def blob(field, value):
    return varint((field << 3) | 2) + varint(len(value)) + value


def init_command(counter, binary):
    image_hash = scalar(1, 3) + blob(2, hashlib.sha256(binary).digest()[::-1])
    validation = scalar(1, 1) + blob(2, b'')
    return (scalar(1, counter) + scalar(2, 52) + blob(3, varint(0x0126))
            + scalar(4, 0) + scalar(5, 0) + scalar(6, 0)
            + scalar(7, len(binary)) + blob(8, image_hash)
            + scalar(9, 0) + blob(10, validation))


def compatibility_key_bytes(local_path=None):
    """Read at most4097bytes; reject any key other than the exact historical blob.

    This function never writes, logs, serializes or reports the key bytes or the
    local path. The signing path separately checks its derived public key.
    """
    if local_path is None:
        request = urllib.request.Request(KEY_URL, headers={'User-Agent': 'Allmiibo-App708-standing-authorized-signing'})
        with urllib.request.urlopen(request, timeout=30) as response:
            if response.status != 200:
                raise ValueError('Historical compatibility key retrieval failed')
            value = response.read(4097)
    else:
        with Path(local_path).open('rb') as stream:
            value = stream.read(4097)
    if len(value) != 227 or hashlib.sha1(b'blob ' + str(len(value)).encode() + b'\0' + value).hexdigest() != KEY_BLOB:
        raise ValueError('Compatibility key does not match the bound historical Git blob')
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('repo', 'build', 'arm-report', 'authorization', 'baseline-ota', 'out', 'report'):
        parser.add_argument('--' + name, type=Path, required=True)
    parser.add_argument('--key-file', type=Path, help='Optional local compatibility key; exact historical Git-blob hash and public key are mandatory')
    args = parser.parse_args()
    assert __debug__ and not args.out.exists() and not args.report.exists()
    auth = json.loads(args.authorization.read_text())
    assert auth['authorizationType'] == 'continuing-standing-project-signing-authorization'
    assert (auth['boundBoard'], auth['boundVersion'], auth['boundCounter']) == ('LCD', PINS['version'], 708)
    assert auth['boundBinarySha256'] == PINS['binSha256'] and auth['boundSourceId'] == PINS['sourceId']
    assert not auth['physicalDeviceAccess'] and not auth['publicPrivatePayloadRelease']
    assert auth['keySourceCommit'] == KEY_COMMIT and auth['keySourceGitBlobSha1'] == KEY_BLOB
    arm = json.loads(args.arm_report.read_text())
    assert arm['passed'] and arm['pins']['sourceId'] == PINS['sourceId']
    assert arm['pins'] == PINS and arm['inputsUnchanged'] and arm['productionInputsUnchanged']
    assert tuple(group['group'] for group in arm['groups']) == EXPECTED_ARM_GROUPS
    assert all(group['exitCode'] == 0 for group in arm['groups'])
    meta = json.loads((args.build / 'BUILD_RESULT.json').read_text())
    assert (meta['board'], meta['version'], meta['counter']) == ('LCD', PINS['version'], 708)
    assert meta['exit_code'] == 0 and meta['source_id_sha256'] == PINS['sourceId']
    assert meta['packed_engine_identity']['engine_sha256'] == ENGINE
    binary = (args.build / 'pixljs.bin').read_bytes()
    assert len(binary) == PINS['binBytes'] and sha(binary) == PINS['binSha256']
    inputs = json.loads((args.build / 'production-inputs.json').read_text())
    assert len(inputs) == PINS['productionInputFiles']
    for name, digest in inputs.items():
        assert sha((args.repo / name).read_bytes()) == digest, name
    public_source = (args.repo / 'tools/qualification/z21_models/dfu_public_key.c').read_bytes()
    assert sha(public_source) == PUBLIC_SOURCE_SHA
    initializer = re.search(r'pk\[64\]\s*=\s*\{([^}]+)\}', public_source.decode()).group(1)
    public_bytes = bytes(int(value, 16) for value in re.findall(r'0x([0-9a-fA-F]{2})', initializer))
    assert len(public_bytes) == 64
    public = ec.EllipticCurvePublicNumbers(int.from_bytes(public_bytes[:32], 'little'),
                                         int.from_bytes(public_bytes[32:], 'little'), ec.SECP256R1())
    checker_path = args.repo / 'tools/check_release_ota.py'
    spec = importlib.util.spec_from_file_location('app708_host_validator', checker_path)
    checker = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(checker)
    assert sha(args.baseline_ota.read_bytes()) == BASE_OTA
    with zipfile.ZipFile(args.baseline_ota) as archive:
        member = json.loads(archive.read('manifest.json'))['manifest']['application']
        old_binary = archive.read(member['bin_file'])
        packet = checker.message(archive.read(member['dat_file']))
        signed = checker.message(checker.one(packet, 2))
        command = checker.message(checker.one(signed, 1))
        old_init = checker.one(command, 2)
    assert init_command(705, old_binary) == old_init

    key_bytes = compatibility_key_bytes(args.key_file)
    key = serialization.load_pem_private_key(key_bytes, password=None)
    del key_bytes
    assert isinstance(key, ec.EllipticCurvePrivateKey) and key.public_key().public_numbers() == public
    init = init_command(708, binary)
    der = key.sign(init, ec.ECDSA(hashes.SHA256(), deterministic_signing=True))
    del key
    public.public_key().verify(der, init, ec.ECDSA(hashes.SHA256()))
    r, s = utils.decode_dss_signature(der)
    signature = r.to_bytes(32, 'little') + s.to_bytes(32, 'little')
    command = scalar(1, 1) + blob(2, init)
    packet = blob(2, blob(1, command) + scalar(2, 0) + blob(3, signature))
    manifest = json.dumps({'manifest': {'application': {'bin_file': 'app_708.bin',
                                                       'dat_file': 'app_708.dat'}}},
                          separators=(',', ':')).encode() + b'\n'
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(args.out, 'x') as archive:
        for name, content in [('manifest.json', manifest), ('app_708.bin', binary), ('app_708.dat', packet)]:
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 2, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, content, compresslevel=9)
    verified = checker.verify_zip(args.out, binary,
        {'counter': 708, 'hardware_version': 52, 'softdevice_requirements': ['0x0126']}, public.public_key())
    assert sha(args.baseline_ota.read_bytes()) == BASE_OTA
    for name, digest in inputs.items():
        assert sha((args.repo / name).read_bytes()) == digest, name
    report = dict(schema=1, status='signed_candidate_pending_independent_qualification',
                  firmwareVersion=PINS['version'], board='LCD', counter=708,
                  sourceId=PINS['sourceId'], engineSha256=ENGINE,
                  binaryBytes=len(binary), binarySha256=sha(binary),
                  otaFile=args.out.name, otaBytes=args.out.stat().st_size, otaSha256=sha(args.out.read_bytes()),
                  applicationOnly=True, hardwareVersion=52, softdeviceFwid='0x0126',
                  productionInputsVerified=len(inputs), serializationMatchesOriginalApp705=True,
                  matchesBoundZ21PublicKey=True, deterministicEcdsa=True,
                  authorizationSha256=sha(args.authorization.read_bytes()),
                  armQualificationSha256=sha(args.arm_report.read_bytes()),
                  signerSha256=sha(Path(__file__).read_bytes()), hostValidator=verified,
                  keyMaterialSource='local-hash-bound-file' if args.key_file else 'hash-bound-historical-url',
                  privateKeyBytesWrittenToDisk=False, privateKeyInLogsOrDeliverables=False,
                  deviceAccess=False, publicPayloadPublication=False, originalApp705Unchanged=True,
                  python=sys.version.split()[0], cryptography=cryptography.__version__, zlib=zlib.ZLIB_RUNTIME_VERSION,
                  limitations=['Independent Z21 ARM signature/init checks follow separately.',
                               'Historical compatibility signature is not exclusive publisher identity.',
                               'No physical DFU, radio transfer or hardware acceptance.'])
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2)+'\n')
    print(json.dumps({name:report[name] for name in ('status','otaFile','otaBytes','otaSha256','binarySha256')},indent=2))


if __name__ == '__main__':
    main()
