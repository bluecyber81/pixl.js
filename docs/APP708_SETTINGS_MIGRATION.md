# App708: Schnellmenü und Einstellungsformat

Stand: 2. Dezember 2026. Nur der LCD-Stand App708 / DE4.4-t14 erhält die
zusätzliche persistente Pin-Auswahl. OLED behält sein 26-Byte-Format und ist
als eigener Ressourcenfall zurückgestellt.

## Bedienung

Im normalen Hauptmenü öffnet langes Linksdrücken das Schnellmenü. Die normale
Links-/Rechts-Zuordnung folgt der vorhandenen Wippeneinstellung. Unter
Einstellungen → „Schnellmenü (L lang)“ lassen sich höchstens drei vorhandene
Apps anheften: Amiibo-Emulator/Dateibrowser, Figurenkatalog, BLE-Dateitransfer,
Einstellungen, Switch-2-Wake und BLE-Bildschirm. Standard sind Katalog,
BLE-Dateitransfer und Einstellungen. Eine vierte Auswahl wird mit einem
Hinweis abgewiesen. Die Auswahl ist unabhängig von der Sichtbarkeit der
Apps im normalen Hauptmenü. „Zurück“ führt dorthin zurück.

Die Eingabe, mit der das Schnellmenü geöffnet wird, kann keine seiner Apps
auswählen. Der neue Bildschirm erhält eine neue Eingabegeneration; gehaltene
Wiederholungen und die alte Freigabe bleiben beim alten Kontext. Erst eine
neue kurze mittlere Auswahl startet das gewählte vorhandene Appziel.

Die Konfiguration verwendet den bisherigen Speichern-/Fehler-/Verwerfenpfad.
Ein fehlgeschlagener Schreibversuch bewahrt die Auswahl im RAM und die
bisherige Datei. Das ist keine Garantie für Stromausfall- oder tatsächliche
Flashfehlerszenarien; reale Geräteprüfungen stehen noch aus.

## Dateiformate und Schreiben

Die Datei liegt auf dem jeweiligen Standardlaufwerk unter `/settings.bin`,
beim qualifizierten LCD-Profil auf `E:/settings.bin`.

| Dateilänge | App708 LCD beim Lesen | Bedeutung beim Speichern |
| --- | --- | --- |
| 24 Byte | Anerkanntes Legacyformat; dessen Padding wird nicht als neue Option übernommen | Bestehende Werte werden nach dem bisherigen Migrationsvertrag übernommen; erfolgreicher Save schreibt 28 Byte |
| 26 Byte | Bisheriges v2; alle 26 Byte behalten ihre Feldbedeutung | Neue Pin-Auswahl beginnt mit ihrem Standard; erfolgreicher Save schreibt 28 Byte |
| 28 Byte | LCD-v3; alte 26 Byte plus eine 16-Bit-Pinmaske | Gültige bestehende Auswahl wird übernommen; identischer Datensatz wird nicht unnötig neu geschrieben |
| Andere Länge oder unvollständiges Lesen | Nicht als gültiger Datensatz übernommen | Keine automatische Neuerstellung über den fehlerhaften Bestand |

**Lesen allein migriert keine Datei.** Erst ein späterer vorhandener
Speichervorgang schreibt das 28-Byte-Format. Dieser kann auch beim Verlassen
einer geänderten Einstellung ausgelöst werden. Ein Recovery-Start führt den
bestehenden Schreibschutz weiter; Einstellungen dort sind keine persistente
Konfiguration.

Die Pinmaske ist ein zusammenhängender Wert mit höchstens drei Bits aus der
festen Zielmenge. Jede bewusste Pinwahl besitzt beide Bytes. Dadurch kann ein
später wieder lesbarer v3-Datensatz nicht die Hälfte einer anderen Auswahl
hinzumischen. Der unabhängige Reviewfall mit RAM `0x00c8`, ausgeschaltetem
Pin3 und später gelesenem `0x0c04` ist korrigiert: Die bewusste Wahl bleibt
`0x00c0`; ein Verwerfen ohne ältere eigene Pinwahl stellt `0x0c04` wieder her.

## Rückkehr zu App707

App708 kann ältere 24-/26-Byte-Dateien lesen. **App707 kann die neue
28-Byte-Datei nicht lesen.** Es behandelt sie als unbekannte Länge, bewahrt
die Datei und verwendet vorläufige RAM-Standards. Es gibt keine allgemeine
Rückwärtskompatibilität und keinen automatischen v3→v2-Konverter.

Für eine geplante Rückkehr ist der saubere Weg:

1. Vor dem ersten App708-Speichern die vorhandene `E:/settings.bin` lesend
   sichern und Gerätestand, Größe und Hash der Sicherung notieren.
2. Zusätzlich spätere v3-Einstellungen sichern, wenn sie erhalten bleiben
   sollen. Beide Dateien getrennt aufbewahren.
3. Für App707 bei Bedarf die zugehörige gesicherte 26-Byte-Datei über den
   vorhandenen Wiederherstellungsweg zurückbringen. Dieser spätere Eingriff
   ist eine bewusste Schreibaktion und gehört nicht zur passiven Diagnose.

Eine Datei nicht ungeprüft abschneiden, löschen oder durch RAM-Standards
ersetzen. Der unveränderte 26-Byte-Präfix ist eine definierte Feldzuordnung,
kein hier freigegebenes universelles Konvertierungswerkzeug. Wenn keine
passende alte Sicherung vorhanden ist, bleibt der Bestand erhalten; das
weitere Vorgehen benötigt eine gesondert nachvollziehbare Wiederherstellung.

## Nachweise und Grenzen

`fw/tests/de3/test_app708_quick_menu.py` prüft die tatsächliche
Settings-Implementierung, alte/neue Größen, exakte Lese-/Stat-Länge,
Late-v3-Merge, Savefehler, Verwerfen, die Konfigurationsszene und die
Speicherbesitzgrenzen des neuen Menüs. Die gezielten C-Pfade bestehen mit
ASan/UBSan; LeakSanitizer ist wegen der Hostumgebung ausdrücklich ausgenommen.

`fw/tests/de3/check_app708_quick_menu_elf.py` führt den tatsächlich gelinkten
LCD-Menü-, MUI-, Eingabe-, Font- und TLSF-Pfad in DE/EN aus. Appstart und
Peripherie sind begrenzte Modellgrenzen. Physische Wippenbedienung,
Unterbrechung der Versorgung und Flashpersistenz wurden damit nicht gemessen.
