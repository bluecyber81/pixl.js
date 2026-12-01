# App703 · lokale LCD-Akkudetails

## Ergebnis

Die LCD-Einstellungen enthalten **Akkudetails / Battery details**. Die Ansicht zeigt ein ausdrücklich benanntes **Momentbild / Snapshot** mit gefilterter Spannung, zuletzt tatsächlich gemessener Rohspannung, dem begrenzten Probenalter zum Zeitpunkt dieser Anzeige sowie LiPo/VDD-Modus und Ladeflag. **Links kurz** kehrt zur bestehenden Einstellungsseite zurück; **Mitte** zeichnet die vorhandenen Cachewerte erneut. Dabei wird keine zusätzliche ADC-Messung angefordert. Es gibt keine erfundene Kapazität, Restlaufzeit, Stromaufnahme oder Gesundheitszahl.

Die Darstellung verwendet die schon vorhandene eingebettete Settings-Testview. Kein neuer Timer, keine neue View-/Dialogallokation und keine Änderung des Settings-Dateiformats. Der zusätzliche Menüeintrag nutzt die bestehende dynamische Liste: am echten verlinkten TLSF-/Menüpfad im ARM-Modell **16 Byte mehr** während des geöffneten Menüs in DE wie EN; nach Cleanup ist der Ausgangszustand vollständig wiederhergestellt. Der Display-/Eingabepfad selbst hat null neue Heap-, Timerstart-, ADC- oder Settings-Save-Aufrufe.

Die Firmware erhält **4 Byte** für den letzten erfolgreichen ADC-Tick. Der finale kombinierte App703-Link hält den statischen Heap-/Stack-Abstand bei **1600 Byte** und die Stackreservierung bei **8192 Byte**. Cachegetter: Compilerrahmen **24 Byte**. Über den kompletten synchronen Redraw der acht ARM-Szenarien wurden jeweils **608 Byte ab Redraw-Funktionseintritt** als beschrieben beobachtet; IRQ/FPU/S112-Überlagerung ist nicht enthalten.

## Identität und Änderungsgrenze

- Basis: öffentlich belegte App702-Produktionsquelle (gleicher Tree wie lokaler ab45d8a).
- Batterie-Produktionsänderung: lokaler Commit `c22b5ead`.
- Final geprüfter kombinierter LCD-Build: **App703 / 2.22.0-DE4.4-t9**.
- Geräte-/Firmware-SourceID: `812dd391d3e510c4e19f45e1785a69b6c5cd64377f0e6a58e39581601261c5b1`.
- BIN 359604 Byte, SHA-256 `5d9a23d29a95194c6f99e61e45b39524c70f54b4f9ba9e224d54a71fdc4fd7e1`.
- Das bestehende PXPD-v2-Protokoll und seine 30-Byte-Antwort bleiben unverändert. Kein neuer BLE-Selektor.
- OLED-Produktionspfade sind durch BOARD_LCD/PIXL_RUNTIME_DIAGNOSTICS-Guards ausgespart; eine neue physische OLED-Abnahme oder vollständiger OLED-Build wurde hier nicht durchgeführt.
- Kein Gerät verbunden, keine Firmware/Datei am Gerät geschrieben.

## Probenalter: genaue Bedeutung und Grenze

Der Tick wird nach **erfolgreicher** ADC-Konversion und Spannungsübernahme gesetzt. Idle-Auslassungen erneuern ihn nicht. Jeder Konversionsfehler setzt die bestehende Gültigkeit sofort zurück; ein Moduswechsel kann den alten Messwert nicht unter dem neuen Modus anzeigen. Ungültige Messwerte erscheinen als `--`; ein Alter außerhalb des plausiblen lokalen Fensters von **0–3000 ms** ebenfalls als `--`. Dann kann ein vorher gültiger Cachewert noch als solcher angezeigt werden, ohne ein genaues Alter vorzutäuschen.

Das Alter beruht auf dem 24-Bit-Anwendungs-RTC bei 16384 Hz. Der vorhandene 1-s-Timer bleibt im normalen Anwendungsleben aktiv; maximal eine Idle-Auslassung ist erlaubt. In den Produktionsquellen gibt es weder `app_timer_pause`-/`app_timer_stop_all`-Aufrufe noch einen Stop des Ladetimers. Mehrere RTC-Umläufe ohne UI-Abfrage sind geprüft: erfolgreiche ADCs erneuern den Timestamp, anhaltende ADC-Fehler halten die Probe ungültig. System OFF führt beim Aufwachen durch einen neuen BSS-/Messungsbeginn. Das Momentbildalter zählt auf einem unverändert angezeigten LCD nicht live weiter; die Mitte zeichnet es neu.

**Keine Behauptung für eingefrorene RTC/Interrupts/Debugger über einen ganzen 1024-s-RTC-Umlauf.** Eine einzelne modulare RTC kann solche Zeiträume nicht unabhängig rekonstruieren. Der optionale Watchdog-Schalter in pwr_mgmt ist im vorliegenden Stand auskommentiert; es wird kein garantierter Watchdog-Reset als Altersbeweis angenommen. Ein universeller batteriegestützter Zeitstempel wurde nicht eingeführt.

## Prüfungen und Rohbelege

| Ebene | Ergebnis | Beleg |
| --- | --- | --- |
| Vollständiges Produktions-bat.c, ADC/RTC an SDK-Grenzen modelliert | 10 aktuelle Fälle + 4 wirksame Negativkontrollen; ASan/UBSan | `cache/RESULTS.json` |
| Neue Produktions-Draw-/Input-/Open-Funktionen mit echter MUI-Canvas und Fonts | 16 DE/EN-/R0/R2-Bilder + 2 Negativkontrollen; ASan/UBSan | `ui/RESULTS.json`, `ui/*.pbm` |
| Finales ELF/BIN, tatsächlicher Cachegetter, inlined Hauptmenü-Open-Pfad, Zeichnen, Eingaben, ST7567-Frame | 8 Bilder + wirksame falsche-Layer-Negativkontrolle; alle Glyphen/Breiten passen | `arm/RESULTS.json`, `ARM_BATTERY_FINAL.log` |
| Unveränderte bestehende Batterie-/Storage-/Statusbar-/Font-Prüfungen | bestanden | `STORAGE_BATTERY_REGRESSION.log` |
| Bestehender Geräte-/Lichttest auf tatsächlicher Quelle | bestanden, DE/EN und Drehung | `DEVICE_TEST_REGRESSION_HOST.log` |
| Bestehende Geräte-/Lichttest-Assertions am finalen ARM-Build | bestanden; vier Sprach-/Drehkombinationen; beide alten negativen PWM-/MOSI-Kontrollen erkannt | `DEVICE_TEST_REGRESSION_ARM.json` |
| Tatsächlicher Hauptmenüaufbau und TLSF-Vergleich App702/App703 | 25 → 26 Einträge; DE/EN jeweils +16 B; Cleanup identischer Ausgang | `MENU_HEAP_COMPARISON.json` |
| Sichtprüfung | vollständige sechs Zeilen DE/EN ohne Abschneiden; native und ARM-Pixel der gültigen Ansicht bytegleich | `Akku_Anzeige_App703_DE_EN.png` |

Die ursprünglichen Tests bleiben erhalten. GCC LTO hat die Einmal-Open-Funktion in den Hauptmenücallback integriert und einen Destruktor mit `.lto_priv.0` benannt. Der neue Adapter ruft für den alten Gerätetest die tatsächliche Hauptmenüaktion 21 auf und löst den eindeutigen LTO-Suffix auf. Keine bestehende Assertion wurde entfernt oder abgeschwächt. Die neue Akkuaktion ist 25; vorherige Aktionsnummern bleiben erhalten.

Zwei frühe Fehler betrafen den neuen Testharness (signedness und falsch angenommene erste Idle-Skip-Phase); sie wurden korrigiert, die anfänglichen Fehlerbelege bleiben erhalten. Die erste ARM-Visualisierung hatte im Modell irrtümlich Desktop-Layer0 statt des tatsächlich verwendeten Fullscreen-Layer3 angehängt. Die visuelle Nachkontrolle hat das erkannt; der endgültige Lauf prüft die tatsächliche Canvas-Geometrie 0/0/128/64 und enthält dafür eine wirksame Negativkontrolle. **Das war kein Firmware-Layoutfehler.** Der alte vorläufige Ergebnisdatensatz liegt transparent in `INITIAL_ARM_MODEL_WRONG_LAYER.json`; maßgeblich ist ausschließlich `arm/RESULTS.json`.

## Reproduktion

```bash
python3 -B fw/tests/de3/test_battery_details_app703.py --out pruefung/battery-cache
python3 -B fw/tests/de3/test_battery_ui_app703.py --out pruefung/battery-ui
# Mit gepinntem ARM-binutils-PATH und Python/Unicorn2.1.4:
python -B fw/tests/de3/check_battery_details_elf.py build_app703 --out pruefung/battery-arm --negative
python -B fw/tests/de3/check_lcd_device_test_app703_elf.py build_app703 --out pruefung/device-test.json --frames pruefung/device-test-frames
```

Für einen körperlichen Bediennachweis genügt bei der nächsten normalen Nutzung: Einstellungen → Akkudetails, Werte lesen, Mitte (Anzeige neu), Links (zurück). Ein Neustart-/Schlafbeobachtung gehört zur vorhandenen App703-Geräteprüfung. Kein ADC-Fehler, leerer Akku oder künstlicher Speicherfehler muss am Gerät erzwungen werden. Strommessungen bleiben separat und benötigen ein Messgerät.
