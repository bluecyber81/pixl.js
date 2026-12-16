# App733 and App732 on the same Allmiibo LCD

[Deutsch](APP733_LCD_DE.md) · [App733 Final](../README.md) · [Update guide](https://bluecyber81.github.io/pixl.js/guide/en.html#app733)

**16 December 2026** · Uploading 1,081 files took **5 min 59.291 s** with App733, 17.303 s less than with App732. After restart, every file matched on path, size, SHA-256 and all 128 raw metadata bytes.

## Test conditions

| Condition | App732 | App733 |
| --- | --- | --- |
| Test date | 14 December 2026 | 16 December 2026 |
| File manager | 3.70.2-beta.1 | [3.70.3-beta.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3-beta.1) |
| Active charging reported | Yes | No |

Each version ran once on the same ST7567 LCD with Z21 and S112 7.3.0. Both runs started with 1,114,112 bytes free and used the same upload plan of 1,081 files totalling 658,806 bytes in 54 directories, in the same order. Both used automatic grouping and reported a 15 ms Bluetooth connection interval with 2M in both directions.

The results describe these two runs. They cannot isolate the effect of the firmware. App733 Final uses the same signed application as the test. The measurements predate the final release of Color Studio 3.70.3.

## Timings

| Measurement | App732 | App733 | Difference | Relative |
| --- | ---: | ---: | ---: | ---: |
| Total upload | 376.594 s | 359.291 s | −17.303 s | −4.59% |
| Write to the staging folder | 266.445 s | 243.455 s | −22.990 s | −8.63% |
| Startup with the test set | 3.847 s | 3.772 s | −0.075 s | −1.95% |
| Storage scan during loaded startup | 3.641 s | 3.567 s | −0.074 s | −2.03% |
| Startup before upload | 2.008 s | 1.976 s | −0.032 s | −1.59% |
| Upload preflight | 34.476 s | 35.699 s | +1.223 s | +3.55% |
| Write directly to destination | 8.278 s | 7.708 s | −0.570 s | −6.88% |
| Move folders into place | 51.527 s | 54.657 s | +3.130 s | +6.08% |
| Read back contents and metadata | 227.667 s | 211.109 s | −16.558 s | −7.27% |

Negative differences mean shorter times with App733. Upload time runs from the confirmation click to the completion message in the file manager. Startup runs from storage initialisation to the first application loop dispatch, excluding the bootloader and early initialisation. It includes the storage scan. Readback was timed separately. Do not add these phases to obtain a total.

## Where the times changed

App733 grouped 27 more files, leaving one 40,976-byte file for individual transfer. Staging took 22.990 s less. Preflight took 1.223 s longer and moving folders into place took 3.130 s longer.

| Counter | App732 | App733 |
| --- | ---: | ---: |
| Completed browser commands | 964 | 662 |
| Staged files | 1,076 | 1,076 |
| Files sent in groups | 1,053 | 1,080 |
| Files sent individually | 28 | 1 |
| Individually measured file completions | 28 | 1 |
| Logical payload bytes copied in acknowledged groups | 1,781,332 | 1,954,080 |
| Free bytes at startup with the test set | 200,704 | 200,704 |

The copy counters measure logical payload in acknowledged groups. They cannot establish physical flash wear. Both detailed logs reached their 4,096-entry limit. Separate aggregate counters covered all 46 staging sections and supplied the timings for this comparison.

The storage scan accounted for 74 ms of the 75 ms difference in loaded startup. Both versions read 1,884,672 bytes in 7,362 accesses. After the confirmed restart, two separate connections reported the same App733 startup time. Both readings refer to that single boot.

## Verification after restart

The startup ID changed. The storage revision remained constant throughout verification. All paths, sizes and SHA-256 digests matched the local test set. All **138,368 raw metadata bytes** matched the App732 readback. Upload and readback recorded no new timeouts, disconnects, queue overflows, memory allocation failures or filesystem errors.

Only the new test folder was removed after verification. The original drive contained 1,089 files and 56 folders. All contents and raw metadata matched the backup. Settings and battery calibration were unchanged and free space returned to 1,114,112 bytes.

## Comparison fingerprints

- File tree · `6863edae47a40880bc839f005fe13a69bed6aded12c936c449333adfd8242267`
- Planned order · `96f01b5e194192be9d1e69bdd12c13b09c8b18a224fe172090cc701be63e0182`
- App733 firmware source ID · `6631c58729ce152c8d0482d37c6b74b0f10433224f5192754464adeec040c25e`

The source ID identifies the build inputs. [Download checksums](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/SHA256SUMS.txt) apply to the respective files. This comparison did not measure a hash of the installed application.
