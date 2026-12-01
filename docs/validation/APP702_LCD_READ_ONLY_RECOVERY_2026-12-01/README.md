# LCD App702 / DE4.4-t8: schreibgeschütztes Recovery und UID-Wiederholung

Stand: 1. Dezember 2026. **Softwaregeprüfte LCD-Entwicklung, noch kein physischer App702-Test.**
Privater Dateimanager, signierte Nur-App-Pakete und Signierschlüssel gehören nicht zu diesem öffentlichen Quellstand. OLED, Z21 und S112 werden nicht umgebaut.

## Bindung und Herkunft

`BUILD_BINDING.json` und `production-inputs.json` binden die 731 tatsächlichen Produktionseingaben, SourceID, BIN, Engine und das neue WASM-Profil.
Die öffentliche App701-Basis ist [6a7dc22](https://github.com/bluecyber81/pixl.js/commit/6a7dc22c41b3e1dee2c79e5f072dbd8e02e28315).
Die historischen Kennungen `10b0afdf38a309b750e82328563c0b82c9b03c01` (Build) und `3a5114173f3535aad3e99f9895c2ac8c789e0b41` (lokale Wiederherstellung) bleiben lokale Kennungen. Aus ihnen wird kein öffentlicher Commit-Link erzeugt. Die spätere öffentliche Sicherungsrevision bezeichnet denselben geprüften Produktionsbaum, nicht eine neue auf dem Gerät gemessene BIN-Identität.

## Verhalten

- Linke und rechte Taste werden vor Flash-Mount, Journal und Settings ausgewertet. Recovery sperrt externe NOR-Program/Erase-Funktionen früh und hält die Sperre während der Anwendung unveränderlich.
- PackedFS, VFS, Imports, Settings und DFU besitzen zusätzliche Sperren. Recovery führt weder Journal-Replay noch Reparatur, automatische Journalinspektion, Settingsladen oder automatisches Formatieren aus. `PXRO` meldet das Journal deshalb als **ungeprüft**, nicht als abwesend.
- Lesendes Öffnen, Backup und Schließen/Abbrechen lösen keine nachträgliche GC aus. Ein nicht mountbares Abbild wird als Fehler gemeldet, nicht als leeres erfolgreiches Backup. Bestehende Journaldateien werden unverändert mitgesichert.
- Ein redundanter Retentionmarker hält Recovery über unterstützte Neustarts und System-OFF-Wakeup fest. Vor Schlafen wird RAM-Retention geprüft; Fehler lassen das Gerät wach. Vollständiger Stromverlust ist keine garantierte Marker-Retention; dann beim Start erneut beide Tasten verwenden.
- Ausstieg benötigt eine neu sichtbare Bestätigungsseite und eine frische Mitte-Geste. Busy, alte Ereignisse und zurückkehrender Reset werden geprüft. Die aktive HAL-Sperre wird im laufenden Programm nie gelöst.
- Datei-Amiibo und AmiiboLink behalten bei gescheiterter automatischer UID-Erneuerung die alte Figur. DE/EN-Hinweise erlauben einen erneuten Versuch oder das Behalten der Figur. Timer-/Speicherfehler benötigen keinen zusätzlichen Dialog-Heap oder Timer. App701s begrenzte RNG-Wiederholung bleibt bestehen.

## Reproduktion

Die gepinnten Bauwerkzeuge entsprechen `tools/build_lcd.py`; `version.inc.h` nicht neu erzeugen:

```bash
python3 -B tools/build_lcd.py --mode development --version 2.22.0-DE4.4-t8 --counter 702 --backend native --sdk-archive ../toolchains/Nordic_SDK_Buildquellen_17_1_0_originaltools.tar.gz --toolchain ../toolchains/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi --output ../pruefung/app702 --stack-report --min-flash-reserve 12288
```

BIN SHA-256: `f374c034bbcdcb3f92b79b9a72d85a3202060498ae368982f627b52c7eb720bf`.
8192 Byte Stackreservierung, 12300 Byte Flashreserve und 1600 Byte statischer Heap-/Stack-Abstand. Die ursprünglichen Mindestgrenzen sind unverändert. Bei einem fehlgeschlagenen Budget erlaubt der Builder nur gesondert bezeichnete ELF/MAP-Diagnostik, keinen BIN/HEX-Export.

Das getrennte neue WASM wird mit `web/scripts/build-capacity-app702.py` und den Werkzeugpins in `web/third-party/packed-simulator-app702/SOURCE_BINDING.json` reproduziert. Alte WASM-Profile bleiben bytegleich. Das Modul hat keine Hostimporte.

## Gezielte Qualifikation

- Tatsächlicher PackedFS/VFS/Persist-Code auf NOR: 14 Szenarien und 5 wirksame Negativkontrollen, darunter volle/beschädigte Medien, Journalzustände, Speicher-/Lesefehler, Reader-Close/Abort sowie 52 Bilder unterbrochener Schreibvorgänge; unveränderte vollständige 2-MiB-Abbilder und null Program/Erase im Recovery.
- Tatsächliche HAL mit modellierten SPI-Registern: 32 Lebenszyklus-/Fehlerkombinationen; jeweils 512 blockierte Schreib-/Löschversuche und 3 wirksame Negativkontrollen.
- Frühauswahl/Settings, tatsächliche VFS-Drahtantwort, DFU-Verbot, Retention-/Sleep-/Wake- und UI-Eingangsgrenzen separat geprüft. Vorhandene Normalmodus-Persistenz-, Gruppen-, GC-, Manifest- und SPI-Tests wurden gezielt wiederholt.
- Host-UID: 32 positive und 8 wirksame Negativfälle; Recovery-UI 10 + 3, Retention/Sleep/Wake 12 + 4. ASan/UBSan aktiv; LeakSanitizer wegen der Hostumgebung deaktiviert und durch explizite Allokatorbilanzen ergänzt.
- Endgültiges ARM-ELF: 4 UID- und 6 Recovery-Frames in DE/EN geprüft. Modelle ersetzen keine LCD-Pixel-, Funk-, NFC- oder Strommessung.
- Exaktes ausgeliefertes WASM gegen natives Modell: 64 vollständige Abbilder, darunter 52 unterbrochene; 62 lesbar, leeres und beschädigtes Medium korrekt abgewiesen, zusätzlich Close/Abort/OOM/Lesefehler und Negativkontrollen. Null Program/Erase und bitgleiche Medien im Recovery.

Neue Tests sind als neue bzw. aus dokumentierten Semantiken rekonstruierte Qualifikation bezeichnet; sie werden nicht als historisch byteidentische Testskripte ausgegeben. Die vollständigen Rohprotokolle und privaten Webtests liegen in der gemeinsamen privaten Übergabe.

## Offene physische Prüfungen

App701s Start-/Diagnose- und grundlegender NFC-Besitzerbefund bleibt gültig. App702 selbst ist noch nicht auf Chris' LCD geprüft. Insbesondere Recovery-Einstieg/Backup/Ausstieg/Schlaf-Wakeup und neue UID-Hinweise bedürfen einer gezielten Bedienbeobachtung. Der globale Stack-Maximalbedarf unter IRQ/FPU/S112 und reale Stromaufnahme bleiben offen; 8192 Byte werden beibehalten. SPI/CRC bleiben unverändert: der isolierte Unroll-Versuch ist kein angenommener Produktgewinn. Keine Gerätefehler oder beschädigten Echtdaten werden für Modellprüfungen erzeugt.
