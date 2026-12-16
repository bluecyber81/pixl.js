// App-only update for an already mounted PFS1 volume. No migration model is supplied.
export { lcdApp722Catalogue as lcdApp733Catalogue } from './connected-lcd722.mjs';
export const connectedLcd733 = Object.freeze({
  "board": "LCD",
  "firmwareVersion": "2.22.0-DE4.6-t16",
  "chipPart": 337970,
  "applicationCounter": 733,
  "sourceId": "6631c58729ce152c8d0482d37c6b74b0f10433224f5192754464adeec040c25e",
  "applicationBytes": 348212,
  "applicationBinSha256": "4b3515e7bb1766f923549f7befe7b99d4b9f749e5216b85a48af694bea15cdb2",
  "engineSha256": "82720a5e3501f05fba5332ee9a524661d9125264d17db205d43aca23e88ff5b1",
  "otaBytes": 255211,
  "otaSha256": "2a8209ba46cedc4fc3fb7e267101f3fe4f6762bbfd4ed98659e517752af24254",
  "artifactStatus": "stable-signed-application",
  "hardwareAcceptance": "installed-settings-and-upload-readback-on-one-lcd",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2,
  "stagedWindowCredits": 2,
  "publicSourceUrl": "https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_LCD_App733_Erweitert_Quellcode.zip",
  "publicSourceSha256": "8b739fc34eae931eff3c1774c81f7b125aeadcdc65ec06f9f209f5dce17aa8ff",
  "releaseTag": "de4.6-app733",
  "firmwareChannel": "normal",
  "productionInputFiles": 746,
  "softwareQualification": "passed"
});
export const lcdApp733Package = Object.freeze({
  "id": "de4.6-app733-lcd-app",
  "version": "2.22.0-DE4.6-t16",
  "counter": 733,
  "file": "Allmiibo_LCD_App733_NUR_APP.zip",
  "bytes": 255211,
  "sha256": "2a8209ba46cedc4fc3fb7e267101f3fe4f6762bbfd4ed98659e517752af24254",
  "board": "LCD",
  "storage": "PFS1",
  "bootloader": "Z21",
  "softDevice": "S112 7.3.0",
  "applicationOnly": true,
  "migrationRequired": false
});
export const lcdApp733System = Object.freeze({
  id: 'de4.6-app733-lcd-system', counter: 733, applicationOnly: false, androidOnly: true,
  bundled: false, storage: 'PFS1', bootloaderBefore: 21, appCounterBelow: 733,
  sourceFwids: Object.freeze([0x0103, 0x0126]), board: 'LCD', display: 'ST7567',
  url: 'https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip',
  bytes: 347591, sha256: 'e0e23c14fa9136e76aa80bde704a17152fa0f00e18fb790121ef3956b8124ee9'
});
