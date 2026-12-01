# LCD App704 / DE4.4-t10: Recovery-Bluetooth und reproduzierbare Übersetzungen

Basis ist die unveränderte öffentliche App703-Quelle `66d35f835e0e4507343280f6f460855bb7f20281`. Die bereits signierte App703-ZIP bleibt identisch. Neue Firmwarebytes erhalten Counter 704; kein zweites App703-BIN.

## Korrekturen

- Recovery nach explizitem Bluetooth-Aus: `ble_file_restart` startet den bestehenden deferred PIXLJS-Modus mit seinen NUS-Handlern neu, erst ohne aktive Verbindung, Funkbesitzer oder ausstehendes Reader-Cleanup. Passiver Advertising-Ablauf bleibt auf dem bisherigen leichten Neustartpfad.
- Recovery zeigt fünf vorhandene Zustände in DE/EN über `ble_status_state_get`, einschließlich Host wartet und Trennen. Ein weiterer Mitteldruck während angezeigter Trennung wird ignoriert.
- Elf Recovery-/UID-Textkennungen stehen jetzt in `fw/data/i18n.csv` mit LCD-Zuordnung. Der reguläre Generator erhält sämtliche bisherigen IDs; generierte Tabellen bleiben byteidentisch. Die vorhandenen Akkudetail-Literale bleiben unverändert.

## Gebundener LCD-Bau

- Version `2.22.0-DE4.4-t10`, Counter **704**, LCD/HW52, Z21/S112 7.3.0 unverändert.
- SourceID `074759cb5a1b3a12ed7e458298aaab39da968b538008d4d749472e51bf5dd43d`, **732 Produktionseingaben**.
- BIN **359.780 B**, SHA-256 `fd12684d30a788fd6e5659d0a9564c872d29a54b99e944db660dc26a249e8a1f`.
- Flashreserve **12.956 B**, statischer Heap/Stack-Abstand **1.600 B**, Stack **8.192 B**. Gates 12.288/1.536/8.192 bleiben unverändert.
- Engine `4162e0d97331e85a6213d94bccec61b4a1c7b1c56633ad74bb9dce3a4c958579` und `lfs-capacity-app702.wasm` bytegleich zu App702/App703.

Der gebundene Builder und die SDK-/Compilerpins stehen unverändert in `README_APP703.md`. Dieselben Aufrufe mit Version t10/Counter704 und einem neuen Ausgabeordner ausführen. `version.inc.h` nicht neu generieren.

## Gezielte Nachweise

`fw/tests/de3/test_recovery_ble_app704.py` führt echte Produktionshandler/Mode/Queue/View gegen ein Nordic-/MUI-Modell aus. Neun Ereignisfälle und acht wirksame Negativkontrollen; Read-Stream ist eine modellierte Callback-Grenze. NOR-/HAL-Schreibschutz ist über unveränderte Engine/Quellen separat gebunden. `fw/tests/de3/test_i18n_scope_app704.py` prüft Regenerierung, alle bestehenden IDs, DE/EN und tatsächliche Cortex-M4-Übersetzungseinheiten für LCD/OLED.

Der zusätzliche vollständige OLED-Bau und seine unveränderte App703-Gegenkontrolle scheitern beide mit derselben bereits bestehenden RAM-Überlappung am Linker. Kein neues OLED-Paket oder Board-Abnahme; Reservierungen werden nicht abgesenkt.

```bash
python -B tools/qualification/run_app704_arm.py --build ../app704 --baseline-build ../app702 --toolchain ../toolchain --out ../app704-arm
python -B tools/qualification/compare_build_frames.py --before ../app702 --after ../app704 --toolchain ../toolchain --tag-report ../app704-arm/default-and-rng.json --out ../app704-frames
```

Neun gezielte ARM-Gruppen des exakt gelinkten App704-BIN bestanden. Für die spätere signierte reine Anwendung `verify_signed_app704.py` mit expliziten Pfaden analog dem App703-Prüfer verwenden. Die unveränderten zwei Host-DFU-Validatoren und Z21-Modelle bleiben separat hashgebunden.

## Leistungsbefund und physische Grenzen

Diese Recovery-Korrekturen sind keine behauptete Tempobehebung. Reale Vergleichsdaten und Benutzerberichte stehen ausschließlich in der privaten gemeinsamen Übergabe. Der vorhandene PXSP-v1-Selektor erlaubt lesende Randaufnahmen für kumulative erfolgreiche instrumentierte Guarded-Gruppen-/Einzel-Closephasen. Staging und direkter Small-Create sind nicht vollständig erfasst; null PXSP-Differenz ist dafür kein Nachweis fehlender Schreibarbeit. Vorher/nachher im selben Anwendungsstart, Einheiten korrekt unterscheiden, verschachtelte Synczeiten nicht addieren.

Praktische Recovery-Aus/Ein-/Backup-/Schlafbeobachtung am LCD und drei kurze Gruppen-aus/Auto-Läufe je Bedingung auf derselben App702 bleiben eigene bediente Schritte. Keine neuen NFC-/BLE-/Strom- oder Hardwaremessungen in diesen Softwareprüfungen, keine absichtlichen Fehler an echten Daten.
