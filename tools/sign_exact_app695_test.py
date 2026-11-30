"""Sign only the previously qualified, hash-pinned App695 LCD test binary.
Uses the established historical public compatibility-key model of this project.
No device access, release publication, key export or changes to bootloader.
"""
import hashlib, importlib.util, json, re, subprocess, sys, tempfile, urllib.request
from pathlib import Path
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
sha=lambda data:hashlib.sha256(data).hexdigest()
def require(ok, reason):
    if not ok: raise ValueError(reason)
root=Path(__file__).resolve().parents[1]
build, nrfutil, output=map(Path,sys.argv[1:])
report=json.loads((build/'BUILD_RESULT.json').read_text())
binary=(build/'pixljs.bin').read_bytes()
require(sha(binary)=='3fe3dffcc367c8160415a139933a01c527d762ca07ac61775e23c7ce62818f87' and len(binary)==357284,'BIN binding')
require(report['source_id_sha256']=='a10b998d8c89de935516672e748b4a0425ea485baad772548b062b908eed522e' and report['packed_engine_identity']['engine_sha256']=='019cc5bde051dd1128747d6fea83be2492eee7ed5282e357f4f1ae0566ce57c2','Source/engine binding')
require(report['version']=='2.22.0-DE4.4-t1' and report['counter']==695 and report['board']=='LCD' and report['exit_code']==0,'LCD build identity')
for k,minimum in {'flash_reserve_bytes':12288,'heap_stack_gap_bytes':1536,'stack_reserved_bytes':8192}.items():
    require(report['linker_budget']['observed'][k]>=minimum,'Resource gate: '+k)
require(json.loads((build/'host-tests/FIRMWARE_TESTS.json').read_text())['passed'],'Full host tests')
require(json.loads((build/'host-tests/STAGE_WINDOW.json').read_text())['passed'],'Stage tests')
require(json.loads((build/'arm-tests/RESULTS.json').read_text())['passed'],'ARM tests')
require(sha(nrfutil.read_bytes())=='f45cf2f552d2ccbe5dc045a1e0725415d7e65c7ebd813ad4555f21c448cf8065','Official signer identity')
key_source=root/'bootloader-z19/fw/bootloader/src/dfu_public_key.c'
require(sha(key_source.read_bytes())=='0fb84691d29063af5175f67b3ec730ad32f23c3929f6083bd9360766739da6e3','Same public key as bound Z21')
public=bytes(int(x,16) for x in re.findall(r'0x([0-9a-fA-F]{2})\b',key_source.read_text()))
require(len(public)==64,'Key size')
expected=ec.EllipticCurvePublicNumbers(int.from_bytes(public[:32],'little'),int.from_bytes(public[32:],'little'),ec.SECP256R1())
validator_path=root/'bootloader-z19/tests/dfu_signature_validator.py'
require(sha(validator_path.read_bytes())=='b8824577521f52541a432c02dbd741e1f43efa7597c81d2900172ceefac8b05b','Read-only verifier identity')
spec=importlib.util.spec_from_file_location('dfu_validator',validator_path)
validator=importlib.util.module_from_spec(spec)
spec.loader.exec_module(validator)
validator.vector(binary,0x19000,0x74000)
output.mkdir(parents=True,exist_ok=False)
ota=output.resolve()/'Allmiibo_LCD_DE4_4_t1_App695_NUR_APP_TEST.zip'
with tempfile.TemporaryDirectory(prefix='pixl-compat-') as directory:
    temp=Path(directory)
    req=urllib.request.Request('https://raw.githubusercontent.com/solosky/pixl.js/5521e315b62afe25289ce656e536202f7df8f89a/fw/bootloader/priv.pem',headers={'User-Agent':'allmiibo-qualified-test/1'})
    with urllib.request.urlopen(req,timeout=30) as response:
        key_bytes=response.read(4096)
    require(len(key_bytes)==227 and hashlib.sha1(b'blob '+str(len(key_bytes)).encode()+b'\0'+key_bytes).hexdigest()=='4979d5dd54885ce942585f53739eb62379acced7','Historical public compatibility key binding')
    private=serialization.load_pem_private_key(key_bytes,password=None)
    require(private.public_key().public_numbers()==expected,'Z21 public key match')
    key_path=temp/'compat.pem'
    key_path.touch(mode=0o600)
    key_path.write_bytes(key_bytes)
    del private,key_bytes
    app=temp/'app_695.bin'
    app.write_bytes(binary)
    proc=subprocess.run([str(nrfutil.resolve()),'pkg','generate','--application',str(app),'--application-version','695','--hw-version','52','--sd-req','0x0126','--app-boot-validation','VALIDATE_GENERATED_CRC','--key-file',str(key_path),str(ota)],cwd=temp,capture_output=True,text=True)
    require(proc.returncode==0,'nrfutil exit '+str(proc.returncode))
    evidence=validator.verify_zip(ota,'application','app_695',binary,695,expected.public_key())
require(not temp.exists(),'Temporary key directory cleanup')
evidence.update(sourceCommit='f83a9a19fd99c8ab23166df1915faff179a6a075',sourceId=report['source_id_sha256'],engineSha256=report['packed_engine_identity']['engine_sha256'],firmwareVersion=report['version'],board='LCD',armRun=46408871318,releaseChannel='test-only',hardwareTested=False,exclusivePublisherTrust=False,publicHistoricalCompatibilityKey=True,privateKeyExported=False,temporaryKeyDirectoryRemoved=True,nrfutilVersion='6.1.7',nrfutilSha256=sha(nrfutil.read_bytes()),publicKeySourceSha256=sha(key_source.read_bytes()))
(output/'APP695_OTA_VERIFICATION.json').write_text(json.dumps(evidence,indent=2)+'\n')
print(json.dumps(evidence,indent=2))
