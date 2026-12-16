# Allmiibo LCD-Bootloader Z21

## App733 Final · Z21 und S112 7.3.0

**App733 Final ist die aktuelle LCD-Version.** Von App732 oder App730 kannst du auf einem passenden LCD direkt wechseln. Überspringe App731. Meldet die Diagnose bereits das passende App733-Profil mit `2.22.0-DE4.6-t16` und Zähler **733**, genügt es, die Verbindung zu trennen und den Dateimanager neu zu laden. Die signierte App733-ZIP ist seit dem Test unverändert.

Die Nur-App-ZIP ist für ein ST7567-LCD mit nRF52832, eingerichtetem Packed LittleFS (PFS1), Z21 und S112 7.3.0 (`0x0126`) bestimmt. Bootloader, Funksoftware und Speicherlayout bleiben unverändert.

**Vor dem Update** · Sichere Laufwerk E einschließlich der Metadaten und prüfe die Sicherung. **Z21 sperrt nach dem Update den normalen Rückweg zu App732 und älteren Versionen.** Halte bei einer Warnung, unbekannter Hardware, unklarem Speicherformat oder unvollständiger Wiederherstellung an.

[LCD prüfen](https://bluecyber81.github.io/pixl.js/?workspace=update&dfuPackage=de4.6-app733-lcd-app) · [Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#app733) · [Nur-App-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip)

**Älterer Bootloader auf PFS1** · Das [zweistufige Android-Komplettpaket](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) installiert zuerst S112 7.3.0 und Z21, dann App733. Nur für passende LCDs vor Z21 mit passendem Projektschlüssel und Speicherlayout. Prüfe vorab [alle Voraussetzungen und beide Schritte](https://bluecyber81.github.io/pixl.js/guide/index.html#android-app733). Paketintegrität und beide Signaturen wurden geprüft. Ein physischer Test mit einem älteren Bootloader steht aus.

Kompatibel sind ausschließlich ST7567-LCDs mit eingerichtetem PFS1, nRF52832, 512 KiB Flash, 64 KiB RAM, Bootloader bei `0x77000`, MBR-Parametern bei `0x7E000`, DFU-Einstellungen bei `0x7F000`, passendem Projektschlüssel, Bootloader-Zähler unter 21, App-Zähler unter 733 und S112-Kennung `0x0103` oder `0x0126`. Lass beide Schritte und Neustarts in der Android-DFU-App vollständig durchlaufen. Prüfe danach Z21, S112 7.3.0, App733 und PFS1.

### English

The application-only ZIP requires an ST7567 LCD with nRF52832, mounted Packed LittleFS (PFS1), Z21 and S112 7.3.0 (`0x0126`). The bootloader, radio stack and storage layout stay unchanged.

**Before updating** · Back up drive E including metadata and verify the backup. **Z21 blocks a normal downgrade to App732 or earlier after the update.** Stop on a warning, unknown hardware, uncertain storage layout or incomplete restore.

[Check LCD](https://bluecyber81.github.io/pixl.js/?workspace=update&dfuPackage=de4.6-app733-lcd-app) · [Guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app733) · [Application-only ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip)

**Android · ST7567 · PFS1** · [S112 7.3.0 + Z21 + App733](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) requires a compatible nRF52832 with 512 KiB flash, 64 KiB RAM, bootloader at `0x77000`, MBR parameters at `0x7E000`, DFU settings at `0x7F000`, a matching project signing key, bootloader counter below 21, application counter below 733 and S112 FWID `0x0103` or `0x0126`. Check [all requirements](https://bluecyber81.github.io/pixl.js/guide/en.html#android-app733) first. Use Nordic's Android DFU app and allow both stages and restarts to finish. Verify Z21, S112 7.3.0 (FWID `0x0126`), App733 and mounted PFS1 after reconnecting. Use the application-only ZIP when Z21 and S112 7.3.0 are already installed. Package integrity and both signatures were verified. A physical update on a pre-Z21 LCD remains untested.

## SPIFFS · App719

**SPIFFS** · Das [App719-Migrationsset](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) entpacken und die [Erstumstellung mit PREP600 und App719](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs) inklusive Raw128-Vergleich, Wiederherstellung und Prüfung abschließen. Erst dann App733 als Nur-App installieren. Die DFU-ZIPs selbst bleiben gepackt. Bei unbekanntem Speicher oder unvollständiger Wiederherstellung anhalten. Kein erneutes Formatieren eines eingerichteten PFS1.

**SPIFFS** · Extract the [App719 migration kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) and complete the [PREP600 and App719 migration](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs), including Raw128 verification, restore and comparison, before installing the App733 application-only ZIP. Keep the DFU ZIPs intact. Stop on unknown storage or incomplete restore. Do not initialize existing PFS1 again.

[Komplett-DFU mit S112, Z21 und App719](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) · [Signierte Systemphase S112 und Z21](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_NUR_SYSTEM.zip) · [Voraussetzungen und Paketwahl](../docs/INSTALLATION.md)

Z21 zeigt auf dem Allmiibo LCD bei einer fortgesetzten DFU-Übertragung wieder „Receiving...“ an. Ein Handy kann nach einem Verbindungsabbruch das bereits angenommene Init-Paket weiterverwenden. In diesem Fall wechselt die Anzeige beim ersten bestätigten Datenobjekt von „Ready“ auf „Receiving...“. Weitere Objektmeldungen lösen keinen erneuten Bildaufbau aus. Fehlertexte und Abschlussanzeigen bleiben erhalten.

Der Produktionspatch von Review 2 ändert ausschließlich `fw/bootloader/src/main.c`. Der Hash dieser Datei ist `19c0fdd1894d490d49142e20bd19a5273a8cbb4fb4baa558fed1addd7d9b5b7d`. Die gespeicherten Zwischenstände liegen wie in Z20 alle 65.536 Byte. Beide Bootloader verwenden das Nordic-Einstellungsformat 2 und denselben öffentlichen Signaturprüfschlüssel. Die neue signierte Systemphase hat den DFU-Bootloaderzähler 21 und enthält Nordic S112 7.3.0, FWID 0x0126.

## Nachbauen

Der Befehl mit `--prepare` erstellt ein eigenständig baubares Verzeichnis aus den Z21-Änderungen und den gemeinsamen Dateien von Z20 und Z19. Beim Kopieren wird jeder gebundene SHA-256-Wert überprüft. `SOURCE_BINDING.json` bindet die 23 Produktionsdateien und die erwarteten ARM-Bytes. `TEST_BINDING.json` erfasst die Testwerkzeuge und die verwendeten Fixtures. Der gemeinsame Builder stammt aus Z19 und prüft die Bindungen des aktuellen Verzeichnisses.

```sh
python3 -B build.py --prepare /tmp/allmiibo-z21
cd /tmp/allmiibo-z21
python3 -B build.py --check
python3 -B build.py --mode native --toolchain "$ARM_TOOLCHAIN" --sdk-archive "$SDK_ARCHIVE" --stack-report
python3 -B tests/run_offline.py --output _checks
```

Der native Build braucht Arm GNU 12.2.Rel1 und das im Builder festgelegte Nordic-SDK-17.1.0-Archiv. Die Firmware wurde zweimal sauber gebaut. Der BIN-Payload mit 26.932 Byte und das HEX stimmen bei beiden Builds bytegenau überein. Der Bootbereich umfasst 28.672 Byte. Davon bleiben 1.740 Byte frei. Der gepolsterte Bootbereich hat SHA‑256 `d3f9da7c477ce56a38d4458585222bffca793fddf614f54937012e4819d717fb`.

Der Linker reserviert 4.096 Byte Stack. GCC nennt 528 Byte für den größten einzelnen Stackframe. Die tatsächliche Spitzenauslastung mit Aufrufketten und Interrupts ist offen. Der ARM-Test vergleicht den LCD-Bildpuffer einer fortgesetzten mit dem einer frisch gestarteten Übertragung. Bei 101 Objektmeldungen zählt er einen Bildaufbau. Der Streamtest kann die signierte Systemphase separat prüfen.

```sh
python3 -B tests/check_resume.py sd_bl.bin aba8a0bedb8ad8cef3a00cdb865bdaaa8d7af0ed7daef4888c1ec6e4192694d0 system-resume.json
```

Mit den 125.000 Systembytes wurden Unterbrechungen bei 40, 65.576 und 122.920 Byte modelliert. Der jeweils gespeicherte Stand lag bei 0, 65.536 und 65.536 Byte. Der Test vergleicht am Ende alle Daten byteweise. Die Prüfung am echten LCD und ein unterbrochener Handytransfer mit installiertem Z21 stehen aus. Beim ersten Wechsel von Z20 empfängt zunächst Z20 die Systemphase. Erst nach deren Aktivierung läuft Z21.
