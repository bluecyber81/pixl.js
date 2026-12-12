// App-only update for an already mounted PFS1 volume. No migration model is supplied.
export { lcdApp722Catalogue as lcdApp730Catalogue } from './connected-lcd722.mjs';
export const connectedLcd730 = Object.freeze({
  "board": "LCD",
  "firmwareVersion": "2.22.0-DE4.6-t13",
  "chipPart": 337970,
  "applicationCounter": 730,
  "sourceId": "b9233d12b0560426dc02f21206f2acf01da261236970e636a6cac9cece64334e",
  "applicationBytes": 345268,
  "applicationBinSha256": "1a479245eaae519a0375db03fa7e9ec0c7fa503123edb69f542f1b8cc2b93929",
  "engineSha256": "ac850a6901c4111b1f305729c2ea5e8e01142c21c79dc0c915f56af69ef4dfae",
  "otaBytes": 253417,
  "otaSha256": "3696edb003a0b05eb0752ed7194d48df70db74c0a2a2687a14bf5e59478bb02e",
  "artifactStatus": "stable-signed-application",
  "hardwareAcceptance": "installed-settings-and-upload-readback-on-one-lcd",
  "groupCreateMembers": 8,
  "guardedWindowCredits": 2,
  "stagedWindowCredits": 2,
  "publicSourceUrl": "https://bluecyber81.github.io/pixl.js/downloads/web3.70.0/Allmiibo_LCD_App730_Erweitert_Quellcode.zip",
  "publicSourceSha256": "eb88412d6ebfac62cc953bed47d82e510d0307533dc90e509119a4df52e9ab55",
  "firmwareChannel": "normal",
  "releaseTag": "de4.6-app730",
  "productionInputFiles": 746,
  "softwareQualification": "passed"
});
export const lcdApp730Package = Object.freeze({
  "id": "de4.6-app730-lcd-app",
  "version": "2.22.0-DE4.6-t13",
  "counter": 730,
  "file": "Allmiibo_LCD_App730_NUR_APP.zip",
  "bytes": 253417,
  "sha256": "3696edb003a0b05eb0752ed7194d48df70db74c0a2a2687a14bf5e59478bb02e",
  "board": "LCD",
  "storage": "PFS1",
  "bootloader": "Z21",
  "softDevice": "S112 7.3.0",
  "applicationOnly": true,
  "migrationRequired": false
});
export const lcdApp730System = Object.freeze({
  id: 'de4.6-app730-lcd-system', counter: 730, applicationOnly: false, androidOnly: true,
  bundled: false, storage: 'PFS1', bootloaderBefore: 21, appCounterBelow: 730,
  sourceFwids: Object.freeze([0x0103, 0x0126]), board: 'LCD', display: 'ST7567',
  url: 'https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_730_KOMPLETT.zip',
  bytes: 345807, sha256: '9c389f1c2328c87b50df569c7e546423ed49b541ec0b66235f0598d6f2b9e409'
});
