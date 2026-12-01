# LCD App703 / DE4.4-t9 — Fortsetzung vom 1. Dezember 2026

Diese Quelle baut auf der öffentlichen App702 `560f65f7edb00575c1f0f1d830e8001092ea8f9d` auf. Sie enthält eine kompakte, bytegleiche Standard-Tag-Initialisierung und lokale LCD-Akkudetails. Die bereits qualifizierte Recovery-Sperre und UID-Fehlerbehandlung bleiben erhalten. Private Webquellen, eine signierte OTA und Signierschlüssel gehören nicht zu diesem öffentlichen Quellcheckpoint.

## Konkreter Build

| Kennung | Wert |
| --- | --- |
| Board / Version / Counter | LCD / `2.22.0-DE4.4-t9` / 703 |
| SourceID | `812dd391d3e510c4e19f45e1785a69b6c5cd64377f0e6a58e39581601261c5b1` |
| Produktionsdateien | 732 |
| BIN | 359604 Byte |
| BIN-SHA-256 | `5d9a23d29a95194c6f99e61e45b39524c70f54b4f9ba9e224d54a71fdc4fd7e1` |
| Flashreserve | 13132 Byte, unveränderte Mindestgrenze 12288 |
| Statischer Heap-/Stack-Abstand | 1600 Byte, unveränderte Mindestgrenze 1536 |
| Reservierter Stack | 8192 Byte |
| Engine | `4162e0d97331e85a6213d94bccec61b4a1c7b1c56633ad74bb9dce3a4c958579` |
| Passendes WASM | bestehendes `lfs-capacity-app702.wasm`, SHA `33d89ca50485a174b01db8522d40230f542a6cd7f9cb5580ba3c93219690b2f8` |

`PRODUCTION_BINDING.json` und `production-inputs.json` binden die Angaben. 15 Produktionsdateien wurden geändert bzw. hinzugefügt. PackedFS/LittleFS, SPI, CRC, SDK, S112, Bootloader und Budgetgrenzen sind unverändert. **OLED erhält keine neue Build- oder Geräteabnahme.**

## Was geändert wurde

Das bisherige Standard-NTAG-Objekt umfasst 2178 Bytes, von denen 27 ungleich null sind. Die LCD-Fassung initialisiert dieselben Bytes direkt im bestehenden Zielpuffer. Der alte NFC-/Speicherbesitzer muss zuvor seinen Abschluss bestätigen; ein Fehlschlag darf die bestehende Figur nicht verändern. Nicht-LCD verwendet weiter den ursprünglichen konstanten Initialisierer. Das unveränderte Golden im Test stammt aus dem tatsächlich ausgelieferten App702-ELF, nicht aus der neuen Initialisierungsfunktion.

Der isolierte Budgetkandidat spart 1776 Flashbytes. Mit der neuen Akkuseite und eigener App703-Kennung bleibt die Gesamtfirmware **832 Byte kleiner als App702**. Das ist keine Messung der Startzeit, Geschwindigkeit oder Stromaufnahme.

Unter **Einstellungen → Akkudetails / Battery details** erscheinen Roh-/Filterspannung, ein begrenztes Probenalter beim Zeichnen und LiPo-/VDD-Modus samt Ladeflag. Mitte zeichnet das Momentbild neu; Links kehrt zurück. Kein neuer ADC-Auftrag und kein neuer Timer. Für den zusätzlichen Eintrag verwendet die vorhandene Menüliste im verlinkten Modell 16 Byte mehr Heap, vollständig nach Cleanup freigegeben. Die Detailsansicht selbst benötigt keine neue View-/Dialogallokation. Weitere Angaben und genaue Altersgrenzen: [Akkuprüfung](../APP703_LCD_BATTERY_2026-12-01/README.md).

## Reproduzierbar bauen

ARM GNU 12.2.Rel1: Compiler-SHA `a3c5b9d3b1d05160462b6c86e46f3a3471db314f6406f0e6a98973524ab00da3`.
Nordic-SDK-17.1.0-Archiv: SHA `f726a4e717a0d8e00fe3de9f1e76b19a0c9646291de00097a75cda44c4bcd6d6`.
`version.inc.h` nicht neu erzeugen. Der Builder verwendet die unveränderte Eingabe und eine temporäre SDK-Kopie mit dem gebundenen NVIC-Override.

```bash
python3 -B tools/build_lcd.py --mode development --version 2.22.0-DE4.4-t9 --counter 703 --backend native --sdk-archive ../toolchains/Nordic_SDK_Buildquellen_17_1_0_originaltools.tar.gz --toolchain ../toolchains/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi --output ../pruefung/app703 --stack-report --min-flash-reserve 12288
```

## Gezielte Prüfungen

```bash
ASAN_OPTIONS=detect_leaks=0 python3 -B fw/tests/de3/test_default_ntag_compact_app703.py --out ../pruefung/default-tag
ASAN_OPTIONS=detect_leaks=0 python3 -B fw/tests/de3/test_battery_details_app703.py --out ../pruefung/battery-cache
ASAN_OPTIONS=detect_leaks=0 python3 -B fw/tests/de3/test_battery_ui_app703.py --out ../pruefung/battery-ui
ASAN_OPTIONS=detect_leaks=0 python3 -B fw/tests/de3/test_space_caller_costs_app703.py --out ../pruefung/space-callers --sanitize
```

Die genaue CLI der Defaultprüfung wird durch `--help` ausgewiesen. ARM-Prüfungen benötigen Python mit Unicorn 2.1.4 und den ARM-binutils-Pfad. Neue portable Prüfer haben ausdrückliche Build-/Toolchain-Eingaben:

```bash
python -B tools/qualification/run_app703_arm.py --build ../pruefung/app703 --baseline-build ../pruefung/app702 --toolchain ../toolchains/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi --out ../pruefung/app703-arm
python -B fw/tests/de3/check_battery_details_elf.py ../pruefung/app703 --out ../pruefung/app703-battery-arm --negative
python -B fw/tests/de3/check_lcd_device_test_app703_elf.py ../pruefung/app703 --out ../pruefung/device-test.json --frames ../pruefung/device-test-frames
```

Die neun ARM-Gruppen prüfen Stack-Wasserstand/Serializer, ersten Menüstart, AES/NTAG/AmiiboLink, BLE-Link, Batch-Read, UID-Hinweis, Recovery-UI, Build/Fault sowie Default-/RNG-Pfade. Die tatsächlichen öffentlichen Erzeugungs-/UID-Funktionen werden gegen das App702-ELF verglichen: alle 2178 Tagbytes identisch, Fehler behalten das alte Objekt. Beobachtete Stackkosten ab Funktionseintritt bleiben 2496 Byte für Figurenerzeugung, 2552 für manuelle UID und 2544 für Zufalls-UID. Verschachtelte IRQ/FPU/S112-Last ist nicht enthalten.

Zwei Hostprüfer und die gebundenen Z21-ARM-Modelle können die separat erhaltene signierte Nur-App-ZIP prüfen. `tools/qualification/verify_signed_app703.py --help` verlangt OTA, finalen Build, gebundenes Boot-ELF/BIN, S112-Archiv und bekannte App701-/702-BINs explizit. Die drei alten Z21-Prüfmodelle sind unverändert samt Hashbindung enthalten; kein privater Schlüssel wird gelesen. Hostprüfer teilen sich `cryptography`, das verlinkte Z21-Modell verwendet Nordic/Micro-ECC. Der Init-Test ist kein vollständiger Funk-/Flashablauf.

## Platzabfragen und unveränderte Integrität

Der neue Hosttest zählt die beiden tatsächlichen PackedFS-Aufrufstellen von `lfs_fs_size` getrennt als `reserve` und `pfs_space`. In 24 synthetischen Fällen werden Gruppenbreite 1/8, Anzeigehäufigkeit 0/1/3 und Normal-/Recovery-Lesen verglichen. Ganze 2-MiB-Abbilder, Program-/Erase-/Sync-Zahlen, Dateibytes und Raw128 bleiben innerhalb derselben Gruppierung identisch. Keine Produktionsinstrumentierung, kein freier-Platz-Cache und keine entfernte Reserve- oder CRC-Prüfung.

Eine statt drei modellierter Anzeigen pro Schreibschritt ergibt bei 13 synthetischen Dateien / 8528 Byte und Achtgruppen 989 statt 1109 NOR-Leseaufrufe. Das ist **keine Behauptung über die tatsächliche Browser-Abfragehäufigkeit**. Der Test besitzt auch nicht den zusätzlichen VFS-Mount-Seitencache. Reale Uploadzeit und Stromverbrauch bleiben separat zu messen.

## Stand der Hardwarebelege

Letzter mitgeteilter realer Gerätestand bleibt App701/beta.13: Start/Diagnose und ausdrückliche NFC-Besitzerbestätigung. App700/beta.11 besitzt die getrennt berichteten realen 13-Dateien-Normal-/Abbruchtests. **App702 und App703 haben aus dieser Arbeit keinen physischen Gerätenachweis.** Keine Datei wurde auf Chris’ Gerät geschrieben, kein Flash-/Format-/GC-Versuch ausgeführt. Historische signierte Archive bleiben unverändert.

Nächster gesunder Bedienablauf: neue Akkuseite ansehen; bei der ohnehin vorgesehenen neuen Recovery-Prüfung früh auswählen, vollständige lesbare Sicherung tatsächlich speichern, bewusst aussteigen und Sleep/Wake beobachten. Künstliche Fehler gehören nur in die Modelle. Der exakte App701/beta.13-Transfervergleich und das Ziel 1081 Dateien unter 600 Sekunden bleiben offen; kein Downgrade oder Großlauf wird dafür automatisch ausgeführt.
