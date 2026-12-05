import { normalizeBootDiagnostics } from './boot-diagnostics.js';
import { compareLcdVersions } from './lcd-version.js';
import releases from '../data/firmware-releases.json' with { type: 'json' };

import { UPDATE_TARGET } from './update-target.js';
import { LCD_Z21_COUNTERS } from './hardware-profile.js';
export { UPDATE_TARGET } from './update-target.js';

const versionPattern = /^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]{1,48})?$/;
const aggregate = checks => checks.some(c => c.status === 'different') ? 'different'
  : checks.some(c => c.status === 'unknown') ? 'unknown'
  : checks.some(c => c.status === 'preview') ? 'preview' : 'match';
const compare = (key, actual, expected) => ({ key, actual: actual ?? null, expected,
  status: actual == null ? 'unknown' : actual === expected ? 'match' : 'different' });
const flag = (key, valid) => ({ key, actual: valid === true ? true : null, expected: true,
  status: valid === true ? 'match' : 'unknown' });

/** Uses only the current session and the existing validated read-only schema.
 * Never requests a connection, reads memory, downloads an update, or flashes.
 * Callers must clear boot data on device/session changes, as App.vue already does.
 */
export function evaluateUpdateCheck({ session = {}, boot = null } = {}) {
  const active = session?.connected === true;
  const diagnostic = active ? normalizeBootDiagnostics(boot) : null;
  const firmware = active && typeof session?.firmwareVersion === 'string' &&
    versionPattern.test(session.firmwareVersion) ? session.firmwareVersion : null;
  const target = UPDATE_TARGET;
  const bootReason = !active ? 'disconnected' : diagnostic ? null : boot != null ? 'invalid'
    : session?.bootState === 'failed' ? 'failed' : session?.bootState === 'unavailable' ? 'unavailable' : 'notRead';
  const rows = [];
  function row(id, checks, reasons = [], matchedStatus = 'match') {
    const status = aggregate(checks);
    rows.push({ id, status: status === 'match' ? matchedStatus : status, checks,
      reasons: [...new Set([...reasons, ...(bootReason ? [bootReason] : [])])] });
  }
  row('hardware', [
    compare('chip', diagnostic?.chipPart, target.hardware.chip),
    compare('variant', diagnostic?.chipVariantRaw, target.hardware.variant),
    compare('flash', diagnostic?.flashBytes, target.hardware.flash),
    compare('ram', diagnostic?.ramBytes, target.hardware.ram),
    compare('page', diagnostic?.pageBytes, target.hardware.page),
    flag('geometry', diagnostic?.geometryValid)
  ]);
  const relation = compareLcdVersions(firmware, target.application.version);
  const packageEntry = releases.packages.find(entry => entry.version === firmware);
  const preview = firmware !== target.application.version && (!packageEntry || packageEntry.channel === 'prerelease') && Object.hasOwn(LCD_Z21_COUNTERS, firmware)
    ? {version:firmware, counter:LCD_Z21_COUNTERS[firmware], bootloader:'Z21'}
    : relation > 0 && packageEntry?.channel === 'prerelease' && packageEntry.board === 'LCD' && packageEntry;
  const application = preview || target.application;
  const applicationChecks = [compare('version', firmware, application.version),
    compare('applicationCounter', diagnostic?.settingsCrcValid ? diagnostic.applicationCounter : null, application.counter)];
  row('application', applicationChecks, ['applicationScope',
    ...(relation < 0 && !preview && Object.hasOwn(target.localApplications, firmware) && diagnostic?.settingsCrcValid &&
      diagnostic.applicationCounter === target.localApplications[firmware] ? ['knownLocalApplication'] : []),
    ...(relation !== null && firmware.endsWith('-PREP') ? ['preparationApplication'] : []),
    ...(relation < 0 ? ['olderApplication'] : relation > 0 ? ['newerApplication'] : [])], preview ? 'preview' : 'match');
  const bootHash = diagnostic?.bootHashValid ? diagnostic.bootRegionSha256 : null;
  const bootCounter = diagnostic?.settingsCrcValid ? diagnostic.bootloaderCounter : null;
  // Match each firmware region to its own counter. Keep known BL8 rollback
  // images distinct even when their settings retain a higher counter.
  const profiles = [target.bootloader, target.bootloaderZ13, target.bootloaderZ15, target.bootloaderZ16, target.bootloaderZ17, target.bootloaderZ18, target.bootloaderZ19, target.bootloaderZ20, target.bootloaderZ21];
  const exact = profiles.find(profile => profile.sha256 === bootHash && profile.counter === bootCounter);
  const identity = exact ?? profiles.find(profile => profile.sha256 === bootHash)
    ?? profiles.find(profile => profile.counter === bootCounter)
    ?? target.bootloader;
  const bootProfile = preview || packageEntry || (firmware === target.application.version ? target.application : null);
  const packageBoots = bootProfile ? profiles.filter(profile => bootProfile.bootloader.split('/').includes(profile.name)) : [];
  row('bootloader', [
    compare('bootHash', bootHash, identity.sha256),
    compare('bootCounter', bootCounter, identity.counter),
    compare('bootAddress', diagnostic?.bootAddressValid ? diagnostic.bootAddress : null, target.bootloader.address),
    compare('bootBytes', diagnostic?.bootHashValid ? diagnostic.bootRegionBytes : null, target.bootloader.bytes),
    compare('paramsAddress', diagnostic?.paramsLayoutKnown ? diagnostic.effectiveParamsAddress : null, target.bootloader.paramsAddress),
    compare('settingsAddress', diagnostic?.geometryValid ? diagnostic.settingsAddress : null, target.bootloader.settingsAddress),
    compare('settingsVersion', diagnostic?.settingsLayoutSupported ? diagnostic.settingsVersion : null, target.bootloader.settingsVersion),
    ...(bootProfile ? [{ key: preview ? 'previewBootCounter' : 'targetBootCounter', actual: bootCounter, expected: packageBoots.map(profile => profile.counter).join(' / '),
      status: bootCounter === null ? 'unknown' : packageBoots.some(profile => profile.counter === bootCounter) ? 'match' : 'different' }] : []),
    flag('bootVectors', diagnostic?.bootVectorsValid),
    flag('settingsCrc', diagnostic?.settingsCrcValid),
    compare('addressConflict', diagnostic ? diagnostic.addressConflict : null, false)
  ], exact === target.bootloaderZ16 ? ['z16Recovery', 'bootScope'] : exact === target.bootloaderZ18 ? ['z18Recovery', 'bootScope'] : exact === target.bootloaderZ19 ? ['localZ19', 'bootScope'] : exact === target.bootloaderZ20 ? ['localZ20', 'bootScope'] : exact === target.bootloaderZ21 ? ['localZ21', 'bootScope'] : ['bootScope']);
  row('softDevice', [
    compare('sdVariant', diagnostic?.softDeviceValid ? diagnostic.softDeviceVariant : null, target.softDevice.variant),
    compare('sdVersion', diagnostic?.softDeviceValid ? diagnostic.softDeviceVersion : null, target.softDevice.version),
    compare('sdFwid', diagnostic?.softDeviceValid ? diagnostic.softDeviceFwid : null, target.softDevice.fwid)
  ], ['softDeviceScope']);
  return { targetId: target.id, status: aggregate(rows), active, rows,
    preview: preview ? { version: preview.version, counter: preview.counter, bootloader: preview.bootloader } : null };
}

export function updateCheckText(locale = 'de_DE', preview = null) {
  const german = String(locale).startsWith('de'), strings = german ? COPY.de : COPY.en;
  const previousRelease = preview && releases.packages.some(entry => entry.board === 'LCD' &&
    entry.version === preview.version && entry.counter === preview.counter && entry.channel !== 'prerelease');
  const copy = previousRelease ? { ...strings, preview: strings.previousRelease, previewProfile: strings.previousRelease,
    overall: { ...strings.overall, preview: strings.previousReleaseMatch },
    fields: { ...strings.fields, previewBootCounter: strings.fields.targetBootCounter } } : strings;
  const version = UPDATE_TARGET.application.version, short = 'DE4.6';
  const application = preview || UPDATE_TARGET.application;
  return { ...copy, target: `${german ? 'Aktuelle LCD-Ausgabe' : 'Current LCD release'} · ${short} / App${UPDATE_TARGET.application.counter} · Z21 · S112 7.3.0`,
    targets: { ...copy.targets, application: `${preview ? copy.previewProfile + ' · ' : ''}${application.version} · ${german ? 'Zähler' : 'counter'} ${application.counter}`,
      bootloader: preview ? `${copy.previewProfile} · ${preview.bootloader}` : `${german ? 'Bereichs-Hash und Zähler' : 'Region hash and counter'} · BL8 (${UPDATE_TARGET.bootloader.counter}) / Z13 (${UPDATE_TARGET.bootloaderZ13.counter}) / Z15 (${UPDATE_TARGET.bootloaderZ15.counter}) / Z16 (${german ? 'Rückkehr' : 'rollback'}) / Z17 (${UPDATE_TARGET.bootloaderZ17.counter}) / Z18 (${german ? 'Rückkehr zu Z15-Code' : 'rollback to Z15 code'}) / Z19 (${UPDATE_TARGET.bootloaderZ19.counter}) / Z20 (${UPDATE_TARGET.bootloaderZ20.counter}) / Z21 (${UPDATE_TARGET.bootloaderZ21.counter})` },
    reasons: { ...copy.reasons, olderApplication: german ? `Die installierte Firmware ist älter als ${short}.` : `The installed firmware is older than ${short}.` } };
}

// Only allowlisted values from evaluateUpdateCheck reach the overview. No device
// identifiers, arbitrary notes, filenames, keys, or exception strings are shown.
export function formatUpdateValue(key, value, locale = 'de_DE') {
  const text = updateCheckText(locale);
  if (value == null) return text.unknownValue;
  if (typeof value === 'boolean') return value ? text.yes : text.no;
  if (['flash', 'ram', 'page', 'bootBytes'].includes(key)) return `${value / 1024} KiB`;
  if (['chip', 'variant', 'bootAddress', 'paramsAddress', 'settingsAddress', 'sdFwid'].includes(key)) {
    return `0x${value.toString(16).toUpperCase()}`;
  }
  if (key === 'sdVersion') return `${Math.floor(value / 1000000)}.${Math.floor(value / 1000) % 1000}.${value % 1000}`;
  if (key === 'sdVariant') return `S${value}`;
  return String(value);
}

const COPY = {
  de: {
    previousRelease: 'Frühere stabile Ausgabe', previousReleaseMatch: 'Die ausgelesenen Werte passen zu dieser früheren stabilen LCD-Version.',
    title: 'Geräteübersicht und Versionsabgleich', target: '',
    subtitle: 'Vergleicht die gelesenen Angaben mit diesem Paket. Abweichung bedeutet nicht automatisch Fehler oder Inkompatibilität. Keine automatische Aktualisierung.',
    match: 'Stimmt überein', preview: 'Bekannte Vorschau', previewProfile: 'Vorschauprofil', different: 'Abweichung', unknown: 'Noch nicht bestätigt', unknownValue: 'Nicht bestätigt',
    actual: 'Gelesen', expected: 'Erwartet', details: 'Prüfdetails anzeigen', yes: 'Ja', no: 'Nein',
    overall: { match: 'Alle gelesenen Angaben passen zum lokalen Ziel.', preview: 'Anwendungszähler, Bootloader, Bluetooth-Stack und Chipdaten passen zum Vorschauprofil.', different: 'Mindestens eine gelesene Angabe weicht vom Vergleichsprofil ab.', unknown: 'Für den vollständigen Abgleich fehlen noch bestätigte Angaben.' },
    names: { hardware: 'Hardware', application: 'Anwendung', bootloader: 'Bootloader', softDevice: 'Bluetooth-Stack' },
    targets: { hardware: 'nRF52832 AAE0 · 512 KiB Flash · 64 KiB RAM', application: '', bootloader: '', softDevice: 'S112 7.3.0 · FWID 0x126' },
    fields: { chip: 'Chip', variant: 'Chipvariante (AAE0)', flash: 'Chip-Flash', ram: 'Chip-RAM', page: 'Flash-Seite', geometry: 'Speichergeometrie gültig', version: 'Laufende Version', applicationCounter: 'Anwendungszähler', bootHash: 'SHA-256 des Bootloader-Bereichs', bootCounter: 'Bootloader-Zähler', targetBootCounter: 'Unterstützte Bootloader-Zähler der LCD-App', previewBootCounter: 'Erlaubte Bootloader-Zähler der Vorschau', bootAddress: 'Bootloader-Start', bootBytes: 'Bereichsgröße', paramsAddress: 'MBR-Parameter', settingsAddress: 'Settings-Adresse', settingsVersion: 'Settings-Layout', bootVectors: 'Boot-Vektoren gültig', settingsCrc: 'Settings-CRC gültig', addressConflict: 'Adresskonflikt', sdVariant: 'SoftDevice', sdVersion: 'Version', sdFwid: 'Firmware-ID' },
    reasons: {
      disconnected: 'Nicht verbunden; frühere Werte werden hier nicht als aktuell bestätigt.',
      notRead: 'Bootloader- und SoftDevice-Angaben noch nicht gelesen. Die Leseabfrage unten ausführen.',
      unavailable: 'Diese Verbindung liefert keine passende Bootloader-Diagnose.', failed: 'Die letzte Leseabfrage ist fehlgeschlagen.',
      invalid: 'Die Diagnose ist unvollständig oder ungültig; daraus folgt keine bestätigte Geräteabweichung.',
      applicationScope: 'Versionsmeldung und gespeicherter Zähler; kein Hashnachweis der laufenden Anwendung.',
      olderApplication: '',
      preparationApplication: 'Vorbereitungsfirmware: kein Nachweis einer abgeschlossenen LittleFS-Umstellung. Speicherbackend, vollständige Sicherung und Kapazität sind getrennt zu prüfen.',
      knownLocalApplication: 'Die gelesene Version und der Zähler gehören zu einer früheren LCD-Ausgabe.',
      localZ20: 'Bereichs-Hash und Zähler stimmen mit dem LCD-Testbootloader Z20 überein.',
      localZ21: 'Bereichs-Hash und Zähler stimmen mit dem LCD-Bootloader Z21 überein.',
      localZ19: 'Bereichs-Hash und Zähler stimmen mit dem bekannten LCD-Bootloader Z19 überein.',
      newerApplication: 'Diese Anwendung ist neuer als die stabile LCD-Ausgabe. Das allein belegt weder einen Fehler noch Inkompatibilität. Kein Downgrade wird vorgeschlagen.',
      z16Recovery: 'Z16-Rückkehrpaket erkannt. Der Bootbereich enthält den Z13-Programmcode mit Zähler 16.',
      z18Recovery: 'Z18-Rückkehrpaket erkannt. Der Bootbereich enthält unveränderten Z15-Programmcode mit Zähler 18. Dies ist keine neue Bootloader-Implementierung.',
      bootScope: 'Der Zähler allein reicht nicht. Der Bereichs-Hash enthält auch Füllbytes; er prüft keine Signatur.',
      softDeviceScope: 'Ausgelesene SoftDevice-Metadaten; keine Funk- oder Funktionstestbestätigung.'
    },
    limits: 'Momentaufnahme dieser Verbindung. Displayverdrahtung, Signaturprüfung und Wiederherstellbarkeit sind damit nicht bestätigt. Dies ist keine Flash-Freigabe und keine Online-Prüfung auf die neueste Version.'
  },
  en: {
    previousRelease: 'Previous stable release', previousReleaseMatch: 'The observed values match this previous stable LCD release.',
    title: 'Device overview and version check', target: '',
    subtitle: 'Compares the read values with this package. A difference does not automatically mean a fault or incompatibility. No automatic update.',
    match: 'Matches', preview: 'Known preview', previewProfile: 'Preview profile', different: 'Difference', unknown: 'Not yet confirmed', unknownValue: 'Not confirmed',
    actual: 'Read', expected: 'Expected', details: 'Show check details', yes: 'Yes', no: 'No',
    overall: { match: 'All read values match the local target.', preview: 'The application counter, bootloader, Bluetooth stack and chip details match the preview profile.', different: 'At least one read value differs from the comparison profile.', unknown: 'A complete comparison still needs confirmed values.' },
    names: { hardware: 'Hardware', application: 'Application', bootloader: 'Bootloader', softDevice: 'Bluetooth stack' },
    targets: { hardware: 'nRF52832 AAE0 · 512 KiB flash · 64 KiB RAM', application: '', bootloader: '', softDevice: 'S112 7.3.0 · FWID 0x126' },
    fields: { chip: 'Chip', variant: 'Chip variant (AAE0)', flash: 'Chip flash', ram: 'Chip RAM', page: 'Flash page', geometry: 'Valid memory geometry', version: 'Running version', applicationCounter: 'Application counter', bootHash: 'Bootloader region SHA-256', bootCounter: 'Bootloader counter', targetBootCounter: 'Supported bootloader counters for the LCD app', previewBootCounter: 'Supported bootloader counters for the preview', bootAddress: 'Bootloader start', bootBytes: 'Region size', paramsAddress: 'MBR parameters', settingsAddress: 'Settings address', settingsVersion: 'Settings layout', bootVectors: 'Valid boot vectors', settingsCrc: 'Valid settings CRC', addressConflict: 'Address conflict', sdVariant: 'SoftDevice', sdVersion: 'Version', sdFwid: 'Firmware ID' },
    reasons: {
      disconnected: 'Disconnected; previous values are not confirmed as current here.',
      notRead: 'Bootloader and SoftDevice values have not been read. Use the read action below.',
      unavailable: 'This connection does not provide a matching bootloader diagnostic.', failed: 'The last read request failed.',
      invalid: 'The diagnostic is incomplete or invalid; this does not establish a device mismatch.',
      applicationScope: 'Reported version and stored counter; not a hash verification of the running application.',
      olderApplication: '',
      preparationApplication: 'Preparation firmware: not evidence of a completed LittleFS migration. Check the storage backend, complete backup and physical capacity separately.',
      knownLocalApplication: 'The reported version and counter belong to an earlier LCD release.',
      localZ20: 'The region hash and counter match the Z20 LCD test bootloader.',
      localZ21: 'The region hash and counter match the Z21 LCD bootloader.',
      localZ19: 'The region hash and counter match the known Z19 LCD bootloader.',
      newerApplication: 'This application is newer than the stable LCD release. That alone does not establish a fault or incompatibility. No downgrade is suggested.',
      z16Recovery: 'Z16 rollback package recognized. The boot region contains the Z13 code with counter 16.',
      z18Recovery: 'Z18 rollback package recognized. The boot region contains unchanged Z15 code with counter 18. This is not a new bootloader implementation.',
      bootScope: 'The counter alone is insufficient. The region hash includes padding; it does not verify a signature.',
      softDeviceScope: 'Read SoftDevice metadata; not confirmation of radio or functional tests.'
    },
    limits: 'Snapshot of this connection. Display wiring, signature verification and recoverability are not confirmed. This is not flash authorization or an online check for the latest version.'
  }
};
