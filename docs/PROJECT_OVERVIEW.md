# Allmiibo since DE3.10

## LCD App732 Final · Color Studio 3.70.2

**Update directly from App730 to App732. Skip App731.** If the LCD already reports `2.22.0-DE4.6-t15` and counter 732, keep the installed application. Disconnect and reload the file manager.

[Open file manager](https://bluecyber81.github.io/pixl.js/) · [Phone firmware ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · [Update and DFU guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app732) · [Windows, mobile starter and sources](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/en.html) · [Web 3.70.2 release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2) · [App732 firmware release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732)

### What changed?

**AmiiboLink and AmiLoop** discard the current transfer when a data block is rejected. This protects the saved figure from being overwritten by a partial transfer. AmiLoop also checks fragment order. Restart the transfer from the beginning after an interruption.

**Settings → Device test** shows free memory on page 4, the last recorded fault on page 5 and the flash ID, chip temperature and LCD drive level sent to the controller on page 6. Press the centre button briefly to advance. On page 6, press right to enable temporary temperature compensation or left to disable it. The saved contrast stays unchanged.

**Color Studio 3.70.2** recognises App731 and App732. Diagnostics check the reported version, counter, LCD board, source ID, Z21, S112 and storage profile. They warn about saving via AmiiboLink on App731 and offer eight optional checks for App732. The reported identifiers do not verify the installed application binary.

App732 accounts for alignment and allocation overhead when sizing the read cache. It can use a smaller cache or skip it when memory runs low. Stored data checks remain enabled.

### Device test results

One ST7567 LCD confirmed App732, settings and battery calibration after the update. Uploading 1,081 files took **6 min 16.594 s** with web 3.70.2-beta.1. The App730 run with an earlier web build took 6 min 31.215 s. The 14.621 s difference applies to these two runs with different software. The LCD acknowledged the restart. Full readback including raw metadata and startup timing with the test files remain pending.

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
