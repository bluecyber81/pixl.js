const de = {
  start:'Dateien übertragen',steps:['Allmiibo verbinden','Laufwerk und Zielordner wählen','Dateien auswählen'],
  noBrowser:'Geräteübertragungen benötigen einen Browser mit Web Bluetooth und eine sichere Verbindung.',
  waiting:'Verbindung wird aufgebaut …',locked:'Der Gerätespeicher ist schreibgeschützt.',occupied:'Ein Vorgang belegt die Verbindung.',
  connect:'Allmiibo verbinden',folder:'Zielordner auswählen',files:'Dateien auswählen',demo:'Vorschau ohne Gerät',catalogue:'Figurenkatalog öffnen',
  title:'Aufträge und Prüfbelege',active:'Aktiv',saved:'Zur Fortsetzung gespeichert',finished:'Abgeschlossen',unknown:'Unbekannt',open:'Ausgang offen',
  readOnly:'Nur Inhalt prüfen',stop:'Prüfung abbrechen',source:'Auswahl im Browser',reopen:'Vergleich öffnen',reports:'Belege öffnen',download:'Auftragsbelege exportieren',
  current:'Aktueller Vorgang',historical:'Gespeicherter Stand',time:'Zeitpunkt',target:'Ziel',device:'Gerätebindung im Browser',web:'Webfassung',firmware:'Firmware',
  written:'Schreiben bestätigt',publish:'Ordnerfreigaben bestätigt',content:'Inhalt geprüft',raw:'Raw128 geprüft',
  matches:'stimmen überein',matchesOf:'von',inspected:'geprüft',pending:'Prüfung unvollständig',empty:'Keine gespeicherten Übertragungsbelege.',
  binding:'Für die Geräteprüfung das ursprüngliche Gerät mit derselben Firmware verbinden und den ursprünglichen Zielordner öffnen.',
  local:'Lokale Belegexporte können Dateinamen und Inhalte enthalten.',failed:'Der lokale Beleg konnte nicht gelesen oder gesichert werden.',retrySave:'Prüfbeleg erneut sichern',
  noOutcome:'Für diesen Auftrag fehlt ein Abschlussbeleg.',unknownRecord:'Historischer Beleg ohne vollständige Auftragsbindung',savedTitle:'Auswahl und Fortsetzung',deferred:'In dieser Sitzung unterbrochen',
}
const en = {
  start:'Transfer files',steps:['Connect Allmiibo','Choose a drive and destination folder','Select files'],
  noBrowser:'Device transfers require a browser with Web Bluetooth and a secure connection.',
  waiting:'Connecting …',locked:'Device storage is read-only.',occupied:'An operation is using the connection.',
  connect:'Connect Allmiibo',folder:'Choose destination folder',files:'Select files',demo:'Preview without a device',catalogue:'Open figure catalogue',
  title:'Jobs and verification records',active:'Active',saved:'Saved to continue',finished:'Completed',unknown:'Unknown',open:'Outcome unknown',
  readOnly:'Verify files only',stop:'Cancel verification',source:'Selection in this browser',reopen:'Open comparison',reports:'Open evidence',download:'Export job evidence',
  current:'Current operation',historical:'Historical record',time:'Recorded',target:'Destination',device:'Browser device binding',web:'Web build',firmware:'Firmware',
  written:'Writes confirmed',publish:'Folder publications confirmed',content:'Content verified',raw:'Raw128 verified',
  matches:'match',matchesOf:'of',inspected:'checked',pending:'Verification incomplete',empty:'No saved transfer evidence.',
  binding:'To verify on the device, connect the original device with the same firmware and open the original destination folder.',
  local:'Local evidence downloads may include file names and contents.',failed:'The local evidence could not be read or saved.',retrySave:'Retry saving verification',
  noOutcome:'This job has no completion receipt.',unknownRecord:'Historical record without a complete job binding',savedTitle:'Selections and continuation',deferred:'Interrupted in this session',
}
export const transferWords = locale => locale?.startsWith('de') ? de : en
