import { oledApp88Package } from './oled-app88-reference.mjs?v=3.70.1';
import { oledApp87Package } from './oled-app87-reference.mjs?v=3.70.1';
import {lcdApp717, lcdApp717Package} from './lcd-app717-reference.mjs';
import {lcdTest716, lcdTest716Package} from './lcd-app716-reference.mjs';
import {lcdTest708, lcdTest708Package} from './lcd-app708-reference.mjs';
import {lcdFinal707, lcdFinal707Package} from './lcd-app707-reference.mjs';
// Hand off the published application ZIP. Local files and device references stay in the browser.
import { lcdTest683, lcdTest683Package } from './lcd-app683-reference.mjs';
import { lcdTest688, lcdTest688Package } from './lcd-app688-reference.mjs';
import { lcdTest685, lcdTest685Package } from './lcd-app685-reference.mjs';
import { lcdTest684, lcdTest684Package } from './lcd-app684-reference.mjs';
import { lcdTest679, lcdTest679Package } from './lcd-app679-reference.mjs';
import { lcdTest680, lcdTest680Package, lcdFinal680, lcdFinal680Package } from './lcd-app680-reference.mjs?v=3.67.1';

import {connectedLcd719, lcdApp719Package} from './connected-lcd719.mjs';
import {connectedLcd720, lcdApp720Package} from './connected-lcd720.mjs';
import {connectedLcd721, lcdApp721Package} from './connected-lcd721.mjs';
import {connectedLcd722, lcdApp722Package} from './connected-lcd722.mjs';
import {connectedLcd733, lcdApp733Package} from './connected-lcd733.mjs?v=3.70.3-beta.1';
import {connectedLcd732, lcdApp732Package} from './connected-lcd732.mjs?v=3.70.3-beta.1';
import {connectedLcd730, lcdApp730Package} from './connected-lcd730.mjs?v=3.70.1';

export function nrfDfuLink(entry) {
    const transferPackage = [[oledApp88Package], [oledApp87Package], [lcdApp733Package, connectedLcd733], [lcdApp732Package, connectedLcd732], [lcdApp730Package, connectedLcd730], [lcdApp722Package, connectedLcd722], [lcdApp721Package, connectedLcd721], [lcdApp720Package, connectedLcd720], [lcdApp719Package, connectedLcd719], [lcdApp717Package, lcdApp717], [lcdTest716Package, lcdTest716], [lcdTest708Package, lcdTest708], [lcdFinal707Package, lcdFinal707], [lcdTest688Package, lcdTest688], [lcdTest685Package, lcdTest685], [lcdTest684Package, lcdTest684], [lcdTest683Package, lcdTest683], [lcdTest679Package, lcdTest679], [lcdFinal680Package, lcdFinal680], [lcdTest680Package, lcdTest680]]
        .find(([item]) => entry?.id === item.id);
    if (transferPackage) {
        const [item, reference] = transferPackage;
        if (entry.channel !== item.channel || !Object.entries(item).every(([key, value]) => entry[key] === value)) return null;
        const file = [oledApp88Package,oledApp87Package,lcdApp733Package,lcdApp732Package,lcdApp730Package,lcdApp722Package,lcdApp721Package,lcdApp720Package,lcdApp719Package,lcdApp717Package,lcdTest716Package].includes(item) ? 'https://bluecyber81.github.io/pixl.js/firmware/' + item.file : 'https://github.com/bluecyber81/pixl.js/releases/download/' + reference.releaseTag + '/' + item.file;
        return 'https://www.nordicsemi.com/dfu/?' + new URLSearchParams({file});
    }
    if (entry?.board === 'OLED') {
        const oled = /^2\.22\.0-DE3\.([1-9]\d{0,3})-OLEDt([1-9]\d{0,2})$/.exec(entry.version);
        if (!oled || entry.applicationOnly !== true || entry.channel !== 'prerelease' ||
            entry.id !== `de3.${oled[1]}-oled-t${oled[2]}-app` ||
            entry.file !== `Allmiibo_OLED_DE3_${oled[1]}_Test${oled[2]}_APP.zip` ||
            entry.softDevice !== 'S112 7.2.0' || !Number.isSafeInteger(entry.counter) ||
            entry.counter < 1 || entry.counter > 0xffffffff) return null;
        return 'https://www.nordicsemi.com/dfu/?' + new URLSearchParams({
            file: 'https://github.com/bluecyber81/pixl.js/releases/download/de3.' + oled[1] + '-oled-t' + oled[2] + '/' + entry.file
        });
    }
    const preview = [{minor:103, counter:676}, {minor:104, counter:677}].find(({minor}) =>
        entry?.version === '2.22.0-DE3.' + minor || entry?.id === 'de3.' + minor + '-lcd-app-test1');
    if (preview) {
        if (entry.version !== '2.22.0-DE3.' + preview.minor || entry.id !== 'de3.' + preview.minor + '-lcd-app-test1' ||
            entry.board !== 'LCD' || entry.counter !== preview.counter || entry.channel !== 'prerelease' ||
            entry.applicationOnly !== true || entry.migrationRequired !== false || entry.storage !== 'PFS1' ||
            entry.bootloader !== 'Z21' || entry.softDevice !== 'S112 7.3.0' ||
            entry.file !== 'Allmiibo_LCD_DE3_' + preview.minor + '_' + preview.counter + '_NUR_APP.zip') return null;
        return 'https://www.nordicsemi.com/dfu/?' + new URLSearchParams({
            file: 'https://bluecyber81.github.io/pixl.js/firmware/' + entry.file
        });
    }
    // Normal releases use exact profiles at the normal Pages root. Retained
    // App671 links remain valid and cannot alias the newer application.
    const normal = [
        {id:'de4.1-lcd-app',version:'2.22.0-DE4.1',counter:678,file:'Allmiibo_LCD_DE4_1_678_NUR_APP.zip'},
        {id:'de3.98-lcd-app',version:'2.22.0-DE3.98',counter:671,file:'Allmiibo_LCD_DE3_98_671_NUR_APP.zip'},
        {id:'de3.99-lcd-app',version:'2.22.0-DE3.99',counter:672,file:'Allmiibo_LCD_DE3_99_672_NUR_APP.zip'},
        {id:'de3.100-lcd-app',version:'2.22.0-DE3.100',counter:673,file:'Allmiibo_LCD_DE3_100_673_NUR_APP.zip'},
        {id:'de3.102-lcd-app',version:'2.22.0-DE3.102',counter:675,file:'Allmiibo_LCD_DE3_102_675_NUR_APP.zip'},
        {id:'de3.101-lcd-app',version:'2.22.0-DE3.101',counter:674,file:'Allmiibo_LCD_DE3_101_674_NUR_APP.zip'}
    ].find(profile => entry?.id === profile.id || entry?.version === profile.version);
    if (normal) {
        if (entry.board !== 'LCD' || entry.id !== normal.id || entry.version !== normal.version ||
            entry.counter !== normal.counter || entry.channel || entry.applicationOnly !== true || entry.migrationRequired !== false ||
            entry.storage !== 'PFS1' || entry.bootloader !== 'Z21' || entry.softDevice !== 'S112 7.3.0' ||
            entry.file !== normal.file) return null;
        return 'https://www.nordicsemi.com/dfu/?' + new URLSearchParams({
            file: 'https://bluecyber81.github.io/pixl.js/firmware/' + entry.file
        });
    }
    // The two archived test packages retain distinct versions, counters and filenames.
    const lcdTest = entry?.id === 'de3.96-lcd-app-test1' ? {minor:96,counter:669}
        : entry?.id === 'de3.97-lcd-app-test1' ? {minor:97,counter:670} : null;
    if (lcdTest) {
        if (entry.board !== 'LCD' || entry.version !== `2.22.0-DE3.${lcdTest.minor}` || entry.counter !== lcdTest.counter ||
            entry.channel !== 'prerelease' || entry.applicationOnly !== true || entry.migrationRequired !== false ||
            entry.storage !== 'PFS1' || entry.bootloader !== 'Z21' || entry.softDevice !== 'S112 7.3.0' ||
            entry.file !== `Allmiibo_LCD_DE3_${lcdTest.minor}_${lcdTest.counter}_TEST1_NUR_APP.zip`) return null;
        return 'https://www.nordicsemi.com/dfu/?' + new URLSearchParams({
            file: 'https://bluecyber81.github.io/pixl.js/firmware/' + entry.file
        });
    }
    if (entry?.version === '2.22.0-DE3.97') return null; // No normal-root App670 alias.
    const release = /^2\.22\.0-DE3\.([1-9]\d{0,3}(?:t[1-9]\d{0,2})?)$/.exec(entry?.version);
    if (!release || release[1] === '86') return null; // App659 has no public Android offering.
    const trialCounter = { '84': 657, '85': 658, '87': 660, '88': 661 }[release[1]];
    if (release[1] === '89' && (entry.channel || entry.counter !== 662 || entry.bootloader !== 'Z21' || entry.softDevice !== 'S112 7.3.0')) return null;
    const expectedId = trialCounter ? `de3.${release[1]}-lcd-test1-app` : `de3.${release[1]}-lcd-app`;
    if (trialCounter && (entry.channel !== 'prerelease' || entry.counter !== trialCounter ||
        entry.bootloader !== 'Z21' || entry.softDevice !== 'S112 7.3.0')) return null;
    if (entry.board !== 'LCD' || entry.applicationOnly !== true ||
        entry.id !== expectedId ||
        !Number.isSafeInteger(entry.counter) || entry.counter < 1 || entry.counter > 0xffffffff) return null;

    const testBuild = release[1].includes('t');
    if (testBuild && entry.channel !== 'prerelease') return null;
    const filename = testBuild
        ? `Allmiibo_DE3_${release[1]}_App${entry.counter}_NUR_APP_SIGNIERT.zip`
        : `Allmiibo_LCD_DE3_${release[1]}_${entry.counter}_NUR_APP.zip`;
    const reviewFile = `Allmiibo_LCD_DE3_${release[1]}_App${entry.counter}_TEST_DFU.zip`;
    if (entry.file !== filename && !(entry.channel === 'prerelease' && !trialCounter && !testBuild && entry.file === reviewFile)) return null;
    const published = (release[1] === '89' ? 'https://github.com/bluecyber81/pixl.js/releases/download/de3.89/' : release[1] === '88'
        ? 'https://github.com/bluecyber81/pixl.js/releases/download/de3.' + release[1] + '-lcd-test1/'
        : 'https://bluecyber81.github.io/pixl.js/firmware/') + entry.file;
    return 'https://www.nordicsemi.com/dfu/?' + new URLSearchParams({file: published});
}
