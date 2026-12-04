// Exact signed local test package. Device acceptance is pending; no public release is implied.
export const lcdTest693 = Object.freeze({
  "board": "LCD",
  "firmwareVersion": "2.22.0-DE4.3-o8",
  "applicationCounter": 693,
  "chipPart": 337970,
  "sourceId": "a28112c0f63e0690afd1e81f2da2d5c5377005ab4a5c873750bdcc0f9fa44560",
  "sourceCommit": "f7b69fe475b5102c1f9b05825e303730277a7e9d",
  "sourceBaseCommit": "aef199bb2f0d6bcc2fe67d9c189d770cd2f02029",
  "applicationBytes": 356852,
  "applicationBinSha256": "44d2e91d3bfe0fec12717e321304dee8b4e96626dd43a53594abcde5b2a8b66d",
  "otaBytes": 357453,
  "otaSha256": "15b46bc58b0bf6c2e1becfb921c6b01bb202a800b5f553947b7309a1469f5df3",
  "engineSha256": "019cc5bde051dd1128747d6fea83be2492eee7ed5282e357f4f1ae0566ce57c2",
  "wasmSha256": "6f53f8cfc0eb8a402e767178669a823f3da5ad8fcd08573f8d3f2451ce896ef4",
  "artifactStatus": "experimental-signed-application",
  "hardwareAcceptance": "pending",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2,
  "stagedWindowCredits": 2
});
export const lcdTest693Package = Object.freeze({
  id:'de4.3-o8-lcd-app-test', version:lcdTest693.firmwareVersion, counter:lcdTest693.applicationCounter,
  file:'Allmiibo_LCD_DE4_3_o8_App693_NUR_APP_TEST.zip', bytes:lcdTest693.otaBytes, sha256:lcdTest693.otaSha256,
  board:'LCD', storage:'PFS1', bootloader:'Z21', softDevice:'S112 7.3.0',
  applicationOnly:true, migrationRequired:false, channel:'prerelease'
});
