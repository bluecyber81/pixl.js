# Allmiibo seit DE3.10

## LCD App730 Final · Color Studio 3.70.1

**3.70.1 ist die stabile Webversion. Die LCD-Firmware bleibt unverändert.** Zeigt das Gerät `2.22.0-DE4.6-t13` mit Zähler 730, genügt es, die Verbindung zu trennen und den [Dateimanager](https://bluecyber81.github.io/pixl.js/) neu zu laden. Für Windows und den Offlinebetrieb am Handy verwende die Pakete für 3.70.1.

[App730 fürs Handy](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App730_NUR_APP.zip) · [Anleitung für Update und DFU](https://bluecyber81.github.io/pixl.js/guide/index.html#app730) · [Windows, Handy-Starter und Quellen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/) · [Web 3.70.1 auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [Firmware App730 auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730)

- **ST7567-LCD mit PFS1, Z21 und S112 7.3.0**. Laufwerk E sichern, das Gerät im Dateimanager prüfen und den Web-Updater von dort öffnen. Unter Android die signierte Nur-App-ZIP unverändert in nRF Device Firmware Update öffnen. Am passenden LCD „Einstellungen → Firmware-Update“ wählen und „pixl dfu“ auswählen. Nach dem Neustart die Bluetooth-Dateiübertragung öffnen und die Diagnose prüfen.
- **Älterer Bootloader auf PFS1**. Das [zweistufige Android-Komplettpaket](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_730_KOMPLETT.zip) ist ausschließlich für nachweislich passende Geräte vor Z21 mit Projektschlüssel und kompatiblem Speicherlayout vorgesehen. [Voraussetzungen und beide Schritte](https://bluecyber81.github.io/pixl.js/guide/index.html#android-app730). Die Archiv- und Signaturprüfung erfolgte per Software. Ein entsprechendes Altgerät stand für den Flash-Test nicht zur Verfügung.
- **SPIFFS**. Das [App719-Migrationsset](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) entpacken und die [Erstumstellung mit PREP600 und App719](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs) inklusive Raw128-Vergleich, Wiederherstellung und Prüfung abschließen. Erst dann App730 als Nur-App installieren. Die DFU-ZIPs selbst bleiben gepackt. Bei unbekanntem Speicher oder unvollständiger Wiederherstellung anhalten. Kein erneutes Formatieren eines eingerichteten PFS1.
- **Figurenkatalog**. Die [optionale Datei](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) direkt als `E:/amiidb.pxc` ablegen. Die kompakte Schrift steckt schon in App730. Eine vorhandene `E:/battery.cal` gehört zum jeweils kalibrierten Gerät.

App730 beschleunigt das Speichern im Zwischenordner und den Start bei vielen Dateien. Auf einem ST7567 dauerten 1.081 Dateien **6 min 31,215 s** gegenüber 8 min 59,122 s mit App722. Nach dem Neustart stimmten Inhalte und Raw128-Metadaten aller 1.081 Dateien. Vom Speicherstart bis zur ersten Menüverarbeitung vergingen bei dieser Belegung **3,802 s**. Die Dauer hängt von Gerät, Verbindung und Belegung ab.

Die Diagnose vergleicht LCD-Kennung, Z21, S112 und PFS1. Sie zeigt die Startzeit, das ausgehandelte Bluetooth-Intervall und das Watchdog-Flag beim Start, soweit das Gerät sie meldet. Bei passenden 2M-Verbindungen kann App730 15 ms anfragen. Das Gegenstück bestimmt mit, ob dieses Intervall zustande kommt.

**Neu in der Diagnose**

Die Diagnose zeigt die Flash-Schreibsperre und den Status des Speicherjournals. „Nicht geprüft“ lässt den Zustand offen. Bei verfügbaren LiPo-Messdaten zeigt sie die Abweichung vom App730-Standard getrennt von der Glättung. Daraus lässt sich keine Kalibrierung bestätigen.

Nach dem Upload zeigen die Zeitdetails für bestätigte Gruppen im Zwischenordner die fünf Teilzeiten des Geräts (PXGT). Vorprüfung, Planung, Segmentaufbau, Manifestfreigabe und Nachlauf zählen bereits zur Uploadzeit. Fehlende Messwerte bleiben als „Nicht verfügbar“ erkennbar. Zu den 40 geführten LCD-Prüfungen kommen acht optionale Beobachtungen für App730, etwa zu Menüschrift, Watchdog und Akku. Sie starten weder Upload noch Update.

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
