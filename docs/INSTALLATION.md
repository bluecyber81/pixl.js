# Choose the correct installation path

Check the display model, current storage format and SoftDevice before choosing a package. Back up the device's files first.

## LCD test release DE4.6-t13 / App730

On supported 2M PHY Bluetooth links the device requests a 15 ms interval once in file transfer mode. The phone or computer decides whether to accept it.

1. Check that the device is an nRF52832 ST7567 LCD with mounted Packed LittleFS (PFS1), Z21 and S112 7.3.0 (FWID `0x0126`). Back up drive E. An LCD running App729 on this setup can update directly. For SPIFFS, first complete the [App719 migration](MIGRATION_PFS1.md).
2. Download the signed App730 application ZIP. Disconnect Bluetooth file transfer and open **Settings → Firmware update** on the LCD. On Android, select the intact ZIP in **nRF Device Firmware Update**, select **pixl dfu**, start the transfer and wait for the LCD to restart. The browser updater also offers this test package. [Phone firmware ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App730_NUR_APP.zip) · [Web updater](https://bluecyber81.github.io/pixl.js/dfu/web.html?package=de4.6-t13-lcd-app-test&lang=en#board=LCD) · [App730 firmware sources (ZIP)](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.9/Allmiibo_LCD_App730_Erweitert_Quellcode.zip)
3. Reopen Bluetooth file transfer on the LCD. Connect in the file manager and check that device information shows `2.22.0-DE4.6-t13` and counter `730`.
4. To add the optional catalogue, download `amiidb.pxc` (32,096 bytes). Under **Files**, select drive **E** and stay at its top level. Back up any existing file with the same name. Select the downloaded file for upload, check that its destination reads **`E:/amiidb.pxc`** and confirm the transfer. Exit file transfer and open the figure catalogue on the LCD. [Catalogue download](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) · [Catalogue installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app722-katalog)

The optional data adds Chinese search names and translated game notes. English figure names and built-in German and English notes remain available without a matching catalogue file.

## Archive · LCD test release DE4.6-t5 / App722

1. Check that the device is an nRF52832 ST7567 LCD with mounted Packed LittleFS (PFS1), Z21 and S112 7.3.0 (FWID `0x0126`). Back up drive E. An LCD running App721 on this setup can update directly. For SPIFFS, first complete the [App719 migration](MIGRATION_PFS1.md).
2. Download the signed App722 application ZIP. Disconnect Bluetooth file transfer and open **Settings → Firmware update** on the LCD. On Android, select the intact ZIP in **nRF Device Firmware Update**, select **pixl dfu**, start the transfer and wait for the LCD to restart. The browser updater also offers this test package. [Phone firmware ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE4_6_t5_App722_NUR_APP_TEST.zip) · [Web updater](https://bluecyber81.github.io/pixl.js/dfu/web.html?package=de4.6-t5-lcd-app-test&lang=en#board=LCD) · [App722 firmware sources and catalogue generator (ZIP)](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.6/Allmiibo_LCD_App722_Quellcode.zip)
3. Reopen Bluetooth file transfer on the LCD. Connect in the file manager and check that device information shows `2.22.0-DE4.6-t5` and counter `722`.
4. To add the optional catalogue, download `amiidb.pxc` (32,096 bytes). Under **Files**, select drive **E** and stay at its top level. Back up any existing file with the same name. Select the downloaded file for upload, check that its destination reads **`E:/amiidb.pxc`** and confirm the transfer. Exit file transfer and open the figure catalogue on the LCD. [Catalogue download](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) · [Catalogue installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app722-katalog)

The optional data adds Chinese search names and translated game notes. English figure names and built-in German and English notes remain available without a matching catalogue file.

## Archive · LCD test release DE4.6-t4 / App721

The application-only test ZIP requires an ST7567 LCD with mounted Packed LittleFS (PFS1), bootloader Z21 and S112 7.3.0 (FWID `0x0126`). An LCD running App720 with this setup can update directly. On Android, select the signed firmware ZIP unchanged in nRF Device Firmware Update. After restarting, reconnect in BLE file transfer and check `2.22.0-DE4.6-t4` and counter 721. For an LCD with SPIFFS, finish the verified migration to the stable App719 first. [Phone ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE4_6_t4_App721_NUR_APP_TEST.zip) · [Step-by-step guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app721) · [SPIFFS migration](MIGRATION_PFS1.md)

## LCD DE4.6 Final / App719

The ST7567 LCD reports `2.22.0-DE4.6-t2` and application counter 719. With Z21, S112 7.3.0 and an existing PFS1 volume, select the signed application ZIP. Eligible older devices can use the two-stage Android ZIP with S112, bootloader Z21 and App719. For a first SPIFFS migration, the file manager checks the Raw128 backup against App719’s storage engine. [Package selection and migration guide](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs)

[Open the file manager](https://bluecyber81.github.io/pixl.js/) · [App719 phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [Full DFU for Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) · [Migration kit and instructions](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · [Windows portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.6/Allmiibo_Dateimanager_3_70_0-beta_8_6_Public_Portable.zip) · [Mobile installer and downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.6/en.html)

## OLED DE3.87 Test 6 / App86

Use the signed application on a compatible three-button nRF52832 OLED with SH1106, Secure DFU and Nordic S112 7.2.0 (FWID `0x0103`). Back up your files. The app uses the existing SPIFFS or native LittleFS volume.

1. On the OLED, select **Settings → Firmware Update**. On your phone, open **nRF Device Firmware Update**, choose **pixl dfu** and select the intact app ZIP. [OLED app for phones](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/Allmiibo_OLED_DE3_87_Test6_APP.zip)
2. For computer DFU, open the current file manager in Chrome or Edge with Bluetooth enabled. Choose **Update → OLED**, select Test 6 and connect to **pixl dfu**. [File manager](https://bluecyber81.github.io/pixl.js/) · [Browser DFU guide](https://bluecyber81.github.io/pixl.js/guide/en.html#oled-webdfu)
3. Wait for completion and restart. In the version details, check for `2.22.0-DE3.87-OLEDt6`. Try an existing file, the remote, the 5%/100% panel contrast test and your usual NFC workflow. On 18 November 2026, a tester confirmed the remote connection and screen capture on one OLED running Test 6. [English test guide](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/GUIDE_OLED_Test6_EN.txt) · [Deutsche Testanleitung](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/ANLEITUNG_OLED_Test6_DE.txt)

## App719 package selection

| Starting device | Package and procedure |
| --- | --- |
| Compatible nRF52832 LCD with mounted PFS1, Z21 and S112 7.3.0 (FWID 0x0126) | Back up E: and select the [signed DE4.6 / App719 ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) in the web updater or nRF Device Firmware Update. |
| Compatible 512 KiB flash / 64 KiB RAM nRF52832 LCD with bootloader at 0x77000, MBR parameters at 0x7E000, DFU settings at 0x7F000, completed PFS1 setup or a verified SPIFFS source backup and successful App719 capacity check, application counter below 719, bootloader counter below 21, S112 FWID 0x0103 or 0x0126 and a working Secure DFU bootloader that trusts the project key | Open the [two-stage ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) in nRF Device Firmware Update on Android and allow the device to reconnect between stages. Verify App719, Z21 and FWID 0x0126. |
| Confirmed SPIFFS, compatible LCD/key, S112 FWID 0x0103 or 0x0126 and an installed application counter below 600 (or PREP600 already running) | [DE3.30-PREP / 600](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_SPIFFS_DE3_30_PREP_600.zip) exposes all 128 metadata bytes. First back up the readable collection outside the device. Follow the [migration procedure](MIGRATION_PFS1.md) before installing either target package. |

Check the starting LCD firmware and bootloader before using a package from this table. An unknown signing key or a newer application counter requires a separate compatibility check. An open PFS1 import resumes with its original ZIP and browser receipt.

## Compatible LCD with Packed LittleFS PFS1 already in use

Keep a current backup. Choose the application for the release you intend to run.

| LCD application | Release and intended use |
| --- | --- |
| **DE4.6 / 719** | Current ST7567 LCD firmware. Device identity 2.22.0-DE4.6-t2. [Signed app](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [Downloads and measurements](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6) |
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

1. Open the [Web DFU page](https://bluecyber81.github.io/pixl.js/dfu/web.html) and select the intended application. On Android you can also select the signed `NUR_APP.zip` from that release in nRF Device Firmware Update. Keep the ZIP intact.
2. Put the matching LCD into DFU mode and select its DFU advertisement. After completion, confirm the expected version in the normal menu or reconnect to the file manager and read the version.
3. These packages update the application only. Your existing compatible PFS1 volume, bootloader and S112 remain in place. The outer review, portable and source ZIPs are for use on a computer.

## SPIFFS, DE3.8/DE3.16 or another storage layout

For an LCD moving to PFS1, establish the board, storage and component identity, save a complete external backup including all 128 metadata bytes, and follow the preparation and restoration steps. The OLED test app uses SPIFFS or native LittleFS directly. [LCD migration guide](MIGRATION_PFS1.md)

## Bootloader / SoftDevice

The [full DFU for Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) combines S112 7.3.0, Z21 and App719. Select this ZIP intact in Nordic’s app. The separate [system component](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_NUR_SYSTEM.zip) contains S112 and Z21 and does not install an application. The application-only web updater accepts the [App719 application ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip). For SPIFFS, finish the verified backup and App719 capacity check before changing firmware. [Component requirements](COMPONENTS.md) · [Storage migration](MIGRATION_PFS1.md)

## File manager only

Open [GitHub Pages](https://bluecyber81.github.io/pixl.js/) or extract the portable ZIP and run its documented start script. This updates browser code without flashing anything. Check the browser version shown on the page against the [file manager release history](VERSIONEN_WEB.md). After a website update, disconnect and reload if an old page is still open; it cannot retroactively replace code already loaded in a tab.

Local `127.0.0.1` addresses refer to the machine opening them. Phones use the HTTPS online page or an appropriately configured local server. The Bluetooth device must be within range of the phone/computer running the page. Permission/device choosers require the user's browser interaction.
