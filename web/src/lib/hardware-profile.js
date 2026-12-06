import { oledApp88 } from '../../public/dfu/oled-app88-reference.mjs';
import { oledApp87 } from '../../public/dfu/oled-app87-reference.mjs';
import { connectedLcd720 } from '../../public/dfu/connected-lcd720.mjs';
import { connectedLcd721 } from '../../public/dfu/connected-lcd721.mjs';
import { connectedLcd722 } from '../../public/dfu/connected-lcd722.mjs';
import { connectedLcd719 as lcdTest719 } from '../../public/dfu/connected-lcd719.mjs';
import { connectedLcd718 as lcdTest718 } from '../../public/dfu/connected-lcd718.mjs';
import { UPDATE_TARGET } from './update-target.js';
import { lcdTest683 } from '../../public/dfu/lcd-app683-reference.mjs';
import { lcdTest691 } from '../../public/dfu/lcd-app691-reference.mjs';
import { lcdTest693 } from '../../public/dfu/lcd-app693-reference.mjs';
import { lcdTest695 } from '../../public/dfu/lcd-app695-reference.mjs';
import { lcdTest696 } from '../../public/dfu/lcd-app696-reference.mjs';
import { lcdTest697 } from '../../public/dfu/lcd-app697-reference.mjs';
import { lcdTest700 } from '../../public/dfu/lcd-app700-reference.mjs';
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
import { lcdTest707 } from '../../public/dfu/lcd-app707-reference.mjs';
import { lcdTest706 } from '../../public/dfu/lcd-app706-reference.mjs';
import { lcdTest705 } from '../../public/dfu/lcd-app705-reference.mjs';
import { lcdTest704 } from '../../public/dfu/lcd-app704-reference.mjs';
import { lcdTest703 } from '../../public/dfu/lcd-app703-reference.mjs';
import { lcdTest702 } from '../../public/dfu/lcd-app702-reference.mjs';
import { lcdTest701 } from '../../public/dfu/lcd-app701-reference.mjs';
import { lcdTest690 } from '../../public/dfu/lcd-app690-reference.mjs';
import { lcdTest689 } from '../../public/dfu/lcd-app689-reference.mjs';
import { lcdTest688 } from '../../public/dfu/lcd-app688-reference.mjs';
import { lcdTest685 } from '../../public/dfu/lcd-app685-reference.mjs';
import { lcdTest684 } from '../../public/dfu/lcd-app684-reference.mjs';
import { APP717_MIGRATION_CAPACITY_TARGET, APP716_MIGRATION_CAPACITY_TARGET, APP708_MIGRATION_CAPACITY_TARGET, APP707_MIGRATION_CAPACITY_TARGET, APP706_MIGRATION_CAPACITY_TARGET, APP705_MIGRATION_CAPACITY_TARGET, APP704_MIGRATION_CAPACITY_TARGET, APP703_MIGRATION_CAPACITY_TARGET, APP702_MIGRATION_CAPACITY_TARGET, DE43O5_MIGRATION_CAPACITY_TARGET, DE43O2_MIGRATION_CAPACITY_TARGET, DE43B7_MIGRATION_CAPACITY_TARGET, DE43B4_MIGRATION_CAPACITY_TARGET, DE43B3_MIGRATION_CAPACITY_TARGET, DE43B2_MIGRATION_CAPACITY_TARGET, DE42_MIGRATION_CAPACITY_TARGET, DE41_MIGRATION_CAPACITY_TARGET, DE3102_MIGRATION_CAPACITY_TARGET, DE3101_MIGRATION_CAPACITY_TARGET, DE3100_MIGRATION_CAPACITY_TARGET, DE399_MIGRATION_CAPACITY_TARGET, DE398_MIGRATION_CAPACITY_TARGET, DE397_MIGRATION_CAPACITY_TARGET, DE396_MIGRATION_CAPACITY_TARGET, DE395_MIGRATION_CAPACITY_TARGET, DE394_MIGRATION_CAPACITY_TARGET, DE393_MIGRATION_CAPACITY_TARGET, DE392_MIGRATION_CAPACITY_TARGET, DE391_MIGRATION_CAPACITY_TARGET, DE389_MIGRATION_CAPACITY_TARGET, MIGRATION_CAPACITY_TARGET } from './migration-capacity.js';

// A profile is opt-in. Only the browser's already hashed, per-device lookup key is used locally.
const profileValue = 'lipo-551520-180mah-v1';
const storageKey = binding => binding + '.battery-label.v1';

export function hasBatteryLabel(storage, binding) {
  return Boolean(binding) && storage.getItem(storageKey(binding)) === profileValue;
}

export function setBatteryLabel(storage, binding, enabled) {
  if (!binding) throw new Error('No device binding');
  if (enabled) storage.setItem(storageKey(binding), profileValue);
  else storage.removeItem(storageKey(binding));
}

export function batteryLabelReport() {
  return {source: 'owner-confirmed-cell-label', marking: '551520', nominalMillivolts: 3800,
    ratedMilliampHours: 180, ratedMilliwattHours: 684};
}

// The application version identifies a published build target. It is not a display-controller read.
export const LCD_Z21_COUNTERS = Object.freeze({
  '2.22.0-DE3.82': 655,
  '2.22.0-DE3.83': 656,
  '2.22.0-DE3.84': 657,
  '2.22.0-DE3.85': 658,
  '2.22.0-DE3.86': 659,
  '2.22.0-DE3.87': 660,
  '2.22.0-DE3.88': 661,
  '2.22.0-DE3.89': 662,
  '2.22.0-DE3.91': 664,
  '2.22.0-DE3.92': 665,
  '2.22.0-DE3.93': 666,
  '2.22.0-DE3.94': 667,
  '2.22.0-DE3.95': 668,
  '2.22.0-DE3.96': 669,
  '2.22.0-DE3.97': 670,
  '2.22.0-DE3.98': 671,
  '2.22.0-DE3.99': 672,
  '2.22.0-DE3.100': 673,
  '2.22.0-DE3.101': 674,
  '2.22.0-DE3.102': 675,
  '2.22.0-DE3.103': 676,
  '2.22.0-DE3.104': 677,
  '2.22.0-DE4.1': 678,
  '2.22.0-DE4.2-b1': 679,
  '2.22.0-DE4.2-b2': 680,
  [lcdTest691.firmwareVersion]: lcdTest691.applicationCounter,
  [lcdTest693.firmwareVersion]: lcdTest693.applicationCounter,
  [lcdTest695.firmwareVersion]: lcdTest695.applicationCounter,
  [lcdTest696.firmwareVersion]: lcdTest696.applicationCounter,
  [lcdTest697.firmwareVersion]: lcdTest697.applicationCounter,
  [lcdTest700.firmwareVersion]: lcdTest700.applicationCounter,
  [lcdTest701.firmwareVersion]: lcdTest701.applicationCounter,
  [lcdTest702.firmwareVersion]: lcdTest702.applicationCounter,
  [lcdTest709.firmwareVersion]: lcdTest709.applicationCounter,
  [lcdTest710.firmwareVersion]: lcdTest710.applicationCounter,
  [lcdTest711.firmwareVersion]: lcdTest711.applicationCounter,
  [lcdTest713.firmwareVersion]: lcdTest713.applicationCounter,
  [lcdTest718.firmwareVersion]: lcdTest718.applicationCounter,
  [connectedLcd720.firmwareVersion]: connectedLcd720.applicationCounter,
  [connectedLcd721.firmwareVersion]: connectedLcd721.applicationCounter,
  [connectedLcd722.firmwareVersion]: connectedLcd722.applicationCounter,
  [lcdTest719.firmwareVersion]: lcdTest719.applicationCounter,
  [lcdApp717.firmwareVersion]: lcdApp717.applicationCounter,
  [lcdTest716.firmwareVersion]: lcdTest716.applicationCounter,
  [lcdTest715.firmwareVersion]: lcdTest715.applicationCounter,
  [lcdTest714.firmwareVersion]: lcdTest714.applicationCounter,
  [lcdTest712.firmwareVersion]: lcdTest712.applicationCounter,
  [lcdTest708.firmwareVersion]: lcdTest708.applicationCounter,
  [lcdTest707.firmwareVersion]: lcdTest707.applicationCounter,
  [lcdTest706.firmwareVersion]: lcdTest706.applicationCounter,
  [lcdTest705.firmwareVersion]: lcdTest705.applicationCounter,
  [lcdTest704.firmwareVersion]: lcdTest704.applicationCounter,
  [lcdTest703.firmwareVersion]: lcdTest703.applicationCounter,
  [lcdTest690.firmwareVersion]: lcdTest690.applicationCounter,
  [lcdTest689.firmwareVersion]: lcdTest689.applicationCounter,
  [lcdTest688.firmwareVersion]: lcdTest688.applicationCounter,
  [lcdTest685.firmwareVersion]: lcdTest685.applicationCounter,
  [lcdTest684.firmwareVersion]: lcdTest684.applicationCounter,
  [lcdTest683.firmwareVersion]: lcdTest683.applicationCounter,
});
const lcdDisplayBuilds = ['2.22.0-DE3.77', '2.22.0-DE3.78', '2.22.0-DE3.79', '2.22.0-DE3.80', '2.22.0-DE3.81', ...Object.keys(LCD_Z21_COUNTERS)];
export const privateStorageVersion = lcdTest683.firmwareVersion;
const boundStorageProfiles = new Map([
  [lcdTest683.firmwareVersion, {reference:lcdTest683, target:DE43B2_MIGRATION_CAPACITY_TARGET}],
  [lcdTest691.firmwareVersion, {reference:lcdTest691, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest693.firmwareVersion, {reference:lcdTest693, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest695.firmwareVersion, {reference:lcdTest695, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest696.firmwareVersion, {reference:lcdTest696, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest697.firmwareVersion, {reference:lcdTest697, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest700.firmwareVersion, {reference:lcdTest700, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest701.firmwareVersion, {reference:lcdTest701, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest702.firmwareVersion, {reference:lcdTest702, target:APP702_MIGRATION_CAPACITY_TARGET}],
  [lcdTest713.firmwareVersion, {reference:lcdTest713, target:{layout:{...APP708_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest713.engineSha256}}}],
  [lcdTest718.firmwareVersion, {reference:lcdTest718, target:{layout:{...APP717_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest718.engineSha256}}}],
  [connectedLcd720.firmwareVersion, {reference:connectedLcd720, target:{layout:{...APP717_MIGRATION_CAPACITY_TARGET.layout, engineSha256:connectedLcd720.engineSha256}}}],
  [connectedLcd721.firmwareVersion, {reference:connectedLcd721, target:{layout:{...APP717_MIGRATION_CAPACITY_TARGET.layout, engineSha256:connectedLcd721.engineSha256}}}],
  [connectedLcd722.firmwareVersion, {reference:connectedLcd722, target:{layout:{...APP717_MIGRATION_CAPACITY_TARGET.layout, engineSha256:connectedLcd722.engineSha256}}}],
  [lcdTest719.firmwareVersion, {reference:lcdTest719, target:{layout:{...APP717_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest719.engineSha256}}}],
  [lcdApp717.firmwareVersion, {reference:lcdApp717, target:APP717_MIGRATION_CAPACITY_TARGET}],
  [lcdTest716.firmwareVersion, {reference:lcdTest716, target:APP716_MIGRATION_CAPACITY_TARGET}],
  [lcdTest715.firmwareVersion, {reference:lcdTest715, target:{layout:{...APP708_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest715.engineSha256}}}],
  [lcdTest714.firmwareVersion, {reference:lcdTest714, target:{layout:{...APP708_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest714.engineSha256}}}],
  // Ordinary upload qualification only. No migration model is registered for this engine.
  [lcdTest709.firmwareVersion, {reference:lcdTest709, target:{layout:{...APP708_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest709.engineSha256}}}],
  [lcdTest710.firmwareVersion, {reference:lcdTest710, target:{layout:{...APP708_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest710.engineSha256}}}],
  [lcdTest711.firmwareVersion, {reference:lcdTest711, target:{layout:{...APP708_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest711.engineSha256}}}],
  [lcdTest712.firmwareVersion, {reference:lcdTest712, target:{layout:{...APP708_MIGRATION_CAPACITY_TARGET.layout, engineSha256:lcdTest712.engineSha256}}}],
  [lcdTest708.firmwareVersion, {reference:lcdTest708, target:APP708_MIGRATION_CAPACITY_TARGET}],
  [lcdTest707.firmwareVersion, {reference:lcdTest707, target:APP707_MIGRATION_CAPACITY_TARGET}],
  [lcdTest706.firmwareVersion, {reference:lcdTest706, target:APP706_MIGRATION_CAPACITY_TARGET}],
  [lcdTest705.firmwareVersion, {reference:lcdTest705, target:APP705_MIGRATION_CAPACITY_TARGET}],
  [lcdTest704.firmwareVersion, {reference:lcdTest704, target:APP704_MIGRATION_CAPACITY_TARGET}],
  [lcdTest703.firmwareVersion, {reference:lcdTest703, target:APP703_MIGRATION_CAPACITY_TARGET}],
  [lcdTest690.firmwareVersion, {reference:lcdTest690, target:DE43O5_MIGRATION_CAPACITY_TARGET}],
  [lcdTest689.firmwareVersion, {reference:lcdTest689, target:DE43O2_MIGRATION_CAPACITY_TARGET}],
  [lcdTest688.firmwareVersion, {reference:lcdTest688, target:DE43B7_MIGRATION_CAPACITY_TARGET}],
  [lcdTest685.firmwareVersion, {reference:lcdTest685, target:DE43B4_MIGRATION_CAPACITY_TARGET}],
  [lcdTest684.firmwareVersion, {reference:lcdTest684, target:DE43B3_MIGRATION_CAPACITY_TARGET}],
]);
export const requiresBoundStorageIdentity = version => boundStorageProfiles.has(version);
export function matchesPrivateStorageIdentity(boot, build, layout, version = privateStorageVersion) {
  const profile = boundStorageProfiles.get(version);
  return !!profile && boot?.applicationCounter === profile.reference.applicationCounter && boot.chipPart === profile.reference.chipPart &&
    boot.bootloaderCounter === 21 && boot.softDeviceVariant === 112 && boot.softDeviceVersion === 7003000 &&
    boot.softDeviceFwid === 0x126 && boot.settingsCrcValid === true && boot.softDeviceValid === true &&
    boot.bootAddressValid === true && boot.bootVectorsValid === true && boot.addressConflict === false &&
    boot.bootHashValid === true && boot.bootRegionSha256 === 'd3f9da7c477ce56a38d4458585222bffca793fddf614f54937012e4819d717fb' &&
    build?.board === 'LCD' && build.sourceId === profile.reference.sourceId &&
    layout?.mounted === true && Object.entries(profile.target.layout).every(([k,v]) => layout[k] === v);
}
export function supportsFolderPublication(version, engine, confirmedPrivateDevice = false) {
  if (requiresBoundStorageIdentity(version)) return confirmedPrivateDevice === true && engine === boundStorageProfiles.get(version).reference.engineSha256;
  if (firmwareBoard(version) !== 'LCD') return false;
  if (version === '2.22.0-DE4.2-b1') return engine === '4b779ad5f10e12d881e0c96c4495c6db3290cbac3c015b50d11dd73dc8189758';
  // The App676 and App677 test builds use the same PFS engine for directory publication as App675.
  // Storage migration has its own release-specific qualification.
  if (version === '2.22.0-DE3.103' || version === '2.22.0-DE3.104') return engine === DE3102_MIGRATION_CAPACITY_TARGET.layout.engineSha256;
  const profile = [DE42_MIGRATION_CAPACITY_TARGET, DE41_MIGRATION_CAPACITY_TARGET, DE3102_MIGRATION_CAPACITY_TARGET, DE3101_MIGRATION_CAPACITY_TARGET, DE3100_MIGRATION_CAPACITY_TARGET, DE399_MIGRATION_CAPACITY_TARGET, DE398_MIGRATION_CAPACITY_TARGET, DE397_MIGRATION_CAPACITY_TARGET, DE396_MIGRATION_CAPACITY_TARGET, DE395_MIGRATION_CAPACITY_TARGET, DE394_MIGRATION_CAPACITY_TARGET, DE393_MIGRATION_CAPACITY_TARGET, DE392_MIGRATION_CAPACITY_TARGET, DE391_MIGRATION_CAPACITY_TARGET, DE389_MIGRATION_CAPACITY_TARGET].find(target => target.firmwareVersion === version) ?? MIGRATION_CAPACITY_TARGET;
  return profile.approved === true && profile.layout.engineSha256 === engine;
}
export const OLED_PARITY_VERSION = '2.22.0-DE3.84-OLEDt4';
export const OLED_TEST5_VERSION = '2.22.0-DE3.85-OLEDt5';
export const OLED_TEST6_VERSION = '2.22.0-DE3.87-OLEDt6';
export const OLED_TEST8_VERSION = oledApp88.firmwareVersion;
export const OLED_TEST7_VERSION = oledApp87.firmwareVersion;
export function hasOledSystemDiagnostics(version) {
  return version === '2.22.0-DE3.81-OLEDt3' || version === OLED_PARITY_VERSION || version === OLED_TEST5_VERSION || version === OLED_TEST6_VERSION || version === OLED_TEST7_VERSION || version === OLED_TEST8_VERSION;
}
export function oledUpdateMismatch(version, boot) {
  return Boolean(boot && (boot.addressConflict ||
  (boot.softDeviceValid && (boot.softDeviceFwid !== 0x0103 || boot.softDeviceVariant !== 112 || boot.softDeviceVersion !== 7002000)) ||
  (boot.geometryValid && boot.chipPart !== 0x52832) ||
  (boot.settingsCrcValid && (boot.applicationCounter > 88 ||
    (version === OLED_TEST8_VERSION && boot.applicationCounter !== 88) ||
    (version === '2.22.0-DE4.6-OLEDt7' && boot.applicationCounter !== 87) ||
    (version === '2.22.0-DE3.87-OLEDt6' && boot.applicationCounter !== 86) ||
    (version === '2.22.0-DE3.85-OLEDt5' && boot.applicationCounter !== 85)))));
}

export function lacksOledSystemDiagnostics(version) {
  return version === '2.22.0-DE3.81-OLEDt1' || version === '2.22.0-DE3.81-OLEDt2';
}
export function firmwareBoard(version) {
  if (typeof version === 'string' && /^\d+\.\d+\.\d+-DE[1-9]\d*\.\d+-OLEDt[1-9]\d*$/.test(version)) return 'OLED';
  if (version === UPDATE_TARGET.application.version || lcdDisplayBuilds.includes(version) ||
      Object.hasOwn(UPDATE_TARGET.localApplications, version)) return 'LCD';
  return null;
}

export function displayBuildReference(version) {
  if (lacksOledSystemDiagnostics(version) || hasOledSystemDiagnostics(version)) return {source:'oled-firmware-configuration', controllerDriver:'SH1106', width:128, height:64};
  if (!lcdDisplayBuilds.includes(version)) return null;
  return {source:'lcd-firmware-configuration', controllerDriver:'ST7567', width:128, height:64};
}

// Early DE3 firmware predates the Z21 table. Later series opt in by their
// registered LCD identity; unknown model suffixes must never enable commands.
export function supportsLegacyLcdFeature(version, minimumDe3Minor) {
  const known = version === '2.22.0-DE3.71t1' ? '2.22.0-DE3.71' : version;
  const legacy = /^2\.22\.0-DE3\.(\d+)$/u.exec(known || '');
  return legacy ? Number(legacy[1]) >= minimumDe3Minor : Object.hasOwn(LCD_Z21_COUNTERS, known);
}
