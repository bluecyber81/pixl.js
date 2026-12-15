import {oledApp88} from './oled-app88-reference.mjs';
import {oledApp87} from './oled-app87-reference.mjs';
import {connectedLcd720, lcdApp720Package} from './connected-lcd720.mjs';
import {connectedLcd721, lcdApp721Package} from './connected-lcd721.mjs';
import {connectedLcd722, lcdApp722Package} from './connected-lcd722.mjs';
import {connectedLcd733, lcdApp733Package} from './connected-lcd733.mjs?v=3.70.3-beta.1';
import {connectedLcd732, lcdApp732Package} from './connected-lcd732.mjs?v=3.70.3-beta.1';
import {connectedLcd730, lcdApp730Package} from './connected-lcd730.mjs?v=3.70.1';
import {manualLcdReferences} from './manual-lcd.mjs?v=3.70.3-beta.1';
import {connectedLcd719, lcdApp719Package} from './connected-lcd719.mjs';
import {connectedLcd718} from './connected-lcd718.mjs';
import {lcdApp717, lcdApp717Package} from './lcd-app717-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest709, lcdTest709Package} from './lcd-app709-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest710, lcdTest710Package} from './lcd-app710-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest711, lcdTest711Package} from './lcd-app711-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest716, lcdTest716Package} from './lcd-app716-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest715, lcdTest715Package} from './lcd-app715-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest714, lcdTest714Package} from './lcd-app714-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest713, lcdTest713Package} from './lcd-app713-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest712, lcdTest712Package} from './lcd-app712-reference.mjs?v=3.70.0-beta.8.1';
import {lcdTest708, lcdTest708Package} from './lcd-app708-reference.mjs?v=3.70.0-beta.8.1';
import {lcdFinal707, lcdFinal707Package} from './lcd-app707-reference.mjs?v=3.70.0-beta.8.1';
/* Allmiibo DFU page binding. MIT license; see LICENSE.txt. */
import { lcdTest676 } from './lcd-app676-reference.mjs';
import { lcdTest677 } from './lcd-app677-reference.mjs';
import { lcdFinal680, lcdFinal680Package } from './lcd-app680-reference.mjs?v=3.70.0-beta.8.1';
import { lcdTest690, lcdTest690Package } from './lcd-app690-reference.mjs?v=3.70.0-beta.8.1';
import { lcdTest683Package } from './lcd-app683-reference.mjs';
import { lcdTest688Package } from './lcd-app688-reference.mjs';
import { lcdTest685Package } from './lcd-app685-reference.mjs';
import { lcdTest684Package } from './lcd-app684-reference.mjs';
import { lcdTest679, lcdTest679Package } from './lcd-app679-reference.mjs';
import { createScreenAwake } from './screen-awake.mjs';
import { nrfDfuLink } from './nrf-dfu-link.mjs?v=3.70.3-beta.1';
import { bluetoothAccessIssue } from './bluetooth-access.mjs';
import { packageLabel, checkedPackageHint } from './package-guidance.mjs?v=3.70.3-beta.1';
import { lcdPreviews, lcdPreviewPackages } from './lcd-private-reference.mjs?v=3.70.0-beta.8.1';
import { lcdRelease } from './lcd-release-reference.mjs?v=3.70.0-beta.8.1';

const fileInput = document.getElementById('file'), selectButton = document.getElementById('button');
const statusText = document.getElementById('status'), transferText = document.getElementById('transfer');
const progressBar = document.getElementById('progress'), capabilityText = document.getElementById('capability');
const bundledSelect = document.getElementById('bundled'), loadBundled = document.getElementById('load-bundled');
const cancelBundled = document.getElementById('cancel-bundled'), bundledInfo = document.getElementById('bundled-info');
const loadPreview = document.getElementById('load-lcd-preview');
const loadApp733 = document.getElementById('load-app733');
const loadApp732 = document.getElementById('load-app732');
const transferReason = document.getElementById('transfer-reason');
const deviceCheckRow = document.getElementById('device-check-row');
const androidHandoff = document.getElementById('android-handoff'), androidLink = document.getElementById('android-dfu-link');
const defaultBundledInfo = bundledInfo.textContent;
const lcdProfile = document.getElementById('profile-description');
const lcdProfileText = [lcdProfile.textContent, lcdProfile.dataset.en];
const boardSelect = document.getElementById('board-profile');
// A file-manager handoff is a comparison hint. Nordic DFU does not identify the display.
let recoveryLocked, boardHints, handoffBoard;
function readDeviceLink() {
    const ref = new URLSearchParams(globalThis.location.hash?.slice(1));
    recoveryLocked = ref.getAll('recovery').includes('1');
    boardHints = ref.getAll('board');
    handoffBoard = boardHints.length === 1 && ['LCD', 'OLED'].includes(boardHints[0]) ? boardHints[0] : null;
}
readDeviceLink();
boardSelect.value = handoffBoard || 'LCD';
const language = globalThis.AllmiiboLanguage;
const pageLocales = ['de_DE', 'en'];
let english = language.getLocale(pageLocales) === 'en';
const messages = new Map();
function setText(element, de, en = de) {
    messages.set(element, [de, en]);
    element.textContent = english ? en : de;
}
for (const element of document.querySelectorAll('[data-en]')) {
    setText(element, element.textContent, element.dataset.en);
}
const defaultBundledInfoEnglish = bundledInfo.dataset.en;
const choose = (de, en) => english ? en : de;
const appleGuide = document.getElementById('apple-guide');
const capabilityMessages = {
    insecure: ['Öffne die Seite über HTTPS oder localhost für den Bluetooth-Zugriff.', 'Open this page over HTTPS or localhost for Bluetooth access.'],
    appleBluetooth: ['Hier kannst du die Firmware-ZIP prüfen. Für die Bluetooth-Übertragung auf dem iPhone oder iPad brauchst du einen Browser mit Web Bluetooth. Die Anleitung beschreibt die getesteten Updatewege.', 'You can check the firmware ZIP here. Bluetooth transfers on an iPhone or iPad require a browser with Web Bluetooth. The guide lists tested update options.'],
    browserUnavailable: ['Dieser Browser bietet keine Bluetooth-Geräteauswahl. Öffne die Seite auf Android direkt in Chrome oder am Computer in Chrome oder Edge mit Bluetooth.', 'This browser has no Bluetooth device picker. On Android, open the page directly in Chrome, or use Chrome or Edge on a computer with Bluetooth.'],
    bluetoothPolicy: ['Diese Seite darf in diesem Browserfenster keine Bluetooth-Geräte auswählen. Öffne den Dateimanager direkt in einem eigenen Browser-Tab. Bei einem verwalteten Browser prüfe die Bluetooth-Freigabe.', 'Bluetooth device selection is blocked in this browser window. Open the file manager directly in its own browser tab. In a managed browser, check the Bluetooth permission.'],
};
let supported;
function refreshCapability() {
    const issue = bluetoothAccessIssue(globalThis);
    supported = !issue;
    appleGuide.hidden = issue !== 'appleBluetooth';
    setText(capabilityText, ...(capabilityMessages[issue] || ['']));
}
refreshCapability();
// Historical local-only ZIPs remain separate from the public catalogue.
// These derived transfer guards are deliberately not public catalogue entries.
const privateReferences = [lcdTest709, lcdTest710, lcdTest711, lcdTest712, lcdTest713, lcdTest714, lcdTest715, ...manualLcdReferences];
const privateTestPackages = [lcdTest709Package, lcdTest710Package, lcdTest711Package, lcdTest712Package, lcdTest713Package, lcdTest714Package, lcdTest715Package,
    ...manualLcdReferences.map(ref => ({board:ref.board, counter:ref.applicationCounter,
        sha256:ref.otaSha256, bytes:ref.otaBytes, applicationOnly:true}))]
    .map((entry, index) => Object.freeze({...entry,
        version: privateReferences[index].firmwareVersion,
        bootloader: 'Z21', softDevice: 'S112 7.3.0', privatePreview: true}));
const guardedTests = [...privateTestPackages, lcdApp733Package, lcdApp732Package, lcdApp730Package, lcdApp722Package, lcdApp721Package, lcdApp720Package, lcdApp719Package, lcdApp717Package, lcdTest716Package, lcdTest708Package, lcdTest690Package,
    lcdTest688Package, lcdTest685Package, lcdTest684Package, lcdTest683Package,
    {counter:718, board:'LCD', version:connectedLcd718.firmwareVersion, bootloader:'Z21', softDevice:'S112 7.3.0', privatePreview:true}];
const manual716 = { ...lcdTest716Package, id:'de4.4-t22-lcd-app-test', version:lcdTest716.firmwareVersion,
    channel:'prerelease', bootloader:'Z21', softDevice:'S112 7.3.0' };
const manual717 = { ...lcdApp717Package, id:'de4.5-lcd-app', version:lcdApp717.firmwareVersion,
    bootloader:'Z21', softDevice:'S112 7.3.0' };
const manualPresets = [manual716, manual717];
let bundled = null, latestState = { busy:false, loading:false, ready:false };
const hexId = value => '0x' + value.toString(16).toUpperCase().padStart(4, '0');
function recentBootReference() {
    const ref = new URLSearchParams(globalThis.location.hash?.slice(1) || '');
    const names = ['read', 'app', 'bl', 'sd'];
    const values = names.map(key => Number(ref.get(key)));
    const [when, app, bl, sd] = values;
    const now = Date.now();
    if (names.every(k => ref.getAll(k).length === 1 && /^\d{1,16}$/.test(ref.get(k) || '')) && values.every(Number.isSafeInteger) &&
        app <= 0xffffffff && bl <= 0xffffffff && sd <= 0xffff && when <= now && now - when < 600000) {
        const boards = ref.getAll('board');
        return {app, bl, sd, pfs: ref.getAll('pfs').length === 1 && ref.get('pfs') === '1', board: boards.length === 1 && ['LCD', 'OLED'].includes(boards[0]) ? boards[0] : null};
    }
    return null;
}
function targetDescription(target) {
    if (!target) return '';
    const lines = [choose(`Gewählte Anwendung · Zähler ${target.counter} · Hardwarefeld ${target.hardware} · erlaubte SoftDevice-FWIDs ${target.softDevices.map(hexId).join(', ')}.`,
        `Selected application · counter ${target.counter} · hardware field ${target.hardware} · accepted SoftDevice FWIDs ${target.softDevices.map(hexId).join(', ')}.`)];
    if (target.counter === connectedLcd733.applicationCounter && !latestState.previewVersion) lines.unshift(choose('LCD-Testversion App733', 'LCD test release App733') + ' · ' + connectedLcd733.firmwareVersion);
    if (target.counter === connectedLcd732.applicationCounter && !latestState.previewVersion) lines.unshift(choose('Stabile LCD-Ausgabe DE4.6 / App732', 'Stable LCD release DE4.6 / App732') + ' · ' + connectedLcd732.firmwareVersion);
    if (target.counter === connectedLcd730.applicationCounter && !latestState.previewVersion) lines.unshift(choose('Archiv · App730', 'Archive · App730') + ' · ' + connectedLcd730.firmwareVersion);
    if (target.counter === connectedLcd719.applicationCounter && !latestState.previewVersion) lines.unshift(choose('Frühere stabile LCD-Ausgabe und Umstellungsziel App719', 'Earlier stable LCD release and migration target App719') + ' · ' + connectedLcd719.firmwareVersion);
    if (target.counter === lcdApp717Package.counter && !latestState.previewVersion) lines.unshift(choose('Frühere stabile LCD-Ausgabe DE4.5 / App717', 'Earlier stable LCD release DE4.5 / App717') + ' · ' + lcdApp717.firmwareVersion);
    if (latestState.previewVersion) {
        const published = guardedTests.some(entry => !entry.privatePreview && entry.version === latestState.previewVersion) || AllmiiboFirmwareReleases.packages.some(entry => entry.board === 'LCD' &&
            entry.version === latestState.previewVersion && entry.channel === 'prerelease');
        const label = target.counter === 732 ? 'DE4.6 Final / App732'
            : target.counter === 730 ? choose('Archiv · App730', 'Archive · App730')
            : target.counter === 719 ? choose('Archiv · App719 für die SPIFFS-Umstellung', 'Archive · App719 for SPIFFS migration')
            : target.counter === 717 ? choose('Frühere stabile LCD-Ausgabe', 'Earlier stable LCD release')
            : published ? choose('LCD-Testversion', 'LCD test release') : choose('Privates LCD-Prüfpaket', 'Private LCD test package');
        lines.unshift(label + ' · ' + latestState.previewVersion);
    }
    if (target.counter === lcdTest690.applicationCounter) lines.push(choose('App690 ist eine lokale signierte Testausgabe. Die Geräteabnahme steht noch aus.', 'App690 is a locally supplied signed test build. Device acceptance is still pending.'));
    const ref = recentBootReference();
    if (guardedTests.some(entry => entry.counter === target.counter) && (!ref || ref.board !== 'LCD' || handoffBoard !== 'LCD')) lines.push(choose(`Verbinde dein LCD zuerst im Dateimanager und öffne App${target.counter} von dort mit aktuellen Bootdaten.`, `Connect your LCD in the file manager first, then open App${target.counter} there with current boot details.`));
    if (ref) {
        const {app, bl, sd} = ref;
        lines.push(choose(`Zuletzt im Dateimanager gelesen · App-Zähler ${app} · Bootloader-Zähler ${bl} · SoftDevice ${hexId(sd)}.`,
            `Last read in the file manager · application counter ${app} · bootloader counter ${bl} · SoftDevice ${hexId(sd)}.`));
        if ((guardedTests.some(entry => entry.counter === target.counter) || [679,680,707].includes(target.counter)) && (bl !== 21 || sd !== 0x0126 || app > target.counter)) {
            lines.push(choose(`Diese Webseite gibt App${target.counter} nur für LCD, Z21, S112 7.3.0 und einen gelesenen App-Zähler bis ${target.counter} frei.`, `This website allows App${target.counter} only for LCD, Z21, S112 7.3.0 and a reported application counter of ${target.counter} or lower.`));
        } else if (app > target.counter) lines.push(boardSelect.value === 'OLED'
            ? choose('Die ausgewählte OLED-Anwendung ist älter als der ausgelesene Stand. Wähle ein aktuelleres OLED-Paket.', 'The selected OLED application is older than the version read from the device. Choose a newer OLED package.')
            : choose('Die ausgewählte Anwendung ist älter als der ausgelesene Stand. Z15, Z17 und Z19 können sie bei gültiger Signatur installieren. Prüfe vor dem Übertragen, ob du zu dieser Version zurückkehren möchtest.', 'The selected application is older than the version read from the device. Z15, Z17 and Z19 can install it if the signature is valid. Check that you intend to return to this version before transferring.'));
        if (!target.softDevices.includes(sd)) lines.push(choose('Die ausgelesene FWID steht nicht in der Anforderungsliste.', 'The reported FWID is absent from the list of accepted IDs.'));
        lines.push(choose('Prüfe, dass du dasselbe Gerät auswählst.', 'Make sure you select the same device.'));
    } else lines.push(choose('Für den Vergleich im Dateimanager die Bootdaten lesen und von dort die DFU-Seite öffnen.', 'To compare versions, read the boot details in the file manager and open the DFU page from there.'));
    lines.push(choose('Die Displayvariante ist aus dem Hardwarefeld nicht bestimmbar.', 'Check the display variant on the device. The hardware field cannot identify it.'));
    return lines.join(' ');
}
function selectedProfileMismatch(entry) {
    const ref = recentBootReference();
    if (!entry || !ref) return false;
    if (entry.board === 'OLED') return ref.sd !== 0x0103;
    const name = ref.bl === 11 ? 'BL8' : 'Z' + ref.bl;
    return !entry.bootloader.split('/').includes(name) || ref.sd !== 0x0126;
}
function showSource(board, selectedVersion) {
    const oled = board === 'OLED';
    const sourceLink = document.getElementById('profile-source');
    sourceLink.hidden = !selectedVersion;
    const oledRelease = oled && [oledApp88, oledApp87].find(item => item.firmwareVersion === selectedVersion);
    if (oledRelease) {
        sourceLink.removeAttribute('aria-disabled');
        sourceLink.href = 'https://github.com/bluecyber81/pixl.js/releases/tag/' + oledRelease.releaseTag;
        setText(sourceLink, 'OLED App' + oledRelease.applicationCounter + ' · Testpaket und Anleitung',
            'OLED App' + oledRelease.applicationCounter + ' · test package and guide');
        return;
    }
    if (oled && selectedVersion !== '2.22.0-DE3.87-OLEDt6') {
        sourceLink.hidden = true;
        sourceLink.removeAttribute('href');
        return;
    }
    const lcdTest = !oled && [connectedLcd733, connectedLcd730, connectedLcd719, connectedLcd722, connectedLcd721, connectedLcd720].find(item => item.firmwareVersion === selectedVersion);
    if (lcdTest) {
        sourceLink.removeAttribute('aria-disabled');
        sourceLink.href = lcdTest.publicSourceUrl;
        setText(sourceLink, 'LCD App' + lcdTest.applicationCounter + ' · Firmwarequellen (ZIP)',
            'LCD App' + lcdTest.applicationCounter + ' firmware sources (ZIP)');
        return;
    }
    if (!oled && selectedVersion === connectedLcd718.firmwareVersion) {
        sourceLink.removeAttribute('href');
        sourceLink.hidden = true;
        return;
    }
    if (!oled && (!selectedVersion || selectedVersion === connectedLcd732.firmwareVersion)) {
        sourceLink.hidden = false;
        sourceLink.removeAttribute('aria-disabled');
        sourceLink.href = connectedLcd732.publicSourceUrl;
        setText(sourceLink, 'LCD App732 · Firmwarequellen (ZIP)', 'LCD App732 firmware sources (ZIP)');
        return;
    }
    if (!oled && selectedVersion === lcdApp717.firmwareVersion) {
        sourceLink.removeAttribute('aria-disabled');
        sourceLink.href = lcdApp717.publicSourceUrl;
        setText(sourceLink, 'Archiv · LCD App717-Firmwarequellen (ZIP)', 'Archive · LCD App717 firmware sources (ZIP)');
        return;
    }
    if (!oled && selectedVersion === lcdTest716.firmwareVersion) {
        sourceLink.removeAttribute('aria-disabled');
        sourceLink.href = lcdTest716.publicSourceUrl;
        setText(sourceLink, 'LCD App716 · Firmwarequellen (ZIP)', 'LCD App716 firmware source (ZIP)');
        return;
    }
    const privateReference = !oled && privateReferences.find(item => item.firmwareVersion === selectedVersion);
    if (privateReference) {
        const name = 'LCD ' + privateReference.firmwareVersion.replace('2.22.0-', '') + ' / App' + privateReference.applicationCounter;
        sourceLink.removeAttribute('href');
        sourceLink.setAttribute('aria-disabled', 'true');
        setText(sourceLink, 'Lokal ausgewählte Firmware · ' + name,
            'Locally selected firmware · ' + name);
        return;
    }
    sourceLink.removeAttribute('aria-disabled');
    const preview = !oled && [lcdTest708, lcdFinal707, lcdTest690, lcdFinal680, lcdRelease, lcdTest679, lcdTest677, lcdTest676, ...lcdPreviews].find(item => item.firmwareVersion === selectedVersion);
    const previous = !oled && selectedVersion === '2.22.0-DE3.102';
    if (!oled && selectedVersion && !previous && !preview) {
        sourceLink.hidden = true;
        sourceLink.removeAttribute('href');
        return;
    }
    const revision = oled ? 'de3.87-oled-t6' : preview === lcdTest690 ? lcdTest690.sourceCommit : ([lcdFinal707, lcdTest679, lcdFinal680, lcdRelease].includes(preview) || guardedTests.some(entry => entry.counter === preview?.applicationCounter)) ? preview.releaseTag : preview ? preview.sourceCommit : previous ? 'release/lcd-de3102-app675' : 'de4.4';
    const name = oled ? 'OLED DE3.87 Test 6' : preview ? 'LCD ' + preview.firmwareVersion.replace('2.22.0-', '') + ' / App' + preview.applicationCounter : previous ? 'LCD DE3.102 / App675' : 'LCD DE4.4 / App707';
    sourceLink.setAttribute('href', 'https://github.com/bluecyber81/pixl.js/tree/' + revision);
    setText(sourceLink, 'Quellcode ' + name, name + ' source code');
}
function controls() {
    readDeviceLink();
    document.getElementById('package-target').textContent = targetDescription(latestState.target);
    const loading = bundled?.loading === true;
    const boardConflict = boardHints.length > 1 || handoffBoard && handoffBoard !== boardSelect.value;
    const ref = recentBootReference();
    const target = latestState.target;
    const transferCandidate = [...guardedTests, lcdTest679Package, lcdFinal680Package, lcdFinal707Package].find(entry => target?.counter === entry.counter);
    const guardedTarget = guardedTests.some(entry => entry.counter === target?.counter);
    const unknownTestDevice = guardedTarget && (!ref || ref.board !== 'LCD' || handoffBoard !== 'LCD');
    const invalidGuardedTarget = guardedTarget && (boardSelect.value !== 'LCD' || target.hardware !== 52 ||
        !Array.isArray(target.softDevices) || target.softDevices.length !== 1 || target.softDevices[0] !== 0x0126);
    const missingApp718Package = target?.counter === 718 && !transferCandidate;
    const recoveryBlocks = entry => recoveryLocked && ([716,717,719,720,721,722,730,732,733].includes(entry?.counter) ||
        manualLcdReferences.some(ref => ref.applicationCounter === entry?.counter));
    const needsPfs = entry => [lcdApp730Package.counter,lcdApp732Package.counter,733].includes(entry?.counter) && !ref?.pfs;
    let reason = null;
    if (boardConflict) reason = ['Das gewählte Display weicht vom Gerätelink ab. Öffne den Updater aus dem Dateimanager für das richtige Gerät.', 'The selected display differs from the device link. Open the updater from the file manager for the correct device.'];
    else if (target?.counter === 731) reason = [
        'App731 ist hier gesperrt. AmiiboLink kann trotz abgewiesener Übertragung speichern. Verwende die korrigierte App732.',
        'App731 is blocked here. AmiiboLink can save after a rejected transfer. Use the corrected App732.'];
    else if (recoveryBlocks(target)) reason = ['Der Recovery-Schreibschutz ist aktiv. Starte das LCD im Normalbetrieb und lies die Gerätedaten erneut.', 'Recovery write protection is active. Start the LCD in normal mode and read its device details again.'];
    else if (target?.counter === 733 && (unknownTestDevice || needsPfs(target))) reason = [
        'Verbinde dein LCD mit dem Dateimanager 3.70.3-beta.1. Unter „Gerät aktualisieren“ prüft „LCD für App733 prüfen“ die Firmware und Packed LittleFS.',
        'Connect your LCD in File Manager 3.70.3-beta.1. Use “Check LCD for App733” under “Update device” to verify firmware and Packed LittleFS.'];
    else if (target?.counter === 732 && (unknownTestDevice || needsPfs(target))) reason = [
        'App732 benötigt eine aktuelle Geräteprüfung. Verbinde dein LCD im Dateimanager und wähle unter „Gerät aktualisieren“ den Prüfknopf für App732. Bei SPIFFS zuerst die Umstellung mit App719 abschließen.',
        'App732 requires a recent device check. Connect your LCD in the file manager and use the App732 device check under “Update device”. For SPIFFS, finish migration with App719 first.'];
    else if (unknownTestDevice) reason = ['Für die Übertragung fehlen aktuelle LCD-Bootdaten. Öffne am LCD „Bluetooth-Dateiübertragung“, verbinde es im Dateimanager und wähle unter „Gerät aktualisieren“ zuerst „Bootloader und Funksoftware prüfen“. Öffne den Updater anschließend von dort erneut.', 'A current LCD boot reading is required. Open Bluetooth file transfer on the LCD, connect it in the file manager, then select “Check bootloader and radio software” under “Update device”. Reopen the updater from there.'];
    else if (missingApp718Package || invalidGuardedTarget) reason = ['Das Paket passt nicht zum gewählten LCD-Profil. Wähle die passende signierte Anwendungs-ZIP.', 'The package does not match the selected LCD profile. Choose the matching signed application ZIP.'];
    else if (transferCandidate && selectedProfileMismatch(transferCandidate)) reason = [
        `App${target.counter} erfordert ${transferCandidate.bootloader} und ${transferCandidate.softDevice}. Das Gerät meldet Bootloader ${ref.bl} und Funksoftware ${hexId(ref.sd)}.`,
        `App${target.counter} requires ${transferCandidate.bootloader} and ${transferCandidate.softDevice}. The device reports bootloader ${ref.bl} and radio firmware ${hexId(ref.sd)}.`
    ];
    else if (target && ref && !target.softDevices?.includes(ref.sd)) reason = ['Die Funksoftware des Geräts ist mit diesem Paket nicht kompatibel.', 'This package is incompatible with the radio firmware on this device.'];
    else if (target && ref && ref.app > target.counter && (transferCandidate || boardSelect.value === 'OLED')) reason = [
        `Auf deinem Gerät läuft App${ref.app}. Die ausgewählte App${target.counter} ist älter. Wähle eine gleich neue oder neuere App.`,
        `Your device runs App${ref.app}. The selected App${target.counter} is older. Choose the same or a newer application.`
    ];
    else if (needsPfs(target)) reason = [
        'Für App730 fehlt die aktuelle Speicherprüfung. Verbinde das LCD in der Bluetooth-Dateiübertragung und wähle im Dateimanager „Gerät prüfen“. Bei SPIFFS zuerst die Umstellung mit App719 abschließen.',
        'App730 needs a current storage check. Connect the LCD in Bluetooth file transfer and select “Check device” in the file manager. For SPIFFS, finish migration with App719 first.'
    ];
    else if (!latestState.ready && !loading && !latestState.busy && !latestState.loading) reason = [
        'Wähle in Schritt 1 ein passendes Paket und tippe auf „Paket laden und prüfen“ oder wähle deine signierte ZIP.',
        'In step 1 select a compatible package and choose “Load and check package”, or choose your signed ZIP.'
    ];
    transferReason.hidden = !reason || !supported;
    setText(transferReason, ...(reason || ['']));
    boardSelect.disabled = latestState.busy || latestState.loading || loading;
    fileInput.disabled = boardConflict || latestState.busy || latestState.loading || loading;
    selectButton.disabled = Boolean(reason || !supported || !latestState.ready || loading);
    bundledSelect.disabled = latestState.busy || latestState.loading || loading ||
        !bundled?.catalog.packages.some(entry => entry.board === boardSelect.value);
    const selected = bundled?.catalog.packages.find(entry => entry.id === bundledSelect.value);
    const localPreset = !selected && boardSelect.value === 'LCD' ? manualPresets.find(entry => entry.id === bundledSelect.value) : null;
    const privateTarget = privateTestPackages.find(entry => entry.counter === target?.counter &&
        entry.sha256 === latestState.archiveSha256 && entry.bytes === latestState.archiveBytes);
    const loadedEntry = target && bundled?.catalog.packages.find(entry =>
        entry.counter === target.counter && entry.board === boardSelect.value &&
        entry.sha256 === latestState.archiveSha256 && entry.bytes === latestState.archiveBytes);
    const displayed = privateTarget || loadedEntry || localPreset || selected;
    const localHint = document.getElementById('private-zip-hint');
    const chosenPrivate = privateTarget?.counter === 731;
    localHint.hidden = !chosenPrivate;
    if (chosenPrivate) setText(localHint,
        'Original-ZIP für LCD App' + privateTarget.counter + ' erkannt. SHA-256, Größe, Zähler und S112-Kennung stimmen überein.',
        'Original ZIP for LCD App' + privateTarget.counter + ' recognized. SHA-256, size, counter and S112 identifier match.');
    const reading = document.getElementById('device-reading');
    if (ref) setText(reading, 'Im Dateimanager gelesen · App' + ref.app + ' · Bootloader ' + ref.bl + ' · ' + hexId(ref.sd),
        'Read in the file manager · App' + ref.app + ' · bootloader ' + ref.bl + ' · ' + hexId(ref.sd));
    else setText(reading, 'Keine aktuellen Bootdaten aus dem Dateimanager.', 'No recent boot data from the file manager.');
    const hint = document.getElementById('manual-preset-hint');
    hint.hidden = !localPreset;
    if (localPreset) setText(hint, 'Unter „Eigene Firmware-ZIP“ diese Datei auswählen: ' + localPreset.file,
        'Under “Your firmware ZIP”, choose this file: ' + localPreset.file);
    const candidateStatus = document.getElementById('lcd-candidate-status');
    const digest = document.getElementById('selected-digest');
    const previousDigest = digest.textContent;
    digest.textContent = displayed?.sha256 || '';
    if (previousDigest !== digest.textContent) setText(document.getElementById('copy-result'), '', '');
    document.getElementById('selected-sha').hidden = !displayed;
    candidateStatus.hidden = !displayed;
    if (displayed) {
        const [deLabel, enLabel] = packageLabel(displayed, lcdApp732Package.id, lcdApp719Package.id);
        const scope = displayed.board + ' · ' + displayed.bootloader + ' · ' + displayed.softDevice;
        const name = ' / App' + displayed.counter + ' · ' + displayed.version;
        setText(candidateStatus,
            deLabel + name + ' · ' + scope + ' · ' + displayed.bytes + ' Byte',
            enLabel + name + ' · ' + scope + ' · ' + displayed.bytes + ' bytes');
    }
    const showMigration = selected?.id === lcdApp719Package.id && !(ref && ref.app > selected.counter);
    document.getElementById('lcd-preview-download').hidden = !showMigration;
    const loaded = loadedEntry;
    const returnParams = new URLSearchParams({workspace:'update'});
    if (loaded || selected) returnParams.set('dfuPackage', (loaded || selected).id);
    document.getElementById('device-check-link').setAttribute('href', '../?' + returnParams);
    showSource(boardSelect.value, privateTarget?.version || loaded?.version || latestState.previewVersion || displayed?.version);
    const mismatch = selectedProfileMismatch(selected);
    const downgrade = selected && recentBootReference()?.app > selected.counter;
    const packageBlocked = entry => Boolean(boardConflict || bundledSelect.disabled || !entry ||
        entry.board !== boardSelect.value || selectedProfileMismatch(entry) || ref && ref.app > entry.counter);
    const app733 = bundled?.catalog.packages.find(entry => entry.id === lcdApp733Package.id);
    document.getElementById('app733-download').hidden = chosenPrivate || boardSelect.value !== 'LCD' || !app733 || Boolean(ref && ref.app > app733.counter);
    loadApp733.disabled = packageBlocked(app733);
    const app732 = bundled?.catalog.packages.find(entry => entry.id === lcdApp732Package.id);
    document.getElementById('app732-download').hidden = chosenPrivate || boardSelect.value !== 'LCD' || !app732 || Boolean(ref && ref.app > app732.counter);
    loadApp732.disabled = packageBlocked(app732);
    loadBundled.disabled = packageBlocked(selected);
    loadPreview.disabled = !showMigration || packageBlocked(bundled?.catalog.packages.find(entry => entry.id === lcdApp719Package.id));
    // Replace guidance from an older handoff after re-reading the device or changing the ZIP.
    const handoffPackage = target ? loaded : selected;
    if (handoffPackage && !loading && !latestState.loading && !latestState.busy) {
        setText(bundledInfo, ...checkedPackageHint(handoffPackage, lcdApp732Package.id, lcdApp719Package.id, ref, latestState.ready));
    }
    if (downgrade) setText(bundledInfo, 'Die gelesene Anwendung hat einen höheren Zähler. Wähle eine gleich neue oder neuere Version.', 'The installed application has a higher counter. Choose the same or a newer version.');
    if (mismatch) setText(bundledInfo, `Dieses Paket setzt ${selected.bootloader} und ${selected.softDevice} voraus. Die zuletzt gelesenen Bootdaten weichen davon ab.`, `This package requires ${selected.bootloader} and ${selected.softDevice}. The most recent boot readings differ from this profile.`);
    if (boardConflict) setText(bundledInfo, 'Die Displayauswahl widerspricht dem Gerätelink. Öffne die DFU-Seite vom passenden Gerät erneut.',
        'The selected display conflicts with the device link. Open DFU again from the matching device.');
    // A manually loaded ZIP must never hand off a different dropdown package.
    // Private packages have no published native-app URL and stay in this browser.
    const needsCurrentLcd = guardedTests.some(entry => entry.counter === handoffPackage?.counter) &&
        (!ref || ref.board !== 'LCD' || handoffBoard !== 'LCD' || needsPfs(handoffPackage));
    deviceCheckRow.hidden = !supported || !(unknownTestDevice || boardConflict || recoveryBlocks(target) || needsPfs(target) || needsCurrentLcd);
    const androidUrl = !recoveryBlocks(handoffPackage) && !needsCurrentLcd && !packageBlocked(handoffPackage) && nrfDfuLink(handoffPackage);
    if (needsCurrentLcd && !boardConflict && !mismatch && !downgrade)
        setText(bundledInfo, `Für App${handoffPackage.counter} im Dateimanager „Gerät aktualisieren“ öffnen und „Gerät prüfen“ wählen. Die ZIP kannst du hier offline prüfen.`,
            `For App${handoffPackage.counter}, open “Update device” in the file manager and select “Check device”. You can check the ZIP offline here.`);
    if (recoveryBlocks(handoffPackage)) setText(bundledInfo,
        'Recovery-Schreibschutz aktiv. Prüfe das LCD nach der Rückkehr in den Normalbetrieb unter „Gerät aktualisieren“ erneut.',
        'Recovery write protection is active. Return to normal mode, then check the LCD again under “Update device”.');
    if (androidUrl) androidLink.setAttribute('href', androidUrl);
    else androidLink.removeAttribute('href');
    androidHandoff.hidden = !androidUrl;
    cancelBundled.hidden = !loading; cancelBundled.disabled = latestState.busy;
}
const phaseNames = ['transfer', 'verify', 'finalize', 'reconnect'];
const phases = document.getElementById('phases');
const phaseDetail = document.getElementById('phase-detail');
const reconnectLink = document.getElementById('reconnect-link');
const awakePanel = document.getElementById('awake-panel');
const awakeChoice = document.getElementById('awake-choice');
const awakeStatus = document.getElementById('awake-status');
let transferActive = false;
function renderAwake(state) {
    const texts = {
        active: ['Der Browser hält das Display wach.', 'The browser is keeping the screen awake.'],
        requesting: ['Der Browser fordert das Wachhalten an …', 'Requesting a screen wake lock …'],
        unsupported: ['Bitte halte das Display selbst eingeschaltet.', 'Please keep the screen on.'],
        unavailable: ['Der Browser hat das Wachhalten abgelehnt. Bitte halte das Display selbst eingeschaltet.', 'The browser could not keep the screen awake. Please keep it on.'],
        released: ['Das Display kann sich wieder ausschalten. Bitte halte es während des Updates eingeschaltet.', 'The screen can turn off again. Please keep it on during the update.'],
        hidden: ['Öffne diesen Tab wieder, um das Display wach zu halten.', 'Return to this tab to keep the screen on.']
    };
    const text = transferActive && awakeChoice.checked && texts[state.status];
    setText(awakeStatus, ...(text || ['']));
}
const newAwakeController = () => createScreenAwake({ document, wakeLock: navigator.wakeLock, onChange: renderAwake });
let awake = newAwakeController();
function updateAwake() {
    awakePanel.hidden = !transferActive;
    awake?.setActive(transferActive && awakeChoice.checked);
}
awakeChoice.addEventListener('change', updateAwake);
window.addEventListener('pagehide', () => { awake?.dispose(); awake = null; });
window.addEventListener('pageshow', () => { if (!awake) { awake = newAwakeController(); updateAwake(); } });
let phaseText, rateFormat;
let currentPhaseIndex = -1, currentPhaseFailed = false;
const phaseItems = phaseNames.map(name => document.getElementById('phase-' + name));
function renderPhaseDetail() {
    phaseDetail.textContent = currentPhaseIndex < 0 ? '' : currentPhaseFailed ? phaseText.failed : phaseText.details[currentPhaseIndex];
}
language.subscribe(({ locale }) => {
    english = locale === 'en';
    document.documentElement.lang = english ? 'en' : 'de';
    for (const [element, [de, en]] of messages) element.textContent = english ? en : de;
    for (const link of document.querySelectorAll('#lcd-system-guide a'))
        link.href = choose('../guide/index.html', '../guide/en.html') + link.hash;
    document.getElementById('guide-link').setAttribute('href', english ? '../guide/en.html' : '../guide/index.html');
    document.getElementById('oled-guide').setAttribute('href', english ? '../guide/en.html#oled' : '../guide/index.html#oled');
    appleGuide.setAttribute('href', english ? '../guide/en.html#iphone' : '../guide/index.html#iphone');
    document.getElementById('package-target').textContent = targetDescription(latestState.target);
}, pageLocales);
language.subscribe(({ locale }) => {
    phaseText = dfuPhaseLanguages[locale];
    rateFormat = new Intl.NumberFormat(phaseText.lang, { maximumFractionDigits: 1 });
    phases.lang = phaseText.lang;
    phaseItems.forEach((item, index) => { item.textContent = phaseText.steps[index]; });
    reconnectLink.textContent = phaseText.open;
    renderPhaseDetail();
});
function showPhase(name, failed = false) {
    const index = phaseNames.indexOf(name);
    transferActive = !failed && ['transfer', 'verify', 'finalize'].includes(name);
    updateAwake();
    phases.hidden = index < 0;
    phaseItems.forEach((item, i) => {
        item.className = i < index ? 'done' : i === index && failed ? 'failed' : '';
        if (i === index) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
    });
    currentPhaseIndex = index;
    currentPhaseFailed = failed;
    renderPhaseDetail();
    reconnectLink.hidden = name !== 'reconnect' || failed;
}
let rateSample = null;
function transferEstimate(state, now) {
    if (state?.object !== 'firmware' || !(state.currentBytes >= 0 && state.currentBytes <= state.totalBytes)) {
        rateSample = null;
        return '';
    }
    if (!rateSample || rateSample.total !== state.totalBytes || state.currentBytes < rateSample.last) {
        rateSample = { total: state.totalBytes, first: state.currentBytes, last: state.currentBytes, start: now };
        return '';
    }
    rateSample.last = state.currentBytes;
    const elapsed = now - rateSample.start;
    const bytes = state.currentBytes - rateSample.first;
    if (elapsed < 1000 || bytes === 0 || state.currentBytes === state.totalBytes) return '';
    const bytesPerSecond = 1000 * bytes / elapsed;
    const remaining = Math.ceil((state.totalBytes - state.currentBytes) / bytesPerSecond);
    const rate = rateFormat.format(bytesPerSecond / 1024);
    return ` · ${rate} KiB/s · ≈ ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')} min`;
}
const updater = new AllmiiboDfuUpdater({
    Package: SecureDfuPackage,
    validatePackage: candidate => AllmiiboBundledPackages.validatePackage(candidate, boardSelect.value, bundled?.catalog || {packages:[]}, [connectedLcd733, connectedLcd732, connectedLcd730, connectedLcd719, connectedLcd718, ...privateReferences, lcdApp717, lcdTest716, lcdTest708, lcdFinal707, lcdTest690, lcdFinal680, lcdRelease, lcdTest679, ...lcdPreviews]),
    createDfu: () => new SecureDfu(CRC32.buf, undefined, 0, { extendCrc32: CRC32.buf, probeInitPacket: boardSelect.value === 'LCD',
        windowedFirmwareWrites: boardSelect.value === 'LCD' }),
    onStatus: (de, en) => setText(statusText, de, en),
    onPhase: showPhase,
    onState: state => { latestState = state; controls(); },
    onProgress: state => {
        const valid = state && Number.isFinite(state.totalBytes) && state.totalBytes > 0 && Number.isFinite(state.currentBytes);
        progressBar.hidden = !valid;
        const estimate = transferEstimate(valid ? state : null, globalThis.performance?.now() ?? Date.now());
        if (valid) setText(transferText,
            `${state.object === 'init' ? 'Paketprüfung' : 'Anwendung'}: ${state.currentBytes} / ${state.totalBytes} Bytes bestätigt${estimate}`,
            `${state.object === 'init' ? 'Init packet' : 'Application'}: ${state.currentBytes} / ${state.totalBytes} bytes acknowledged${estimate}`);
        else setText(transferText, '');
        if (valid) progressBar.value = Math.min(100, Math.max(0, 100 * state.currentBytes / state.totalBytes));
    }
});
function profileInfo() {
    const oled = boardSelect.value === 'OLED';
    const systemGuide = document.getElementById('lcd-system-guide');
    systemGuide.hidden = oled;
    document.getElementById('lcd-stable-intro').hidden = oled;
    document.getElementById('oled-guide').href = choose('../guide/index.html#oled', '../guide/en.html#oled');
    setText(document.getElementById('firmware-file-help'),
        oled ? 'Wähle die signierte Anwendungs-ZIP für dein OLED.' : 'Wähle hier eine Nur-App-ZIP. Das zweiphasige Z21-Komplettpaket installierst du mit nRF Device Firmware Update auf Android.',
        oled ? 'Choose the signed OLED application ZIP.' : 'Choose an application-only ZIP here. The two-stage Z21 system package is installed in nRF Device Firmware Update on Android.');
    document.getElementById('lcd-downloads').hidden = oled;
    document.getElementById('oled-downloads').hidden = !oled;
    document.getElementById('oled-guide-row').hidden = !oled;
    setText(document.getElementById('profile-title'),
        oled ? 'OLED-Firmware übertragen' : 'LCD-Firmware übertragen',
        oled ? 'Update OLED firmware' : 'Update LCD firmware');
    setText(lcdProfile, ...(oled ? [
        'OLED SH1106 · S112 7.2.0 · vorhandenes SPIFFS oder natives LittleFS. App88 ist eine Testversion.',
        'OLED SH1106 · S112 7.2.0 · existing SPIFFS or native LittleFS. App88 is a test release.'
    ] : lcdProfileText));
    setText(bundledInfo,
        oled ? 'Veröffentlichte OLED-App für SH1106 und S112 7.2.0 wählen.' : defaultBundledInfo,
        oled ? 'Choose the published OLED application for SH1106 and S112 7.2.0.' : defaultBundledInfoEnglish);
}
function populateCatalog(id) {
    profileInfo();
    bundledSelect.textContent = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    setText(placeholder, 'Mitgeliefertes Paket wählen', 'Select a bundled package');
    bundledSelect.appendChild(placeholder);
    bundledSelect.value = '';
    const entries = bundled?.catalog.packages.filter(entry => entry.board === boardSelect.value) || [];
    for (const entry of entries) {
        const option = document.createElement('option');
        option.value = entry.id;
        const size = (entry.bytes / 1024).toFixed(1) + ' KiB';
        const [deLabel, enLabel] = packageLabel(entry, lcdApp732Package.id, lcdApp719Package.id);
        const prefix = 'App' + entry.counter + ' · ';
        const suffix = ' · ' + entry.version + ' · ' + entry.bootloader + ' · ' + size;
        setText(option, prefix + deLabel + suffix, prefix + enLabel + suffix);
        bundledSelect.appendChild(option);
    }
    const installed = recentBootReference();
    const recommended = installed?.app > lcdApp732Package.counter
        ? entries.find(entry => entry.counter === installed.app)?.id : lcdApp732Package.id;
    const selectedId = id === undefined ? (boardSelect.value === 'OLED' ? 'de4.6-oled-t8-app' : recommended) : id;
    const selected = entries.find(entry => entry.id === selectedId);
    const manualPreset = manualPresets.find(entry => entry.id === id);
    if (!selected && manualPreset && boardSelect.value === 'LCD' && privateTestPackages.some(entry => entry.counter === manualPreset.counter)) {
        const preset = document.createElement('option');
        preset.value = id;
        setText(preset, manualPreset.version + (manualPreset.counter === 717 ? ' · lokale signierte ZIP' : ' · lokale Test-ZIP'), manualPreset.version + (manualPreset.counter === 717 ? ' · local signed ZIP' : ' · local test ZIP'));
        bundledSelect.appendChild(preset);
        bundledSelect.value = id;
        return;
    }
    if (selected) {
        bundledSelect.value = selected.id;
    } else if (id !== undefined) {
        setText(bundledInfo, 'Der Link gehört zu keinem eindeutigen Paket für dieses Display. Bitte ein Paket auswählen.',
            'This link does not identify a single package for this display. Please choose one.');
    } else if (!entries.length) {
        setText(bundledInfo, 'Kein mitgeliefertes Paket in diesem Dateimanager. Eine eigene passende Anwendungs-ZIP kann unten ausgewählt werden.',
            'There are no bundled packages in this file manager. Select your application ZIP below.');
    }
}
try {
    // App678 is already part of the stable catalogue. Append only the retained
    // historical test choices, without adding a second release entry.
    const runtimeCatalog = {...AllmiiboFirmwareReleases,
        packages:[...AllmiiboFirmwareReleases.packages, ...lcdPreviewPackages]};
    bundled = new AllmiiboBundledPackages.Loader({catalog:runtimeCatalog,updater,
        pageUrl:globalThis.location.href,onStatus:(de, en) => setText(statusText, de, en),onState:controls});
    const query = new URLSearchParams(globalThis.location.search);
    const requested = requestedPackageIds(query);
    document.getElementById('lcd-downloads').open = query.get('archive') === '1';
    if (requested.length === 1 && requested[0] === 'de4.2-b2-lcd-app-test') requested[0] = lcdFinal680Package.id;
    // Historical Test 1 links point to the same signed App662 archive.
    if (requested.length === 1 && requested[0] === 'de3.89-lcd-test1-app') requested[0] = 'de3.89-lcd-app';
    const selected = requested.length === 1 && bundled.catalog.packages.find(entry => entry.id === requested[0]);
    if (!handoffBoard && selected) boardSelect.value = selected.board;
    populateCatalog(requested.length ? requested.length === 1 ? requested[0] : '' : undefined);
} catch(error) {
    profileInfo();
    setText(bundledInfo, 'Mitgelieferte Pakete nicht verfügbar: '+error.message, 'Bundled packages unavailable: '+(error.english ?? error.message));
}
boardSelect.addEventListener('change', () => {
    if (latestState.busy) return;
    fileInput.value = '';
    bundled?.invalidate();
    populateCatalog();
    controls();
});
controls();
function requestedPackageIds(query) {
    // Pre-release URLs refer to the very same signed archive as the final release.
    return query.getAll('package').map(id => id === 'de4.6-t13-lcd-app-test' ? lcdApp730Package.id : id);
}
const requestedPackages = requestedPackageIds(new URLSearchParams(location.search));
const bootReading = recentBootReference();
if (requestedPackages.length === 1 && [lcdApp733Package.id, lcdApp732Package.id, lcdApp730Package.id, lcdApp722Package.id, lcdApp721Package.id, lcdApp720Package.id].includes(requestedPackages[0]) &&
    bundledSelect.value === requestedPackages[0] && handoffBoard === 'LCD' &&
    bootReading?.board === 'LCD' && !recoveryLocked && !loadBundled.disabled) {
    void loadSelectedPackage();
}
window.addEventListener('hashchange', controls);
window.addEventListener('focus', () => { refreshCapability(); controls(); });
bundledSelect.addEventListener('change', () => {
    if (latestState.busy) return;
    fileInput.value = '';
    profileInfo();
    bundled?.invalidate();
    controls();
});
function loadSelectedPackage() {
    controls();
    if (!loadBundled.disabled) { fileInput.value=''; return bundled?.load(bundledSelect.value); }
}
document.getElementById('copy-digest').addEventListener('click', async () => {
    const digest = document.getElementById('selected-digest').textContent;
    if (!/^[a-f0-9]{64}$/.test(digest)) return;
    const result = document.getElementById('copy-result');
    try {
        await navigator.clipboard.writeText(digest);
        setText(result, 'Prüfsumme kopiert.', 'Checksum copied.');
    } catch {
        setText(result, 'Prüfsumme bitte markieren und kopieren.', 'Select and copy the checksum.');
    }
});
loadBundled.addEventListener('click', loadSelectedPackage);
loadApp733.addEventListener('click', () => {
    controls();
    if (loadApp733.disabled) return;
    bundledSelect.value = lcdApp733Package.id;
    profileInfo();
    return loadSelectedPackage();
});
loadApp732.addEventListener('click', () => {
    controls();
    if (loadApp732.disabled) return;
    bundledSelect.value = lcdApp732Package.id;
    profileInfo();
    return loadSelectedPackage();
});
loadPreview.addEventListener('click', () => {
    controls();
    if (loadPreview.disabled) return;
    bundledSelect.value = lcdApp719Package.id;
    profileInfo();
    return loadSelectedPackage();
});
cancelBundled.addEventListener('click', () => bundled?.cancel());
fileInput.addEventListener('change', () => {
    if (latestState.busy) return;
    if (bundled?.catalog.packages.length) {
        bundledSelect.value = '';
        profileInfo();
    }
    return bundled ? bundled.manual(fileInput.files?.[0]) : updater.setPackage(fileInput.files?.[0]);
});
selectButton.addEventListener('click', () => { controls(); if (!selectButton.disabled && !bundled?.loading) return updater.selectDevice(); });
window.addEventListener('beforeunload', event => { if (updater.busy) { event.preventDefault(); event.returnValue = ''; } });
