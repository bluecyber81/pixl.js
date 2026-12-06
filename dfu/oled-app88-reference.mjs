export const oledApp88 = Object.freeze({
  "firmwareVersion": "2.22.0-DE4.6-OLEDt8",
  "applicationCounter": 88,
  "board": "OLED",
  "chipPart": 337970,
  "applicationBytes": 350780,
  "applicationBinSha256": "26d9aaf0f4f9a591eb880b5632389f92ae110c7ab09da8b27b3b442f70de685d",
  "sourceId": "a871347a73900e4936a02a442c447c289a2a6076ea4603fe0acf7f760f20f07f",
  "artifactStatus": "experimental-signed-application",
  "hardwareAcceptance": "pending",
  "softwareQualification": "passed",
  "productionInputFiles": 738,
  "otaBytes": 255446,
  "otaSha256": "0b729415f9c841614dbed14562c20d06dc5f37220527edfd57a3c17411878b9a",
  "releaseTag": "de4.6-oled-t8"
});

export const oledApp88Package = Object.freeze({
  id: 'de4.6-oled-t8-app',
  version: oledApp88.firmwareVersion,
  counter: oledApp88.applicationCounter,
  file: 'Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip',
  bytes: oledApp88.otaBytes,
  sha256: oledApp88.otaSha256,
  board: oledApp88.board,
  storage: 'SPIFFS/LittleFS',
  bootloader: 'OLED Secure DFU',
  softDevice: 'S112 7.2.0',
  applicationOnly: true,
  migrationRequired: false,
  channel: 'prerelease'
});
