# Allmiibo / pixel.js: Arbeitsübergabe App708

Stand: 2. Dezember 2026. Sprache Deutsch. Repository `bluecyber81/pixl.js`.
Die aktuelle Firmwarebeschreibung ist `README_APP708.md`; frühere
README_APP70x-Dateien und der untere Teil von WORK_STATUS sind historische
Stände. Das Druckerprojekt gehört nicht in diesen Arbeitsbaum.

## Identität und Trennung

- LCD App708 / `2.22.0-DE4.4-t14`, Basiscommit
  `949a1dc5454b28a9f8f339dcc834e7145204780d`, Entwicklungsbranch
  `work/lcd-app708-research-20261202`.
- Finaler SourceID `eb5fc7708108d30894e4a7d57f033a1160bb0cfdab9ee592b7f4137d313f3be8`;
  BIN-SHA `05dc697ad9acbf74e95193877781497951d091898107a24aaae2e11c45888e9f`,
  359372 Byte, 736 Produktionsinputs.
- App707 wurde vom Eigentümer als DE4.4 veröffentlicht und als normaler
  sowie lesender Recovery-Zustand beobachtet. Es bleibt ein eigener Bau.
- OLED/Punkt 13 und der separate private Web-Dateimanager beta.22 bleiben
  getrennte Ziele. Historische Web-/Firmware-Unterbäume nicht mit diesem
  App708-Produktionsstand gleichsetzen.

## Erhaltungsregeln

Vor neuer Arbeit Board, Branch, HEAD und lokale Änderungen abgleichen.
Der endgültige Produktionsstand ist eingefroren; eine notwendige Korrektur
braucht neue Produktionspins und erneute betroffene Qualifikation. Die
vorhandenen Vorläufer und Originalarchive nicht überschreiben. Insbesondere
`build_app708_final` und seine erste Signatur sind durch `final2` ersetzt.

Flashreserve mindestens 12288, Heap-/Stack-Abstand mindestens 1536,
Stackreservierung 8192 Byte beibehalten. TLSF-Pool und gleichzeitig lebende
NFC-/Snapshot-/DMA-/IRQ-Puffer nicht aufgrund einzelner Startmessungen
verkleinern oder vereinigen. Vollständige CRC- und Formatgrenzen erhalten.

Der Nutzer hat Softwareumsetzung und gezielte Prüfungen beauftragt. Reale
Geräte-/elektrische Tests bleiben zurückgestellt. Es wurde für App708 kein
Gerät angesprochen. Signierung und Veröffentlichung sind im gemeinsamen
Abschluss koordiniert; private Webquellen, Schlüssel und Payloads nicht
durch einen öffentlichen Firmwarequellencheckpoint mitveröffentlichen.

## Verbindliche aktuelle Grenzen

LCD-v3-Einstellungen sind 28 Byte. App708 liest 24/26/28; App707 liest 28
nicht, bewahrt die Datei und verwendet RAM-Standards. Es gibt keinen
automatischen Downgradekonverter. `docs/APP708_SETTINGS_MIGRATION.md`
beschreibt das Sicherungs-/Migrationsverhalten.

A15 bleibt eine offene S112-Disable-Vertragsgrenze ohne beobachteten
Gerätefehler und ohne spekulativen Reset-/POWER-Fallback. Der isolierte
OLED-Bau hat472 Byte Abstand und verfehlt 1536 um 1064 Byte; kein OLED-Release.

Die alten 8/13 bestätigten Uploaddateien sind weiterhin unvollständig
geklärt. Rücklesen, Raw128, Originalreferenz, Restdateien, Collection-
Bereinigung, 1081/<600 s und elektrische Werte nicht als erledigt darstellen.

## Nachweise und nächster Schritt

Elf finale ARM-Gruppen, sechs zusätzliche echte Font-/Layoutprüfungen,
gezielte Host-/ASan-/UBSan-Regressionsfälle und der 880-Byte-A/B-Vergleich
sind im README und in `implementation_app708_beta22/firmware` der
gemeinsamen Arbeitsablage beschrieben. LeakSanitizer bleibt ausdrücklich
unbewertet. Frühere 222-Gesamtsuiten gehören zu ihrem damaligen Bau.

Die vollständige Übergabe führt die ursprünglichen Punkte 1–12 und den
getrennten Punkt 13 weiter. Beim nächsten Abschluss ausgeführte Prüfungen,
offene Gerätetests und den nächsten konkreten Schritt benennen. Jetzt:
quellgebundene Gesamtübergabe mit dem getrennten Webstand abschließen;
Gerätearbeit erst nach ihrer späteren Wiederaufnahme.
