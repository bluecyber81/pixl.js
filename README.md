# OLED Test 8 · App88

**Public application-only test firmware for three-button SH1106 OLED units.** Requires nRF52832, a compatible OLED Secure DFU bootloader and S112 7.2.0 (FWID 0x0103). The application uses existing SPIFFS or native LittleFS storage. The version screen should show `2.22.0-DE4.6-OLEDt8`. Physical OLED acceptance is pending.

**Änderungen gegenüber App87 / Changes since App87**

- **Displayfoto.** Bei großer ausgehandelter MTU liefert App88 das eingefrorene 1.024-Byte-Bild in acht Antworten. App87 benötigte mindestens 32. Bei ATT-MTU 23 bleiben es acht Bildbytes pro Antwort. These counts come from the linked firmware. Radio timings on a physical OLED are still open.
- **Gerätetest.** Bei einem fehlgeschlagenen Fernsteuerungsstart bleiben Phase und SDK-Fehlercode sichtbar. Remote startup errors can now be distinguished from remote control being switched off.
- **Dateilisten.** Lange Namen scrollen mit zwei Pixeln pro Sekunde, pausieren an den Enden und passen sich einer geänderten Anzeigebreite an. Long list labels are easier to read when navigating with the three buttons.
- **Tiny Invaders.** Die kompaktere Hintergrundgrafik hat in allen 128 Bildpositionen dieselben Pixel wie die Referenz. The final application is 208 bytes smaller than App87.

Two independent builds produced the same 350,780-byte application. The signed ZIP passed two package validators and was read in full by Nordic's Android DFU library. The linked firmware's SPIFFS cache initialized all four slots in simulated 2, 4, 8 and 16 MiB configurations.

[Signed App88 ZIP for DFU](https://github.com/bluecyber81/pixl.js/releases/download/de4.6-oled-t8/Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip) · [Deutsche Anleitung](https://github.com/bluecyber81/pixl.js/releases/download/de4.6-oled-t8/ANLEITUNG_Allmiibo_OLED_App88_Test8_DE.txt) · [English guide](https://github.com/bluecyber81/pixl.js/releases/download/de4.6-oled-t8/GUIDE_Allmiibo_OLED_App88_Test8_EN.txt) · [SHA-256 checksums](https://github.com/bluecyber81/pixl.js/releases/download/de4.6-oled-t8/SHA256SUMS.txt)

ZIP SHA-256 `0b729415f9c841614dbed14562c20d06dc5f37220527edfd57a3c17411878b9a`  
Firmware SourceID `a871347a73900e4936a02a442c447c289a2a6076ea4603fe0acf7f760f20f07f`
