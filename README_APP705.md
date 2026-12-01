# LCD App705 / DE4.4-t11 — Recovery mit der einzelnen Wippe öffnen

App705 ergänzt den geprüften App704-Stand um einen erreichbaren Einstieg in den schreibgeschützten Lesemodus. Chris’ LCD besitzt eine einzige Wippe mit Links, Mitte und Rechts. Der bisher angenommene gleichzeitige Links-/Rechtsdruck ist damit kein nutzbarer Bedienweg. Der neue Eintrag steht unter **Einstellungen → Im Lesemodus neu starten**; auf Englisch **Restart in read-only mode**.

Die Rückfrage zeigt **Start ohne Speichern?** beziehungsweise **Restart without saving?**. **Abbrechen/Cancel ist vorausgewählt.** Links oder rechts wechselt die Auswahl. Erst ein neuer kurzer Mitteldruck nach dem sichtbaren Dialog bestätigt die ausgewählte Aktion. Geänderte, noch ungespeicherte Einstellungen werden dabei nicht gespeichert.

## Verhalten und Schutz

Der Einstieg wird nur aus einer laufenden Vordergrund-Settings-Instanz angenommen. Laufende Dateiübertragungen oder offene VFS-Handles, eine fremde Übergangsreservation, IRQ-/Maskenkontext oder ein nicht inaktiver NFC-Zustand lehnen den Versuch ab. Im Fehlerfall bleibt ein sichtbarer Hinweis; nach Zurück kann der Nutzer erneut wählen.

Die NFC-Prüfung und das Pausieren sind atomar. Ein schmutziges oder noch ausstehendes NFC-Objekt wird für diesen Einstieg nicht automatisch gespeichert. Die bestehende Resetvorbereitung prüft anschließend weiterhin den Besitzer. Die vorhandenen `.noinit`-Marker und die vorhandene RAM-Retention werden verwendet. Der nächste Start wertet den Marker vor SPI-/Mount-/Journal-/Settings-Zugriffen aus. Die aktuelle Instanz hebt weder den HAL- noch den Dateisystemschreibschutz auf.

Wenn der Reset unerwartet zurückkehrt, wird beim Einstieg der vorherige logische Marker wiederhergestellt und nur eine neu angelegte Resetreservation abgebrochen. Beim bestehenden Recovery-Ausstieg wird der Schutzmarker auf einem Rückkehrfehler zwingend wiederhergestellt, auch wenn vorher kein Marker vorhanden war. Ein schon reservierter Übergang bleibt erhalten.

## Gebundener Build

| Eigenschaft | Wert |
| --- | --- |
| Board / Ziel | LCD, HW52, ST7567 128 × 64; Z21 und S112 7.3.0 bleiben bestehen |
| Version / Counter | `2.22.0-DE4.4-t11` / **705** |
| Basis dieses Arbeitszweigs | lokaler App704-Abschluss `1b0fe1c8c488429186f808c3c61467142074683d` |
| Branch | `work/lcd-app705-rocker-recovery-20261201` |
| Produktionseingaben | **732** |
| SourceID | `d0607ca38e1f45b3305b29b2f1b0530ceebb63688672f396ef27096d9ff285f1` |
| BIN | **360.164 Byte**; `b61e4dba9c659a271b29fd40381604d39de1c9f8ad689226554bdbe4f3ecec21` |
| ELF der lokalen Prüfung | `28278253f6aece7a576bf285b2a5dcdfa2498fa64cf46041485e1aa0fae19e90` |
| Flashreserve | **12.572 Byte**, Mindestwert **12.288 Byte** |
| Statischer Heap-/Stack-Abstand | **1.600 Byte**, Mindestwert **1.536 Byte** |
| Reservierter Stack | **8.192 Byte**, unverändert |
| PackedFS-Engine | `4162e0d97331e85a6213d94bccec61b4a1c7b1c56633ad74bb9dce3a4c958579`, unverändert |

Der Aufbau benötigt **384 Byte mehr BIN** als App704. Es gibt keine neuen dauerhaften RAM-Felder. Die Gates werden nicht reduziert. Die Compiler-Stackrahmen des neuen gemeinsamen Resethelpers und der atomaren NFC-Idle-Funktion betragen 16 beziehungsweise 24 Byte. Das sind einzelne Funktionsrahmen, keine Aussage zum höchsten gesamten Stackverbrauch mit Interrupts und S112.

Die versionierte SourceID bindet Produktionsdateien. Ein späterer Git-Abschluss oder ein öffentlicher Commit muss zusätzlich als tatsächliche Quellenreferenz dokumentiert werden; hier wird kein noch nicht erstellter Commit behauptet. Historische App704- und frühere signierte ZIPs bleiben unverändert. Der hier beschriebene lokale Build ist zunächst `unsigned_development`; Signierung und private beta.18 gehören zur gemeinsamen abschließenden Übergabe.

## Reproduzierbare gezielte Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| `fw/tests/de3/test_recovery_entry_app705.py` | 27 Eintritts-/Ausstiegs-/UI-Fälle sowie fünf erkannte unsichere Mutationen; ASan/UBSan |
| `fw/tests/de3/test_recovery_ui_app702.py` | Bestehende zehn Ausstiegsfälle und drei Negativkontrollen an den neuen gemeinsamen Helper gebunden |
| `fw/tests/de3/test_recovery_lifecycle_app702.py` | Zwölf Retention-/Schlaf-/Frühstartfälle und vier Negativkontrollen |
| `fw/tests/de3/check_recovery_entry_elf.py` | Exakt gelinktes App705-BIN: DE/EN, echte MUI-Eingabequeue, sichtbare Vorauswahl, veraltete/angefangene Gesten, erneuter Versuch, Fonts und ST7567-Framebuffer |
| `fw/tests/de3/test_i18n_scope_app704.py` | Zehn Gruppen; IDs 0–284 und ihre Texte unverändert, neue LCD-IDs 285/286; LCD/OLED-Host- und Cortex-M4-Übersetzung, doppelte Regenerierung, Negativkontrollen |
| `fw/tests/de3/test_nfc_remote_guard_de347.py` | 137 vorhandene Getter-/Lebenszyklusfälle; keine neue Nebenwirkung im normalen Getter |
| `fw/tests/de3/test_nfc_save_retry_de337.py` | Bestehende NFC-Speicherfehler-/Wiederholungs-/Besitztests weiter grün |

Der separate unabhängige Review kombiniert vollständige Produktions-NFC-Quelle mit echten Launcher-, Reset- und Retentionfunktionen: **493 Szenarien in elf Gruppen**, dazu **sieben erkannte unsichere Mutationen**. Eine unmittelbar nach Freigabe der kritischen Region eingespielte echte NFC-Schreiboperation im Hostmodell bleibt ohne Tagänderung oder WRITTEN-Callback. Weitere **128 bestehende Frühstart-/Settings-Fälle** sind dort ebenfalls bestanden. Rohprotokolle, generierte Test-C-Dateien und SHA-256 stehen in der gemeinsamen privaten Übergabe.

**Alle neun übergreifenden ARM-Gruppen sind auf diesem exakt gebundenen Build bestanden.** `tools/qualification/run_app705_arm.py` bindet die Eingaben; `app705_review/arm_final/` der gemeinsamen Übergabe enthält die Einzelprotokolle. Der neue Wrapper übernimmt die neun unveränderten Unterprüfer und ändert deren Prüfbedingungen nicht.

### Lokaler Bau

```bash
python3 -B tools/build_lcd.py \
  --mode development --version 2.22.0-DE4.4-t11 --counter 705 \
  --backend native \
  --sdk-archive /pfad/Nordic_SDK_Buildquellen_17_1_0_originaltools.tar.gz \
  --toolchain /pfad/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi \
  --output /neuer/pfad/app705 --stack-report --min-flash-reserve 12288
```

SDK-Archiv-SHA-256: `f726a4e717a0d8e00fe3de9f1e76b19a0c9646291de00097a75cda44c4bcd6d6`. Compiler-SHA-256: `a3c5b9d3b1d05160462b6c86e46f3a3471db314f6406f0e6a98973524ab00da3`. Für bytegleiche Reproduktion `version.inc.h` nicht neu generieren. Die kontrollierte temporäre S112-NVIC-Kopie des vorhandenen Builders wird weiter verwendet; das Eingabe-SDK wird nicht verändert.

## Vorheriger Gerätebefund und nächste Bedienprüfung

App704/beta.17 wurde bereits real mit drei Gruppen-aus- und drei automatischen Uploads geprüft. Der automatische Weg übertrug jeweils zwölf kleine Dateien in zwei Guarded-Fenstergruppen (8 + 4) und eine 2.048-Byte-Datei einzeln. Ausgewiesen waren 128 Befehle im Einzelpfad und 24/22/22 im automatischen Pfad; B1 enthält die zwei erstmaligen Capability-Proben. Die sechs Uploadzeiten und die anschließende Akkureihe sind erhaltene App704-Nachweise. Die niedrigste dort später beobachtete Stackreserve ist **2.928 Byte**; 3.360 Byte während der Uploads sind kein Minimum des gesamten Pakets.

**App705 ist noch nicht auf Chris’ LCD abgenommen.** Als nächster konkreter Bediennachweis reicht die neue Funktion: Einstieg aus Einstellungen mit Abbrechen, anschließend ausdrückliches Bestätigen, sichtbarer Lesemodus, lesende Sicherung; im Lesemodus Bluetooth aus/ein und erneut lesend verbinden; dann expliziter Ausstieg und Normalstart. Schlafen/Aufwachen im Lesemodus bleibt ein separater praktischer Schritt. Keine absichtlichen Defekte, kein Formatieren und keine Fehlerprovokation an Chris’ Daten.

Der alte L+R-Startpfad kann aus Kompatibilitätsgründen im Code bleiben, ist aber keine Anleitung für Chris’ einzelne Wippe. OLED und die privaten Webquellen bleiben eigenständige Ziele. Die LCD-Softwaretests sind keine OLED-, Funk-, NFC- oder elektrische Strommessung.
