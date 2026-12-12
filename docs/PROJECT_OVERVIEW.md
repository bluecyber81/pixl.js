# Allmiibo since DE3.10

## LCD App730 Final · Color Studio 3.70.1

**3.70.1 is the stable web release. The LCD firmware is unchanged.** If the device reports `2.22.0-DE4.6-t13` and counter 730, disconnect and reload the [file manager](https://bluecyber81.github.io/pixl.js/). For Windows or offline mobile use, choose the 3.70.1 packages.

[Phone firmware ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App730_NUR_APP.zip) · [Update and DFU guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app730) · [Windows, mobile starter and sources](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/en.html) · [Web 3.70.1 release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [App730 firmware release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730)

- **ST7567 LCD with PFS1, Z21 and S112 7.3.0**. Back up drive E and check the connected LCD in the file manager before opening Web DFU from there. Alternatively open the intact application ZIP in nRF Device Firmware Update on Android. On the matching LCD select Settings → Firmware update, then select “pixl dfu” on the phone or computer. Reopen Bluetooth file transfer after restart and check diagnostics.
- **Older bootloader with PFS1**. Only use the [two-stage Android package](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_730_KOMPLETT.zip) on eligible pre-Z21 devices with the matching project key and memory layout. [Requirements and both stages](https://bluecyber81.github.io/pixl.js/guide/en.html#android-app730). Software tests covered the archive and signatures. No pre-Z21 LCD was available for a physical installation.
- **SPIFFS**. Extract the [App719 migration kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) and complete the [PREP600 and App719 migration](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs), including Raw128 verification, restore and comparison, before installing the App730 application-only ZIP. Keep the DFU ZIPs intact. Stop on unknown storage or incomplete restore. Do not initialize existing PFS1 again.
- **Catalogue**. Upload the [optional file](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) to `E:/amiidb.pxc`. The compact font ships with App730. Keep `E:/battery.cal` specific to the calibrated unit.

App730 improves staging and startup. On one ST7567, uploading 1,081 files took **6 min 31.215 s** compared with 8 min 59.122 s for App722. All 1,081 file contents and Raw128 metadata matched after restart. From storage startup to first dispatch with that load we measured **3.802 s**. Times depend on the device, link and storage use.

Diagnostics compare the LCD identity, Z21, S112 and PFS1 with expected values. The report shows startup time, the negotiated Bluetooth interval and the watchdog flag at boot when available. App730 can request 15 ms on eligible 2M links. The peer can choose a different interval.

**Diagnostic updates**

Diagnostics show the flash write lock and storage journal status. “Not checked” leaves the journal state unknown. For supported LiPo readings, the report shows the difference from the App730 default separately from filtering. It cannot confirm calibration.

After an upload, timing details show five device timings (PXGT) for confirmed groups in the staging folder. Preflight, planning, shard rebuild, manifest publication and cleanup are already part of the upload time. Missing measurements appear as “Unavailable”. The 40 guided LCD checks are joined by eight optional App730 observations covering menu text, the watchdog and more. Recording them starts neither an upload nor a firmware update.

## Earlier releases

Highlights through LCD DE4.6 / App719 and File Manager 3.70.0-beta.5. [Deutsch](PROJEKTUEBERBLICK.md)

- **App719.** [Installation and storage migration](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs).
- **LCD DE4.5.** The orientation preset rotates the display and swaps the buttons together. Settings are grouped in one list and the main menu shows the quick-menu gesture. AmiiboLink and the image receiver now show when a tag cannot be prepared or the image transfer needs a reconnect. [Open Color Studio 3.69.2](https://bluecyber81.github.io/pixl.js/)
- **More room in program flash.** App707 uses 1,280 fewer bytes than App706 by packing the figure lookup table.
- **Recovery and diagnostics.** Diagnostics identify the flash write lock and voltage source for the active mode.
- **Faster transfers.** Small figure files are read in batches. App680 stores up to four small files together when uploading to newly created subfolders. Reading the same 26 small BIN files took 10.29 seconds, down from 20.85 seconds.
- **Bluetooth remote control.** Operate the device menu from a phone or PC. Capture the screen, rotate the image and save it as a PNG.
- **Easier figure discovery.** Browse pictures, search across folders, filter by game and see QR codes and game notes in German and English. The catalogue covers 956 figure IDs.
- **Return to the last figure.** “Back to list” keeps the current figure selected. “Resume app” lets you continue after the device wakes up.
- **Backup and restore.** Save folders and their file attributes to a ZIP, resume interrupted backups, compare archives and restore them. An earlier ZIP speeds up repeat backups when many small files are unchanged.
- **Improved storage and reliability.** Packed LittleFS handles collections of many small files. The SPIFFS migration assistant backs up and verifies the data. Fixes cover saving settings, pending NFC writes and card slots.
- **Display and controls.** A more legible battery indicator, a browser battery log, optional LCD dimming, screen rotation in games, and a display and button test are available.
- **Pictures, clips and scrolling text.** Send images, short clips and text to the LCD from a phone or PC. “Wake Switch 2” can forget a saved pairing.
- **Updates and diagnostics.** The file manager identifies matching updates and displays firmware, bootloader and connection information. Flash the signed LCD application by phone or browser. On one LCD, Windows transferred it in 50.2 seconds through final acknowledgement.
- **File manager and OLED support.** The manager is available online and as a Windows portable ZIP. The three-button OLED has its own firmware, guides and updater profile. The current stable firmware release is for LCD.

The LCD reports **DE4.4-t13 / App707**. [Release and phone ZIP](https://github.com/bluecyber81/pixl.js/releases/tag/de4.4) · [File manager](https://bluecyber81.github.io/pixl.js/) · [Detailed history](DEVELOPMENT_HISTORY.md) · [Historical transfer timings](https://github.com/bluecyber81/pixl.js/releases/tag/web3.66.2)
