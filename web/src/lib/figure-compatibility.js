import { figureId } from './figure-info.js'
import { LCD_Z21_COUNTERS, requiresBoundStorageIdentity } from './hardware-profile.js'

// Only LCD builds with reviewed figure generation and loading code qualify here.
const figureSourceCounters = new Set([705, 706, 707, 708, 717, 718, 719, 720, 721, 722])
export function hasFigureReference(version) {
  return requiresBoundStorageIdentity(version) && figureSourceCounters.has(LCD_Z21_COUNTERS[version])
}

export function figureCompatibility({id,entry,inspection,firmwareVersion,identityConfirmed}={}) {
  const resolved=figureId(id),v3=resolved?.endsWith('03')===true
  const bound = identityConfirmed === true && hasFigureReference(firmwareVersion)
  const local=inspection?.id===resolved&&inspection?.supportedLength===true
  return {catalogue:resolved&&entry?.id===resolved?'listed':'unknown',v3,firmwareBound:bound,
    generation:!resolved?'unknown':v3?'full-dump-required':bound?'classic-generator-available':'target-unbound',
    file:!inspection?'not-read':!local||inspection.status!=='structure-consistent'?'structure-attention':!bound?'target-unbound':'format-path-available',
    practical:'not-recorded',cryptography:'not-verified',scope:'catalogue-and-local-structure-with-source-capabilities'}
}
export function figureCompatibilityRows(value,locale='en') {
  const de=locale.startsWith('de'),pick=(a,b)=>de?a:b
  return [
    [pick('Katalog','Catalogue'),value.catalogue==='listed'?pick('ID gelistet','ID listed'):pick('Keine passende Katalogzuordnung','No matching catalogue entry')],
    [pick('Aus ID erzeugen','Generate from ID'),value.generation==='full-dump-required'?pick('V3: vollständige Datei einschließlich benötigter Authentifizierungs-/SRAM-Daten erforderlich','V3: full file including required authentication/SRAM data needed'):value.generation==='classic-generator-available'?pick('Klassischer Generator im gebundenen LCD-Quellstand vorhanden','Classic generator present in the bound LCD source'):pick('Für dieses Ziel nicht bestimmt','Not determined for this target')],
    [pick('Datei laden','Load file'),value.file==='format-path-available'?pick('Formatpfad vorhanden; Datei kryptografisch ungeprüft','Format path available; cryptographic content unchecked'):value.file==='structure-attention'?pick('Struktur oder Länge prüfen','Check structure or size'):value.file==='target-unbound'?pick('Zielgerät nicht gebunden','Target device not bound'):pick('Dateiinhalt nicht gelesen','File content not read')],
    [pick('Praktisch bestätigt','Practical confirmation'),pick('Für diese Datei-/Geräte-/Spielkombination nicht aufgezeichnet','Not recorded for this file/device/game combination')],
  ]
}
