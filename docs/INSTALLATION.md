# Choose the correct installation path

Check the display model, current storage format and SoftDevice before choosing a package. Back up the device's files first.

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

To add the optional catalogue, download `amiidb.pxc` (32,096 bytes). Under **Files**, select drive **E** and stay at its top level. Back up any existing file with the same name. Select the downloaded file for upload, check that its destination reads **`E:/amiidb.pxc`** and confirm the transfer. Exit file transfer and open the figure catalogue on the LCD. [Catalogue download](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) · [Catalogue installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app722-katalog)

The optional data adds Chinese search names and translated game notes. English figure names and built-in German and English notes remain available without a matching catalogue file.

## OLED App88 / Test 8

**OLED App88 / Test 8** remains a separate release for three-button SH1106 OLED devices with S112 7.2.0. [OLED guide](https://bluecyber81.github.io/pixl.js/guide/GUIDE_Allmiibo_OLED_App88_Test8_EN.txt) · [OLED App88](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip). Never install an LCD package on OLED.

## Archive · LCD test release DE4.6-t5 / App722

1. Check that the device is an nRF52832 ST7567 LCD with mounted Packed LittleFS (PFS1), Z21 and S112 7.3.0 (FWID `0x0126`). Back up drive E. An LCD running App721 on this setup can update directly. For SPIFFS, first complete the [App719 migration](MIGRATION_PFS1.md).
2. Download the signed App722 application ZIP. Disconnect Bluetooth file transfer and open **Settings → Firmware update** on the LCD. On Android, select the intact ZIP in **nRF Device Firmware Update**, select **pixl dfu**, start the transfer and wait for the LCD to restart. The browser updater also offers this test package. [Phone firmware ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE4_6_t5_App722_NUR_APP_TEST.zip) · [Web updater](https://bluecyber81.github.io/pixl.js/dfu/web.html?package=de4.6-t5-lcd-app-test&lang=en#board=LCD) · [App722 firmware sources and catalogue generator (ZIP)](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.6/Allmiibo_LCD_App722_Quellcode.zip)
3. Reopen Bluetooth file transfer on the LCD. Connect in the file manager and check that device information shows `2.22.0-DE4.6-t5` and counter `722`.
4. To add the optional catalogue, download `amiidb.pxc` (32,096 bytes). Under **Files**, select drive **E** and stay at its top level. Back up any existing file with the same name. Select the downloaded file for upload, check that its destination reads **`E:/amiidb.pxc`** and confirm the transfer. Exit file transfer and open the figure catalogue on the LCD. [Catalogue download](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) · [Catalogue installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app722-katalog)

The optional data adds Chinese search names and translated game notes. English figure names and built-in German and English notes remain available without a matching catalogue file.

## Archive · LCD test release DE4.6-t4 / App721

The application-only test ZIP requires an ST7567 LCD with mounted Packed LittleFS (PFS1), bootloader Z21 and S112 7.3.0 (FWID `0x0126`). An LCD running App720 with this setup can update directly. On Android, select the signed firmware ZIP unchanged in nRF Device Firmware Update. After restarting, reconnect in BLE file transfer and check `2.22.0-DE4.6-t4` and counter 721. For an LCD with SPIFFS, finish the verified migration to the stable App719 first. [Phone ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE4_6_t4_App721_NUR_APP_TEST.zip) · [Step-by-step guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app721) · [SPIFFS migration](MIGRATION_PFS1.md)

## Archive · App719 for SPIFFS migration

The App719 migration target reports `2.22.0-DE4.6-t2` and counter 719. Finish restoration and the complete Raw128 comparison before installing the App730 application-only ZIP. Skip migration if PFS1 setup is already complete. [Package selection and migration guide](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs)

[Open the file manager](https://bluecyber81.github.io/pixl.js/) · [App719 phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [App719 full DFU for Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) · [App719 migration kit and instructions](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · [Windows portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.6/Allmiibo_Dateimanager_3_70_0-beta_8_6_Public_Portable.zip) · [Mobile installer and downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.6/en.html)

## App719 migration packages and legacy reference

Use the following table for SPIFFS migration. If you already finished PFS1 setup, follow the App730 instructions above.

| Starting device | Package and procedure |
| --- | --- |
| Compatible nRF52832 LCD with Z21, S112 7.3.0 (FWID 0x0126), a verified SPIFFS Raw128 backup and a successful App719 capacity check | Select the [signed DE4.6 / App719 ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) in the web updater or nRF Device Firmware Update. |
| Compatible 512 KiB flash / 64 KiB RAM nRF52832 LCD with bootloader at 0x77000, MBR parameters at 0x7E000, DFU settings at 0x7F000, a verified SPIFFS source backup and successful App719 capacity check, application counter below 719, bootloader counter below 21, S112 FWID 0x0103 or 0x0126 and a working Secure DFU bootloader that trusts the project key | Open the [two-stage ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) in nRF Device Firmware Update on Android and allow the device to reconnect between stages. Verify App719, Z21 and FWID 0x0126. |
| Confirmed SPIFFS, compatible LCD/key, S112 FWID 0x0103 or 0x0126 and an installed application counter below 600 (or PREP600 already running) | [DE3.30-PREP / 600](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_SPIFFS_DE3_30_PREP_600.zip) exposes all 128 metadata bytes. First back up the readable collection outside the device. Follow the [migration procedure](MIGRATION_PFS1.md) before installing either target package. |

Check the starting LCD firmware and bootloader before using a package from this table. An unknown signing key or a newer application counter requires a separate compatibility check. An open PFS1 import resumes with its original ZIP and browser receipt.

## Compatible LCD with Packed LittleFS PFS1 already in use

Keep a current backup. Choose the application for the release you intend to run.

| LCD application | Release and intended use |
| --- | --- |
| **App730 Final** | [Current ST7567 application](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App730_NUR_APP.zip) for PFS1, Z21 and S112 7.3.0. The LCD reports DE4.6-t13. |
| **DE4.6 / 719** | Previous release and migration target. Device identity 2.22.0-DE4.6-t2. [Signed app](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [Downloads and measurements](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6) |
| **DE4.5 / 717** | Archived ST7567 LCD release. Device identity `2.22.0-DE4.5`. [Signed app](https://github.com/bluecyber81/pixl.js/releases/download/de4.5/Allmiibo_LCD_DE4_5_App717_NUR_APP.zip) · [Checks and scope](validation/DE4_5.json) |
| **DE4.4 / 707** | Archived ST7567 LCD release. On-device identity DE4.4-t13. [Signed phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.4/Allmiibo_LCD_DE4_4_App707_NUR_APP.zip) · [Checks and scope](validation/DE4_4.json) |
| **DE4.2 / 680** | Earlier ST7567 LCD release. The device reports DE4.2-b2. [Signed phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_NUR_APP.zip) · [Qualification](validation/DE4_2.json) |
| **DE4.1 / 678** | Previous regular LCD release for PFS1, Z21 and S112 7.3.0. [Archived phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.1/Allmiibo_LCD_DE4_1_678_NUR_APP.zip) · [Qualification](validation/DE4_1.json) |
| **DE3.89 / 662** | Archived ST7567 LCD release with PFS1, Z21 and S112 7.3.0. [Application](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_DE3_89_662_NUR_APP.zip) · [Device readback](validation/DE3_89_LCD_READBACK.json) |
| **DE3.87 / 660** | [LCD prerelease](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-lcd-test1/Allmiibo_LCD_DE3_87_660_NUR_APP.zip). App-only update for ST7567, PFS1, Z21 and S112 7.3.0. Physical acceptance is pending. |
| **DE3.81 / 654** | [Archived App654](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_654_NUR_APP.zip) · [Observed App654, Z21 and S112 7.3.0](validation/DE3_81_LCD_READBACK.json). |
| **DE3.75 / 648** | [Archived LCD release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.75). One LCD owner checked list return and wake in both apps in German with resume enabled. The Switch recognized one known figure. [Release notes and checksums](RELEASE_DE3_75.md). |
| **DE3.74 / 647** | [Previous stable LCD release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.74). The owner confirmed that the remote display photo worked. [Device check](validation/DE3_74_LCD_ACCEPTANCE.json). |
| **DE3.72 / 645** | [Earlier LCD release and device-test status](https://github.com/bluecyber81/pixl.js/releases/tag/de3.72). Restores the correct figure and slot selection and corrects four Zelda game notes. |
| **DE3.65 / 637** | [Stable release and checksums](https://github.com/bluecyber81/pixl.js/releases/tag/de3.65). Verified on an LCD with Z19 and Nordic S112 7.3.0, including Bluetooth readback, scrolling, NFC and wake. |
| **DE3.70 / 642** | [LCD test release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.70). Reduced sorting when browsing figures. First menu selection available in device diagnostics. |
| **DE3.69 / 641** | [LCD test release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.69). Open recent figures from the amiibo database. Android supports opening the package directly in nRF DFU. |
| **DE3.68 / 640** | [LCD test release and signed app](https://github.com/bluecyber81/pixl.js/releases/tag/de3.68). Exiting an app selects its icon again on the main menu. A cold start selects the first visible app. |
| **DE3.67 / 639** | [Earlier LCD test release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.67). All 54 German game notes across 63 associations and an adjusted final scrollbar pixel. German hints and QR scanning were confirmed on an LCD Allmiibo. [Device checks](RELEASE_DE3_67.md) · [Build instructions](BUILD_DE3_67.md). |
| **DE3.66 / 638** | [Test release and signed application](https://github.com/bluecyber81/pixl.js/releases/tag/de3.66). Adds display capture and on-device hashing for backup resume. [Build and test evidence](validation/DE3_66.json). [LCD capture, interrupted backup and owner checks](validation/DE3_66_LCD_READBACK.md). |

1. For App730 start in the [file manager](https://bluecyber81.github.io/pixl.js/), connect in Bluetooth file transfer mode and check the LCD. Open Web DFU from the verified update page. Inspect the package and instructions before switching to firmware update mode.
2. Put the matching LCD into DFU mode and select its DFU advertisement. After completion, confirm the expected version in the normal menu or reconnect to the file manager and read the version.
3. These packages update the application only. Your existing compatible PFS1 volume, bootloader and S112 remain in place. The outer review, portable and source ZIPs are for use on a computer.

## SPIFFS, DE3.8/DE3.16 or another storage layout

For an LCD moving to PFS1, establish the board, storage and component identity, save a complete external backup including all 128 metadata bytes, and follow the preparation and restoration steps. The OLED test app uses SPIFFS or native LittleFS directly. [LCD migration guide](MIGRATION_PFS1.md)

## Bootloader / SoftDevice

**Android · ST7567 · PFS1**. [S112 7.3.0 + Z21 + App730](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_730_KOMPLETT.zip) requires a compatible nRF52832 with 512 KiB flash, 64 KiB RAM, bootloader at `0x77000`, a matching project signing key, bootloader counter below 21, application counter below 730 and S112 FWID `0x0103` or `0x0126`. Check [all requirements](https://bluecyber81.github.io/pixl.js/guide/en.html#android-app730) first. Use Nordic's Android DFU app and allow both stages and restarts to finish. Verify Z21, S112 7.3.0 (FWID `0x0126`), App730 and mounted PFS1 after reconnecting. Use the application-only ZIP when Z21 and S112 7.3.0 are already installed. No physical pre-Z21 device test yet.

For SPIFFS, use the [App719 migration guide](MIGRATION_PFS1.md) and its dedicated packages before installing the App730 application.

## File manager only

Open [GitHub Pages](https://bluecyber81.github.io/pixl.js/) or extract the portable ZIP and run its documented start script. This updates browser code without flashing anything. Check the browser version shown on the page against the [file manager release history](VERSIONEN_WEB.md). After a website update, disconnect and reload if an old page is still open; it cannot retroactively replace code already loaded in a tab.

Local `127.0.0.1` addresses refer to the machine opening them. Phones use the HTTPS online page or an appropriately configured local server. The Bluetooth device must be within range of the phone/computer running the page. Permission/device choosers require the user's browser interaction.
