import { oledApp88 } from '../public/dfu/oled-app88-reference.mjs';
import {connectedLcd720, lcdApp720Package} from '../public/dfu/connected-lcd720.mjs';
import {connectedLcd721, lcdApp721Package} from '../public/dfu/connected-lcd721.mjs';
import {connectedLcd722, lcdApp722Package, lcdApp722Catalogue} from '../public/dfu/connected-lcd722.mjs';
import {connectedLcd719, lcdApp719Package as lcdReleasePackage} from '../public/dfu/connected-lcd719.mjs';
import {lcdTest716, lcdTest716Package} from '../public/dfu/lcd-app716-reference.mjs';
import {lcdTest708, lcdTest708Package} from '../public/dfu/lcd-app708-reference.mjs';
import {lcdApp717, lcdApp717Package} from '../public/dfu/lcd-app717-reference.mjs';
import {lcdFinal707, lcdFinal707Package} from '../public/dfu/lcd-app707-reference.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {webSourceBinding} from './web-source-binding.mjs';
import {lcdReleasePackage as previousPackage, lcdRelease as previousRelease} from '../public/dfu/lcd-release-reference.mjs';

import {lcdTest683, lcdTest683Package} from '../public/dfu/lcd-app683-reference.mjs';
import {lcdTest688, lcdTest688Package} from '../public/dfu/lcd-app688-reference.mjs';
import {lcdTest685, lcdTest685Package} from '../public/dfu/lcd-app685-reference.mjs';
import {lcdTest684, lcdTest684Package} from '../public/dfu/lcd-app684-reference.mjs';
import {lcdTest679, lcdTest679Package} from '../public/dfu/lcd-app679-reference.mjs';
import {lcdFinal680, lcdFinal680Package} from '../public/dfu/lcd-app680-reference.mjs';

const web = fileURLToPath(new URL('../', import.meta.url));
const targets = {'public-mobile': ['dist-public-mobile', '/pixl.js/downloads/web3.70.0-beta.8.6/mobile/app/'], root:['dist','/'], main:['dist-main','/pixl.js/'], pages:['dist-beta-pages','/pixl.js/test/app716/'], 'test-app670':['dist-test-app670','/pixl.js/test/app670/'], mobile:['dist-mobile','/pixl.js/test/app708-mobile/app/'], 'mobile-local':['dist-mobile-local','/pixl.js/test/mobile-local/app/']};
const mode = process.argv[2];
if (!Object.hasOwn(targets, mode) || process.argv.length !== 3) throw new Error('Expected root, pages, test-app670, mobile or mobile-local');
const [folder, base] = targets[mode], output = path.join(web, folder);
const packageBytes = fs.readFileSync(path.join(web, 'package.json'));
const release = JSON.parse(packageBytes);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
if (!fs.statSync(path.join(output, 'index.html')).isFile()) throw new Error('Built UI is missing');
const webBuildIdentity = JSON.parse(fs.readFileSync(path.join(output, 'web-build-identity.json'), 'utf8'));
const currentBinding = webSourceBinding(web);
if (webBuildIdentity.status !== 'compiled' || webBuildIdentity.sourceId !== currentBinding.sourceId ||
    webBuildIdentity.applicationVersion !== release.version || webBuildIdentity.inputFiles !== currentBinding.inputFiles ||
    webBuildIdentity.basePath !== base)
    throw new Error('Compiled web source identity does not match the current build inputs');
const lcdRelease = connectedLcd719;
const firmwarePath = 'firmware/' + lcdReleasePackage.file;
const firmware = fs.readFileSync(path.join(output, firmwarePath));
if (firmware.length !== lcdReleasePackage.bytes || digest(firmware) !== lcdReleasePackage.sha256 ||
    lcdReleasePackage.sha256 !== lcdRelease.otaSha256) throw new Error('Built firmware package differs from its exact release binding');
const manifest = {schema:1, application:'allmiibo-dateimanager', version:release.version, webBuildIdentity,
  base, sourceTag:null, sourceDistribution:'public-beta', sourceBaseTag:'web3.70.0-beta.8', channel:'prerelease',
  packageManifestSha256:digest(packageBytes), firmware:{id:lcdReleasePackage.id,
    version:lcdReleasePackage.version, counter:lcdReleasePackage.counter,
    sourceId:lcdRelease.sourceId, applicationOnly:true, applicationBinSha256:lcdRelease.applicationBinSha256,
    hardwareAcceptance:lcdRelease.hardwareAcceptance, softwareQualification:lcdRelease.softwareQualification,
    sourceUrl:lcdRelease.publicSourceUrl, sourceTag:lcdRelease.releaseTag, engineSha256:lcdRelease.engineSha256, simulatorSha256:lcdRelease.wasmSha256,
    path:firmwarePath, bytes:firmware.length, sha256:digest(firmware)}};
manifest.lcdMigration = {
  profile: 'app719', targetCounter: 719, version: connectedLcd719.firmwareVersion,
  engineSha256: connectedLcd719.engineSha256, simulatorPath: 'lfs-capacity-app719.wasm',
  simulatorSha256: connectedLcd719.wasmSha256, minimumReservePercent: 20,
  simulatorSources: 'sources/LCD_DE4_6_App719_Simulatorquellen.zip',
  packages: [
    {role: 'android-system-and-application', file: 'Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip', bytes: 358184, sha256: 'f793214a3f9d786bd2e0a504277081b6fdf1f75c94e89f9233eb2788eaaf996f'},
    {role: 'android-system-only', file: 'Allmiibo_LCD_S112_7_3_0_Z21_NUR_SYSTEM.zip', bytes: 92564, sha256: '852c82e53bbaae4ff570c0d3abee7f491ea142992706aa9c9e12754b736cbad6'},
    {role: 'spiffs-preparation', file: 'Allmiibo_LCD_SPIFFS_DE3_30_PREP_600.zip', bytes: 366715, sha256: '7b5c972bc018c220997e1cea3f9566bdafd4750e53130e05a5cd5ebd913764b2'},
  ].map(({file,...metadata}) => ({...metadata,path:'firmware/' + file})),
};
for (const item of manifest.lcdMigration.packages) {
  const data = fs.readFileSync(path.join(output,item.path));
  if (data.length !== item.bytes || digest(data) !== item.sha256)
    throw Error('LCD migration package differs from the signed reference: ' + item.path);
}
manifest.currentLcdRelease = {id:'de4.6-lcd-app', channel:'stable', version:connectedLcd719.firmwareVersion,
  counter:connectedLcd719.applicationCounter, board:connectedLcd719.board, applicationOnly:true, downloadAvailable:true,
  sourceId:connectedLcd719.sourceId, applicationBinSha256:connectedLcd719.applicationBinSha256,
  engineSha256:connectedLcd719.engineSha256, hardwareAcceptance:connectedLcd719.hardwareAcceptance,
  softwareQualification:connectedLcd719.softwareQualification, signedOtaSha256:connectedLcd719.otaSha256};
manifest.firmware.channel = 'stable';
manifest.firmware.downloadAvailable = true;
manifest.firmware.downloadRole = 'current-public-release';
manifest.currentLcdRelease.path = firmwarePath;
manifest.currentLcdRelease.bytes = firmware.length;
manifest.currentLcdRelease.sourceUrl = connectedLcd719.publicSourceUrl;
manifest.optionalLcdFirmware = [[lcdApp722Package,connectedLcd722],[lcdApp721Package,connectedLcd721],[lcdApp720Package,connectedLcd720],[lcdApp717Package,lcdApp717],[lcdFinal707Package,lcdFinal707],[lcdTest716Package,lcdTest716],[lcdTest708Package,lcdTest708],[previousPackage,previousRelease],[lcdTest679Package,lcdTest679],[lcdTest683Package,lcdTest683],[lcdTest684Package,lcdTest684],[lcdTest685Package,lcdTest685],[lcdTest688Package,lcdTest688],[lcdFinal680Package,lcdFinal680]].map(([entry,reference]) => {
    const pathName = 'firmware/' + entry.file;
    const bytes = fs.readFileSync(path.join(output,pathName));
    if (bytes.length !== entry.bytes || digest(bytes) !== entry.sha256 || entry.sha256 !== reference.otaSha256)
        throw new Error('Optional LCD firmware package differs from the signed reference: ' + entry.file);
    return {id:entry.id, version:entry.version, counter:entry.counter, channel:entry.channel,
        path:pathName, bytes:entry.bytes, sha256:entry.sha256, sourceTag:reference.releaseTag,
        ...([lcdTest683,lcdTest684,lcdTest685,lcdTest688].includes(reference) ? {distribution:'prerelease', sourceCommit:reference.sourceCommit,
            sourceId:reference.sourceId, engineSha256:reference.engineSha256, simulatorSha256:reference.wasmSha256,
            deviceAcceptance:reference.hardwareAcceptance} : {})};
});
const oledFile = 'firmware/Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip';
const oledBytes = fs.readFileSync(path.join(output, oledFile));
if (oledBytes.length !== oledApp88.otaBytes || digest(oledBytes) !== oledApp88.otaSha256)
  throw new Error('OLED App88 application package differs from the signed reference');
manifest.testOledFirmware = { ...oledApp88, id:'de4.6-oled-t8-app', path:oledFile, applicationOnly:true, downloadAvailable:true };
manifest.testLcdFirmware = {
  ...manifest.optionalLcdFirmware.find(pkg => pkg.id === lcdApp722Package.id),
  applicationOnly: true, downloadAvailable: true, sourceId: connectedLcd722.sourceId,
  applicationBinSha256: connectedLcd722.applicationBinSha256, engineSha256: connectedLcd722.engineSha256,
  hardwareAcceptance: connectedLcd722.hardwareAcceptance, softwareQualification: connectedLcd722.softwareQualification,
  sourceUrl: connectedLcd722.publicSourceUrl, sourceSha256: connectedLcd722.publicSourceSha256,
  figureCatalogue: lcdApp722Catalogue
};
fs.writeFileSync(path.join(output, 'release.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({mode, version:release.version, firmware:lcdReleasePackage.id, manifest:'release.json'}));
