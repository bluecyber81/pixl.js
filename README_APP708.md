# LCD App708 / 2.22.0-DE4.4-t14

Stand: 2. Dezember 2026. Diese separate Testweiterentwicklung basiert auf
`949a1dc5454b28a9f8f339dcc834e7145204780d`. Der Eigentümer hat App707/t13
inzwischen als DE4.4 veröffentlicht; diese Veröffentlichung ändert weder
die damaligen Firmwarebytes noch deren Gerätekennung. App708 ist ein
eigenständiger neuer Bau.

Der Nutzer hat App707 mit passender SourceID im normalen und im lesenden
Recovery-Zustand beobachtet. App708 wurde hier nicht auf ein Gerät gebracht.
Reale Geräte- und elektrische Tests bleiben auf Wunsch zurückgestellt.
Der unterbrochene ältere App705-Transfer bleibt bei 8/13 bestätigten Dateien.

## Änderungen

| Auftrag | Ergebnis in App708 |
| --- | --- |
| A06 V3-Hinweis | DE/EN unterscheiden vollständige V3-Datei und nicht mögliche Erzeugung allein aus der Katalog-ID. Bestehende V3-Dateipfade bleiben erhalten. |
| A07 frühe Recovery | Eine absichtliche Folge aus Mittehalten, Freigabe, Linkshalten und Freigabe funktioniert mit einer einzigen L/M/R-Wippe vor Speicherinitialisierung. |
| A08 Notizzeiger | Ein quellgebundenes LCD-DE/EN-Profil entfernt zwei ungenutzte Zeigerspalten. Im identischen ARM-A/B-Bau spart es netto 880 Byte Flash. |
| A13 VFS-Diagnose | Eine optionale PXVO-Abfrage ordnet aufgezeichnete negative Fehler einer VFS-Drahtanfrage, Verbindungsgeneration und einem Chunk zu. |
| A14 Fehlerdiagnose | Optionales PXBI-v2 ergänzt CFSR/HFSR. Bestehendes PXBI-v1 und dessen Anfragen bleiben unverändert. |
| A16 Formatwachstum | Ein Nur-Lese-Bericht und Buildprüfungen zeigen Tabellen-, Index-, Offset- und Namenspuffergrenzen und verweigern unzulässige Ableitungen. |
| N04 Schnellmenü | Bis zu drei persistente Verknüpfungen zu sechs vorhandenen Apps; bestehende Speicher-/Fehler-/Verwerfenpfade und sichere Eingabekontexte. |
| A15 S112-Disable | Quellen-/Vertragsgrenze präzisiert; keine unbelegte Änderung am Hardware-Timeoutpfad. |

Die BLE-Fernbedienung, der Bildschirmempfänger, die Animationsschleife,
Displaydrehung und Links-/Rechtstausch waren bereits vorhanden. Das
Schnellmenü fügt einen konfigurierbaren Zugang hinzu und erfindet diese
Funktionen nicht neu. Die private Webarbeit beta.22 bleibt ein separates
Projektziel und ist nicht Bestandteil dieser Firmwarequelle.

## Bedienung und Migration

**Frühe Recovery:** Beim Anwendungsstart muss ausschließlich die physische
Mitte gedrückt sein. Mitte mindestens 2 Sekunden halten, vollständig
loslassen, anschließend innerhalb 2 Sekunden physisch Links drücken,
mindestens 200 ms halten und wieder vollständig loslassen. Beide Freigaben
müssen wenigstens 50 ms stabil sein. Erst danach wird Recovery ausgewählt.
Rechts, gleichzeitige Tasten, zu kurze notwendige Haltezeiten oder abgelaufene
Fristen brechen die Folge ab. Rechts bleibt für den vorhandenen
Bootloaderzugang reserviert. Die physische Richtung ist hier unabhängig
von später geladenen Dreh-/Wippeneinstellungen.

Ohne anfänglich allein gedrückte Mitte entsteht keine zusätzliche Wartephase;
das gilt auch für den gewöhnlichen NFC-Wake ohne diese Tastenabsicht. Ein
vorhandener Retention-Recoverywunsch wird direkt übernommen. Jede Wartephase
ist begrenzt. Die Folge wurde mit der tatsächlichen C-Zustandsmaschine und
dem tatsächlichen frühen Hauptpfad geprüft; ihre physische Ausführung ist
noch offen.

**Schnellmenü:** Im normalen Hauptmenü Links lange drücken. Unter
Einstellungen → „Schnellmenü (L lang)“ bis zu drei Ziele wählen. Standard
sind Katalog, BLE-Dateitransfer und Einstellungen. Weitere feste Ziele sind
Amiibo-Emulator/Dateibrowser, Switch-2-Wake und BLE-Bildschirm. Sichtbarkeit
im normalen Hauptmenü und Schnellmenüpins sind unabhängig. Langes Öffnen
und alte Eingabewiederholungen können kein Ziel bestätigen.

Die LCD-Einstellungen erhalten ein 28-Byte-v3-Format mit unverändertem
26-Byte-v2-Präfix. App708 liest 24-/26-/28-Byte-Dateien; allein das Lesen
schreibt nichts. Ein späterer erfolgreicher bestehender Save schreibt 28
Byte. Ein zusammenhängender Besitz beider Pinbytes verhindert den im
Review gefundenen Late-v3-Mergefehler. Schreibfehler und Recovery bewahren
den bisherigen Datenbestand.

**App707 liest 28 Byte nicht.** Es bewahrt eine unbekannte 28-Byte-Datei und
verwendet RAM-Standards. Vor der Migration empfiehlt sich daher eine
zugeordnete Sicherung der vorhandenen `E:/settings.bin`, wenn eine spätere
Rückkehr geplant ist. Es gibt keinen automatischen v3→v2-Konverter und
keine allgemeine Rückwärtskompatibilität. Exakte Regeln und der vorsichtige
Wiederherstellungsweg stehen in
[APP708_SETTINGS_MIGRATION.md](docs/APP708_SETTINGS_MIGRATION.md).

## Finaler Bau und Ressourcen

Der letzte gültige Bau liegt in der gemeinsamen Arbeitsablage unter
`implementation_app708_beta22/firmware/build_app708_final2`. Der Vorgänger
`build_app708_final` und seine erste Signatur bleiben als ersetzter Vorlauf
erhalten: Ein neuer deutscher Einstellungsname war 2 px zu breit. Der finale
Name und der englische Titel messen jetzt jeweils 107 px bei 115 px verfügbar.

| Wert | Finaler App708 |
| --- | ---: |
| BIN | 359372 Byte |
| TotalFlashUsed | 359396 Byte |
| Flashreserve | 13340 Byte |
| Reserve über dem 12288-Byte-Gate | 1052 Byte |
| Statischer Heap-/Stack-Abstand | 1984 Byte |
| Abstand über dem 1536-Byte-Gate | 448 Byte |
| Stackreservierung | 8192 Byte |
| Produktionsinputs | 736 |

SourceID:
`eb5fc7708108d30894e4a7d57f033a1160bb0cfdab9ee592b7f4137d313f3be8`

BIN-SHA-256:
`05dc697ad9acbf74e95193877781497951d091898107a24aaae2e11c45888e9f`

Originales ELF-SHA-256:
`29dc8148e6d81e9f10cb3af6ef7c1e54584d6d654c03c1f506b702dc4982948b`

Unveränderte Packed-Engine:
`5b1173b018589cf92f66d2d99e0e408f94c83c3275702cd7d584355bd2b254f8`

Das EN-Notizprofil spart im echten finalen A/B-Bau netto 880 Byte; die reine
Zeigertabelle spart 888 Byte. Alle 735 übrigen Produktionsinputs des
Vergleichs stimmen überein. Mit allen neuen Funktionen zusammen belegt
App708 insgesamt 496 Byte mehr Flash als App707. Die Grenzen 12288/1536/8192 bleiben
unverändert. TLSF-Pool, gleichzeitig lebende Puffer und vollständige CRC
werden nicht verkleinert oder vereinigt. Aus diesen Linkerwerten folgt kein
gemessener Laufzeit- oder Akkunutzwert.

Die Engineidentität bleibt gleich; eine Web-/WASM-Zuordnung muss dennoch
ein eigenes exaktes App708-Profil mit den neuen Versions- und SourceID-Pins
verwenden. Gleiche Engine oder gleicher Katalog ist keine physische
Kompatibilitätsabnahme.

## Durchgeführte Softwareprüfungen

- Sechs neue Hostgruppen für Notiztexte/-profile, ungültige Kombinationen,
  V3-CSV/Generator, Formatgrenzen, die Gestenzustandsmaschine und den
  tatsächlichen frühen Hauptpfad.
- Zwei Hostgruppen für PXBI/Retention, darunter 6336 Bitfehler-Injektionen,
  ungültige Metadaten und MTU23/185/250. Die Zahlen sind Modellfälle.
- Drei neue Schnellmenü-Hostgruppen einschließlich 24-/26-/28-Byte-Lesen,
  exakter Dateilängen, fehlgeschlagener Saves, Konfigurationsszene,
  Allocationsfehler, Kontextwechsel sowie des unabhängig gefundenen und
  korrigierten Late-v3-Pinfalls. ASan/UBSan für diese C-Pfade bestanden.
- 36 Runtime-Diagnose-Szenarioläufe: zwölf Szenarien bei drei MTUs, mit
  ASan/UBSan. Ein älterer Statusdruck nennt noch 33; die vollständige
  JSON-Fallliste enthält 36 bestandene Läufe, und die Statusausgabe im
  Runner wurde korrigiert.
- Zwölf bestehende Settings-Regressionsgruppen sowie vier gezielte
  bestehende UI-/Home-Save-/Runtime-Recovery-Gruppen bestanden. Die neue
  v3-LCD-Migration wird ausdrücklich durch die neuen LCD-Fälle geprüft.
- Der vollständige 157131-Byte-Katalogdump stimmt in allen vier Kombinationen
  aus Namens- und Linkprofil mit dem bisherigen Originaldigest überein.
  Die 111 ausgewählten LCD-Notiztexte sind bytegleich; allgemeine
  Nicht-LCD-Profile behalten ihre bisherigen Sprachspalten.
- Elf finale, exakt an SourceID/BIN gebundene ARM-Gruppen bestanden:
  Stackwatermark, First Menu, AES/NTAG/AmiiboLink, BLE-Link, Batch-Read,
  UID-Hinweis, Recovery-UI, Fehlerretention, Default/RNG, Schnellmenü und
  VFS-Anfragenzuordnung. Die neun bisherigen Prüfgruppen bleiben erhalten.
- Sechs neue DE/EN-Labels wurden zusätzlich mit dem tatsächlich gelinkten
  Font, den Glyphen und dem Autoumbruch vermessen. Die DE-/EN-Schnellmenüs
  wurden aus den echten MUI-/TLSF-/LCD-Pfaden gerendert.
- Unabhängiger Quellreview von A07/A13/A14/N04; der gefundene Pin-Mergefehler
  ist korrigiert. Der letzte Zweidateien-Übersetzungsdelta wurde separat
  unabhängig byteweise bestätigt.

LeakSanitizer ist wegen der Hostumgebung ausdrücklich nicht bewertet.
Die verschiedenen Gruppen werden nicht zu einer scheinbar unabhängigen
Gesamtzahl addiert. Die frühere 222-Suite bleibt ein historischer App706-
Nachweis; sie wurde für App708 nicht erneut als Gesamtsuite ausgeführt.
Keine dieser Prüfungen ist ein echter Gerätetest.

Die neuen Drahtlayouts und Grenzen stehen in
[APP708_DIAGNOSTIC_EXTENSIONS.md](docs/APP708_DIAGNOSTIC_EXTENSIONS.md).
Leere bisherige PXBI-/PXDG-Anfragen behalten 80 beziehungsweise 64 Byte.
PXBI-v2 liefert 88, PXVO-v1 liefert 32 Byte. Die Diagnose speichert keine
neue permanente Fehlerhistorie und erklärt den alten 8/13-Fall nicht
rückwirkend. Die aktuelle SourceID ist kein im Retentiondatensatz
gespeicherter Herkunftsnachweis eines früheren Fehlers.

## Signatur und Paket

Nur-App-Paket `Allmiibo_LCD_DE4_4_t14_App708_NUR_APP_TEST.zip`: **262570 Byte**,
SHA-256 `897f204aa751c43d452c9a8ea916dae4880c4c66be0524a8b68b5c0fd5f38727`.
Nur LCD/HW52/Z21/S112-FWID `0x0126`. Das Paket liegt in der getrennten
koordinierten Übergabe und wird hier nicht als öffentliche Payload abgelegt.

Die endgültigen Bytes bestehen zwei bestehende Host-Signaturvalidatoren,
sieben tatsächliche Z21-ARM-Kryptofälle, fünf Init-/Bankfälle und die erneute
Prüfung aller 736 Produktionshashes. Aktueller Beleg:
`implementation_app708_beta22/signing_final2/independent_qualification/RESULTS.json`
in der gemeinsamen Arbeitsablage. Der erste signierte Kandidat mit
SourceID 8578…d299 ist ersetzt; seine Prüfung gilt nicht als Final2-Beleg.
Kein physischer DFU-Transport wurde ausgeführt.

Der Signierwrapper ist an die exakten finalen Produktions- und ARM-Pins
gebunden. Eine optionale lokale Eingabe muss denselben historischen
Gitblob und anschließend denselben öffentlichen Schlüssel erfüllen;
Schlüsselbytes werden nicht protokolliert oder in Artefakte geschrieben.
Sieben synthetische ungültige lokale Eingaben wurden verworfen. Die
Signatur ist eine historische Bootloader-Kompatibilitätssignatur und keine
exklusive Herausgeberidentität.

## Bewusst offen und getrennt

**A15:** Der S112-Vertrag verlangt abgeschlossene Peripherieoperationen vor
Slotende. Der begrenzte 1600-Iterationspfad in `radio_stop_rx()` weist bei
Ausschöpfen der Schleife keinen bestätigten DISABLED-Zustand nach, bevor
der Callback END zurückgibt. Es gibt keinen beobachteten Hardwareausfall
dieses Pfads. Ein Reset, POWER-Umschalten oder unbegrenztes Warten wäre
ohne weiteren Nachweis keine sichere Verbesserung. Daher bleibt der Code
unverändert; Details in
[APP708_S112_BOUNDARY.md](docs/APP708_S112_BOUNDARY.md).

**OLED/Punkt 13:** Der isolierte finale OLED-Bau kompiliert, scheitert aber
an der unveränderten Speichergrenze:472 Byte Heap-/Stack-Abstand statt
mindestens 1536, also 1064 Byte Fehlbetrag;8192 Byte Stack, 349592 Byte Flash,
23144 Byte Flashreserve. Nur Diagnose-ELF und Map werden bewahrt, kein
OLED-BIN/HEX/OTA freigegeben. Der LCD-Notizprofilgewinn ist nicht ungeprüft
auf dessen Sprach-/Katalogprofil übertragbar.

**Gerät:** App707-Start-/Recovery-Aufnahmen sind echte getrennte Befunde;
App708 benötigt später seine eigene Wippen-/Recovery-/Schnellmenü-/Save-
Abnahme sowie NFC, BLE, Sleep/Wake und die gemeinsame Lastbetrachtung.
Der Worst Case aus NFC/BLE/Timer/IRQ/FPU/S112 bleibt offen. Ein freier
Stack beim Start ist kein globaler Worst-Case-Nachweis.

Der ältere Transfer benötigt weiterhin Rücklesen, Raw128, die fehlende
Originalreferenz der 13 Dateien, Klärung der fünf unbestätigten Dateien und
die spätere Bereinigung von `E:/Q2128A0/R1/Collection`. Das Ziel 1081 Dateien
in unter 600 Sekunden ist nicht gemessen. Elektrische Referenz, Kalibrierung
und tatsächliche Betriebs-/Schlaf-/Ladeströme bleiben eigene Gerätearbeit.

## Reproduktion und nächster Schritt

Branchbasis: `work/lcd-app708-research-20261202` auf 949a1dc5. Der spätere
vollständige Quellencheckpoint wird separat gebunden. Der eingefrorene
Versionsheader benennt diese Basis mit `BUILD_DIRTY=1`; ihn nach dem
Bauen nicht kosmetisch regenerieren.

Bau: `tools/build_lcd.py`, `--mode development`,
`--version 2.22.0-DE4.4-t14`, `--counter 708`, `--backend native`,
`--stack-report`, `--min-flash-reserve 12288` sowie die bisherigen gepinnten
Nordic-SDK 17.1.0-/ARM-GNU 12.2.Rel1-Eingaben. Keine automatische Installation
und kein Geräteschreiben.

Qualifikation: `tools/qualification/run_app708_arm.py` mit explizitem
Buildpfad, Toolchain und App702-Vergleichsbau. Paketprüfung:
`tools/qualification/verify_signed_app708.py`. Der historische Vorlauf
wird nicht durch neue Dateien überschrieben.

Nächster konkreter Schritt ist der koordinierte Quellen-/Paketabschluss
mit dem separat gebundenen Webstand. Physische Gerätehandlungen bleiben
bis zu ihrer späteren ausdrücklichen Wiederaufnahme zurückgestellt.
