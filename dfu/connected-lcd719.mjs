export const connectedLcd719 = Object.freeze({
  "board": "LCD",
  "firmwareVersion": "2.22.0-DE4.6-t2",
  "chipPart": 337970,
  "applicationCounter": 719,
  "sourceId": "f3fc36c41edf56a3ae6199f887d4dad73df0dbcda701d24928a33a4b0c57e197",
  "applicationBytes": 360356,
  "applicationBinSha256": "d5fbe48fea6c624659f4153bc26fe7b4b1f37c567eacac37926d02653eb0a066",
  "engineSha256": "1e633ed333dfa630e3e6f4f480404d725baab1f2e570372bf1c99ee9077ced01",
  "wasmSha256": "1073e616c80a2d8522ef951f639c2357b8cc9185bd007e1c5fc076045633962a",
  "releaseTag": "de4.6",
  "hardwareAcceptance": "installed-settings-and-upload-readback-on-one-lcd",
  "artifactStatus": "stable-signed-application",
  "firmwareChannel": "normal",
  "publicSourceUrl": "https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.1/Allmiibo_LCD_App719_Quellcode.zip",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2,
  "stagedWindowCredits": 2,
  "otaBytes": 265778,
  "otaSha256": "12ff98b823ea536985a6aa91ebf2e80569e9ad4facdf040a827dc617187d76f6",
  "softwareQualification": "passed"
});

export const lcdApp719Package = Object.freeze({
  id: 'de4.6-lcd-app',
  version: connectedLcd719.firmwareVersion,
  counter: connectedLcd719.applicationCounter,
  file: 'Allmiibo_LCD_DE4_6_App719_NUR_APP.zip',
  bytes: connectedLcd719.otaBytes,
  sha256: connectedLcd719.otaSha256,
  board: connectedLcd719.board,
  storage: 'PFS1',
  bootloader: 'Z21',
  softDevice: 'S112 7.3.0',
  applicationOnly: true,
  migrationRequired: false
});
