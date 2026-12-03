// Exact signed local test package. Device acceptance is pending; no public release is implied.
export const lcdTest690 = Object.freeze({
  "board": "LCD",
  "firmwareVersion": "2.22.0-DE4.3-o5",
  "applicationCounter": 690,
  "chipPart": 337970,
  "sourceId": "d0c9d3af0682a3460125dd9f7c0360da56dd9d4237384ea71febaafa04b90c5c",
  "sourceCommit": "05012cb12d1ee397591bcf66ee015cbc13608c55",
  "sourceBaseCommit": "4d6cce985e70fbd3db722a580bc2767230ca4d46",
  "applicationBytes": 356644,
  "applicationBinSha256": "62073f39167e675ebabe2b131dfd2ab5b991d4319f16411623203b8e66060181",
  "otaBytes": 357245,
  "otaSha256": "8e947d4e632dbf76ad4b8b8463684411aab0f34a5925acdff02221cff6c7c77c",
  "engineSha256": "019cc5bde051dd1128747d6fea83be2492eee7ed5282e357f4f1ae0566ce57c2",
  "wasmSha256": "6f53f8cfc0eb8a402e767178669a823f3da5ad8fcd08573f8d3f2451ce896ef4",
  "artifactStatus": "experimental-signed-application",
  "hardwareAcceptance": "pending",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2
});
export const lcdTest690Package = Object.freeze({
  id:'de4.3-o5-lcd-app-test', version:lcdTest690.firmwareVersion, counter:lcdTest690.applicationCounter,
  file:'Allmiibo_LCD_DE4_3_o5_App690_NUR_APP_TEST.zip', bytes:lcdTest690.otaBytes, sha256:lcdTest690.otaSha256,
  board:'LCD', storage:'PFS1', bootloader:'Z21', softDevice:'S112 7.3.0',
  applicationOnly:true, migrationRequired:false, channel:'prerelease'
});
