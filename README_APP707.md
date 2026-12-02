# LCD App707 / 2.22.0-DE4.4-t13

Stand: 2. Dezember 2026. Fortsetzung der bestehenden Flash-/Stabilitätsarbeit.
Die praktische Geräteabnahme ist auf Wunsch zurückgestellt. Letzter real
bestätigter Gerätestand bleibt App705 / t11; App707 ist ein Softwarekandidat.

## Änderung und Nutzen

Die interne LCD-Katalogtabelle speichert jede Figuren-/Spiel-/Notizverknüpfung
in drei expliziten Bytes statt vier. 1.348 echte Verknüpfungen und die
Abschlussmarke bleiben semantisch gleich. Die Tabelle sinkt von 5.396 auf
4.047 Byte. Einschließlich der zusätzlichen Zugriffsbefehle spart der finale
ARM-Bau **1.280 Byte Flash** gegenüber App706.

Die Bitbreiten sind 10/7/7. Der Generator prüft die Grenzen vor Ausgabe und
verweigert ungültige oder veraltete Tabellen; kein stilles Abschneiden.
Die C-Zugriffe verwenden einzelne Bytes und keine unaligned Integercasts.
Die Originaltabelle und der allgemeine CSV-Generator bleiben unverändert.
Der OLED-/Rohkatalog nutzt weiter das bisherige Format. Figurennamen,
Zeichensätze, Notizen, IDs, Favoriten, Dateiformate und der Namensdecoder
bleiben erhalten. Die neue Darstellung betrifft ausschließlich interne
ROM-Daten; sie erfordert keine Speicherumstellung.

Drei Kommentare wurden außerdem an die tatsächlichen Ausführungskontexte
angepasst: App-Timer- und Batterie-Callbacks laufen hier direkt über RTC1;
der Power-Shutdown verwendet eine eigene Scheduler-Einstellung. Diese
Kommentaränderungen verändern das Laufzeitverhalten nicht.

## Finaler Bau und Ressourcen

| Wert | App707 |
| --- | ---: |
| BIN | 358876 Byte |
| TotalFlashUsed | 358900 Byte |
| Flashreserve | 13836 Byte |
| Reserve über dem 12288-Byte-Gate | 1548 Byte |
| Statischer Heap-/Stack-Abstand | 2048 Byte |
| Stackreservierung | 8192 Byte |
| Produktionsinputs | 734 |

Die Mindestgrenzen 12288/1536/8192 Byte bleiben erhalten. Die Stackreservierung
ist kein neuer globaler Laufzeitbeweis. TLSF-Pool, Linkerskript und Laufzeitpuffer
wurden nicht verkleinert oder vereinigt. Aus Flashgewinn folgt keine behauptete
Messung von Laufzeit oder Energie.

SourceID: `a2fbaa28109ab49980e8ba1d44163ea397a50204c5ea3cd58472b56df8557799`

BIN-SHA-256: `2ac3710110384de1052745409c23a3cfb6b351e35ea6f65266f335561afa4e4f`

Engine: `5b1173b018589cf92f66d2d99e0e408f94c83c3275702cd7d584355bd2b254f8`

Die Engine ist bytegleich zur App706-Bindung; das vorhandene exakt gebundene
App706-WASM kann daher mit eigenem App707-Profil verwendet werden.

## Durchgeführte Softwareprüfungen

- 25 gezielte Hostfälle bestanden, darunter fünf neue Kompaktlink-Fälle.
  Der vollständige 157131-Byte-Katalogdump stimmt in allen vier Kombinationen
  aus Namens- und Linkprofil mit dem bisherigen Stand überein. Suchfenster,
  direkte und fehlende Links sowie sämtliche 24-Bit-Werte der Bytezugriffe
  wurden geprüft. ASan/UBSan ist für die neuen C-Prüfpfade aktiv.
- Das finale ARM-ELF enthält genau 1349 Drei-Byte-Einträge. Alle Einträge
  und 957 Figuren-IDs einschließlich Abschlussmarke stimmen mit App706
  überein. 1355 tatsächliche ARM-Aufrufe von get_link_by_id bestehen.
- Neun reguläre, an diesen finalen SourceID/BIN gebundene ARM-Gruppen
  bestehen. Die frühere 222-Skripte-Gesamtsuite bleibt ein App706-Nachweis
  und wird nicht als neu für App707 ausgeführt dargestellt.
- Die endgültige Nur-App-ZIP besteht zwei Host-Signaturvalidatoren,
  sieben gelinkte Z21-Kryptofälle und fünf Init-/Bankfälle. Kein realer
  DFU-Transport wurde ausgeführt.

Die Gruppen prüfen unterschiedliche Ebenen; ihre Fallzahlen werden nicht
zu einer scheinbar unabhängigen Gesamtzahl addiert. Frühere reine
Harness-Bindungsfehler sind im privaten Nachweispaket erhalten.

## Reproduzieren und Quellenbindung

Basis: `c6bfbb471a6bcab631d463cec244047914ef0754`.
Branch: `work/lcd-app707-flash-20261202`.

`fw/application/src/version.inc.h` bleibt für diesen Bau eingefroren.
`GIT_COMMIT=c6bfbb4` bezeichnet seine Basis mit `BUILD_DIRTY=1`; der später
angelegte vollständige Quellencheckpoint und sein Tree werden separat
gebunden. Die Headerbytes nicht nachträglich kosmetisch regenerieren.

Bau mit `tools/build_lcd.py`, `--mode development`,
`--version 2.22.0-DE4.4-t13`, `--counter 707`, `--backend native`,
`--stack-report` und `--min-flash-reserve 12288` sowie dem unveränderten
gepinten Nordic-SDK-Archiv und ARM-GNU-12.2.Rel1-Toolchainpfad.

Gezielte Linkprüfung: `fw/tests/de3/test_catalog_compact_links.py`.
ARM-Gruppe: `tools/qualification/run_app707_arm.py`.
Signaturprüfung: `tools/qualification/verify_signed_app707.py`.

Privates Nur-App-Paket: `Allmiibo_LCD_DE4_4_t13_App707_NUR_APP_TEST.zip`, 261529 Byte,
SHA-256 `df828f94c10371e43bf1394f08ea11188a49e1c241cdd5da1105bd0a65eaefc7`. Nur LCD/HW52/Z21/S112-FWID 0x0126.
Private Anwendung, Vollquellen und OTA werden durch diesen Quellencheckpoint
nicht öffentlich veröffentlicht. OLED bleibt eine getrennte Baustelle.

## Offene Gerätearbeit und nächster Schritt

Reale Wiederaufnahme/Rücklesen, Wippen-/Recovery-/Sleep-Wake-Bedienfolge,
NFC, elektrische Referenz und Strommessung bleiben getrennt dokumentiert
und auf Wunsch zurückgestellt. Softwareprüfungen ersetzen diese Befunde
nicht. Der neue private Dateimanager beta.21 bereitet eine bewusst zu
startende lesende Bestandsaufnahme vor; er führt keine Geräteaktion aus.
Nächster konkreter Schritt ist die private Paket- und Quellenübergabe,
anschließend kann der Nutzer die zurückgestellten Gerätehandlungen aufnehmen.
