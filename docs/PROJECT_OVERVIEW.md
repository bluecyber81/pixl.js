# Allmiibo since DE3.10

[Deutsch](PROJEKTUEBERBLICK.md)

## LCD App733 Final · Color Studio 3.70.3

[Open file manager](https://bluecyber81.github.io/pixl.js/) · [Update guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app733) · [Downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/en.html) · [Firmware release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app733) · [Web release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3)

**App733 Final is the current LCD release.** You can update a compatible LCD directly from App732 or App730. Skip App731. If diagnostics already match the App733 profile with `2.22.0-DE4.6-t16` and counter **733**, disconnect and reload the file manager. The signed App733 ZIP is unchanged from the test release.

App733 skips redundant seeks and batches calculations during the storage scan. When uploading to new folders, App733 and Color Studio negotiate groups of up to eight new files in the staging folder. Limits are 2,048 bytes per file and 5,073 bytes per group body including overhead. Older devices keep the previous transfer method.

Color Studio offers 14 checks for App733. The startup ID shows whether two readings refer to the same boot. The optional battery reference compares readings locally and leaves calibration unchanged. Diagnostics check the reported source ID against the build inputs. They do not hash the installed application.

Uploading 1,081 files took **5 min 59.291 s** with App733 and **6 min 16.594 s** with App732, a decrease of 17.303 s (−4.59%). Startup with the test set fell from 3.847 s to **3.772 s**. After restart all 1,081 files and 138,368 raw metadata bytes matched. Settings and battery calibration were preserved.

One run per version on the same LCD, using web 3.70.2-beta.1 (App732) and 3.70.3-beta.1 (App733). Charging status differed. These runs cannot isolate the effect of firmware alone. [Timings and verification](APP733_LCD_EN.md)

**Before updating** · Back up drive E including metadata and verify the backup. **Z21 blocks a normal downgrade to App732 or earlier after the update.** Stop on a warning, unknown hardware, uncertain storage layout or incomplete restore.

The application-only ZIP requires an ST7567 LCD with nRF52832, mounted Packed LittleFS (PFS1), Z21 and S112 7.3.0 (`0x0126`). The bootloader, radio stack and storage layout stay unchanged.

[Installation and downloads](../README.md) · [SPIFFS migration](MIGRATION_PFS1.md) · [Release history](../RELEASE_NOTES_EN.md)

## Archive · LCD App732 Final and Color Studio 3.70.2

App732 was the previous LCD release. After App733, Z21 blocks a normal downgrade to App732. [Firmware](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732) · [Color Studio 3.70.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2)

### What changed?

**AmiiboLink and AmiLoop** discard the current transfer when a data block is rejected. This protects the saved figure from being overwritten by a partial transfer. AmiLoop also checks fragment order. Restart the transfer from the beginning after an interruption.

**Settings → Device test** shows free memory on page 4, the last recorded fault on page 5 and the flash ID, chip temperature and LCD drive level sent to the controller on page 6. Press the centre button briefly to advance. On page 6, press right to enable temporary temperature compensation or left to disable it. The saved contrast stays unchanged.

**Color Studio 3.70.2** recognises App731 and App732. Diagnostics check the reported version, counter, LCD board, source ID, Z21, S112 and storage profile. They warn about saving via AmiiboLink on App731 and offer eight optional checks for App732. The reported identifiers do not verify the installed application binary.

App732 accounts for alignment and allocation overhead when sizing the read cache. It can use a smaller cache or skip it when memory runs low. Stored data checks remain enabled.

### Device test results

One ST7567 LCD confirmed App732, settings and battery calibration after the update. Uploading 1,081 files took **6 min 16.594 s** with web 3.70.2-beta.1. The App730 run with an earlier web build took 6 min 31.215 s. The 14.621 s difference applies to these two runs with different software. The LCD acknowledged the restart. The **App732** follow-up measured **3.847 s** at startup with the test collection. After restart, SHA-256 digests and all 128 raw metadata bytes (Raw128) matched for each of the 1,081 files.

- **Catalogue** — Back up an existing file before replacing it. Upload the [optional catalogue](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) directly to `E:/amiidb.pxc`. Keep an existing copy if it matches this file. The font is built in. Keep `E:/battery.cal` specific to the calibrated LCD.

**Archive** · [App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730) · [Color Studio 3.70.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [3.70.1 downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/en.html)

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
