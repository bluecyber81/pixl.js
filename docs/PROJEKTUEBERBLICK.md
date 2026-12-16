# Allmiibo seit DE3.10

[English](PROJECT_OVERVIEW.md)

## LCD App733 Final · Color Studio 3.70.3

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#app733) · [Downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/) · [Firmware auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app733) · [Web auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3)

**App733 Final ist die aktuelle LCD-Version.** Von App732 oder App730 kannst du auf einem passenden LCD direkt wechseln. Überspringe App731. Meldet die Diagnose bereits das passende App733-Profil mit `2.22.0-DE4.6-t16` und Zähler **733**, genügt es, die Verbindung zu trennen und den Dateimanager neu zu laden. Die signierte App733-ZIP ist seit dem Test unverändert.

App733 überspringt beim Speicherscan unnötige Positionswechsel und bündelt Berechnungen. Beim Upload in neue Ordner handeln App733 und Color Studio im Zwischenordner Gruppen mit bis zu acht neuen Dateien aus. Pro Datei gelten höchstens 2.048 Byte, pro Gruppe insgesamt 5.073 Byte einschließlich Verwaltungsdaten. Für ältere Geräte bleibt die bisherige Übertragung verfügbar.

Color Studio bietet 14 Prüfungen für App733. Die Startkennung zeigt, ob zwei Abfragen zum selben Start gehören. Die optionale Akkureferenz vergleicht Messwerte lokal und lässt die Kalibrierung unverändert. Die Diagnose vergleicht die gemeldete Quell-ID mit den Bauquellen. Sie berechnet keine Prüfsumme der installierten Anwendung.

Der Upload von 1.081 Dateien dauerte mit App733 **5 min 59,291 s** und mit App732 **6 min 16,594 s**. Das sind 17,303 s weniger (−4,59 %). Die Startzeit mit Testbestand sank von 3,847 s auf **3,772 s**. Nach dem Neustart stimmten alle 1.081 Dateien und 138.368 Byte Rohmetadaten überein. Einstellungen und Akkukalibrierung blieben erhalten.

Je ein Lauf am selben LCD mit Web 3.70.2-beta.1 (App732) und 3.70.3-beta.1 (App733). Der Ladestatus war unterschiedlich. Der Zeitgewinn lässt sich der Firmware allein nicht zuordnen. [Messwerte und Prüfverfahren](APP733_LCD_DE.md)

**Vor dem Update** · Sichere Laufwerk E einschließlich der Metadaten und prüfe die Sicherung. **Z21 sperrt nach dem Update den normalen Rückweg zu App732 und älteren Versionen.** Halte bei einer Warnung, unbekannter Hardware, unklarem Speicherformat oder unvollständiger Wiederherstellung an.

Die Nur-App-ZIP ist für ein ST7567-LCD mit nRF52832, eingerichtetem Packed LittleFS (PFS1), Z21 und S112 7.3.0 (`0x0126`) bestimmt. Bootloader, Funksoftware und Speicherlayout bleiben unverändert.

[Installation, Sonderfälle und Downloads](../README.de.md) · [SPIFFS-Umstellung](MIGRATION_PFS1.md) · [Firmwareverlauf](VERSIONEN_FIRMWARE.md) · [Webverlauf](VERSIONEN_WEB.md)

## Archiv · LCD App732 Final und Color Studio 3.70.2

App732 war die vorherige LCD-Version. Z21 lässt nach App733 kein reguläres Downgrade auf App732 zu. [Firmware](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732) · [Color Studio 3.70.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2)

### Was ist neu?

**AmiiboLink und AmiLoop** verwerfen eine laufende Übertragung, sobald ein Datenblock abgewiesen wird. So bleibt die gespeicherte Figur bei diesem Fehler erhalten. AmiLoop prüft auch die Reihenfolge der Fragmente. Beginne nach einem Abbruch die Übertragung von vorn.

**Einstellungen → Gerätetest** zeigt auf Seite 4 den freien Arbeitsspeicher, auf Seite 5 den letzten erfassten Fehler und auf Seite 6 die Flash-Kennung, Chiptemperatur und die tatsächlich gesendete LCD-Kontraststufe. Drücke die Mitte kurz zum Weiterblättern. Drücke auf Seite 6 rechts, um den Temperaturausgleich bis zum Neustart einzuschalten. Links schaltest du ihn wieder aus. Der gespeicherte Kontrast bleibt erhalten.

**Color Studio 3.70.2** erkennt App731 und App732. Die Diagnose prüft Version, Zähler, LCD-Kennung, Quell-ID, Z21, S112 und Speicherprofil. Sie warnt bei App731 vor dem Speichern über AmiiboLink und bietet für App732 acht freiwillige Prüfungen an. Der Vergleich der gemeldeten Kennungen ersetzt keine Prüfsumme der installierten Anwendung.

App732 berücksichtigt beim Anlegen des Lesepuffers die Blockausrichtung und den Platz für die Speicherverwaltung. Ist der freie Speicher knapp, kann der Puffer kleiner ausfallen oder entfallen. Die Prüfung der gespeicherten Daten bleibt aktiv.

### Was am LCD geprüft wurde

Auf einem ST7567-LCD wurden App732, Einstellungen und Akkukalibrierung nach dem Update bestätigt. Der Upload von 1.081 Dateien dauerte mit Web 3.70.2-beta.1 **6 min 16,594 s**. Im App730-Vergleichslauf mit einer früheren Webversion waren es 6 min 31,215 s. Die Differenz von 14,621 Sekunden gilt für diese beiden Läufe mit unterschiedlicher Software. Das LCD bestätigte den Neustart. Der Nachtest mit **App732** ergab eine Startzeit von **3,847 s** mit dem Testbestand. Nach dem Neustart stimmten bei allen 1.081 Dateien die SHA-256-Prüfsummen und die jeweils 128 Byte Rohmetadaten (Raw128) überein.

- **Figurenkatalog** — Sichere eine vorhandene Datei vor dem Ersetzen. Lege die [optionale Katalogdatei](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) direkt als `E:/amiidb.pxc` ab. Eine bereits vorhandene identische Katalogdatei kann bleiben. Die Schrift ist integriert. `E:/battery.cal` gehört zum jeweils kalibrierten LCD.

**Archiv** · [App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730) · [Color Studio 3.70.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [Downloads für 3.70.1](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/)

## Frühere Versionen

Die wichtigsten Verbesserungen bis zur LCD-Finalversion DE4.6 / App719 und Dateimanager 3.70.0-beta.5. [English](PROJECT_OVERVIEW.md)

- **App719.** [Installations- und Umstellungswege](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs).
- **LCD DE4.5.** „Haltung“ dreht das Display und passt die Tastenbelegung gemeinsam an. Die Einstellliste zeigt vier Gruppen, das Hauptmenü die Schnellmenü-Geste. AmiiboLink und Bildempfang zeigen bei einem Fehler die nächste sinnvolle Aktion. [Color Studio 3.69.2 öffnen](https://bluecyber81.github.io/pixl.js/)
- **Mehr Platz im Programm-Flash.** App707 benötigt durch die kompaktere Figurentabelle 1.280 Byte weniger Flash als App706.
- **Lesemodus und Diagnose.** Die Gerätediagnose zeigt die Schreibsperre und die jeweils gemessene Spannungsquelle.
- **Übertragung beschleunigt.** Kleine Figurendateien werden beim Lesen gebündelt. Beim Hochladen in neue Unterordner speichert App680 bis zu vier kleine Dateien zusammen. Im selben Ordner sank die Lesezeit für 26 kleine BINs von 20,85 auf 10,29 Sekunden.
- **Bluetooth-Fernbedienung eingebaut.** Das Gerätemenü lässt sich am Handy oder PC bedienen. Das Displayfoto kann man direkt ansehen, drehen und als PNG speichern.
- **Figuren leichter finden.** Bilder, Suche über mehrere Ordner, Spielfilter, QR-Codes und deutsche wie englische Spielhinweise ergänzen den Katalog. Er umfasst 956 Figuren-IDs.
- **Letzte Figur wiederfinden.** Nach „Zurück zur Liste“ bleibt die benutzte Figur markiert. Mit „App fortsetzen“ geht es nach dem Aufwachen an derselben Stelle weiter.
- **Backups und Wiederherstellung erweitert.** Ordner lassen sich als ZIP mit ihren Dateieigenschaften sichern, fortsetzen, vergleichen und wiederherstellen. Eine frühere ZIP beschleunigt Folgesicherungen, wenn viele kleine Dateien unverändert sind.
- **Speicher und Stabilität verbessert.** Packed LittleFS verwaltet Sammlungen mit vielen kleinen Dateien. Für den Umstieg von SPIFFS gibt es einen Assistenten mit Sicherung und Datenvergleich. Fehler beim Speichern von Einstellungen, NFC-Daten und Kartensteckplätzen wurden behoben.
- **Anzeige und Bedienung verbessert.** Dazu gehören eine besser lesbare Akkuanzeige, ein Akkuverlauf im Browser, automatisches Abdimmen am LCD, gedrehte Spiele und ein Display- und Tastentest.
- **Bilder, Clips und Lauftext ergänzt.** Eigene Bilder, kurze Clips und Text lassen sich vom Handy oder PC ans LCD senden. Bei „Switch 2 wecken“ kann man eine gespeicherte Kopplung entfernen.
- **Updates und Diagnose verbessert.** Der Dateimanager erkennt passende Pakete und zeigt Firmware, Bootloader und Verbindungsdaten. Die signierte LCD-App lässt sich am Handy oder im Browser flashen. Auf einem LCD dauerte die Übertragung unter Windows 50,2 Sekunden bis zur letzten Bestätigung.
- **Dateimanager und OLED-Unterstützung ausgebaut.** Den Dateimanager gibt es online und als Windows-Portable. Für das dreitastige OLED gibt es eigene Firmware, Anleitungen und einen eigenen Updateweg. Die aktuelle Finalfreigabe gilt für LCD.

Das LCD meldet **DE4.4-t13 / App707**. [Finalrelease und Handy-ZIP](https://github.com/bluecyber81/pixl.js/releases/tag/de4.4) · [Dateimanager](https://bluecyber81.github.io/pixl.js/) · [Frühere Änderungen im Detail](DEVELOPMENT_HISTORY.de.md) · [Frühere Übertragungszeiten](https://github.com/bluecyber81/pixl.js/releases/tag/web3.66.2)
