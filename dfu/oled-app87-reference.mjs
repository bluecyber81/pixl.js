export const oledApp87 = Object.freeze({
  "firmwareVersion": "2.22.0-DE4.6-OLEDt7",
  "applicationCounter": 87,
  "board": "OLED",
  "chipPart": 337970,
  "applicationBytes": 350988,
  "applicationBinSha256": "863c9d4c228e7bccfe7e80f8e76f882052af36716269dad5037050eb9a3e15ad",
  "sourceId": "31fb3656b416c2c76931385cc657e03dbb7e94bfdd65b62e13fdfffdf96f7d55",
  "artifactStatus": "experimental-signed-application",
  "hardwareAcceptance": "pending",
  "softwareQualification": "passed",
  "productionInputFiles": 738,
  "otaBytes": 255229,
  "otaSha256": "f061cda9080d056b17458719e872212a2879c292d38c0754ea20be9ac1029d48",
  "releaseTag": "de4.6-oled-t7"
});

export const oledApp87Package = Object.freeze({
  id: 'de4.6-oled-t7-app',
  version: oledApp87.firmwareVersion,
  counter: oledApp87.applicationCounter,
  file: 'Allmiibo_OLED_DE4_6_Test7_App87_NUR_APP_TEST.zip',
  bytes: oledApp87.otaBytes,
  sha256: oledApp87.otaSha256,
  board: oledApp87.board,
  storage: 'SPIFFS/LittleFS',
  bootloader: 'OLED Secure DFU',
  softDevice: 'S112 7.2.0',
  applicationOnly: true,
  migrationRequired: false,
  channel: 'prerelease'
});
