# Allmiibo seit DE3.10

## LCD App732 Final · Color Studio 3.70.2

**App730 lässt sich direkt auf App732 aktualisieren. Überspringe App731.** Wer bereits `2.22.0-DE4.6-t15` mit Zähler 732 hat, kann die installierte Anwendung behalten. Trenne die Verbindung und lade den Dateimanager neu.

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [App732 fürs Handy](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · [Anleitung für Update und DFU](https://bluecyber81.github.io/pixl.js/guide/index.html#app732) · [Windows, Handy-Starter und Quellen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/) · [Web 3.70.2 auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2) · [Firmware App732 auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732)

### Was ist neu?

**AmiiboLink und AmiLoop** verwerfen eine laufende Übertragung, sobald ein Datenblock abgewiesen wird. So bleibt die gespeicherte Figur bei diesem Fehler erhalten. AmiLoop prüft auch die Reihenfolge der Fragmente. Beginne nach einem Abbruch die Übertragung von vorn.

**Einstellungen → Gerätetest** zeigt auf Seite 4 den freien Arbeitsspeicher, auf Seite 5 den letzten erfassten Fehler und auf Seite 6 die Flash-Kennung, Chiptemperatur und die tatsächlich gesendete LCD-Kontraststufe. Drücke die Mitte kurz zum Weiterblättern. Drücke auf Seite 6 rechts, um den Temperaturausgleich bis zum Neustart einzuschalten. Links schaltest du ihn wieder aus. Der gespeicherte Kontrast bleibt erhalten.

**Color Studio 3.70.2** erkennt App731 und App732. Die Diagnose prüft Version, Zähler, LCD-Kennung, Quell-ID, Z21, S112 und Speicherprofil. Sie warnt bei App731 vor dem Speichern über AmiiboLink und bietet für App732 acht freiwillige Prüfungen an. Der Vergleich der gemeldeten Kennungen ersetzt keine Prüfsumme der installierten Anwendung.

App732 berücksichtigt beim Anlegen des Lesepuffers die Blockausrichtung und den Platz für die Speicherverwaltung. Ist der freie Speicher knapp, kann der Puffer kleiner ausfallen oder entfallen. Die Prüfung der gespeicherten Daten bleibt aktiv.

### Was am LCD geprüft wurde

Auf einem ST7567-LCD wurden App732, Einstellungen und Akkukalibrierung nach dem Update bestätigt. Der Upload von 1.081 Dateien dauerte mit Web 3.70.2-beta.1 **6 min 16,594 s**. Im App730-Vergleichslauf mit einer früheren Webversion waren es 6 min 31,215 s. Die Differenz von 14,621 Sekunden gilt für diese beiden Läufe mit unterschiedlicher Software. Das LCD bestätigte den Neustart. Das vollständige Rücklesen samt Rohmetadaten und die Startzeit mit dem Testbestand stehen noch aus.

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
