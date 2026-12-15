// Public test release. Only the application changes on an existing PFS1 volume.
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
  "artifactStatus": "experimental-signed-application",
  "hardwareAcceptance": "pending",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2,
  "stagedWindowCredits": 2,
  "publicSourceUrl": "https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/Allmiibo_LCD_App733_Erweitert_Quellcode.zip",
  "publicSourceSha256": "8b739fc34eae931eff3c1774c81f7b125aeadcdc65ec06f9f209f5dce17aa8ff",
  "releaseTag": "de4.6-t16",
  "firmwareChannel": "normal",
  "productionInputFiles": 746,
  "softwareQualification": "passed"
});
export const lcdApp733Package = Object.freeze({
  "id": "de4.6-app733-lcd-test",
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
  "migrationRequired": false,
  "channel": "prerelease"
});
