// App-only update for an already mounted PFS1 volume. No migration model is supplied.
export { lcdApp722Catalogue as lcdApp732Catalogue } from './connected-lcd722.mjs';
export const connectedLcd732 = Object.freeze({
  "board": "LCD",
  "firmwareVersion": "2.22.0-DE4.6-t15",
  "chipPart": 337970,
  "applicationCounter": 732,
  "sourceId": "ba0020478abd8beeb3a69b3750875299ccb1bc724509aefef080a5b4f913cba5",
  "applicationBytes": 347540,
  "applicationBinSha256": "0b2b4148860895d0e778302364d8be87a5f91b37915e170bf216bace8fdc84b5",
  "engineSha256": "ac850a6901c4111b1f305729c2ea5e8e01142c21c79dc0c915f56af69ef4dfae",
  "otaBytes": 254709,
  "otaSha256": "baff6ca200cfad71e50c437e78e0f5e0b9eaec12d40297a0565f58c69285e8d5",
  "artifactStatus": "stable-signed-application",
  "hardwareAcceptance": "installed-settings-and-upload-readback-on-one-lcd",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2,
  "stagedWindowCredits": 2,
  "publicSourceUrl": "https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_LCD_App732_Erweitert_Quellcode.zip",
  "publicSourceSha256": "3632323069b002fd2725f0dcfc851a3241d133063965038cdfd6c19d51a77bf9",
  "firmwareChannel": "normal",
  "releaseTag": "de4.6-app732",
  "productionInputFiles": 746,
  "softwareQualification": "passed"
});
export const lcdApp732Package = Object.freeze({
  "id": "de4.6-app732-lcd-app",
  "version": "2.22.0-DE4.6-t15",
  "counter": 732,
  "file": "Allmiibo_LCD_App732_NUR_APP.zip",
  "bytes": 254709,
  "sha256": "baff6ca200cfad71e50c437e78e0f5e0b9eaec12d40297a0565f58c69285e8d5",
  "board": "LCD",
  "storage": "PFS1",
  "bootloader": "Z21",
  "softDevice": "S112 7.3.0",
  "applicationOnly": true,
  "migrationRequired": false
});
export const lcdApp732System = Object.freeze({
  id: 'de4.6-app732-lcd-system', counter: 732, applicationOnly: false, androidOnly: true,
  bundled: false, storage: 'PFS1', bootloaderBefore: 21, appCounterBelow: 732,
  sourceFwids: Object.freeze([0x0103, 0x0126]), board: 'LCD', display: 'ST7567',
  url: 'https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip',
  bytes: 347093, sha256: '3977fcceeba5f8b4105457223e6d5b55f3117c57dee07fb4f587a4228f2d90f4'
});
