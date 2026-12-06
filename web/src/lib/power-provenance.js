import { connectedLcd720 } from '../../public/dfu/connected-lcd720.mjs';
import { connectedLcd721 } from '../../public/dfu/connected-lcd721.mjs';
import { connectedLcd722 } from '../../public/dfu/connected-lcd722.mjs';
import { connectedLcd719 as lcdTest719 } from '../../public/dfu/connected-lcd719.mjs';
import { connectedLcd718 as lcdTest718 } from '../../public/dfu/connected-lcd718.mjs';
import { lcdTest709 } from '../../public/dfu/lcd-app709-reference.mjs';
import { lcdTest710 } from '../../public/dfu/lcd-app710-reference.mjs';
import { lcdTest711 } from '../../public/dfu/lcd-app711-reference.mjs';
import { lcdTest713 } from '../../public/dfu/lcd-app713-reference.mjs';
import { lcdApp717 } from '../../public/dfu/lcd-app717-reference.mjs';
import { lcdTest716 } from '../../public/dfu/lcd-app716-reference.mjs';
import { lcdTest715 } from '../../public/dfu/lcd-app715-reference.mjs';
import { lcdTest714 } from '../../public/dfu/lcd-app714-reference.mjs';
import { lcdTest712 } from '../../public/dfu/lcd-app712-reference.mjs';
import { lcdTest708 } from '../../public/dfu/lcd-app708-reference.mjs';
import { normalizePowerDiagnostics } from './power-diagnostics.js';
import { normalizeStorageRecoveryDiagnostics } from './storage-recovery.js';

// Interpretation of explicitly reviewed production sources, not a new firmware field,
// register read, installed-BIN hash or assertion about other LCD builds.
const APP705 = Object.freeze({firmwareVersion:'2.22.0-DE4.4-t11', applicationCounter:705, board:'LCD',
  sourceId:'d0607ca38e1f45b3305b29b2f1b0530ceebb63688672f396ef27096d9ff285f1'});
const APP706 = Object.freeze({firmwareVersion:'2.22.0-DE4.4-t12', applicationCounter:706, board:'LCD',
  sourceId:'27c1e5f108244b485a3c50c46823957ff94ab1d65a0c7aa54b7a132cc28cd2c6'});
const APP707 = Object.freeze({firmwareVersion:'2.22.0-DE4.4-t13', applicationCounter:707, board:'LCD',
  sourceId:'a2fbaa28109ab49980e8ba1d44163ea397a50204c5ea3cd58472b56df8557799'});
const APP708 = Object.freeze({firmwareVersion:lcdTest708.firmwareVersion, applicationCounter:lcdTest708.applicationCounter,
  board:lcdTest708.board, sourceId:lcdTest708.sourceId});
const powerReferences = Object.freeze([APP705, APP706, APP707, APP708, lcdTest709, lcdTest710, lcdTest711, lcdTest712, lcdTest713, lcdTest714, lcdTest715, lcdTest716, lcdApp717, lcdTest718, lcdTest719, connectedLcd720, connectedLcd721, connectedLcd722]);
const scope = 'source-derived-runtime-power-context';
const sources = ['unknown','vdd','lipo-ain0'];
const origins = ['unknown','effective-ram','recovery-ram-defaults','recovery-context-conflict'];

export function derivePowerProvenance(power, {firmwareVersion, boot, build, recovery} = {}) {
  const p = normalizePowerDiagnostics(power), r = normalizeStorageRecoveryDiagnostics(recovery);
  const reference = powerReferences.find(ref => firmwareVersion === ref.firmwareVersion && boot?.applicationCounter === ref.applicationCounter &&
    [1,2].includes(build?.schemaVersion) && build.board === ref.board && build.sourceId === ref.sourceId);
  const bound = Boolean(reference);
  const sampled = p?.sampleCollected === true;
  let settingsOrigin = 'unknown';
  if (bound && sampled && r) {
    settingsOrigin = !r.active ? 'effective-ram' : !p.lipoMode && p.configuredSleepSeconds === 180
      ? 'recovery-ram-defaults' : 'recovery-context-conflict';
  }
  return Object.freeze({schemaVersion:1, scope, sourceBinding:bound ? Object.freeze({...reference}) : null,
    voltageSource:bound && sampled ? p.lipoMode ? 'lipo-ain0' : 'vdd' : 'unknown', settingsOrigin,
    recoveryActive:r?.active ?? null, lipoMode:sampled ? p.lipoMode : null,
    configuredSleepSeconds:sampled ? p.configuredSleepSeconds : null,
    chargingSignal:bound && sampled ? p.lipoMode ? 'chrg-input' : 'not-sampled' : 'unknown'});
}

export function normalizePowerProvenance(value, power) {
  if (!value || value.schemaVersion !== 1 || value.scope !== scope || !sources.includes(value.voltageSource) ||
      !origins.includes(value.settingsOrigin) || ![null,true,false].includes(value.recoveryActive) ||
      ![null,true,false].includes(value.lipoMode) ||
      !(value.configuredSleepSeconds === null || Number.isInteger(value.configuredSleepSeconds) && value.configuredSleepSeconds >= 0 && value.configuredSleepSeconds <= 65535) ||
      !['unknown','chrg-input','not-sampled'].includes(value.chargingSignal)) return null;
  const binding = value.sourceBinding;
  const reference = binding && powerReferences.find(ref => Object.entries(ref).every(([key, expected]) => binding[key] === expected));
  const bound = Boolean(reference);
  if (binding !== null && !bound || !bound && (value.voltageSource !== 'unknown' || value.settingsOrigin !== 'unknown' || value.chargingSignal !== 'unknown')) return null;
  const sampled = value.lipoMode !== null;
  if (sampled !== (value.configuredSleepSeconds !== null) ||
      value.voltageSource !== (bound && sampled ? value.lipoMode ? 'lipo-ain0' : 'vdd' : 'unknown') ||
      value.chargingSignal !== (bound && sampled ? value.lipoMode ? 'chrg-input' : 'not-sampled' : 'unknown')) return null;
  const expectedOrigin = bound && sampled && value.recoveryActive !== null
    ? !value.recoveryActive ? 'effective-ram' : !value.lipoMode && value.configuredSleepSeconds === 180
      ? 'recovery-ram-defaults' : 'recovery-context-conflict' : 'unknown';
  if (value.settingsOrigin !== expectedOrigin) return null;
  if (power !== undefined) {
    const p = normalizePowerDiagnostics(power);
    if (!p || value.lipoMode !== (p.sampleCollected ? p.lipoMode : null) ||
        value.configuredSleepSeconds !== (p.sampleCollected ? p.configuredSleepSeconds : null)) return null;
  }
  return Object.freeze({schemaVersion:1,scope,sourceBinding:bound ? Object.freeze({...reference}) : null,
    voltageSource:value.voltageSource,settingsOrigin:value.settingsOrigin,recoveryActive:value.recoveryActive,
    lipoMode:value.lipoMode,configuredSleepSeconds:value.configuredSleepSeconds,chargingSignal:value.chargingSignal});
}

export function powerProvenancePresentation(value, locale = 'en_US') {
  const p = normalizePowerProvenance(value), de = String(locale).startsWith('de');
  const pick = (german, english) => de ? german : english;
  const voltageSource = p?.voltageSource || 'unknown';
  const voltageLabel = voltageSource === 'vdd' ? pick('Versorgungsspannung VDD (gefiltert)','VDD supply voltage (filtered)')
    : voltageSource === 'lipo-ain0' ? pick('LiPo-Messwert über AIN0 (gefiltert)','LiPo reading through AIN0 (filtered)')
    : pick('Gemeldete Spannung (Messquelle unbekannt)','Reported voltage (source unknown)');
  const rawVoltageLabel = voltageSource === 'vdd' ? pick('Ungefilterter VDD-Messwert','Unfiltered VDD reading')
    : voltageSource === 'lipo-ain0' ? pick('Ungefilterter LiPo-Messwert über AIN0','Unfiltered LiPo reading through AIN0')
    : pick('Ungefilterter Spannungswert','Unfiltered voltage reading');
  const settingsLabel = p?.settingsOrigin === 'recovery-ram-defaults'
    ? pick('Temporäre Recovery-Standardeinstellungen im RAM','Temporary recovery defaults in RAM')
    : p?.settingsOrigin === 'effective-ram' ? pick('Wirksame RAM-Einstellung; gespeicherte Datei nicht bestätigt','Effective RAM setting; saved file not confirmed')
    : p?.settingsOrigin === 'recovery-context-conflict' ? pick('Recovery-Kontext passt nicht zu den bekannten Standardwerten','Recovery context differs from the known defaults')
    : pick('Herkunft der Einstellungen unbekannt','Settings origin unknown');
  const note = p?.settingsOrigin === 'recovery-ram-defaults'
    ? pick('Im Lesemodus werden gespeicherte Einstellungen nicht geladen. Angezeigt werden die vorübergehend wirksamen RAM-Werte; das belegt keinen Reset der gespeicherten Einstellungen. VDD ist keine Zellspannungsmessung.',
      'Read-only mode does not load saved settings. These are temporary effective RAM values, not evidence that saved settings were reset. VDD is not a cell-voltage reading.')
    : p?.settingsOrigin === 'recovery-context-conflict'
      ? pick('Messpfad aus der gelesenen Firmwarekennung zugeordnet; die widersprüchlichen Recovery-Einstellungen werden nicht als bestätigte Standardwerte ausgegeben.',
        'The reading path is assigned from the observed firmware identity; conflicting recovery settings are not treated as confirmed defaults.')
      : p?.sourceBinding ? pick('Messpfad aus der gelesenen Firmwarekennung abgeleitet. Keine zusätzliche ADC-Abfrage und kein Nachweis einer kalibrierten Zellspannung oder gespeicherten Einstellung.',
        'Reading path derived from the observed firmware identity. No additional ADC query and no proof of calibrated cell voltage or saved settings.')
      : pick('Ohne passende gelesene Firmwarekennung bleibt die Messquelle unbekannt. Werte verschiedener Messquellen sind nicht direkt vergleichbar.',
        'Without a matching observed firmware identity, the reading source remains unknown. Different reading sources are not directly comparable.');
  return {voltageLabel,rawVoltageLabel,settingsLabel,note,
    sleepLabel:p?.sourceBinding ? pick('Wirksame Ruhezeit im RAM','Effective sleep time in RAM') : pick('Gemeldete Ruhezeit','Reported sleep time')};
}

export function powerMeasurementChanged(first, second) {
  if (typeof first?.lipoMode === 'boolean' && typeof second?.lipoMode === 'boolean' && first.lipoMode !== second.lipoMode) return true;
  const a = normalizePowerProvenance(first?.powerProvenance)?.voltageSource;
  const b = normalizePowerProvenance(second?.powerProvenance)?.voltageSource;
  return Boolean(a && b && a !== 'unknown' && b !== 'unknown' && a !== b);
}
