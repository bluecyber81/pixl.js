# Storage layouts and migration / Speicherlayouts und Umstellung

**LCD App733 Final** · App733 requires working PFS1. For SPIFFS, use App719 for the conversion and complete the full restore and Raw128 comparison before the [App733 application-only update](https://bluecyber81.github.io/pixl.js/guide/en.html#app733). Z21 then blocks a normal downgrade to App732 or earlier.

**LCD App733 Final** · App733 setzt funktionierendes PFS1 voraus. Stelle SPIFFS mit App719 um. Schließe Wiederherstellung und Raw128-Vergleich vollständig ab, bevor du das [Nur-App-Update auf App733](https://bluecyber81.github.io/pixl.js/guide/index.html#app733) installierst. Danach sperrt Z21 den regulären Rückweg auf App732 und ältere Versionen.

This guide distinguishes an application update from a storage conversion. It does not authorize erasing a device or assume every Allmiibo has the same hardware.

Step-by-step in the file manager: [Deutsch: Speicher umstellen](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs) · [English: migrate storage](https://bluecyber81.github.io/pixl.js/guide/en.html#littlefs).

If PFS1 is already set up on a compatible ST7567 LCD with Z21 and S112 7.3.0, a [signed App733 application ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) is sufficient. App732 and App730 can update directly. Skip App731. Keep an existing matching App733 installation. Never downgrade to run the migration assistant.

## Identify the current layout first

| Current device storage | LCD App733 Final · SPIFFS via App719 |
| --- | --- |
| This fork's Packed LittleFS, identifier **PFS1**, migration completed | Application-only update on matching LCD hardware. Preserve existing files; do not format again. |
| **SPIFFS**, including the old public DE3.16 | Separate migration required. Complete the verified Raw128 backup before converting the volume and restoring its contents. |
| Ordinary upstream **LittleFS** | A different on-disk layout. Do not assume compatibility because both names contain LittleFS. No automatic cross-layout conversion is promised by this release. |
| Unknown, failed query or failed mount | Resolve the identity/read error first. A query failure is not proof of an empty device and is not permission to format. |

Read storage information in the file manager's **Backup & restoration → LittleFS** area. Firmware version, bootloader version, physical chip size and free space do not individually establish the filesystem layout. The component comparison is a local expected-version check, not a scan for all Internet releases.

## Existing PFS1 device

Save a current backup, disconnect file transfer, then install the matching application OTA. App733 keeps the PFS1 layout and existing storage partitions. There is no reason to repeat initialization or restoration for this application update. If an earlier restoration is still incomplete, resume it with its original saved ZIP and matching device and receipt. Merely mounting PFS1 does not prove completion.

Do not downgrade a PFS1 device to an old SPIFFS preparation build to make an optional query work. Use the connected device’s storage information and the [installation guide](INSTALLATION.md) to select the appropriate path.

## First migration from SPIFFS

For the initial SPIFFS conversion, extract the [App719 migration kit](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) and follow its instructions. Keep the DFU ZIPs inside it intact. The App733 combined package requires an existing PFS1 volume.

A complete migration is a separate workflow, with a verified backup outside the device. The signed SPIFFS preparation app [DE3.30-PREP / 600](https://github.com/bluecyber81/pixl.js/releases/download/de3.72/Allmiibo_LCD_SPIFFS_DE3_30_PREP_600.zip) exposes **all 128 metadata bytes**. Save an ordinary backup of the readable collection first. On supported LCD hardware, PREP600 requires the matching DFU signing key, S112 FWID 0x0103 or 0x0126, and a starting application counter below 600. If DE3.30-PREP / 600 already runs on the LCD, proceed to the Raw128 backup. At another counter of 600 or higher, use a separately established Raw128 backup path.

The required stages are:

1. Read the original device using compatible firmware. Save all intended files, directories and Raw128 metadata to a ZIP on the computer. A download request is not enough: select the saved ZIP again and validate that it can be read. Keep the original backup separately.
2. Select the saved ZIP in the same browser and verify the complete Raw128 source against the device. Keep the verification receipt on this origin. Check the target hardware, storage geometry and exact firmware/engine profile. For a new migration select **DE4.6-t2 / 719 · SPIFFS → PFS1** in Color Studio 3.70.3. The simulator uses App719's exact PackedFS engine and geometry. Wait for the positive capacity result before changing firmware.
3. With Z21 and S112 7.3.0 installed, select the [signed App719 ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip). For an eligible older bootloader, [the App719 full Android DFU](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) installs S112/Z21 and then App719. Complete both phases, return to file transfer and freshly check the device, target counter, geometry and storage engine. Explicit initialization **erases E:**. Initialize once, after the source comparison and capacity test pass. [Bootloader, key and counter prerequisites](INSTALLATION.md)
4. Restore from the saved archive. The transfer checks protocol acknowledgements and conflicts without fully rereading every file immediately. A disconnected operation can resume using the same archive, device and matching recovery state.
5. Perform the **one final complete comparison** of files and Raw128 metadata, then acknowledge completion. A copied-file counter or a mounted target by itself is not the final verification. Restart and test navigation and a known tag.

The target profile matches an exact application version, application counter and engine fingerprint. App680 has its own simulator. The linked ARM handler, cross-mount compatibility with the App678 engine and full Raw128 readback of a synthetic 1,081-file collection are documented. [App680 linked layout](validation/DE4_2_PFS.json) · [Capacity and reserve](validation/DE4_2_CAPACITY_1081.json). App662 retains its historical capacity profile. The layout and cross-mount checks are recorded in the [App662 profile](validation/DE3_89_PFS.json). The earlier DE3.81 and DE3.84 applications share a previous qualified engine. [App655 layout verification](validation/DE3_82_PFS.json) and [App656 layout verification](validation/DE3_83_PFS.json) plus [App657 layout verification](validation/DE3_84_PFS.json). The same simulator also covers earlier LCD builds. [DE3.76 / 649 layout verification](validation/DE3_76_PFS.json), [DE3.77 / 650 layout verification](validation/DE3_77_PFS.json) and [DE3.79 / 652 layout verification](validation/DE3_79_PFS.json), [DE3.80 / 653 layout verification](validation/DE3_80_PFS.json) and [DE3.81 / 654 layout verification](validation/DE3_81_PFS.json). Historical profiles include DE3.55/627 through DE3.70/642 and DE3.71t1/644 with individually qualified identities. [Supported profiles in the source](../web/src/lib/migration-capacity.js) PFS1 remains format-compatible, but a different engine fingerprint requires its matching simulation profile. An unknown identity is not automatically accepted. If the assistant cannot establish the required source capabilities or matching target profile, stop the migration sequence and resolve that specific prerequisite; do not choose format as a workaround.

The published LCD application and review bundles are not a universal one-click migration kit. Do not apply the old public DE3.15/DE3.16 recovery packages to PFS1 storage as a file-restoration method. Returning to SPIFFS would require its own deliberate storage conversion and compatible data restore, as well as DFU version compatibility.

## Data and performance boundaries

Packed LittleFS places logical files and metadata in packed records backed by LittleFS. It preserves the custom application's file semantics while reducing the cost of storing many small records. It is not the same file tree as ordinary upstream LittleFS. Later DE versions reuse verified indexes and reduce redundant reads/writes, but keep integrity and recovery checks.

The firmware cannot add physical RAM or flash capacity. Available space depends on data, metadata, layout and the room needed to commit changes. There is no reliable fixed migration duration for every collection/connection. The file manager reports actual progress. Avoid deleting the only saved backup until the final comparison and a normal device check have succeeded.

No figure dumps, private backups, device addresses or signing keys are included in the public software packages. A catalog entry or QR link is not a substitute for a valid figure file.

## Deutsch

Für die Umstellung von SPIFFS auf PFS1 dient das [Migrationsset für App719](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip). Entpacke das Set und folge der Anleitung. Die darin enthaltenen DFU-ZIPs bleiben gepackt. Das Komplettpaket für App733 setzt ein bereits eingerichtetes PFS1 voraus.

Bei eingerichtetem PFS1, Z21 und S112 7.3.0 genügt auf dem ST7567-LCD die [App733-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip). Eine unterbrochene Wiederherstellung setzt du mit der ursprünglichen Sicherung, demselben Browserprofil und dem zum Beleg passenden Firmwarestand fort.

1. Wähle im Dateimanager die Speicherumstellung. Bestätige das Quellformat SPIFFS und sichere die erreichbaren Dateien extern. PREP600 stellt Raw128 auf dafür geeigneten Altgeräten bereit. Für die Erstinstallation muss der App-Zähler unter 600 liegen, der vorhandene DFU-Schlüssel passen und die S112-Kennung 0x0103 oder 0x0126 lauten. Läuft PREP600 bereits, beginne mit der Raw128-Sicherung.
2. Speichere das vollständige Raw128-Archiv. Wähle die gespeicherte ZIP erneut und vergleiche sie mit der Quelle. Behalte das Browserprofil mit dem Beleg. Für die neue Umstellung wähle in Color Studio 3.70.3 **DE4.6-t2 / 719 · SPIFFS → PFS1** und warte auf die bestandene Platzprüfung.
3. Installiere je nach geprüftem Ausgangsstand die App719-ZIP oder das [zweistufige App719-Komplettpaket](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip). Verbinde die Dateiübertragung neu und prüfe App719, Speicherchip und Engine. Erst nach diesem Abgleich die Initialisierung von E: bestätigen. Sie löscht die alten Daten.
4. Stelle das Archiv wieder her. Nach einer Unterbrechung denselben Import fortsetzen. Lies zum Abschluss alle Dateiinhalte und die 128 Metadatenbytes je Eintrag zurück und bewahre die Sicherung auf.

Erst nach vollständig geprüftem Rücklesen mit App719 folgt das Nur-App-Update auf App733. Auf einem passenden PFS1-Gerät kannst du von App730 oder App732 direkt auf App733 wechseln. Überspringe App731. Ist die passende App733 bereits installiert, entfällt dieser Schritt. Kein Downgrade für den Assistenten.

Bei unbekanntem Speicherformat oder nativem Upstream-LittleFS zunächst das Layout identifizieren. [Bebilderte Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs) · [Migrationsset für Windows und Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip)
