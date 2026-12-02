# LCD App706 – DE4.4-t12

Stand: 2. Dezember 2026. Entwicklungszweig `work/lcd-app706-reconnect-20261202`, auf App705-Commit `579d63db7e620667a605fcf89315d29daaea36d2`. Dieser Quellenstand ist ein LCD-Testkandidat. Die stabile Releasebeschreibung bleibt eigenständig.

## Verhalten

Beim Ende einer BLE-Verbindung setzt App706 den Standbyzähler zurück, bevor es eine zuvor vom BLE-Modul übernommene Benutzerfrist wiederherstellt. Dadurch löst ein bereits unter dem längeren BLE-Timeout aufgelaufener Zähler nicht sofort die kürzere Benutzerfrist aus. Die Änderung gilt nur, wenn diese Verbindung die temporäre Frist tatsächlich besaß. Veraltete oder doppelte Disconnects, unveränderte Remote-Sitzungen und bereits angefordertes Herunterfahren behalten ihre bisherigen Regeln. Der vorhandene Abbruch-/Cleanup-/Reconnect-Pfad bleibt erhalten. Das ist eine konkret geprüfte mögliche Fehlerquelle; die Ursache eines bestimmten physischen GATT-Abbruchs wird damit nicht bewiesen.

Neun bisher veränderliche App-Deskriptoren liegen jetzt konstant im Flash. Die Registry-Zeiger sind ebenfalls als const typisiert; die Registry lag im bisherigen LTO-Ergebnis bereits im Flash. Alle zwölf Deskriptoren, acht Szenentabellen mit 53 Szenen und ihre Callbackbindungen wurden verglichen. Bereits konstante Szenentabellen bleiben unverändert. Der statische Abstand zwischen Heap und reserviertem Stack steigt um 448 Byte.

Die kombinierte CRC führt die XOR-Differenz der beiden Zustände weiter und stellt danach die zweite vollständige Prüfsumme wieder her. Seeds, Finalisierung, Integritätsregeln und die 1-KiB-Tabelle bleiben erhalten. Am gelinkten Cortex-M4-Code benötigt ein 256-Byte-Block 2.594 statt 2.848 Instruktionen, einschließlich der vorhandenen Profilfunktionen. Der isolierte Funktionscode wächst von 76 auf 84 Byte. Null und ein Byte kosten zwei beziehungsweise eine zusätzliche Instruktion; ab drei Byte ergibt sich ein Vorteil. Das sind Modellinstruktionen, keine gemessenen SPI-, Funk-, Energie- oder Startzeiten.

Die LCD-Versionszeile zeigt die vollständige Versionskennung als Zeilentext. Der zusätzliche Titel „App“ hatte die lange Testversion in den Scrollbarbereich verschoben. Die Detailseite bleibt erreichbar, OLED verwendet weiterhin seine bisherige Darstellung. 624 tatsächliche DE-/EN-Menüzeilen passen unter den unveränderten Breitenassertionen; die volle Kennung wird zusätzlich geprüft.

## Gebundene Identität

| Eigenschaft | Wert |
| --- | --- |
| Board / Ziel | LCD, nRF52832, ST7567 128 × 64; Z21 und S112 7.3.0 / FWID 0x0126 |
| Version / Counter | `2.22.0-DE4.4-t12` / **706** |
| Produktionseingaben | **732** |
| SourceID | `27c1e5f108244b485a3c50c46823957ff94ab1d65a0c7aa54b7a132cc28cd2c6` |
| BIN | **360.156 B** / `d83f22626cc9b9c2a1cadcf0aafebeed1dbfb017fca4f4f96b1a58fb8d68af84` |
| Tatsächliche Flashbelegung | **360.180 B** |
| Flashreserve | **12.556 B**, Mindestwert **12.288 B** |
| Heap-/Stack-Abstand | **2.048 B**, Mindestwert **1.536 B** |
| Reservierter Stack | **8.192 B**, unverändert |
| Engine | `5b1173b018589cf92f66d2d99e0e408f94c83c3275702cd7d584355bd2b254f8` |

Die BIN ist acht Byte kleiner als bei App705, die tatsächliche Flashbelegung wegen der Ausrichtung jedoch 16 Byte größer. Der Spielraum über den Gates beträgt 268 Byte Flash und 512 Byte Abstand. Einzelne Compilerrahmen oder modellierte Pfade beweisen keinen gemeinsamen Worst Case aus NFC, BLE, Timer, IRQ, FPU und S112. Der Stack darf daraus nicht verkleinert werden.

## Reproduktion und Prüfgrenzen

```bash
python3 -B tools/build_lcd.py \
  --mode development --version 2.22.0-DE4.4-t12 --counter 706 \
  --backend native \
  --sdk-archive /pfad/Nordic_SDK_Buildquellen_17_1_0_originaltools.tar.gz \
  --toolchain /pfad/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi \
  --output /neuer/pfad/app706 --stack-report --min-flash-reserve 12288
```

Für die bytegleiche Reproduktion den eingecheckten Versionsheader beibehalten. SDK-Archiv-SHA-256: `f726a4e717a0d8e00fe3de9f1e76b19a0c9646291de00097a75cda44c4bcd6d6`; Compiler-SHA-256: `a3c5b9d3b1d05160462b6c86e46f3a3471db314f6406f0e6a98973524ab00da3`.

`tools/qualification/run_app706_arm.py` bindet neun vorhandene ARM-Unterprüfer an genau diese Produktionseingaben und dieses BIN. `verify_signed_app706.py` prüft das zugehörige Nur-App-Paket mit zwei bestehenden Hostvalidatoren sowie echtem Z21/Nordic/Micro-ECC-Code im ARM-Modell. Der Signierer übernimmt ausschließlich die bestehende Projektkompatibilität und ersetzt keine physische DFU-Abnahme. Die privaten Pakete und Rohprotokolle gehören zur getrennten Arbeitsübergabe.

`tools/run_firmware_tests.py` kopiert auch die benötigten Buildwerkzeuge in seine isolierte Arbeitskopie. Der Unterrunner übergibt den neueren Prüfskripten ihre erforderlichen Ausgabeverzeichnisse. Auf Hosts mit ptrace-bedingt nicht verfügbarem LeakSanitizer gibt es einen ausdrücklich protokollierten Schalter `--disable-leak-sanitizer`; ASan und UBSan bleiben dabei aktiv. Ein solcher Lauf ist kein bestandener LeakSanitizer-Test.

Die historischen Hostharness wurden an die bestehenden Batterie-, UID-, Recovery- und Diagnose-Schnittstellen angeschlossen. Assertions und Negativkontrollen bleiben erhalten. Der Storage-Test verwendet jetzt die tatsächliche Runtime und prüft auch den gültigen Recovery-Selektor 3; Selektor 4 bleibt die ungültige Gegenprobe. Die Startupprüfung trennt den frühen schreibgeschützten Rückweg vom normalen Journalpfad.

Ein A/B-Vergleich auf demselben historischen synthetischen NOR-Abbild mit 1.081 Dateien bestätigt identischen Mount, alle Pfade, Nutzdaten, Raw128, Generation und Remount. Beide Engines benötigen beim Mount 4.841 Modell-Reads / 1.239.296 Byte / 29 Allokationen; beide lassen das Abbild unverändert und führen keine Program-/Erase-Versuche aus. Daraus folgt keine reale Zeit unter 600 Sekunden.

## Abschlussergebnis

Der endgültige Build besteht **222/222 Host-Testsuites ohne ausgelassene Suite** und **9/9 gebundene ARM-Gruppen**. Die ursprünglichen Fehlvorläufe und ihre Ursachen bleiben in der privaten Übergabe erhalten. ASan/UBSan wurden gemäß den vorhandenen Suites beibehalten; die ptrace-bedingt nicht verfügbare Leakprüfung ist nicht bewertet.

## Getrennte Ziele und verbleibende Praxis

App705 ist der zuletzt belegte physische LCD-Stand; App706 ist hier softwareseitig geprüft. Die fehlenden praktischen Recovery-, Wiederverbindungs-, Rücklese-, NFC- und Schlaf-/Wachbelege bleiben in der privaten Matrix stehen. Vorhandene erfolgreiche ältere Upload-/Batteriereihen werden nicht pauschal wiederholt. Ein einzelner linker/mittlerer/rechter Wippschalter ist die verbindliche Bedienvoraussetzung.

OLED ist kein Ergebnis dieses LCD-Pakets: Ein isolierter gemeinsamer const-Vergleich beseitigt zwar den alten Linkfehler, erreicht mit 472 Byte Abstand aber weiterhin nicht das 1.536-Byte-Ziel. Es gibt daraus kein OLED-Release oder OLED-OTA. Der private Web-Dateimanager beta.20 hat eigene Quellen, WASM-, Paket- und Browsernachweise. Zusätzliche Hauptmenükürzel und Gerätespielprofile bleiben ein gesonderter Entwicklungspunkt.
