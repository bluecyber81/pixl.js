# Allmiibo LCD and Pixl.js OLED release notes

[Deutsch](RELEASE_NOTES_DE.md)

## LCD App733 Final · Color Studio 3.70.3

[Open file manager](https://bluecyber81.github.io/pixl.js/) · [Update guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app733) · [Downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/en.html) · [Firmware release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app733) · [Web release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3)

**App733 Final is the current LCD release.** You can update a compatible LCD directly from App732 or App730. Skip App731. If diagnostics already match the App733 profile with `2.22.0-DE4.6-t16` and counter **733**, disconnect and reload the file manager. The signed App733 ZIP is unchanged from the test release.

App733 skips redundant seeks and batches calculations during the storage scan. When uploading to new folders, App733 and Color Studio negotiate groups of up to eight new files in the staging folder. Limits are 2,048 bytes per file and 5,073 bytes per group body including overhead. Older devices keep the previous transfer method.

Color Studio offers 14 checks for App733. The startup ID shows whether two readings refer to the same boot. The optional battery reference compares readings locally and leaves calibration unchanged. Diagnostics check the reported source ID against the build inputs. They do not hash the installed application.

### LCD measurements on 16 December 2026

Uploading 1,081 files took **5 min 59.291 s** with App733 and **6 min 16.594 s** with App732, a decrease of 17.303 s (−4.59%). Startup with the test set fell from 3.847 s to **3.772 s**. After restart all 1,081 files and 138,368 raw metadata bytes matched. Settings and battery calibration were preserved.

App733 sent 1,080 files in groups, up from 1,053. Completed browser commands fell from 964 to 662. Staging took 22.990 s less, while preflight took 1.223 s longer and moving folders into place took 3.130 s longer. The storage scan accounted for 74 ms of the 75 ms difference at startup.

One run per version on the same LCD, using web 3.70.2-beta.1 (App732) and 3.70.3-beta.1 (App733). Charging status differed. These runs cannot isolate the effect of firmware alone. [Timings and verification](docs/APP733_LCD_EN.md)

### Package selection and installation

**Before updating** · Back up drive E including metadata and verify the backup. **Z21 blocks a normal downgrade to App732 or earlier after the update.** Stop on a warning, unknown hardware, uncertain storage layout or incomplete restore.

The application-only ZIP requires an ST7567 LCD with nRF52832, mounted Packed LittleFS (PFS1), Z21 and S112 7.3.0 (`0x0126`). The bootloader, radio stack and storage layout stay unchanged.

1. Connect the LCD using **BLE File Transfer**. Open [Update device](https://bluecyber81.github.io/pixl.js/?workspace=update&dfuPackage=de4.6-app733-lcd-app) and check the LCD for App733. Review the device and package before entering update mode.
2. Open the web updater or select the intact [App733 ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) in **nRF Device Firmware Update** on Android. Disconnect file transfer. Open **Settings → Firmware update** on the LCD and select the matching **pixl dfu** on the phone or computer.
3. Reconnect in file transfer mode after restart. Check App733, counter 733, Z21, S112 7.3.0, PFS1 and your settings in diagnostics. Do not reinitialise existing PFS1.

**Older bootloader on PFS1** · The [two-stage Android package](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) installs S112 7.3.0 and Z21, then App733. Only eligible pre-Z21 LCDs with the matching project key and memory layout qualify. Check [all requirements and both stages](https://bluecyber81.github.io/pixl.js/guide/en.html#android-app733) first. Package integrity and both signatures were verified. A physical update on a pre-Z21 LCD remains untested.

**SPIFFS** · Extract the [App719 migration kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) and complete the [PREP600 and App719 migration](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs), including Raw128 verification, restore and comparison, before installing the App733 application-only ZIP. Keep the DFU ZIPs intact. Stop on unknown storage or incomplete restore. Do not initialize existing PFS1 again.

**Catalogue** · Back up an existing file before replacing it. Upload the [optional catalogue](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) directly to `E:/amiidb.pxc`. Keep an existing copy if it matches this file. The font is built in. Keep `E:/battery.cal` specific to the calibrated LCD.

**OLED** · Three-button SH1106 OLED devices with S112 7.2.0 use the [separate App88 instructions](https://bluecyber81.github.io/pixl.js/guide/GUIDE_Allmiibo_OLED_App88_Test8_EN.txt). Never install an LCD ZIP on OLED.

### Color Studio 3.70.3

The web app can be updated independently of the LCD firmware. Disconnect and reload the page to switch versions. The larger groups require App733. App732 remains supported.

[Windows portable ZIP](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_Dateimanager_3_70_3_Public_Portable.zip) · [Mobile starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/mobile/index.html) · [Web sources](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_Dateimanager_3_70_3_Quellcode.zip) · [SHA256SUMS.txt](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/SHA256SUMS.txt)

### Firmware · SHA-256

- [App733 · application only](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) · `2a8209ba46cedc4fc3fb7e267101f3fe4f6762bbfd4ed98659e517752af24254`
- [Android · Z21 + S112 + App733](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) · `e0e23c14fa9136e76aa80bde704a17152fa0f00e18fb790121ef3956b8124ee9`
- [App733 · source ZIP](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_LCD_App733_Erweitert_Quellcode.zip) · `8b739fc34eae931eff3c1774c81f7b125aeadcdc65ec06f9f209f5dce17aa8ff`

The unchanged firmware source archive contains all 746 production inputs, the catalogue generator and the test status at build time. See the [LCD comparison](docs/APP733_LCD_EN.md) for the completed device checks.

### App733 release history

The [App733 test release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-t16) and [web 3.70.3-beta.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3-beta.1) preceded the final release. App733 Final still reports `2.22.0-DE4.6-t16`.

## Archive · LCD App732 Final and Color Studio 3.70.2

App732 was the previous LCD release. After App733, Z21 blocks a normal downgrade to App732. [Firmware](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732) · [Color Studio 3.70.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2)

**AmiiboLink and AmiLoop** discard the current transfer when a data block is rejected. This protects the saved figure from being overwritten by a partial transfer. AmiLoop also checks fragment order. Restart the transfer from the beginning after an interruption.

**Settings → Device test** shows free memory on page 4, the last recorded fault on page 5 and the flash ID, chip temperature and LCD drive level sent to the controller on page 6. Press the centre button briefly to advance. On page 6, press right to enable temporary temperature compensation or left to disable it. The saved contrast stays unchanged.

App732 accounts for alignment and allocation overhead when sizing the read cache. It can use a smaller cache or skip it when memory runs low. Stored data checks remain enabled.

**Color Studio 3.70.2** recognises App731 and App732. Diagnostics check the reported version, counter, LCD board, source ID, Z21, S112 and storage profile. They warn about saving via AmiiboLink on App731 and offer eight optional checks for App732. The reported identifiers do not verify the installed application binary.

### Device test results

One ST7567 LCD confirmed App732, settings and battery calibration after the update. Uploading 1,081 files took **6 min 16.594 s** with web 3.70.2-beta.1. The App730 run with an earlier web build took 6 min 31.215 s. The 14.621 s difference applies to these two runs with different software. The LCD acknowledged the restart. The **App732** follow-up measured **3.847 s** at startup with the test collection. After restart, SHA-256 digests and all 128 raw metadata bytes (Raw128) matched for each of the 1,081 files.

### File Manager 3.70.2

[Windows portable ZIP](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Public_Portable.zip) · [Mobile starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/mobile/index.html) · [Web sources](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Quellcode.zip) · [SHA256SUMS.txt](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/SHA256SUMS.txt)

### Firmware · SHA-256

- [App732 ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · `baff6ca200cfad71e50c437e78e0f5e0b9eaec12d40297a0565f58c69285e8d5`
- [Android · Z21 + S112 + App732](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) · `3977fcceeba5f8b4105457223e6d5b55f3117c57dee07fb4f587a4228f2d90f4`
- [App732 source ZIP](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_LCD_App732_Erweitert_Quellcode.zip) · `3632323069b002fd2725f0dcfc851a3241d133063965038cdfd6c19d51a77bf9`

## Archive · LCD App730 Final and Color Studio 3.70.1

[App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730) · [Color Studio 3.70.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [3.70.1 downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/en.html)

App730 improves staging and startup. On one ST7567, uploading 1,081 files took **6 min 31.215 s** compared with 8 min 59.122 s for App722. All 1,081 file contents and Raw128 metadata matched after restart. From storage startup to first dispatch with that load we measured **3.802 s**. Times depend on the device, link and storage use.

Diagnostics compare the LCD identity, Z21, S112 and PFS1 with expected values. The report shows startup time, the negotiated Bluetooth interval and the watchdog flag at boot when available. App730 can request 15 ms on eligible 2M links. The peer can choose a different interval.

Diagnostics show the flash write lock and storage journal status. “Not checked” leaves the journal state unknown. For supported LiPo readings, the report shows the difference from the App730 default separately from filtering. It cannot confirm calibration.

After an upload, timing details show five device timings (PXGT) for confirmed groups in the staging folder. Preflight, planning, shard rebuild, manifest publication and cleanup are already part of the upload time. Missing measurements appear as “Unavailable”. The 40 guided LCD checks are joined by eight optional App730 observations covering menu text, the watchdog and more. Recording them starts neither an upload nor a firmware update.

## Archive · Color Studio 3.70.0

[3.70.0 downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0/en.html) · [Original release with App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730)

## Archive · App719

The App719 migration target reports `2.22.0-DE4.6-t2` and counter 719. Finish restoration and the complete Raw128 comparison before installing the App733 application-only ZIP. Skip migration if PFS1 setup is already complete. [Package selection and migration guide](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs)

[Open the file manager](https://bluecyber81.github.io/pixl.js/) · [App719 phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [App719 full DFU for Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) · [App719 migration kit and instructions](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · [Windows portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/Allmiibo_Dateimanager_3_70_0-beta_5_Public_Portable.zip) · [Mobile installer and downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/en.html)

## LCD DE4.5 / App717 and File Manager 3.69.2 · 4 December 2026

The new orientation preset rotates the display and swaps the buttons together. Both individual settings remain available. Settings are arranged in four groups in one list. The Settings icon shows the quick-menu gesture. AmiiboLink and the BLE image receiver now identify a tag that could not be prepared or an image transfer that requires reconnecting.

The signed application update targets an nRF52832 ST7567 LCD already using mounted PFS1, Z21 and S112 7.3.0 (FWID `0x0126`). After the update, look for `2.22.0-DE4.5` and counter 717. Software qualification passed. App717 physical LCD acceptance and its 1,081-file benchmark are pending.

Two builds produced identical BIN and HEX files. All 236 host scripts and eleven linked ARM groups passed. Two OTA validators verified the signature. The Z21 models passed seven cryptographic cases and eight update cases including App716 → App717. [Firmware release](https://github.com/bluecyber81/pixl.js/releases/tag/de4.5) · [App717 test evidence](docs/validation/DE4_5.json) · [Source](https://github.com/bluecyber81/pixl.js/tree/de4.5)

[Open the file manager](https://bluecyber81.github.io/pixl.js/) · [Signed LCD firmware](https://github.com/bluecyber81/pixl.js/releases/download/de4.5/Allmiibo_LCD_DE4_5_App717_NUR_APP.zip) · [Windows portable](https://bluecyber81.github.io/pixl.js/downloads/web3.69.2/Allmiibo_Dateimanager_3_69_2_Public_Portable.zip) · [File manager downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.69.2) · [Installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html) · [Deutsch](README.de.md)

Color Studio 3.69.2 offers App717 as the current LCD release in the updater. Versions and downloads links the firmware package, corresponding source and installation instructions. App716 remains available as an earlier release.

## LCD DE4.4 / App707 and File Manager 3.69.0 · 2 December 2026

DE4.4 uses the signed App707 for the ST7567 LCD with existing Packed LittleFS (PFS1), Z21 and Nordic S112 7.3.0 (FWID 0x0126). **Device & diagnostics** displays **2.22.0-DE4.4-t13 / App707**. If this build is already installed, you can start using File Manager 3.69.0 immediately.

The public web app is based on beta.21. Under **Device & diagnostics** it can compare the fixed folder from the original 13-file interruption test against its original manifest using read-only operations.

The smaller figure lookup table saves 1,280 bytes of program flash compared with App706. On one LCD, App707 mounted drive E and completed the diagnostic commands successfully in normal and recovery modes. Recovery reported its flash write lock. The 1,081-file upload time and a complete readback after an interrupted Bluetooth upload with this version pair remain unmeasured.

[Signed phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.4/Allmiibo_LCD_DE4_4_App707_NUR_APP.zip) · [Open file manager](https://bluecyber81.github.io/pixl.js/) · [Windows portable](https://github.com/bluecyber81/pixl.js/releases/download/web3.69.0/Allmiibo_Dateimanager_3_69_0_Portable.zip) · [Test evidence](docs/validation/DE4_4.json)

## File manager 3.67.1 · 26 November 2026

The catalogue now lists Noah’s and Mio’s costume rewards, including the jacketless variants. It also gives Nintendo’s 3 December 2026 release date and confirmed amiibo support for Xenoblade Chronicles 3 – Nintendo Switch 2 Edition. [GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.67.1)

## File manager 3.67.0 · 26 November 2026

On supported LCDs, the file manager groups checksums for small files during folder comparison. The figure catalogue loads on demand and includes eight new bilingual game notes. The upload dialog suggests shorter file names. The migration assistant can check available space directly for App680. [GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.67.0)

## LCD DE4.2 / App680 · Final · 25 November 2026

The owner tested App680 on their LCD and confirmed it as final. This release contains the same signed application as DE4.2-b2. **Device & diagnostics** therefore reports **2.22.0-DE4.2-b2**, application counter **680**. Devices already running this build need no further update. The application targets the ST7567 LCD with PFS1, Z21 and S112 7.3.0. PFS1 narrows file lookups by parent directory and updates an existing manifest in one LittleFS commit. If storage runs out, the firmware checks which generation was saved before retrying. [Phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_NUR_APP.zip) · [Verification kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_Pruefpaket.zip)

## File manager 3.66.3 · 25 November 2026

The main site and Windows download now offer DE4.2 / App680 as the regular LCD update. The separate OLED selection offers DE3.87 Test 6 / App86. On supported LCDs, the file manager reads small files in groups. In the figure catalogue, **Quick overview** lists directories and **Check file contents** reads the supported BIN files. [File manager](https://bluecyber81.github.io/pixl.js/) · [Windows portable ZIP](https://github.com/bluecyber81/pixl.js/releases/download/web3.66.3/Allmiibo_Dateimanager_3_66_3_Portable.zip) · [Web release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.66.3)

## File manager 3.66.2 · 25 November 2026

The main site and Windows download can now read small files in groups on supported LCDs. Folder uploads can publish new subfolders into existing directories and resume after interruption. LCD Web DFU negotiates write sizes and checks bootloader acknowledgments. DE4.1/App678 remains the default. The separate OLED profile retains its existing transfer settings. [Instructions and changes](web/LIESMICH_3_66_2.txt) · [optional App680 LCD beta](https://github.com/bluecyber81/pixl.js/releases/tag/de4.2-b2-lcd-transfer-test)

## LCD DE4.1 / App678 · Final · 25 November 2026

The regular LCD release includes App677’s confirmed wake-profile removal and retryable settings saves. Image reception, the animation player and phone scrolling text are available. File manager 3.66.1 recognizes the new firmware series in diagnostics and file operations. The signed phone ZIP updates the application on an LCD with PFS1, Z21 and S112 7.3.0. The 24 November owner report applies to the previous App677. [Phone ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.1/Allmiibo_LCD_DE4_1_678_NUR_APP.zip) · [Release notes](docs/DE4_1_RELEASE.md) · [Verification kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.1/Allmiibo_LCD_DE4_1_App678_Pruefpaket.zip)

## File manager 3.66.0 and LCD DE3.104 / App677 test

Enter scrolling text on your phone to preview, send or save for the LCD animation player. Mineru’s Construct now lists the Nintendo-confirmed rewards in three Zelda titles. One OLED Test 6 tester confirmed the remote connection and display capture. The optional LCD App677 adds a confirmation before forgetting the local Switch 2 wake profile and disabling automatic wake.

[Open the sender](https://bluecyber81.github.io/pixl.js/?workspace=stream) · [LCD Test 1 phone ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_104_677_NUR_APP.zip) · [Stable LCD App675](https://github.com/bluecyber81/pixl.js/releases/tag/de3.102)

## LCD DE3.89 / App662 · stable firmware

| Your LCD device | Download |
| --- | --- |
| Packed LittleFS (PFS1), Z21 and S112 7.3.0 are installed | [Application only for phones (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_DE3_89_662_NUR_APP.zip) |
| A compatible LCD needs Z21 and S112 7.3.0 | [Two-stage Android package including App662 (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_S112_7_3_0_Z21_DE3_89_662_KOMPLETT.zip). Requires a bootloader counter below 21, the matching signing key and the correct flash layout. |
| You want to inspect the firmware | [Review kit with BIN, HEX and verification results](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_DE3_89_App662_Pruefpaket.zip) |

Back up your files and select the intact ZIP in **nRF Device Firmware Update**. For SPIFFS or an unidentified filesystem, start with the [migration guide](docs/MIGRATION_PFS1.md). [Flashing instructions](https://bluecyber81.github.io/pixl.js/guide/en.html#flash)

On 19 November 2026 the owner confirmed successful practical testing on one LCD. File manager 3.58.2 reported App662, the matching LCD source ID, Z21 and S112 7.3.0. Timing against Mochi on App662 and resuming an interrupted Android firmware update still need separate device tests. [Device readback](docs/validation/DE3_89_LCD_READBACK.json)

## File manager 3.58.2

Preview, verification and backup can read a small file with a single request. A repeated search checks whether storage has changed before reusing the directory listings. Reconnect in the same browser tab to resume an interrupted folder upload. [Open the file manager](https://bluecyber81.github.io/pixl.js/) · [Windows package and source](https://github.com/bluecyber81/pixl.js/releases/tag/web3.58.2)

## OLED DE3.87 Test 6 and file manager 3.58.1

The OLED prerelease improves Bluetooth remote discovery, SH1106 contrast adjustment and database slot saving. AmiiboLink retains the active slot after a read error. SPIFFS and native LittleFS were tested on simulated flash. On 18 November 2026, a tester confirmed the remote connection and screen capture on one OLED running Test 6. The captures show the 5% and 100% contrast targets. No panel brightness measurement was reported. [OLED app for phones](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/Allmiibo_OLED_DE3_87_Test6_APP.zip) · [English guide](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/GUIDE_OLED_Test6_EN.txt) · [Test kit](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/Allmiibo_OLED_DE3_87_Test6_Pruefpaket.zip)

The file manager offers the signed OLED application for computer-based DFU. LCD DE3.87/App660 is a prerelease for PFS1, Z21 and S112 7.3.0. At the time of that release the regular LCD firmware was DE3.81/App654. [Web downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.58.1) · [Firmware selection](docs/COMPONENTS.md)

## File manager 3.55.8

Flash OLED DE3.84 Test4 / App84 directly from a computer browser. The updater selects the matching target and verifies the bundled ZIP, carrying current boot observations into the transfer. German and English instructions are included.

## File manager 3.55.6

On App657, **Device & diagnostics** shows the running application's source ID, an available fault note from the previous boot, and cache pages used at the last mount. The German and English guided checks include 40 additional LCD cases. [Open the file manager](https://bluecyber81.github.io/pixl.js/) · [Windows package and source](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.6)

## LCD DE3.84 / App657 · owner-tested preview

All four games follow the 180° display setting and include German and English controls. Open **Settings** for automatic dimming and the display and key test. On 17 November 2026, one LCD owner reported successful practical testing with Z21 installed. The report does not list individual cases. Resuming a physically interrupted Android update remains open.

For an Allmiibo LCD with ST7567, Packed LittleFS (PFS1), Z21 and S112 7.3.0, select the intact ZIP in **nRF Device Firmware Update**. [Mobile app ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-lcd-test1/Allmiibo_LCD_DE3_84_657_NUR_APP.zip) · [Sources, ELF files, maps and tests](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-lcd-test1/Allmiibo_LCD_DE3_84_App657_Pruefpaket.zip) · [GitHub build and tests](https://github.com/bluecyber81/pixl.js/actions/runs/44047724527)

## DE3.81 / App654 · Z21 · File manager 3.55.5

The current LCD firmware is DE3.81 / App654. With Packed LittleFS (PFS1), S112 7.3.0 and Z19, Z20 or Z21, use the [application ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_654_NUR_APP.zip). For a compatible LCD with an older bootloader, the [Android system package](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_S112_7_3_0_Z21_DE3_81_654_KOMPLETT.zip) installs S112 7.3.0, Z21 and App654. [LCD installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html#flash) · [Separate OLED trial](https://bluecyber81.github.io/pixl.js/guide/en.html#oled)

## Archive · File manager 3.55.4

The firmware selector and guide link to the packages for each board. At the time of version 3.55.4, the LCD choices were stable DE3.75 and the DE3.81 preview. The DE3.81 OLED trial for S112 7.2.0 is an application-only phone update. [Stable LCD release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.75) · [OLED trial and guide](https://github.com/bluecyber81/pixl.js/releases/tag/de3.81-oled-t1) · [File manager 3.55.4](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.4)
The remote distinguishes a closed Bluetooth picker from a sent action that lost its acknowledgement. [Set up the OLED remote](https://bluecyber81.github.io/pixl.js/guide/en.html#oled-remote)

## DE3.81 / App654 · Z21 · Web 3.55.3

In **Device & diagnostics**, battery history shows the duration, voltage range and gaps between readings. The first fresh reading after a pause marks the resumption. CSV exports include the reason in a fifth column, `pause_reason`. [Open the file manager](https://bluecyber81.github.io/pixl.js/) · [Windows and source downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.3)

DE3.81 / App654 keeps the active figure selected when a switch is declined and lets AmiiboLink retry if tag creation fails. Z21 restores the receiving indicator when DFU resumes. An LCD owner confirmed flashing and initial operation. Recovery after an actual radio disconnect still needs a device test. [App654](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_654_NUR_APP.zip) · [Android package with S112 7.3.0 and Z21](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_S112_7_3_0_Z21_DE3_81_654_KOMPLETT.zip) · [Sources and test evidence](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_Z21_Pruefnachweise.zip)

## Web 3.53.0 · 15.11.2026

Backups can reuse small files from a previous ZIP after checking their current digest on the device. Optional ZIP compression, backup phase timings and offline figure checks are available. Rename and ZIP import show the remaining path length. Device & diagnostics can inspect MIFARE Mini slots.

## DE3.75 / App648 · Web 3.52.1

**DE3.75 / App648 was the stable LCD firmware at the time** for devices with PFS1, Z19 and S112 7.3.0. On one LCD, the owner verified list return and wake in both apps. The Switch also recognized a known figure. If you already installed the signed App648, you can keep using it. [Download the app ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_LCD_DE3_75_648_NUR_APP.zip) · [Android package for compatible older bootloaders](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_LCD_S112_7_3_0_Z19_DE3_75_648_KOMPLETT.zip) · [Release notes and device checks](docs/RELEASE_DE3_75.md)

## DE3.74 / App647 and file manager 3.50.0

**Final LCD release.** On 14 November 2026, the owner confirmed that display capture in the remote control worked on their Allmiibo LCD with DE3.74 and file manager 3.50.0. The diagnostic export identifies App647, bootloader Z19 and SoftDevice S112 7.3.0. [Firmware release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.74)

Under **Remote control**, refresh the display image to see the current device menu on your phone. Rotate the image, save it as a PNG, or take another photo after navigating. Enable the BLE remote in settings on the awake LCD and connect to **Pixl.Remote**. DE3.74 adds the photo capture command. On DE3.73 you can also check the connection and see when the device answered. Cancelling an earlier connection attempt preserves a later file session.

[Signed Android DFU ZIP for LCD with PFS1, Z19 and S112 7.3.0](https://github.com/bluecyber81/pixl.js/releases/download/de3.74/Allmiibo_LCD_DE3_74_647_NUR_APP.zip) · [File manager 3.50.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.50.0)

## File manager 3.49.0

On iPhone the file manager explains catalogue access and Bluetooth options. Comparing a folder again can identify files changed on both sides. Devices running cylin577 firmware have a dedicated PixLink connection option. [Release and downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.49.0)

## File manager 3.48.4

The online catalogue check reports missing game notes and write support in the source. Reviewed notes remain available. The remote supports the keyboard and shows which command the device acknowledged. Dragoon and Hydra share a board code, so file inspection lists both possible machines. [Release and downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.4)

## File manager 3.48.3

The offline catalogue contains 954 figure IDs. In **Figure catalogue → Game → Kirby Air Riders**, all seven riders appear, including Sword Kirby & Dragoon and Noir Dedede & Hydra. German names also find the matching cards. The firmware name filter covers the 952 IDs in the published App646. [Windows ZIP](https://github.com/bluecyber81/pixl.js/releases/download/web3.48.3/Allmiibo_Dateimanager_3_48_3_Portable.zip) · [Source ZIP](https://github.com/bluecyber81/pixl.js/releases/download/web3.48.3/Allmiibo_Dateimanager_3_48_3_Quellcode.zip)

## DE3.72 / App645 and file manager 3.48.1

The LCD test application restores the selected data slot and the figure last viewed in the detail screen. Four English and German game notes for Mipha and Urbosa have been corrected. File manager 3.48.1 adds App645 to the local capacity check. [Changes and validation](https://github.com/bluecyber81/pixl.js/releases/tag/de3.72) · [Open the file manager](https://bluecyber81.github.io/pixl.js/)

| Starting point on the LCD device | Download |
| --- | --- |
| Packed LittleFS is set up and Z19 and Nordic S112 7.3.0 are installed | [DE3.72 application only](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_DE3_72_645_NUR_APP.zip) |
| Compatible nRF52832 LCD, matching flash layout and working Secure DFU with the matching key. Bootloader counter below 19 and S112 FWID 0x0103 or 0x0126 | [Full S112 7.3.0, Z19 and DE3.72 package](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_S112_7_3_0_Z19_DE3_72_645_KOMPLETT.zip). Complete both stages with **nRF Device Firmware Update** on Android. |
| Older SPIFFS device to be migrated | [DE3.30-PREP / 600 preparation application](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_SPIFFS_DE3_30_PREP_600.zip). Back up existing files. Before switching the system, verify the complete Raw128 backup against the source device and run the local capacity check. [LittleFS migration guide](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs) |

The guide lists board and counter requirements. Initializing LittleFS erases the old E: drive. Restore the verified backup and complete the final comparison against the device. [Installation guide](https://bluecyber81.github.io/pixl.js/guide/en.html) · [Windows, sources and ChatGPT review kit](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.1)

## File manager 3.48.0 and LCD test firmware DE3.71t1

The file manager helps preserve completed backup ZIPs, exports filtered ZIP comparisons as CSV or JSON, and lets you move favourites and search filters between browsers. The Windows launcher now detects when its background server has stopped after an acknowledged shutdown.

On an LCD Allmiibo running App644, the tester reached the selected figure after Back to List and after sleep/wake on the paths exercised in the file emulator and the amiibo database. This signed application update is for compatible LCD units using Packed LittleFS. [Open the file manager](https://bluecyber81.github.io/pixl.js/) · [File manager downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.0) · [LCD test firmware](https://github.com/bluecyber81/pixl.js/releases/tag/de3.71t1)

## File manager 3.47.0

The amiibo emulator sorts the displayed folder page once. With DE3.70, **Device & diagnostics → Read all diagnostic values** reports center-button events through the first main-menu selection and the duration of the app launch call. The record is held in RAM until restart. [LCD DE3.70 (ZIP)](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_70_642_NUR_APP.zip) · [Web 3.47.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.47.0)

## File manager 3.46.0

Under **Backup**, choose two saved backup ZIPs to see added, removed and changed entries, even while disconnected. Under **Update**, open a published LCD package in the Nordic DFU app on Android. The DE3.69 LCD test release lists the last five figures opened in the amiibo database. [DE3.69 LCD (ZIP)](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_69_641_NUR_APP.zip) · [Web 3.46.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.46.0)

## File manager 3.45.0 · LCD DE3.68 / 640 · 2026-11-09

Choose a game in the catalogue to see matching figures from your collection. In Backup, the folder comparison also lists files present only on the device. On the LCD, test firmware DE3.68 remembers the last opened app when returning to the main menu. You can give each connected device a name in this browser. Switching devices shows the name associated with the current connection. [DE3.68 LCD (ZIP)](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_68_640_NUR_APP.zip) · [Web 3.45.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.45.0)

## File manager 3.44.0 · 8 November 2026

When you open the file manager, it selects the first supported language in your browser’s preference list. Use the language menu to choose a fixed language or return to automatic selection.

The firmware updater, guide and download page also support German and English. The English interface now shows catalogue errors, report filenames and region names in English. Switching languages never renames any files on your device.

- **3.44.0** · [Web source (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.44.0/Allmiibo_Dateimanager_3_44_0_Quellcode.zip) · [ChatGPT review package (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.44.0/Allmiibo_DE3_67_Z19_Web3_44_0_ChatGPT_Pruefpaket.zip)

## File manager 3.43.1 · 8 November 2026

The local LittleFS capacity check shows DE3.67 with application counter 639 as the latest verified firmware. This storage profile covers DE3.55 through DE3.67.

- **3.43.1** · [Web source (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.43.1/Allmiibo_Dateimanager_3_43_1_Quellcode.zip) · [ChatGPT review package (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.43.1/Allmiibo_DE3_67_Z19_Web3_43_1_ChatGPT_Pruefpaket.zip)

## File manager 3.43.0 and LCD test release DE3.67 · 8 November 2026

Folder backups can resume after restarting the browser. The figure catalogue saves web favourites, named filters and HTTPS link lists. You can rotate an LCD capture by 180° before saving it. [User guide](docs/DATEIMANAGER_WEB.md#dateimanager-3430)

**LCD test release DE3.67 / 639.** All 54 distinct usage notes across 63 game associations can be read in German on the device. Long notes scroll to the last pixel. German game hints and the QR code were confirmed on the LCD. The renderer test covers the last scroll pixel. [Download for Android](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_67_639_NUR_APP.zip)

- **3.43.0** · [Web source (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.43.0/Allmiibo_Dateimanager_3_43_0_Quellcode.zip) · [ChatGPT review package (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.43.0/Allmiibo_DE3_67_Z19_Web3_43_0_ChatGPT_Pruefpaket.zip)

## File manager 3.42.2 · 8 November 2026

The illustrated shortcuts for figure import and firmware updates take up less space at the top. Both still open with one tap. On a phone you can download the web source or the ChatGPT review package for either 3.42.2 or 3.42.1. [Web 3.42.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.42.2) · [Web guide](docs/DATEIMANAGER_WEB.md#dateimanager-3422)

- **3.42.2** · [Web source (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.42.2/Allmiibo_Dateimanager_3_42_2_Quellcode.zip) · [ChatGPT review package (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.42.2/Allmiibo_DE3_66_Z19_Web3_42_2_ChatGPT_Pruefpaket.zip)
- **3.42.1 (previous release)** · [Web source (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.42.1/Allmiibo_Dateimanager_3_42_1_Quellcode.zip) · [ChatGPT review package (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/web3.42.1/Allmiibo_DE3_66_Z19_Web3_42_1_ChatGPT_Pruefpaket.zip)

## File manager 3.42.1 · 8 November 2026

Two illustrated shortcuts open figure import and firmware updates on a phone. The six workspaces have distinct accent colours. Your device shows the current folder and a wide gradient bar for used storage. Figure import now opens on the first click even while the browser is still loading the view. The guide also covers Nordic’s desktop Bluetooth DFU option with a compatible adapter. [Web 3.42.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.42.1) · [Web guide](docs/DATEIMANAGER_WEB.md#dateimanager-3421)

## File manager 3.42.0 · 8 November 2026

Home now opens figure import or firmware updates directly. If a source blocks a catalogue download, open it in the browser and check the saved BIN. Download files directly from device search results and export the checked inventory as a CSV for Excel. [Web 3.42.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.42.0) · [Guide: firmware, bootloader and LittleFS](https://bluecyber81.github.io/pixl.js/guide/en.html)

## File manager 3.41.0 · 7 November 2026

Each catalogue entry can remember a direct HTTPS link to its BIN file. Click the figure name to download it. The browser checks the size, basic structure and figure ID first. [Web 3.41.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.41.0) · [Usage](docs/DATEIMANAGER_WEB.md#dateimanager-3410)

## File manager 3.40.1 · 7 November 2026

The updater preselects the package from its download card and clears the loaded ZIP when the selection changes. The catalogue filter includes the three series with announcements only. Completed backups report fresh and reused file counts and sizes. [Web release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.40.1) · [LCD and Android backup observations](docs/validation/DE3_66_LCD_READBACK.md)

## DE3.66 / 638 and file manager 3.40.0 · 7 November 2026

The LCD test application supports display capture and can hash files up to 572 bytes on E: when resuming a backup. Web 3.40.0 adds nine figure announcements, inline search previews and estimated time remaining during DFU. Inventory still uses 952 confirmed figure IDs. DE3.65 / 637 is the stable application verified on LCD with Z19 and Nordic S112 7.3.0. Display capture, button input, menus and NFC on a Switch were confirmed on one LCD unit. An interrupted backup resumed over Windows Bluetooth and in Chrome on Android. [Features and installation](docs/RELEASE_DE3_66.md) · [Web downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.40.0)

[Firmware and bootloader history](docs/VERSIONEN_FIRMWARE.md) · [File manager patch history](docs/VERSIONEN_WEB.md)

## DE3.65 final and file manager 3.39.5

Sync explains how to repeat a comparison when a device or local file has changed. Backup explains the limits of resuming. Web DFU and the phone download offer identical App637 bytes. An LCD device reported Z19 and Nordic S112 7.3.0. [LCD](docs/validation/DE3_65_LCD_READBACK.json) · [Web](docs/RELEASE_WEB3_39_5.de.md)

# DE3.65 / 637 and file manager 3.39.4

The LCD application corrects the three-line scrollbar and frees 2,672 bytes of program flash versus DE3.64. The file manager explains filename conflicts, translates the 54 distinct English catalogue hints into German and supports a screen wake lock during DFU. The signed app was accepted by Z19 with App636 in an ARM model. [Application and checks](https://github.com/bluecyber81/pixl.js/releases/tag/de3.65) · [Web release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.39.4)

# File manager 3.39.3 · DFU completion and file names

File manager 3.39.3 reports when the browser requested the Bluetooth disconnect after a confirmed firmware transfer. During uploads, folder sync and renaming, length errors now identify the name or path, its size in UTF-8 bytes and the limit. After the device returns to its main menu, reconnect and check its reported firmware version under **Device & diagnostics**. [Usage and test evidence](docs/RELEASE_WEB3_39_3.de.md)

---

# DE3.63 / 635 · File manager 3.39.2

**Amiibo database → open figure → short centre press → Note / hints** makes the personal note and selected game's catalogue hint independently accessible. Short left/right changes between two pages, holding scrolls whole text lines, and centre returns to the menu. The same menu is available in the database slot view. Reading these pages changes no tag data, personal note, protection flag or save.

Eight existing German translations covering 13 catalogue associations are now also available in the firmware. Lookup requires the exact English source text; other available notes retain English. The hint depends on the selected database game. A missing hint does not establish game incompatibility.

**LCD rendering fix:** The production font now includes the previously missing uppercase umlauts **Ä, Ö and Ü**, including when used in personal notes. Existing glyphs are retained; this does not add support for all other Unicode characters.

Web 3.39.2 displays the bundled data version beside “Catalogue notes” in figure details and the selected-file preview. Existing screen-awake, backup and collection features remain included.

**Allmiibo_LCD_DE3_63_635_TESTSTAND.zip** updates only the application on matching LCD/PFS1 devices. It does not replace the bootloader, S112 or PFS1 and requires no new migration or formatting. No startup-speed improvement is claimed. Physical qualification of DE3.63 and extended phone/Bluetooth operation remain pending. A diagnostic export and positive user report dated 6 November 2026 now identify Z17 together with DE3.62; this does not qualify the new app. [Usage and limits](docs/RELEASE_DE3_63.md) · [Build](docs/BUILD_DE3_63.md) · [Web](docs/RELEASE_WEB3_39_2.de.md)

---

# Web 3.39.1 · Keep the screen awake during active operations

During backups, file transfers and longer device reads, the visible page requests a screen wake lock where supported. The status is visible, can be disabled, and offers an explicit retry. Completion, disconnect and unmount release it; returning to a visible tab requests it again. An OS release does not trigger an automatic retry loop.

Manual locking, browser suspension and power policies can still interrupt Bluetooth. No live device or Android qualification. App DE3.62/634, Z17 and S112 are unchanged. [Details](docs/RELEASE_WEB3_39_1.de.md).

# Web 3.39.0 · App DE3.62 / 634 unchanged

Locally prepared browser update dated 6 November 2026. Publication, a fresh personal backup and physical device testing are separate steps not established by these notes.

* **Figure details and selected-file preview:** Bundled notes for 952 figures and 1,344 associations. Eight partial German translations cover 13 associations; other available notes retain their English source. Associations are not game-test results.
* **Collection check:** Matching figure IDs are distinguished from SHA-256 file-content groups using bytes already read, without extra BLE reads. Quick mode makes no byte-equality claim; no automatic deletion.
* **Device & diagnostics → Inspect card slot locally:** An optional local repair copy requires a supported MF0 type, matching v8 configuration and `NN.bin`, the known legacy UID-copy pattern and valid BCC bytes. Original files remain intact; nothing is written to the device.
* **Import ZIP:** Exact inactive OLD/NEW journal files remain archived and are visibly excluded from restore. Active or unknown transactions block the whole import; source paths, remapped targets and fresh target state are checked.

App **DE3.62 / 634**, bootloader **Z17** and **S112 7.3.0** remain unchanged. [Usage and limits](docs/RELEASE_WEB3_39_0.de.md).

# DE3.61 · Web 3.37.4

**DE3.61 / 633** is a signed application update for the nRF52832 Allmiibo LCD with an existing Packed LittleFS (PFS1) volume, including the tested Z15 device configuration with Nordic S112 7.3.0. This application has passed computer-based checks. On-device testing of DE3.61 is pending.

* **Settings.** All 21 main settings and their values fit the German and English LCD layouts with menu animation disabled. The remote control state shows when it expires. The RAM overlay uses its drawing font to calculate text width.
* **Storage startup.** Mounting the same test image with 1,131 files and 77 directories took 4,531 flash reads instead of 4,712. **Device & diagnostics → Read startup times** now separates mounting, journal recovery and the rest of storage initialization.
* **Catalog.** More compact references leave 2,644 additional bytes free in application flash. The final image preserves all 952 figures, 82 games, 1,344 links and their localized descriptions.
* **File manager 3.37.4.** Diagnostics distinguish the firmware-reported ATT MTU from the usable transport value size. The version comparison recognizes Z15 and identifies the Z16 return package with its Z13 code separately.

[LCD comparison](docs/validation/DE3_61_LCD.png) · [Validation results](docs/validation/DE3_61.json)

# DE3.60 · Web 3.37.3

**DE3.60 / 632** improves the 128 × 64 LCD controls. The signed update contains the device application for the nRF52832 Allmiibo LCD with an existing Packed LittleFS (PFS1) volume.

* **Bluetooth file transfer.** Holding left or right changes the QR page once. The code opens the file manager on GitHub Pages. The status screen also shows the exit gesture.
* **On-screen keyboard.** Holding a letter enters one uppercase character. Holding Enter confirms once. Backspace still repeats. Use X to cancel without saving.
* **Settings.** Short values such as ON and OFF have a fixed column. Disabling animation still shows the title. A save error stays on screen for acknowledgement. A failed card export preserves the filename for retry.
* **Amiibo emulator → file menu → create multiple tags.** The display shows the file and its number in the batch. Cancel stops between committed files. Existing names, a full drive and insufficient RAM have distinct messages.
* **File manager 3.37.3 → Firmware update.** The page distinguishes transfer, checksum checks and final Execute acknowledgement. The running application version is confirmed separately after restarting.

## File manager 3.37.3

The DFU page shows when the bootloader receives application data, when the final checksum is checked, and when the bootloader acknowledges completion. You can then open the file manager to reconnect. Check the version in the device menu first. Interrupted transfers retain the last acknowledged byte count. [DFU instructions](docs/DATEIMANAGER_WEB.md)

## File manager 3.37.2

If Bluetooth disconnects during a figure upload, the file manager retains the affected paths and the original session. If the outcome is uncertain, reconnect the same device and check the destination folder before retrying. Keep the browser tab open to retain the notice. Switching devices clears the previous device’s success and error messages. Recovery notes still identify the original session. [GitHub Release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.2)

## File manager 3.37.1

Collection scans and folder backups show Bluetooth read progress with an estimated countdown. Folder verification during a ZIP backup has a separate estimate. Combined device diagnostics show the section being read. Orange catalogue cards explain the specific warning for each figure. Reload the file manager in the browser to use it. [Web download](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.1)

## DE3.59 firmware and file manager 3.37.0

**DE3.59 / 631** is an application update for the nRF52832 Allmiibo LCD with an existing Packed LittleFS (PFS1) volume. **File manager 3.37.0** also supports older diagnostic reports. The BL8 bootloader, Nordic S112 7.3.0, on-disk format and catalog remain in place.

* **Startup reads.** The four existing cache pages now keep recently used block headers. Mounting the same synthetic collection (1,131 files, 77 directories) required 4,712 SPI reads instead of 4,802. The mount-only cache still needs 1,032 bytes. This measures reads, not elapsed time on hardware.
* **Card emulator → Slots → Slot count.** A failed save identifies a slot count that is still in RAM. A short center press retries without re-reading a card that was already saved; a long press returns and preserves the pending change for a later save.
* **Device diagnostics → Runtime.** DE3.59 reports the untouched portion of the reserved stack. In **Startup times → Compare multiple cold starts**, the browser calculates median and range from 3–20 reports of the same firmware.
* **Settings → Version → Source-ID.** The short source identifier for this release is `7b4822b045b4`. Two independent builds produced the same image. The catalog in that image contains 952 figure IDs, 82 games and 1,344 associations.

**LCD device measurement.** Across one start per version on the same unit, storage took 2,321 ms on DE3.59 and 2,338 ms on DE3.58. The first event was dispatched at 2,426 ms and 2,443 ms respectively. Both intervals were 17 ms shorter in this comparison. The markers exclude the bootloader and visible display response. During the Bluetooth read, the firmware reported 5,240 of 8,192 stack bytes untouched and 10,644 heap bytes free. [Device results](docs/validation/DE3_59_READBACK.json)

Existing PFS1 installations need no format or restore. Flash the inner firmware ZIP only. Physical power loss during bootloader activation and sleep current are not established by these tests.

[OTA](https://github.com/bluecyber81/pixl.js/releases/download/de3.59/Allmiibo_LCD_DE3_59_631_TESTSTAND.zip) · [Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/de3.59) · [Tests](docs/validation/DE3_59.json) · [Build](docs/BUILD_DE3_59.md) · [S112](docs/validation/S112_7_3_0_VENDOR_READBACK.json)

---

# DE3.58 and file manager 3.36.0

**2.22.0-DE3.58 · DFU counter 630 · Allmiibo LCD with Packed LittleFS (PFS1)**

## On the Allmiibo

* **Card emulator → short middle press → Slot.** Cycling with left/right or selecting from the list now reports a failure to save the old card. In that case the old slot and its changed data remain in RAM. A failure to load the newly selected card has a separate error message.
* **Card emulator → short middle press → Slots Settings… → Slot Num…** With slot 50 selected, shrinking to eight slots could leave slot 50 active after an error on the second storage access. The emulator now saves the previous card once. Failure before a new slot is selected preserves the previous count and slot. Configuration and settings writes can be retried.
* **Card ID.** Pressing or holding the middle button on this information row no longer triggers a flash access.
* **Exiting, sleeping or restarting.** The emulator pauses NFC while it saves. If saving fails the app remains open. A short middle press retries and a long middle press returns to the previous view. Choose the intended action again after a successful retry. Cancelling preserves intentionally volatile Shadow state.
* **German menus.** Shorter labels cover firmware update, restart, wake on NFC/BLE, tag count and middle-button confirmation. **Settings → Info** lists bluecyber81 and cylin577.

## In the browser

1. For an optional device comparison, open **Device & diagnostics → Read all diagnostic values** in the file manager and read the boot information. Disconnect the file session before switching to DFU.
2. Open the **DFU page** and choose an application ZIP. Step 1 shows its application counter, hardware field and allowed SoftDevice FWIDs. A boot snapshot received within the previous ten minutes enables a comparison, including a lower counter or unexpected FWID. Without a snapshot, step 1 still displays the package data.
3. The page rejects mixed or contradictory initialization data before Bluetooth selection. The comparison does not verify LCD wiring or identify the device chosen in the subsequent Bluetooth dialog. Put the intended device in DFU mode and select it for transfer.

**Device & diagnostics → Read startup timings → Compare earlier startup report** compares the current six markers with a saved startup or combined diagnostic for the same device and a comparable collection. The browser handles the saved file locally. Negative differences in storage/application time mean faster. The markers exclude the bootloader and early SDK initialization.

With 1,131 synthetic files and 77 folders the host storage test took **4,802 physical reads instead of 5,181**, reducing reads by 379 and bytes read by 97,024. On 4 November, storage initialization on the same Allmiibo took **2,387 ms on DE3.58 versus 2,450 ms on DE3.57**. Time to first application dispatch was **2,490 versus 2,553 ms**. Both differences were 63 ms across one startup per version. The DFU page also compares SHA-256 of the entire BIN with the hash in its matching DAT.

In the NOR model, 100 saves of one unchanged 540-byte file required zero program or erase operations. When the last payload byte changed each time, the model still recorded 2,412 program operations and 279 erases. Comparing the changed bytes incurred extra reads. [Storage measurements](docs/validation/DE3_58_STORAGE.json).

## Downloads

- **Flash this inner application ZIP** as downloaded. [Allmiibo_LCD_DE3_58_630_TESTSTAND.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.58/Allmiibo_LCD_DE3_58_630_TESTSTAND.zip)
- **Portable file manager** with Windows launcher. [Allmiibo_Dateimanager_3_36_0.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.58/Allmiibo_Dateimanager_3_36_0.zip)
- **Full corresponding source** including firmware, tests and build instructions. [Allmiibo_DE3_58_Quellcode.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.58/Allmiibo_DE3_58_Quellcode.zip)
- **Web source** including browser tests. [Allmiibo_Dateimanager_3_36_0_Quellcode.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.58/Allmiibo_Dateimanager_3_36_0_Quellcode.zip)
- **Complete bundle** containing the four individual archives and checksums. Extract it to find the application ZIP. [Allmiibo_DE3_58_Web3_36_0_Gesamtpaket.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.58/Allmiibo_DE3_58_Web3_36_0_Gesamtpaket.zip)

## Compatibility and evidence

On matching LCD/PFS1 devices this is an application update. It requires no formatting or collection restore. SPIFFS and ordinary upstream LittleFS need a separate migration. BL8 and the Nordic SoftDevice have their own component documentation.

The built ARM image was checked for **952 figure IDs and 1,344 game mappings with three localized texts per mapping**. That comparison covers the firmware catalogue. To check a personal collection, connect the device and run the file manager's collection scan.

The final sources passed 141 firmware suites and 1131 browser host tests. The built pages passed 21 production checks at the root and 21 under the GitHub Pages path. The public ARM rebuild produced the same application bytes as the signed OTA.

The Allmiibo reported DE3.58/630, the BL8 fingerprint and Nordic S112 7.3.0 over Bluetooth. Its application heap had 10,668 bytes free, with a largest free block of 10,560 bytes. The settings matched the baseline byte for byte, and the root directory still contained nine entries. The owner confirmed card-slot switching and NFC recognition of a figure on Switch 2. Deliberate storage failure tests ran on the host. [DE3.58 device readback](docs/validation/DE3_58_READBACK.json) · [DE3.58 validation](docs/validation/DE3_58.json) · [DE3.57 device evidence](docs/validation/DE3_57_READBACK.json) · [BL8 and Nordic S112 evidence](docs/COMPONENTS.md) · [Build instructions](docs/BUILD_DE3_58.md).


---

# DE3.57 / file manager 3.35.1 – Bluetooth status at a glance

**LCD application 2.22.0-DE3.57 / counter 629 · file manager 3.35.1 · BL8 · Nordic S112 7.3.0 · Packed LittleFS PFS1**

A Bluetooth status indicator replaces the unchanging pictogram beside the voltage. It distinguishes inactive, advertising, a physical link without a ready data channel, a ready data channel, and disconnecting or switching mode. This also applies to optional remote-control connections, without enabling Bluetooth itself. See the [symbol guide](docs/BLUETOOTH_STATUS_DE3_57.md).

The indicator follows existing state changes, without extra radio queries, timers, animation or storage writes. “Data channel ready” does not mean a file is transferring or every remote command is permitted during NFC operation. The existing file-transfer screen retains its own status display.

File manager 3.35.1 carries the matching application OTA and compares the application against DE3.57. Diagnostics from 3.35.0 remain available. BL8, S112, PFS1 and existing collections are not replaced by this application update. Existing matching PFS1 devices need neither formatting nor restoration.

## Downloads

- [Allmiibo_LCD_DE3_57_629_TESTSTAND.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.57/Allmiibo_LCD_DE3_57_629_TESTSTAND.zip): application-only flashable OTA; use the unchanged ZIP.
- [Allmiibo_Dateimanager_3_35_1.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.57/Allmiibo_Dateimanager_3_35_1.zip): portable file manager.
- [Allmiibo_DE3_57_Quellcode.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.57/Allmiibo_DE3_57_Quellcode.zip): firmware/project source and developer documentation.
- [Allmiibo_Dateimanager_3_35_1_Quellcode.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.57/Allmiibo_Dateimanager_3_35_1_Quellcode.zip): browser source and tests.
- [Allmiibo_DE3_57_Web3_35_1_Gesamtpaket.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.57/Allmiibo_DE3_57_Web3_35_1_Gesamtpaket.zip): complete download; **the outer ZIP is not flashable**.

[Online file manager](https://bluecyber81.github.io/pixl.js/) · [DFU page](https://bluecyber81.github.io/pixl.js/dfu/web.html) · [Build guide](docs/BUILD_DE3_57.md) · [Validation](docs/validation/DE3_57.json)

## Validation scope

Host tests check state transitions and actual LCD rendering. Build and package checks are documented separately from device testing. **Physical validation of the new indicator is pending.** Earlier successful DE3.56 diagnostics are not relabelled as DE3.57 device tests. This release does not claim faster startup or greater radio range.

Enlarged preview from the firmware renderer, not a device photograph.

![DE3.57 Bluetooth status](https://raw.githubusercontent.com/bluecyber81/pixl.js/de3.57/docs/images/de357-bluetooth-status.png)

---

# File manager 3.35.0 – combined read-only diagnostics

Browser-only update. Firmware DE3.56/628, BL8 and S112 7.3.0 are unchanged.

Device & diagnostics → Read all diagnostic values collects eight sections sequentially. The combined report adds startup markers, RAM details, configured stack/cache sizes, firmware-reported MTU, storage geometry and the last settings-menu session, with per-section receipt times and partial failures. Unknown battery state and unsupported storage commands no longer produce misleading values/errors. No background reads, file changes, formatting or firmware flash.

[Online file manager](https://bluecyber81.github.io/pixl.js/) · [Downloads and source](https://github.com/bluecyber81/pixl.js/releases/tag/web3.35.0) · [Usage and limits](docs/DIAGNOSTICS_3_35.md)

A subsequent user-provided phone report confirms all eight diagnostic sections in 1.352 seconds without section errors. This is readback evidence, not a complete hardware or stress test. [Evidence and limits](docs/validation/WEB3_35_0_READBACK.json).

---

# DE3.56 and Dateimanager 3.34.0: clearer input and an image gallery

**LCD application 2.22.0-DE3.56 / counter 628 · Dateimanager 3.34.0 · BL8 · Nordic S112 7.3.0 · Packed LittleFS PFS1**

This release improves LCD and browser usability. It also fixes inconsistent catalogue use after an update: device search, selection previews, file properties and local file inspection now use the same updated session catalogue as the catalogue panel.

## On the Allmiibo

- **When searching or renaming:** Even in an empty field, each key displays the character inserted by a short middle press. Previously it could display an uppercase letter while inserting a lowercase letter.
- **Short/held middle press:** The header shows hints such as `q/Q` for short/held input or `_/SP` for underscore/space. Existing input behavior is preserved. Long titles are clipped so they cannot cover this hint; no additional heap allocation is needed.
- **List position:** The scrollbar thumb remains at least three pixels tall in large folders and correctly reaches both ends. Integer arithmetic replaces floating point; empty lists have no misleading position marker.

## In the file manager

1. **Figure catalogue → Show images:** An optional gallery loads images only for the current page. No gallery images are requested before opt-in. A fixed-size placeholder handles unavailable images. URLs are pinned to the active catalogue revision. GitHub receives the public figure ID and the visitor's IP address, not device files.
2. **Figure catalogue → Filter collection:** After a collection scan, select present, not found, needs inspection, or unconfirmed/outdated entries. Existing green/orange/red evidence rules remain intact: a partial scan cannot establish absence, and a result retained after disconnection remains labelled as an earlier observation.
3. **Next/Previous:** Explicit page changes reveal and focus the start of the new results. Typing does not move focus or scroll the view. Old details close on a page change; the gallery preference remains selected.
4. **Check for new figures:** Accepted catalogue data also applies to device-wide search, selection previews, file properties and local figure-file inspection. An in-progress device search stops when the catalogue changes and can be restarted with the new data. Late results or image errors from the old revision cannot replace the current selection.

The bundled catalogue still contains **952 IDs**. Catalogue entries and images are not figure files, and an ID match proves neither signature validity nor game compatibility. No private BIN collection has been added.

## Downloads and installation

- [Allmiibo_LCD_DE3_56_628_TESTSTAND.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.56/Allmiibo_LCD_DE3_56_628_TESTSTAND.zip): **application-only OTA** for matching LCD/PFS1 devices. Do not extract and re-zip it.
- [Allmiibo_Dateimanager_3_34_0.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.56/Allmiibo_Dateimanager_3_34_0.zip): portable file manager with a local launcher.
- [Allmiibo_DE3_56_Quellcode.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.56/Allmiibo_DE3_56_Quellcode.zip): firmware/project source and contributor documentation.
- [Allmiibo_Dateimanager_3_34_0_Quellcode.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.56/Allmiibo_Dateimanager_3_34_0_Quellcode.zip): browser source and tests.
- [Allmiibo_DE3_56_Web3_34_0_Gesamtpaket.zip](https://github.com/bluecyber81/pixl.js/releases/download/de3.56/Allmiibo_DE3_56_Web3_34_0_Gesamtpaket.zip): complete download with instructions and checksums. **The outer archive is not flashable.**
- `SHA256SUMS.txt`: published asset checksums.

[Online file manager](https://bluecyber81.github.io/pixl.js/) · [Application DFU page](https://bluecyber81.github.io/pixl.js/dfu/web.html) · [Build guide](https://github.com/bluecyber81/pixl.js/blob/de3.56/docs/BUILD_DE3_56.md)

The browser additions do not require a device update. DE3.56 is required for the new keyboard rendering and scrollbar. **BL8, Nordic S112 7.3.0 and the PFS1 storage layout are unchanged.** An existing compatible collection needs no format or restore. Old DE3.8/DE3.16/SPIFFS and ordinary upstream LittleFS still require their own migration path; this ZIP does not convert their storage. [Separate BL8/S112 downloads](https://github.com/bluecyber81/pixl.js/releases/tag/bl8-s112-7.3.0) retain their own installation requirements.

## Validation and limits

Targeted regressions exercise the production Vue components with catalogue replacement, image opt-in, filters and pagination, plus device text-entry and scrollbar rendering in host tests. Final outcomes belong in the version-specific validation report. Earlier DE3.55 device observations are not device tests of DE3.56. **Direct testing of this new release on the physical device is still pending.** This update claims neither a faster startup nor new radio/NFC functionality.

Existing storage, button, Bluetooth/NFC, DFU, backup and migration functionality remains in the source. Private keys, device backups and figure dumps are excluded. Attribution and licenses from solosky, cylin577 and component authors remain applicable. [Detailed history](https://github.com/bluecyber81/pixl.js/blob/de3.56/docs/DEVELOPMENT_HISTORY.md).

## Previews

Browser screenshot without a device; LCD render from production code and fonts, not a photograph.

![Galerie](https://raw.githubusercontent.com/bluecyber81/pixl.js/de3.56/docs/images/de356-gallery.png)

![LCD-Tastatur](https://raw.githubusercontent.com/bluecyber81/pixl.js/de3.56/docs/images/de356-keyboard.png)
