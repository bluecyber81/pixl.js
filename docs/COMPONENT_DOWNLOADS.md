# Downloads für Firmware, Bootloader und Nordic S112

**App732 bleibt die stabile LCD-Version.** App733 (`2.22.0-DE4.6-t16`, Zähler 733) ist ein freiwilliger Test für das ST7567-LCD mit nRF52832, Z21, S112 7.3.0 und bereits eingerichtetem Packed LittleFS (PFS1). **Z21 sperrt nach dem Wechsel die Rückkehr auf App732.** Sichere Laufwerk E einschließlich der Metadaten und prüfe die Sicherung. Verbinde das LCD in der Dateiübertragung. Wähle im Dateimanager „Gerät aktualisieren → LCD für App733 prüfen“. Halte bei einer Warnung an.

## Aktuelle Downloads

| Paket | Download und Verwendung |
| --- | --- |
| LCD App733 · Test | [Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#app733) · [Nur-App-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) · [Bauquellen und Kataloggenerator](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/Allmiibo_LCD_App733_Erweitert_Quellcode.zip) |
| Color Studio 3.70.3-beta.1 · Beta | [Web](https://bluecyber81.github.io/pixl.js/) · [Alle Pakete](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/) · [Handy-Starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/mobile/index.html) · [Webquellen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/Allmiibo_Dateimanager_3_70_3-beta_1_Quellcode.zip) · [SHA256SUMS.txt](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/SHA256SUMS.txt) |
| LCD App732 Final für PFS1, Z21, S112 7.3.0 | [Release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732) · [Nur-App-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · [Quellcode](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_LCD_App732_Erweitert_Quellcode.zip) |
| Ältere kompatible PFS1-LCDs vor Z21 | [Komplettpaket App732 für Android](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) · [Voraussetzungen](https://bluecyber81.github.io/pixl.js/guide/index.html#android-app732) |
| SH1106 · S112 7.2.0 | [OLED App88 / Test 8](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip) |
| Color Studio 3.70.2 · stabil | [Alle Pakete](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/) · [GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2) |
| Windows, Handy und Webquellen | [Windows-Portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Public_Portable.zip) · [Handy-Starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/mobile/index.html) · [Webquellen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Quellcode.zip) · [SHA256SUMS.txt](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/SHA256SUMS.txt) |
| SPIFFS über App719 auf PFS1 umstellen | [App719-Migrationsset entpacken](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · [SPIFFS-Vorbereitung, geprüfte Sicherung und Wiederherstellung](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs) |

Das Migrationsset entpacken und der Anleitung folgen. Nur die darin enthaltenen DFU-ZIPs sind zur Übertragung bestimmt. Das App732-Komplettpaket setzt ein eingerichtetes PFS1 voraus.

**App730 lässt sich direkt auf App732 aktualisieren. Überspringe App731.** Wer bereits `2.22.0-DE4.6-t15` mit Zähler 732 hat, kann die installierte Anwendung behalten. Trenne die Verbindung und lade den Dateimanager neu.

**Color Studio 3.70.2** erkennt App731 und App732. Die Diagnose prüft Version, Zähler, LCD-Kennung, Quell-ID, Z21, S112 und Speicherprofil. Sie warnt bei App731 vor dem Speichern über AmiiboLink und bietet für App732 acht freiwillige Prüfungen an. Der Vergleich der gemeldeten Kennungen ersetzt keine Prüfsumme der installierten Anwendung.

- **Figurenkatalog** — Sichere eine vorhandene Datei vor dem Ersetzen. Lege die [optionale Katalogdatei](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) direkt als `E:/amiidb.pxc` ab. Eine bereits vorhandene identische Katalogdatei kann bleiben. Die Schrift ist integriert. `E:/battery.cal` gehört zum jeweils kalibrierten LCD.

**Archiv** · [App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730) · [Color Studio 3.70.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [Downloads für 3.70.1](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/)

## Archiv · ältere LCD-Komponenten

| Früheres Paket | Originaldownload |
| --- | --- |
| Frühere LCD-App DE4.2 / App680 für ST7567, PFS1, Z21 und S112 7.3.0. Das Gerät meldet DE4.2-b2. | [App-ZIP fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_NUR_APP.zip) · [Prüfergebnisse](validation/DE4_2.json) |
| LCD-Testversion DE4.3-b3 / App684 für ST7567, PFS1, Z21 und S112 7.3.0 | [Signierte App fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de4.3-b3-lcd-test1/Allmiibo_LCD_DE4_3_b3_App684_NUR_APP_TEST.zip) · [Testrelease](https://github.com/bluecyber81/pixl.js/releases/tag/de4.3-b3-lcd-test1) |
| Frühere LCD-Freigabe DE3.81 / App654 | [App654 im Archiv](https://github.com/bluecyber81/pixl.js/releases/tag/de3.81). Für PFS1, Z19/Z20/Z21 und S112 7.3.0. |
| Frühere Windows-Testversion 3.68.0-beta.4 und Quellcode | [Windows-Portable](https://github.com/bluecyber81/pixl.js/releases/download/web3.68.0-beta.4/Allmiibo_Dateimanager_3_68_0-beta_4_Portable.zip) · [Web-Release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.68.0-beta.4) |
| Historisches Prüfpaket zu DE4.2 | [App680 einschließlich BIN und HEX](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_Pruefpaket.zip) · [Prüfergebnisse](validation/DE4_2.json) |
| Historische LCD-Teststände DE3.87 / App660 und DE3.88 / App661 | [App660](https://github.com/bluecyber81/pixl.js/releases/tag/de3.87-lcd-test1) · [App661](https://github.com/bluecyber81/pixl.js/releases/tag/de3.88-lcd-test1) |
| Stabile Geräte-App für ein kompatibles LCD mit eingerichtetem PFS1, Z19 und S112 7.3.0 | [DE3.75 / App648 – App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_LCD_DE3_75_648_NUR_APP.zip) |
| Flash-Kennung auf einem LCD mit PFS1, Z19 und S112 7.3.0 auslesen | [DE3.79 / App652 – signierte App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.79/Allmiibo_LCD_DE3_79_652_NUR_APP.zip). Die Geräte-App liefert die beim Einrichten des Speichers gelesene JEDEC-Kennung. [Prüfstand](validation/DE3_79.json) |
| Neue Akkuanzeige auf einem LCD mit PFS1, Z19 und S112 7.3.0 | [DE3.77 / App650 – signierte App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.77/Allmiibo_LCD_DE3_77_650_NUR_APP.zip). Größere Ziffern, acht Akkusegmente und Ladeblitz. [Prüfstand](validation/DE3_77.json) |
| Neue LCD-Funktionen auf einem Gerät mit PFS1, Z19 und S112 7.3.0 erproben | [DE3.76 / App649 – signierte App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.76/Allmiibo_LCD_DE3_76_649_NUR_APP.zip). Die Gerätedatenbank enthält die Figuren „Junger Link“ und „Junge Zelda“. Alle sieben Kirby-Air-Riders-Figuren haben ein LCD-Bild. [Prüfstand](validation/WEB3_54_0.json) |
| Kompatibles LCD mit älterem Bootloader und erfüllten [Systemvoraussetzungen](INSTALLATION.md) | [Android-Kombipaket für S112 7.3.0, Z19 und DE3.75 / App648](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_LCD_S112_7_3_0_Z19_DE3_75_648_KOMPLETT.zip) |
| Geräteprüfung zu DE3.75 / App648 | [Prüfumfang und Prüfsummen](RELEASE_DE3_75.md) |
| Gesamtübergabe für ChatGPT oder eigene Prüfung | [Prüfpaket für App648, Z19 und Dateimanager 3.52.1](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_DE3_75_App648_Z19_Web3_52_1_ChatGPT_Pruefpaket.zip) |

## Archiv · DE3.72 / App645 and file manager 3.48.1

The LCD test application restores the selected data slot and the figure last viewed in the detail screen. Four English and German game notes for Mipha and Urbosa have been corrected. File manager 3.48.1 adds App645 to the local capacity check. [Changes and validation](https://github.com/bluecyber81/pixl.js/releases/tag/de3.72) · [Open the file manager](https://bluecyber81.github.io/pixl.js/)

| Starting point on the LCD device | Download |
| --- | --- |
| Packed LittleFS is set up and Z19 and Nordic S112 7.3.0 are installed | [DE3.72 application only](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_DE3_72_645_NUR_APP.zip) |
| Compatible nRF52832 LCD, matching flash layout and working Secure DFU with the matching key. Bootloader counter below 19 and S112 FWID 0x0103 or 0x0126 | [Full S112 7.3.0, Z19 and DE3.72 package](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_S112_7_3_0_Z19_DE3_72_645_KOMPLETT.zip). Complete both stages with **nRF Device Firmware Update** on Android. |
| Older SPIFFS device to be migrated | [DE3.30-PREP / 600 preparation application](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_SPIFFS_DE3_30_PREP_600.zip). Back up existing files. Before switching the system, verify the complete Raw128 backup against the source device and run the local capacity check. [LittleFS migration guide](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs) |

The guide lists board and counter requirements. Initializing LittleFS erases the old E: drive. Restore the verified backup and complete the final comparison against the device. [Installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html) · [Windows, sources and ChatGPT review kit](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.1)

## Archiv · Komponentenstand vom 9. November 2026

| Gesucht | Paket oder Quelle |
| --- | --- |
| Firmware für ein bereits passendes LCD-Allmiibo mit PFS1, Z19 und S112 7.3.0 | [DE3.65 / 637, gerätegeprüft](https://github.com/bluecyber81/pixl.js/releases/tag/de3.65). Die ZIP aktualisiert die Anwendung. |
| Damalige LCD-Testversion für die Rückkehr zur Figur | [DE3.71t1 / 644, Testversion](https://github.com/bluecyber81/pixl.js/releases/tag/de3.71t1) mit verbesserter Rückkehr und Schlafmodus. [Signierte App-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_DE3_71t1_App644_NUR_APP_SIGNIERT.zip). |
| Frühere LCD-Testversion DE3.67 / 639 | [Archivierte App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.67/Allmiibo_LCD_DE3_67_639_NUR_APP.zip) · [Versionshinweise und Geräteprüfung](RELEASE_DE3_67.md). |
| Dateimanager oder Prüfpaket für die Entwicklung | [Web 3.48.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.0) enthält die portable Version, den Webquellcode und ein separates Prüfarchiv mit App- und Bootloader-Artefakten. |
| Z19 nachbauen oder den DFU-Wiederanlauf prüfen | [Z19-Quellen, Bauanleitung und Tests](../bootloader-z19/README.md). Die Diagnose kann den eingebauten Stand über den Zähler und die Prüfsumme des Bootbereichs zuordnen. |
| Nordic S112 7.3.0 | [Referenzdistribution und Lizenz](../softdevice-s112/README.md). Das Nordic-Archiv enthält die HEX-Datei, die Programmierschnittstelle und die Herstellerhinweise. |

Für ein Gerät mit SPIFFS oder anderem Speicherlayout gilt die [Migrationsanleitung](MIGRATION_PFS1.md). Für die Wahl zwischen den App-Paketen siehe [Installation](INSTALLATION.md).

## Historisches Komponentenrelease BL8 und S112 7.3.0

[GitHub-Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/bl8-s112-7.3.0) · [Unsere Änderungen](BOOTLOADER_SOFTDEVICE_CHANGES.md) · [Gesamte Softwarehistorie](DEVELOPMENT_HISTORY.de.md)

Die bereits geprüften Komponenten sind öffentlich verfügbar. Diese Veröffentlichung ändert keine Firmwaredatei und erzeugt weder einen neuen Signierschlüssel noch einen neuen Versionszähler.

| Datei | Inhalt / Zweck | Installation |
| --- | --- | --- |
| `BL8_CODE_ZAEHLER9_BOOTLOADER_ONLY_TESTSTAND.zip` | Unverändertes signiertes BL8-OTA, 28.136 Byte Bootloadercode | Nur passend qualifizierte LCD-Platine, kompatibler Schlüssel/SoftDevice und bisheriger Bootloaderzähler **kleiner als 9**. Kein Update für bereits installierte Zähler 9 oder 11. |
| `s112_nrf52_7.3.0.zip` | Nordic-Original mit SoftDevice-HEX, API, Release Notes und Lizenz | Herstellerarchiv zur Referenz. Ein Systemupdate benötigt ein für das konkrete Gerät geeignetes Secure-DFU-Paket. |
| `Allmiibo_BL8_Quellen_und_Nachweise.zip` | Passender BL8-Quellcode, SDK-Korrekturen, öffentlicher Prüfschlüssel, Bauanleitung und Nachweise | Für Entwickler; der Build erzeugt unsignierte Artefakte und flasht nichts. |
| `Allmiibo_BL8_S112_7_3_0_Komponentenpaket.zip` | Die drei Dateien zusammen mit Hinweisen, Lizenzen, Änderungsübersicht und Prüfsummen | Download-/Referenzarchiv; **das äußere Archiv nicht flashen**. |
| `SHA256SUMS.txt` | SHA-256 aller Release-Dateien | Downloads vor Weitergabe vergleichen. |

## Wichtige Unterschiede

**BL8 ist die Codeversion.** Zähler 9 und 11 sind signierte Paket-/Updatezähler; sie enthalten in den geprüften Paketen denselben BL8-Code. Das hier veröffentlichte eigenständige Paket hat Zähler 9. Der Zähler darf nicht umgangen oder zurückgesetzt werden, um es auf ein neueres Gerät zu zwingen.

Die Bootloader-ZIP enthält **weder Anwendung noch SoftDevice noch eine Sammlung**. Nach einem passenden Bootloaderupdate kann die Wiederinstallation der kompatiblen Anwendung erforderlich sein. Ein vorhandenes SPIFFS wird dadurch nicht in PFS1 umgestellt. Die integrierte Browser-DFU-Seite unterstützt ihren Anwendungspfad; für getrennte Systemkomponenten ist ein entsprechend geeigneter Nordic-Secure-DFU-Client erforderlich.

Eine ältere DE3.8-Anzeige oder der Produktname Allmiibo alleine bestätigt nicht Platine, Schlüssel, Bootloaderzähler und Speicherlayout. Diese Komponentenveröffentlichung gibt deshalb nicht jedes ältere Gerät pauschal zum Flashen frei. Das vorbereitete gerätespezifische Z11-Mischpaket ist kein allgemeines Release-Asset.

## Herkunft und Nachweise

BL8 ist unsere Weiterentwicklung der Pixl.js-/Nordic-Bootloaderbasis. [Hier stehen die konkreten behobenen Fehler](BOOTLOADER_SOFTDEVICE_CHANGES.md). Die veröffentlichten Quellen reproduzieren den geprüften Bootloaderbereich bytegenau; Originalpaket und Signatur wurden geprüft. Der öffentlich bekannte geerbte Schlüssel beweist Paketkompatibilität, keine exklusive Herausgeberidentität.

S112 ist das unveränderte Nordic-Original. Unsere Arbeit umfasst Integration, SDK-Workaround, Diagnose und Prüfungen. Die vollständigen Nordic-Bedingungen bleiben im Originalarchiv und im Komponentenpaket enthalten; sie sind zusätzlich unter [softdevice-s112](../softdevice-s112/README.md) dokumentiert.

## English

## LCD App732 Final · Color Studio 3.70.2

**Update directly from App730 to App732. Skip App731.** If the LCD already reports `2.22.0-DE4.6-t15` and counter 732, keep the installed application. Disconnect and reload the file manager.

[Open file manager](https://bluecyber81.github.io/pixl.js/) · [Phone firmware ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · [Update and DFU guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app732) · [Windows, mobile starter and sources](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/en.html) · [Web 3.70.2 release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2) · [App732 firmware release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732)

- **ST7567 LCD with PFS1, Z21 and S112 7.3.0** — Connect using “BLE File Transfer” and back up drive E including metadata. Under “Update device”, select “Check bootloader and radio software”, then “Check device and open App732 in the web updater”. Load and check the package. Alternatively, select the intact signed application ZIP in nRF Device Firmware Update on Android. Disconnect file transfer. Open Settings → Firmware update on the LCD and select “pixl dfu” on the phone or computer. Reopen file transfer after restart and check the version and counter in diagnostics.
- **Older bootloader with PFS1** — Only use the [two-stage Android package](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) on eligible pre-Z21 devices with the matching project key and memory layout. [Requirements and both stages](https://bluecyber81.github.io/pixl.js/guide/en.html#android-app732). Software tests covered the archive and signatures. No pre-Z21 LCD was available for a physical installation.
- **SPIFFS** — Extract the [App719 migration kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) and complete the [PREP600 and App719 migration](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs), including Raw128 verification, restore and comparison, before installing the App732 application-only ZIP. Keep the DFU ZIPs intact. Stop on unknown storage or incomplete restore. Do not initialize existing PFS1 again.
- **Catalogue** — Back up an existing file before replacing it. Upload the [optional catalogue](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) directly to `E:/amiidb.pxc`. Keep an existing copy if it matches this file. The font is built in. Keep `E:/battery.cal` specific to the calibrated LCD.
- **OLED** — Three-button SH1106 OLED devices with S112 7.2.0 use the [separate App88 instructions](https://bluecyber81.github.io/pixl.js/guide/GUIDE_Allmiibo_OLED_App88_Test8_EN.txt). Never install an LCD ZIP on OLED.

### File Manager 3.70.2

[Windows portable ZIP](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Public_Portable.zip) · [Mobile starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/mobile/index.html) · [Web sources](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Quellcode.zip) · [SHA256SUMS.txt](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/SHA256SUMS.txt)

### Firmware · SHA-256

- [App732 ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · `baff6ca200cfad71e50c437e78e0f5e0b9eaec12d40297a0565f58c69285e8d5`
- [Android · Z21 + S112 + App732](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) · `3977fcceeba5f8b4105457223e6d5b55f3117c57dee07fb4f587a4228f2d90f4`
- [App732 source ZIP](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_LCD_App732_Erweitert_Quellcode.zip) · `3632323069b002fd2725f0dcfc851a3241d133063965038cdfd6c19d51a77bf9`

The firmware sources include the catalogue generator and all 746 App732 production inputs. The digests cover the individual ZIP files.

**Archive** · [App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730) · [Color Studio 3.70.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [3.70.1 downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/en.html)

## Archive · App719 for migration

The App719 migration target reports `2.22.0-DE4.6-t2` and counter 719. Finish restoration and the complete Raw128 comparison before installing the App732 application-only ZIP. Skip migration if PFS1 setup is already complete. [Package selection and migration guide](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs)

[Open the file manager](https://bluecyber81.github.io/pixl.js/) · [App719 phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [App719 full DFU for Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) · [App719 migration kit and instructions](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · [Windows portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/Allmiibo_Dateimanager_3_70_0-beta_5_Public_Portable.zip) · [Mobile installer and downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/en.html)

### Archived downloads

For an ST7567 LCD already running PFS1, Z21 and S112 7.3.0, use the signed App662 ZIP. The two-stage Android package is for eligible devices with a bootloader counter below 21. [App662 for phones](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_DE3_89_662_NUR_APP.zip) · [Full Android package](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_S112_7_3_0_Z21_DE3_89_662_KOMPLETT.zip) · [Installation requirements](INSTALLATION.md)

The DE3.89 release includes the computer review bundle. App654 is available from its original release. [App662 review bundle](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_DE3_89_App662_Pruefpaket.zip) · [App654 release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.81)

### Historical BL8 downloads

These are **separate component/reference downloads**, not a universal system updater. The unchanged signed BL8-only package uses counter **9** and cannot upgrade devices already at 9/11. The original Nordic S112 ZIP contains vendor HEX/API/release notes/license and is **not a Secure DFU package**. BL8 source and SDK changes are published with reproducible-build evidence. The outer bundle is not flashable. Hardware, installed key/counters, SoftDevice transition and storage migration require individual qualification. No fresh signing, format, flash or device operation is performed by this publication.
