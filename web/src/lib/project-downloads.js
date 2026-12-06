export function projectDownloads(buildVersion) {
  const publishedVersion = '3.70.0-beta.8.1';
  return {
    version: buildVersion,
    distribution: 'public-beta',
    portableVersion: publishedVersion,
    transferBeta: 'firmware/Allmiibo_LCD_DE4_2_b1_App679_NUR_APP_TEST.zip',
    labelSuffix: publishedVersion === buildVersion ? '' : ' · ' + publishedVersion,
    portable: 'https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.1/Allmiibo_Dateimanager_3_70_0-beta_8_1_Public_Portable.zip',
    source: 'https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.3/Allmiibo_Dateimanager_3_70_0-beta_8_3_Quellcode.zip',
    candidatePortable: 'https://github.com/bluecyber81/pixl.js/releases/download/de3.89-lcd-test1/Allmiibo_Dateimanager_3_58_2_App662_Test1_Windows.zip',
    candidateSource: 'https://github.com/bluecyber81/pixl.js/archive/refs/tags/de3.89-lcd-test1.zip',
    lcdKit: 'https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_DE3_89_App662_Pruefpaket.zip',
    testKit: 'https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/Allmiibo_OLED_DE3_87_Test6_Pruefpaket.zip',
    archivedTestKit: 'https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_DE3_75_App648_Z19_Web3_52_1_ChatGPT_Pruefpaket.zip',
  };
}
