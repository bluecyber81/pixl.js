# App732 für das Allmiibo-LCD nachbauen

App732 trägt die Firmwareversion `2.22.0-DE4.6-t15`. Dies ist die öffentliche Finalversion für das ST7567-LCD mit nRF52832, S112 7.3.0 (FWID `0x0126`), Bootloader Z21 und Packed LittleFS. Vor dem Update eine vollständige Sicherung prüfen. Auf App730 ist kein Zwischenupdate nötig. Für die Übertragung die separate signierte Nur-App-ZIP unverändert verwenden. Die Quellen dienen zum Nachbauen. Das SDK und der private Signierschlüssel sind nicht enthalten. Die Git-Angabe 442a05f bezeichnet den Funktionsstand vor dem Eintrag der Git-Daten in den Versionskopf. Die Quell-ID darunter erfasst den endgültigen Inhalt aller 746 Produktionseingaben.

## Änderungen in App732

* **AmiiboLink und AmiLoop** verwerfen angefangene Übertragungen bei einem fehlerhaften Datenpaket. Damit kann ein gültig langer Anfang nach einem Überlauf keine gespeicherte Figur mehr überschreiben. AmiLoop prüft außerdem die Reihenfolge der Fragmente. Nach einem Abbruch den Versand von vorn beginnen.
* **Gerätetest → Seite 6** zeigt die an den LCD-Controller gesendete Kontraststufe, zum Beispiel `LCD 50/63`. Eine kleine Temperaturkorrektur kann nach Rundung und Begrenzung dieselbe Stufe ergeben. Bei einem automatischen Stufenwechsel aktualisiert sich die offene Seite. Der gespeicherte Grundwert bleibt erhalten.
* **Dateispeicher** berücksichtigt beim Anlegen des Lesepuffers die Blockausrichtung und den Platz für die Speicherverwaltung. Beim Einbinden, Freigeben eines Zwischenordners und bei Verzeichnisoperationen bleiben als Ziel 4.096 Byte im größten Block frei, beim gruppierten Anlegen kleiner Dateien 3.072 Byte. Bei knappen Reserven kann der Puffer kleiner ausfallen oder entfallen.
* **Prüfungen** decken Übertragungsabbrüche, den SPI-Zeitüberlauf, echte TLSF-Speichergrenzen und die Rückprüfung von 1.081 synthetischen Dateien samt Rohmetadaten nach erneutem Einbinden ab. Die separate Geräteprüfung auf einem LCD bestätigte die Installation, die Einstellungen, die Kalibrierung und den Upload aller 1.081 Dateien. Das vollständige Rücklesen nach dem Neustart, die Sichtprüfung und der zweistufige Android-Flash auf einem älteren LCD stehen noch aus.

## Änderungen in App731

* AmiiboLink verwendet für 532, 540 und 572 Byte große Daten einen eigenen 572-Byte-Puffer. Der Dateimanager und die NFC-Emulation behalten ihre 2-KiB-Kapazität. Die Debug-Puffer für Nordic-Log und RTT sind auf je 256 Byte begrenzt. Bei vielen Meldungen in kurzer Folge können dadurch früher Meldungen entfallen.
* Der Start verwendet bis zu 24 Seiten im temporären Cache. Für Uploads bleiben 26 Seiten verfügbar. Die Prüfungen aller Daten und die CRC bleiben aktiv. Bei knappen Reserven kann der Start ohne Cache erfolgen. SPI prüft das Abschlussereignis bei jedem Durchlauf und die Zeitgrenze bei jedem achten Durchlauf. Die BLE-Warteschlange kopiert nur die empfangenen Bytes.
* Unter **Einstellungen → Gerätetest** mit kurzem Druck auf die Mitte bis hinter den Lichttest blättern. Mit langem Druck auf die Mitte zurückkehren.
* **Seite 4** zeigt den freien Heap, den größten freien Block und das bisherige Stack-Minimum in Byte. Rechts startet eine zehnsekündige Stichprobe. Der Anteil der Wartezeit umfasst auch Interrupts innerhalb der Warteschleife. Die Messung liefert weder Stromstärke noch eine Aussage über System OFF.
* **Seite 5** zeigt den letzten erfassten Fehler mit CFSR und HFSR. Bei einem SDK-Fehler erscheinen ID und gemeldeter PC. Ohne Fehleraufzeichnung erscheint ein Strich. Ein beschädigter Ausnahme-Stack wird nicht ausgelesen.
* **Seite 6** zeigt die gespeicherte JEDEC-Kennung, eine lesende SFDP-Abfrage und die Chiptemperatur. Unverfügbare Werte erscheinen als Strich. Rechts aktiviert den versuchsweisen Temperaturausgleich bis zum Neustart, links schaltet ihn aus. Die Korrektur ist auf zwei Prozentpunkte begrenzt und ändert den gespeicherten Kontrast nicht. Die Chiptemperatur ist nur ein Näherungswert für die Temperatur des Displays.

## Änderungen in App730

* **Schrift** – Die Buchstaben und Umlaute aus App726 sind wieder da. 104 Zeichen aus WenQuanYi Bitmap Song werden mit ProFont und den Sonderzeichen aus App729 zu einer einzigen 2.583 Byte großen Schrift kombiniert. Der Schrägstrich sitzt einen Pixel tiefer. Die Markierung der unteren Zeile, die Laufschrift und die Ausrichtung der Akkuwerte wurden korrigiert.
* **Start** – Der PackedFS-Scan berechnet dieselbe CRC für vier Byte pro Durchlauf. Er prüft weiterhin alle bisher geprüften Daten. Die Änderung braucht keine Umformatierung.
* **Upload** – Die Firmware merkt sich die Abmessungen von Datenblöcken im vorhandenen Index und hält häufig benötigte Leseseiten während einzelner Dateisystemaufrufe vor. Bei Speichermangel arbeitet sie ohne diesen Puffer. Schreiben und Löschen machen betroffene Seiten vor dem Zugriff ungültig.
* **Bluetooth** – Im Dateimodus bittet das LCD bei bestätigtem 2M-Funk in beiden Richtungen und Latenz null um ein Verbindungsintervall von 15 ms, falls das aktuelle Intervall länger ist. Der Rechner oder das Handy entscheidet. Bei anderen Funkverbindungen bleibt das bisherige Verfahren erhalten.
* **Installation** – Nur für ein passendes ST7567-LCD mit Z21 und S112 7.3.0. Vor dem Update Daten sichern. Bei SPIFFS zuerst die passende Umstiegsanleitung für das eigene Gerät prüfen. Dieses Paket enthält weder Bootloader noch SoftDevice oder ein Werkzeug zur Datenmigration.

## Änderungen in App729

* **Schrift** – ProFont12 bleibt im 13-Pixel-Raster. Die Namen mit ō und geschwungenen Anführungszeichen werden vollständig dargestellt. Die Laufschrift verwendet auch bei verdeckten Buchstaben deren tatsächlichen Vorschub.
* **Gerätetest** – Auf Seite 2 zeigt das LCD den Watchdog-Status und bei ganzzahligem Intervall die Sekunden aus dem laufenden Register an. Der Zusatz `+ DOG` meldet ein beim Programmstart gesetztes Reset-Bit. Mehrere Ursachen können zusammen vorliegen. Der Bootloader kann Bits bereits gelöscht haben.
* **Akkuwarnung** – Nach 30 gültigen LiPo-Messungen in Folge unter 3,30 V (gefiltert) beendet das LCD auch ein pausiertes Spiel. Die normale Anzeige übernimmt wieder, bevor die Frist von drei Sekunden beginnt. Der reguläre Schlafpfad erhält seine bisherigen Speicher- und NFC-Prüfungen. Wippe und Fernsteuerung bedienen keinen verdeckten Dialog. Die Dialoge für NFC-Speicherfehler und RAM-Mangel haben weiterhin Vorrang.
* **Laden** – Das erste aktive Ladesignal setzt den Unterspannungszähler zurück. Direkt vor der Schlafanforderung wird das Signal erneut geprüft. Die Anzeige bleibt entprellt. Das Signal zeigt aktives Laden an und kann ein eingestecktes USB-Kabel bei vollem Akku übersehen.
* **Kalibrierung** – Einstellungen → Akkudetails → zweimal rechts. Für einen Abgleich das USB-Kabel abziehen. Nur mit einem zeitnahen externen Vergleichswert speichern. Links senkt den Zielwert um 10 mV, rechts erhöht ihn um 10 mV. Mitte speichert, langes Drücken der Mitte beendet die Seite. Links lang stellt den Standard wieder her. Fehlende, alte oder beim Laden erfasste Werte werden beim Speichern abgefangen. Dateien mit unpassender Größe, Kennung, Prüfinformation oder unzulässigem Faktor bleiben unangetastet. Externe Änderungen an `E:/battery.cal` wirken ab dem nächsten Neustart. Die Prozentanzeige ist eine Schätzung.

## Vorherige Versionen

App726 brachte die Kalibrierung je Gerät, eine Prozentschätzung, achtfach gemittelte Akkumessungen, Unterspannungsschutz, den 180-Sekunden-Watchdog, einen Notreset für Kontrast und Licht sowie die Korrektur für Erratum 182 im Switch-2-Scanner.

Neu in App727 (Entwicklungsbau, Hardware-Abnahme offen): Die Standardschrift der Oberfläche (`MUI_FONT_NORMAL`) ist von der chinesischen GB2312-Schrift auf die Latein-Schrift `u8g2_font_6x12_tf` (ASCII + Latin-1, inkl. ä ö ü ß) umgestellt; Chinesisch war in diesem DE/EN-Build ohnehin nicht wählbar. Das gewinnt rund 21.000 Byte Flashreserve für künftige Stände. Keine Funktions- oder RAM-Änderung.

Neu in App728 (Entwicklungsbau, Hardware-Abnahme offen): Die Standardschrift der Oberfläche (`MUI_FONT_NORMAL`) ist von `u8g2_font_6x12_tf` (App727) auf `u8g2_font_profont12_tf` umgestellt (ASCII + Latin-1, inkl. ä ö ü ß) - gleiche Grundlinie und Zeilenhöhe im festen 13-px-Zeilenraster der Liste, aber kräftigere, besser lesbare Striche. Keine Funktions- oder RAM-Änderung, rund 320 Byte weniger Flashreserve als App727.

## Firmware reproduzieren

Entpacke das Quellarchiv. Prüfe unter Linux die SHA-256-Liste im entpackten Verzeichnis. Verwende Arm GNU Toolchain 12.2.Rel1 für x86-64 Linux. Das Bauprogramm prüft das SDK und die Compilerdateien. `tools/prepare_lcd_sdk_1711.py` erzeugt das benötigte SDK-TAR aus dem bisherigen Host-Archiv sowie den originalen nRF5-SDK-Archiven 17.1.0 und 17.1.1. Die erwartete SHA-256 lautet `3bb388e81cc2fd12cccf273356bbf58f418ddc9448703a9ed7b1a559a71ab1a5`.

```sh
sha256sum -c SHA256SUMS
python3 -B tools/build_lcd.py --backend native --mode development \
  --version 2.22.0-DE4.6-t15 --counter 732 --min-flash-reserve 12288 \
  --toolchain /pfad/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi \
  --sdk-archive /pfad/sdk-17.1.1.tar --stack-report --jobs 8 \
  --output /pfad/build-app732
sha256sum /pfad/build-app732/pixljs.bin /pfad/build-app732/pixljs.hex
```

| Prüfangabe | SHA-256 |
|---|---|
| Produktionsquellen | `ba0020478abd8beeb3a69b3750875299ccb1bc724509aefef080a5b4f913cba5` |
| Anwendung mit 347.540 Byte | `0b2b4148860895d0e778302364d8be87a5f91b37915e170bf216bace8fdc84b5` |
| Intel HEX | `eb5624b0894faeba553d1f87217442887ebca6856d2c5f43351a5d55d9712485` |
| PackedFS-Kern | `ac850a6901c4111b1f305729c2ea5e8e01142c21c79dc0c915f56af69ef4dfae` |

Der Linker meldet 25.196 Byte Flashreserve, 3.848 Byte Abstand zwischen Heap und reserviertem Stack sowie 8.192 Byte reservierten Stack.

## Hosttests mit GCC unter Linux

```sh
cd fw/tests/de3
export NRF5_SDK_ROOT=/pfad/zum/entpackten-sdk PIXL_SANITIZE=1
python3 -B -m unittest discover -v
python3 -B test_hal_reliability.py
cd ../../..
```

## Katalog erzeugen und prüfen

Die mitgelieferte Datei `katalog/amiidb.pxc` gehört in das Hauptverzeichnis von Laufwerk E. Die englischen Figuren- und Spielnamen, die deutschen Sondernamen und die eingebauten deutschen und englischen Hinweise sind auch ohne die Datei verfügbar. Mit der passenden Zusatzdatei findet die Suche zusätzlich chinesische Aliasnamen. Eine Anleitung liegt im Ordner `katalog`.

```sh
python3 -B fw/scripts/catalog_sidecar_resource.py --check katalog/amiidb.pxc
python3 -B fw/scripts/catalog_sidecar_resource.py /tmp/amiidb.pxc
cmp /tmp/amiidb.pxc katalog/amiidb.pxc
python3 -B fw/scripts/catalog_compress_lab.py --sidecar --check
PIXL_SDK_ARCHIVE=/pfad/sdk-17.1.1.tar PIXL_SANITIZE=1 \
  python3 -B fw/tests/de3/test_catalog_sidecar_app722.py
```
