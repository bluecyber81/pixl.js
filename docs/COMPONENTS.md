# Component identity and update boundaries

**App733 Final is the current LCD release.** You can update a compatible LCD directly from App732 or App730. Skip App731. If diagnostics already match the App733 profile with `2.22.0-DE4.6-t16` and counter **733**, disconnect and reload the file manager. The signed App733 ZIP is unchanged from the test release.

The application-only ZIP requires an ST7567 LCD with nRF52832, mounted Packed LittleFS (PFS1), Z21 and S112 7.3.0 (`0x0126`). The bootloader, radio stack and storage layout stay unchanged.

**Before updating** · Back up drive E including metadata and verify the backup. **Z21 blocks a normal downgrade to App732 or earlier after the update.** Stop on a warning, unknown hardware, uncertain storage layout or incomplete restore.

[Check LCD](https://bluecyber81.github.io/pixl.js/?workspace=update&dfuPackage=de4.6-app733-lcd-app) · [Firmware](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app733) · [Web](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3) · [App733 downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/en.html)

The table lists the independently versioned components as of **16 December 2026**.

**[Installation](INSTALLATION.md) · [Bootloader and SoftDevice history](BOOTLOADER_SOFTDEVICE_CHANGES.md) · [Separate component downloads](COMPONENT_DOWNLOADS.md) · [S112 reference distribution](../softdevice-s112/README.md)**

| Layer | Current project baseline | Identity |
| --- | --- | --- |
| Current LCD release | [App733 Final](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) | ST7567 · PFS1 · 2.22.0-DE4.6-t16 · counter 733 · [source](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_LCD_App733_Erweitert_Quellcode.zip) · [guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app733) |
| Previous LCD release | [App732 Final](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) | ST7567 · PFS1 · 2.22.0-DE4.6-t15 · counter 732 · [source](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_LCD_App732_Erweitert_Quellcode.zip) |
| Archived LCD release | [App730 Final](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App730_NUR_APP.zip) | ST7567 · PFS1 · 2.22.0-DE4.6-t13 · counter 730 · [source](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/Allmiibo_LCD_App730_Erweitert_Quellcode.zip) |
| Migration | [App719](MIGRATION_PFS1.md) | [SPIFFS kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · PREP600 → App719 → verify restore and Raw128 → App733 application only |
| Archived LCD release | [DE4.2 / App680](https://github.com/bluecyber81/pixl.js/releases/tag/de4.2) | ST7567 LCD with PFS1, Z21 and S112 7.3.0. The installed firmware reports 2.22.0-DE4.2-b2. [Application ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_NUR_APP.zip) · [Qualification](validation/DE4_2.json) |
| Previous regular LCD release | [DE4.1 / App678](https://github.com/bluecyber81/pixl.js/releases/tag/de4.1) | [App678 release notes](DE4_1_RELEASE.md). |
| Earlier regular LCD release | [DE3.102 / App675](https://github.com/bluecyber81/pixl.js/releases/tag/de3.102) | [App675 device readback](validation/DE3_102_LCD_READBACK.json). The intervening [App677 test release](https://github.com/bluecyber81/pixl.js/releases/tag/de3.104-lcd-test1) includes the owner’s LCD report. |
| Historical LCD previews | [App660](https://github.com/bluecyber81/pixl.js/releases/tag/de3.87-lcd-test1) · [App661](https://github.com/bluecyber81/pixl.js/releases/tag/de3.88-lcd-test1) | Earlier ST7567 application-only builds for PFS1, Z21 and S112 7.3.0. [App661 transfer comparison](validation/APP661_FOLDER_BENCHMARK.json) |
| Archived LCD release | [2.22.0-DE3.75](https://github.com/bluecyber81/pixl.js/releases/tag/de3.75) | Application-only DFU, counter 648. One owner confirmed list return and wake in both apps, and Switch recognition of a known figure. [Release notes](RELEASE_DE3_75.md) |
| OLED test application | [App88 Test 8](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip) | SH1106 · S112 7.2.0 |
| Earlier LCD preview | [DE3.80 / App653](https://github.com/bluecyber81/pixl.js/releases/tag/de3.80) | Temporary eight-page mount cache with a four-page fallback. The Android package also installs Z20 and Nordic S112 7.3.0. [Build and test evidence](validation/DE3_80.json) |
| Earlier LCD preview | [DE3.79 / App652 application ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.79/Allmiibo_LCD_DE3_79_652_NUR_APP.zip) | Cached external flash JEDEC diagnosis. Physical readback on DE3.79 is pending. [Build and host checks](validation/DE3_79.json) |
| Earlier LCD preview | [DE3.77 / App650 application ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.77/Allmiibo_LCD_DE3_77_650_NUR_APP.zip) | Larger voltage digits, an eight-segment battery and a charging indicator. Physical LCD acceptance is pending. [Build and display checks](validation/DE3_77.json) |
| Earlier LCD preview | [DE3.76 / App649 application ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.76/Allmiibo_LCD_DE3_76_649_NUR_APP.zip) | For LCD devices with PFS1, Z19 and S112 7.3.0. Adds Young Link and Young Zelda to the device database and LCD pictures for all seven Kirby Air Riders pairs. The physical LCD and game checks for these editions are pending. [Validation](validation/WEB3_54_0.json) |
| Previous stable LCD application | [2.22.0-DE3.74](https://github.com/bluecyber81/pixl.js/releases/tag/de3.74) | Counter 647. Remote display photo confirmed on a compatible LCD. [Device check](validation/DE3_74_LCD_ACCEPTANCE.json) |
| Earlier stable LCD application | [2.22.0-DE3.65](https://github.com/bluecyber81/pixl.js/releases/tag/de3.65) | Application-only DFU, counter 637, hardware field 52. [LCD device checks](FINAL_DE3_65.md) |
| Previous LCD test application | [2.22.0-DE3.72](https://github.com/bluecyber81/pixl.js/releases/tag/de3.72) | Counter 645, data-slot selection and corrected Zelda game notes. [Three installation options](INSTALLATION.md) |
| Previously tested LCD application | [2.22.0-DE3.71t1](https://github.com/bluecyber81/pixl.js/releases/tag/de3.71t1) | Application-only DFU, counter 644. Figure selection, list return, sleep and resume. |
| Previous public LCD test application | [2.22.0-DE3.70](https://github.com/bluecyber81/pixl.js/releases/tag/de3.70) | Counter 642. First-menu input and selection trace. |
| Earlier LCD test application | [2.22.0-DE3.69](https://github.com/bluecyber81/pixl.js/releases/tag/de3.69) | Application-only DFU, counter 641. Lists recent figures in RAM. |
| Earlier LCD test application | [2.22.0-DE3.68](https://github.com/bluecyber81/pixl.js/releases/tag/de3.68) | Application-only DFU, counter 640. Returning to the main menu reselects the last opened app when visible. |
| Earlier LCD test application | [2.22.0-DE3.67](https://github.com/bluecyber81/pixl.js/releases/tag/de3.67) | Application-only DFU, counter 639. German game hints and QR scanning were verified on an LCD. [Release and readback](RELEASE_DE3_67.md) |
| Earlier LCD test application | [2.22.0-DE3.66](https://github.com/bluecyber81/pixl.js/releases/tag/de3.66) | Application-only DFU, counter 638, hardware field 52. Build and model tests passed. Installation, display capture and backup resume over Windows Bluetooth were verified on one LCD. [Device checks](validation/DE3_66_LCD_READBACK.md). [Evidence](validation/DE3_66.json) |
| Current file manager | [Color Studio 3.70.3](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/en.html) | [Mobile](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/mobile/index.html) · [Checksums](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/SHA256SUMS.txt) |
| Previous file manager | [Color Studio 3.70.2](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/en.html) | [Mobile](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/mobile/index.html) · [Web release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2) |
| Archived web release | [Color Studio 3.70.1](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/en.html) | [Mobile](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/mobile/index.html) · [Web release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) |
| Archived web release | [3.70.0](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0/en.html) | [Original release with App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730) |
| Earlier web preview | [3.68.0-beta.4](https://github.com/bluecyber81/pixl.js/releases/tag/web3.68.0-beta.4) | [Hosted manager](https://bluecyber81.github.io/pixl.js/) · [Windows portable ZIP](https://github.com/bluecyber81/pixl.js/releases/download/web3.68.0-beta.4/Allmiibo_Dateimanager_3_68_0-beta_4_Portable.zip) |
| Current LCD bootloader | [Z21](../bootloader-z21/) | [Android package with App733](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) · [requirements](INSTALLATION.md) |
| Historical LCD bootloader | [Z19](../bootloader-z19/README.md) | Counter 19. The same 28 KiB boot region was read back with [App636](validation/Z19_APP636_BASELINE.json), [App637](validation/DE3_65_LCD_READBACK.json) and [App638](validation/DE3_66_LCD_READBACK.md). |
| Previous bootloader | Z17 | Counter 17, observed in the device export for App634 |
| Previously installed reference | Z15 | Counter 15; region SHA-256 below |
| Older reference bootloader | BL8 | Historical corresponding source retained; counters depend on packaging |
| LCD SoftDevice | Nordic S112 7.3.0 | FWID `0x0126`. Nordic supplies the binary. |
| OLED SoftDevice | Nordic S112 7.2.0 | FWID `0x0103`. OLED App88 / Test 8 uses the installed version. |
| LCD filesystem | Packed LittleFS (PFS1) | Uses the same packed layout as previous LCD PFS1 releases. |
| OLED filesystem | SPIFFS or native LittleFS | OLED App88 / Test 8 opens the existing supported filesystem. |

**Older bootloader on PFS1** · The [two-stage Android package](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) installs S112 7.3.0 and Z21, then App733. Only eligible pre-Z21 LCDs with the matching project key and memory layout qualify. Check [all requirements and both stages](https://bluecyber81.github.io/pixl.js/guide/en.html#android-app733) first. Package integrity and both signatures were verified. A physical update on a pre-Z21 LCD remains untested.

Uploading 1,081 files took **5 min 59.291 s** with App733 and **6 min 16.594 s** with App732, a decrease of 17.303 s (−4.59%). Startup with the test set fell from 3.847 s to **3.772 s**. After restart all 1,081 files and 138,368 raw metadata bytes matched. Settings and battery calibration were preserved.

One run per version on the same LCD, using web 3.70.2-beta.1 (App732) and 3.70.3-beta.1 (App733). Charging status differed. These runs cannot isolate the effect of firmware alone. [Timings and verification](APP733_LCD_EN.md)

### Earlier LCD tests

One ST7567 LCD confirmed App732, settings and battery calibration after the update. Uploading 1,081 files took **6 min 16.594 s** with web 3.70.2-beta.1. The App730 run with an earlier web build took 6 min 31.215 s. The 14.621 s difference applies to these two runs with different software. The LCD acknowledged the restart. The **App732** follow-up measured **3.847 s** at startup with the test collection. After restart, SHA-256 digests and all 128 raw metadata bytes (Raw128) matched for each of the 1,081 files.

The owner’s 19 November LCD diagnostic records App662, Z21 and S112 7.3.0. [App662 readback](validation/DE3_89_LCD_READBACK.json) · [Two-stage package verification](validation/DE3_89_COMBO.json)

The earlier LCD diagnostic records App654, Z21 and S112 7.3.0 (FWID 0x0126). [Readback](validation/DE3_81_LCD_READBACK.json) · [Historical App654 ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_654_NUR_APP.zip) · [Full system ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_S112_7_3_0_Z21_DE3_81_654_KOMPLETT.zip)

On 7 November 2026 the LCD device reported App637, Z19 and S112 7.3.0. The Z19 boot region matched the rebuilt reference, and the boot settings CRC matched. [Device readback](validation/DE3_65_LCD_READBACK.json)

The earlier DE3.60 readback after the Z15 update reported counter 15. Its full 28 KiB region hashed to `c3200211a846a2912a57c7e4f194d05185e08735df342bd549a201739286bade`. [DE3.61 validation](validation/DE3_61.json) records admission of the signed 633 application by the Z15 ARM code and rejection of an invalid signature or incompatible SoftDevice. Z15 also permits an older correctly signed application.

Use the SoftDevice version specified for the board and release. The OLED App88 / Test 8 package declares only `0x0103`. An application-only ZIP contains the device application. The LCD combined ZIP also includes a bootloader and SoftDevice.

BL8 code has been packaged with more than one monotonic bootloader counter (including 9 and 11). These counters are not the BL8 source version. The expected padded 28 KiB region SHA-256 is:

`add1f8f0422dc9da6c4e2ce90899e3fc7b5d0498993030c0bd5110cdc5b66130`

The historical BL8 corresponding source, SDK overrides, public verification key, source-input hashes and unsigned build instructions are in [bootloader-bl8](../bootloader-bl8/README.md). The historical Z17 corresponding source is in [bootloader-z17](../bootloader-z17/README.md). `bootloader-bl6/` and the inherited `fw/bootloader/` are older references; their whole-system/key-generation instructions are not the current release process.

Nordic supplies [S112 downloads and release notes](https://www.nordicsemi.com/Products/Development-software/S112/Download). S112 is a separate vendor binary with its own license and hardware restrictions. The corrected `nrf_nvic.h` SDK header used by this project is a host compilation input; changing it is not a replacement SoftDevice binary. No new Nordic version or elimination of every Nordic known issue is claimed.

The firmware releases distribute signed application ZIPs. The file manager release provides the public Windows package. The hosted app uses the same public version. The App648 review archive contains the archived DE3.75 LCD firmware, Z19 and date-specific evidence. LCD devices moving to PFS1 have a separate migration procedure. A system update requires a match for the board, installed bootloader key and counter, SoftDevice and flash layout. [File manager release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.69.0) · [App648 review archive](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_DE3_75_App648_Z19_Web3_52_1_ChatGPT_Pruefpaket.zip) · [LCD migration guide](MIGRATION_PFS1.md)

On the owner's matching device, the 2026-11-02 read-only diagnostic matched DE3.55, the BL8 region hash and S112 7.3.0. This is dated evidence for that device only; no second device is inferred compatible from its product name or photograph.

## Historical Z13, Z15 and Z17 components

The previous Z17 implementation is source-bound in [`bootloader-z17`](../bootloader-z17/).
Its 26612-byte payload leaves 2,060 bytes of boot flash; padded-region SHA-256 is
`5fec8c8495978afcd340e6b42db7fc9ba4fa9f216aad2b2a597cc7282877d584`.
Docker/native payloads match. Host/ARM/sanitizer tests and the separate Android
two-phase package were checked. A device export for App634 subsequently reported counter 17 and the same padded-region hash.
Its application-only DE3.62 counterpart does not install a bootloader or S112.

The Z18 return package uses the existing Z15 code with a higher accepted DFU
counter, not new Z18 functionality. Its code-region hash stays
`c3200211a846a2912a57c7e4f194d05185e08735df342bd549a201739286bade`.
This distinction matters because an older counter16 package cannot undo a
counter17 bootloader update. [Z17 and Z18 package notes](../bootloader-z17/README.md)

The paragraphs below describe earlier reference states.

The application-only DE3.60 update works with the installed Z13 LCD bootloader and S112 7.3.0 on the matching PFS1 configuration. Counter 13 and padded-region SHA-256 97b2751f1b041de8bcba131d875be725fe91294bfc72e4a7f7a3dc5526e88002 identify this Z13 reference. The independent bench candidate retries missed display work and preserves 2,220 bytes of boot flash, up from 328. Its physical qualification is pending. [Builds, measurements and recovery gesture](validation/Bootloader-Pruefstand_DE-EN.md)

## Byte comparison of Nordic S112 7.3.0 on 4 November 2026

The 98,068 explicitly addressed bytes in the vendor HEX from 0x1000 through 0x18F13 matched the entire SoftDevice prefix of the archived BL8/S112 system OTA. Both byte sequences have SHA-256 `176e583106ce74c71c621e0ad14f9cecdcd83dcd6ac097df3c970223e7a0aff2`. The comparison excluded the 28,136-byte bootloader suffix and the MBR. These are archive measurements, with no flash readback from a connected unit. [Inputs, ranges and checksums](validation/S112_7_3_0_ARCHIVE_COMPARISON.json).

Fresh vendor download and direct byte comparison: [S112 official 7.3.0](validation/S112_7_3_0_VENDOR_READBACK.json). BL8 was separately rebuilt and matched its existing region fingerprint.
