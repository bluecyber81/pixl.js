// Exact signed local test package. Device acceptance is pending; no public release is implied.
export const lcdTest691 = Object.freeze({
  "board": "LCD",
  "firmwareVersion": "2.22.0-DE4.3-o6",
  "applicationCounter": 691,
  "chipPart": 337970,
  "sourceId": "2fe750911e0bc450f80d524429ef738858c9e7e604e366e882a36bb04099441f",
  "sourceCommit": "298180a9e6fd513d51219a19135fe1de95425173",
  "sourceBaseCommit": "05012cb12d1ee397591bcf66ee015cbc13608c55",
  "applicationBytes": 356820,
  "applicationBinSha256": "3c010773e1a6558d0a5a474eff5271b05b195ef4384aba069ef5d89e22aa32c6",
  "otaBytes": 357421,
  "otaSha256": "f1e542ab0ad89e56db925ee2b20016b99b0a96ff495d59589134bf0099a2e48e",
  "engineSha256": "019cc5bde051dd1128747d6fea83be2492eee7ed5282e357f4f1ae0566ce57c2",
  "wasmSha256": "6f53f8cfc0eb8a402e767178669a823f3da5ad8fcd08573f8d3f2451ce896ef4",
  "artifactStatus": "experimental-signed-application",
  "hardwareAcceptance": "pending",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2,
  "stagedWindowCredits": 2
});
export const lcdTest691Package = Object.freeze({
  id:'de4.3-o6-lcd-app-test', version:lcdTest691.firmwareVersion, counter:lcdTest691.applicationCounter,
  file:'Allmiibo_LCD_DE4_3_o6_App691_NUR_APP_TEST.zip', bytes:lcdTest691.otaBytes, sha256:lcdTest691.otaSha256,
  board:'LCD', storage:'PFS1', bootloader:'Z21', softDevice:'S112 7.3.0',
  applicationOnly:true, migrationRequired:false, channel:'prerelease'
});
