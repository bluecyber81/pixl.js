# Allmiibo LCD-Bootloader Z21

## App733 · Z21 und S112 7.3.0 bleiben unverändert

**App732 bleibt die stabile LCD-Version.** App733 (`2.22.0-DE4.6-t16`, Zähler 733) ist ein freiwilliger Test für das ST7567-LCD mit nRF52832, Z21, S112 7.3.0 und bereits eingerichtetem Packed LittleFS (PFS1). **Z21 sperrt nach dem Wechsel die Rückkehr auf App732.**

Die [Nur-App-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) aktualisiert ausschließlich die Anwendung. Sie enthält weder Bootloader noch SoftDevice und stellt keinen SPIFFS-Speicher um. Sichere Laufwerk E einschließlich der Metadaten und prüfe die Sicherung. Verbinde das LCD in der Dateiübertragung. Wähle im Dateimanager „Gerät aktualisieren → LCD für App733 prüfen“. Halte bei einer Warnung an. [Anleitung für App733](https://bluecyber81.github.io/pixl.js/guide/index.html#app733)

**App733 test release.** The [application-only update](https://bluecyber81.github.io/pixl.js/guide/en.html#app733) requires an ST7567 LCD with nRF52832, Z21, S112 7.3.0 and mounted PFS1. It leaves the bootloader and radio stack unchanged. Back up drive E, verify the backup and [check the LCD](https://bluecyber81.github.io/pixl.js/?workspace=update&dfuPackage=de4.6-app733-lcd-test) first. Z21 blocks reverting to App732.

## Z21 · App732 Final

Das System bleibt bei **Z21 und S112 7.3.0**. Bei installiertem Z21, FWID `0x0126` und eingerichtetem PFS1 genügt für eine ältere Anwendung das [Nur-App-Update](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip). App730 kann direkt auf App732 wechseln. App731 überspringen.

**Älterer Bootloader auf PFS1** — Das [zweistufige Android-Komplettpaket](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) ist ausschließlich für nachweislich passende Geräte vor Z21 mit Projektschlüssel und kompatiblem Speicherlayout vorgesehen. [Voraussetzungen und beide Schritte](https://bluecyber81.github.io/pixl.js/guide/index.html#android-app732). Die Archiv- und Signaturprüfung erfolgte per Software. Ein entsprechendes Altgerät stand für den Flash-Test nicht zur Verfügung.

**Android · ST7567 · PFS1** — [S112 7.3.0 + Z21 + App732](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) requires a compatible nRF52832 with 512 KiB flash, 64 KiB RAM, bootloader at `0x77000`, a matching project signing key, bootloader counter below 21, application counter below 732 and S112 FWID `0x0103` or `0x0126`. Check [all requirements](https://bluecyber81.github.io/pixl.js/guide/en.html#android-app732) first. Use Nordic's Android DFU app and allow both stages and restarts to finish. Verify Z21, S112 7.3.0 (FWID `0x0126`), App732 and mounted PFS1 after reconnecting. Use the application-only ZIP when Z21 and S112 7.3.0 are already installed. No physical pre-Z21 device test yet.

## Archiv und SPIFFS-Umstellung mit App719

Für die Umstellung von SPIFFS auf PFS1 dient das [Migrationsset für App719](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip). Entpacke das Set und folge der Anleitung. Die darin enthaltenen DFU-ZIPs bleiben gepackt. Das Komplettpaket für App732 setzt ein bereits eingerichtetes PFS1 voraus.

For the initial SPIFFS conversion, extract the [App719 migration kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) and follow its instructions. Keep the DFU ZIPs inside it intact. The App732 combined package requires an existing PFS1 volume.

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
