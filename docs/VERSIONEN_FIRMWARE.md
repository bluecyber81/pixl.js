# LCD- und OLED-Firmware, Bootloader und SoftDevice

[English release notes](../RELEASE_NOTES_EN.md)

## LCD App733 Final · Color Studio 3.70.3

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#app733) · [Downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/) · [Firmware auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app733) · [Web auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3)

**App733 Final ist die aktuelle LCD-Version.** Von App732 oder App730 kannst du auf einem passenden LCD direkt wechseln. Überspringe App731. Meldet die Diagnose bereits das passende App733-Profil mit `2.22.0-DE4.6-t16` und Zähler **733**, genügt es, die Verbindung zu trennen und den Dateimanager neu zu laden. Die signierte App733-ZIP ist seit dem Test unverändert.

App733 überspringt beim Speicherscan unnötige Positionswechsel und bündelt Berechnungen. Beim Upload in neue Ordner handeln App733 und Color Studio im Zwischenordner Gruppen mit bis zu acht neuen Dateien aus. Pro Datei gelten höchstens 2.048 Byte, pro Gruppe insgesamt 5.073 Byte einschließlich Verwaltungsdaten. Für ältere Geräte bleibt die bisherige Übertragung verfügbar.

Color Studio bietet 14 Prüfungen für App733. Die Startkennung zeigt, ob zwei Abfragen zum selben Start gehören. Die optionale Akkureferenz vergleicht Messwerte lokal und lässt die Kalibrierung unverändert. Die Diagnose vergleicht die gemeldete Quell-ID mit den Bauquellen. Sie berechnet keine Prüfsumme der installierten Anwendung.

### Messung am LCD vom 16. Dezember 2026

Der Upload von 1.081 Dateien dauerte mit App733 **5 min 59,291 s** und mit App732 **6 min 16,594 s**. Das sind 17,303 s weniger (−4,59 %). Die Startzeit mit Testbestand sank von 3,847 s auf **3,772 s**. Nach dem Neustart stimmten alle 1.081 Dateien und 138.368 Byte Rohmetadaten überein. Einstellungen und Akkukalibrierung blieben erhalten.

Im App733-Lauf gingen 1.080 statt 1.053 Dateien in Gruppen über die Verbindung. Die Zahl der abgeschlossenen Browserbefehle sank von 964 auf 662. Das Speichern im Zwischenordner dauerte 22,990 s weniger, die Vorprüfung 1,223 s länger und die Ordnerübernahme 3,130 s länger. Von 75 ms Unterschied beim Start entfielen 74 ms auf die Speicherprüfung.

Je ein Lauf am selben LCD mit Web 3.70.2-beta.1 (App732) und 3.70.3-beta.1 (App733). Der Ladestatus war unterschiedlich. Der Zeitgewinn lässt sich der Firmware allein nicht zuordnen. [Messwerte und Prüfverfahren](APP733_LCD_DE.md)

### Paketwahl und Installation

**Vor dem Update** · Sichere Laufwerk E einschließlich der Metadaten und prüfe die Sicherung. **Z21 sperrt nach dem Update den normalen Rückweg zu App732 und älteren Versionen.** Halte bei einer Warnung, unbekannter Hardware, unklarem Speicherformat oder unvollständiger Wiederherstellung an.

Die Nur-App-ZIP ist für ein ST7567-LCD mit nRF52832, eingerichtetem Packed LittleFS (PFS1), Z21 und S112 7.3.0 (`0x0126`) bestimmt. Bootloader, Funksoftware und Speicherlayout bleiben unverändert.

1. Verbinde das LCD über **BLE Dateitransfer**. Öffne [Gerät aktualisieren](https://bluecyber81.github.io/pixl.js/?workspace=update&dfuPackage=de4.6-app733-lcd-app) und prüfe das Gerät für App733. Vergleiche vor dem Wechsel in den Update-Modus die Geräte- und Paketdaten.
2. Öffne den Web-Updater oder wähle auf Android die ungeöffnete [App733-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) in **nRF Device Firmware Update**. Trenne die Dateiübertragung. Wähle auf dem LCD **Einstellungen → Firmware-Update**, dann auf dem Handy oder Computer das zugehörige **pixl dfu**.
3. Verbinde nach dem Neustart den Dateitransfer erneut. Prüfe App733, Zähler 733, Z21, S112 7.3.0, PFS1 und deine Einstellungen in der Diagnose. Ein vorhandenes PFS1 nicht neu initialisieren.

**Älterer Bootloader auf PFS1** · Das [zweistufige Android-Komplettpaket](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) installiert zuerst S112 7.3.0 und Z21, dann App733. Nur für passende LCDs vor Z21 mit passendem Projektschlüssel und Speicherlayout. Prüfe vorab [alle Voraussetzungen und beide Schritte](https://bluecyber81.github.io/pixl.js/guide/index.html#android-app733). Paketintegrität und beide Signaturen wurden geprüft. Ein physischer Test mit einem älteren Bootloader steht aus.

**SPIFFS** · Das [App719-Migrationsset](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) entpacken und die [Erstumstellung mit PREP600 und App719](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs) inklusive Raw128-Vergleich, Wiederherstellung und Prüfung abschließen. Erst dann App733 als Nur-App installieren. Die DFU-ZIPs selbst bleiben gepackt. Bei unbekanntem Speicher oder unvollständiger Wiederherstellung anhalten. Kein erneutes Formatieren eines eingerichteten PFS1.

**Figurenkatalog** · Sichere eine vorhandene Datei vor dem Ersetzen. Lege die [optionale Katalogdatei](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) direkt als `E:/amiidb.pxc` ab. Eine bereits vorhandene identische Katalogdatei kann bleiben. Die Schrift ist integriert. `E:/battery.cal` gehört zum jeweils kalibrierten LCD.

**OLED** · Für ein dreitastiges SH1106-OLED mit S112 7.2.0 gilt weiter die [separate App88-Anleitung](https://bluecyber81.github.io/pixl.js/guide/ANLEITUNG_Allmiibo_OLED_App88_Test8_DE.txt). Keine LCD-ZIP verwenden.

### Color Studio 3.70.3

Die Webversion lässt sich unabhängig von der LCD-Firmware aktualisieren. Trenne zum Wechsel die Verbindung und lade die Seite neu. Die neue Gruppengröße erfordert App733. App732 wird weiter unterstützt.

[Windows-Portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_Dateimanager_3_70_3_Public_Portable.zip) · [Handy-Starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/mobile/index.html) · [Webquellen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_Dateimanager_3_70_3_Quellcode.zip) · [SHA256SUMS.txt](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/SHA256SUMS.txt)

### Firmware · SHA-256

- [App733 · Nur-App-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App733_NUR_APP.zip) · `2a8209ba46cedc4fc3fb7e267101f3fe4f6762bbfd4ed98659e517752af24254`
- [Android · Z21 + S112 + App733](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_733_KOMPLETT.zip) · `e0e23c14fa9136e76aa80bde704a17152fa0f00e18fb790121ef3956b8124ee9`
- [App733 · Quellcode](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/Allmiibo_LCD_App733_Erweitert_Quellcode.zip) · `8b739fc34eae931eff3c1774c81f7b125aeadcdc65ec06f9f209f5dce17aa8ff`

Die Firmwarequellen enthalten alle 746 Bauquellen und den Kataloggenerator. Der unveränderte Quellcode-Download dokumentiert den damaligen Teststand. Die abgeschlossene Geräteprüfung ist im [LCD-Vergleich](APP733_LCD_DE.md) dokumentiert.

### Vorgeschichte von App733

Die [Testfreigabe von App733](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-t16) und [Web 3.70.3-beta.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3-beta.1) gingen der Finalversion voraus. Die Anzeige `2.22.0-DE4.6-t16` bleibt auch bei App733 Final erhalten.

## Archiv · LCD App732 Final und Color Studio 3.70.2

App732 war die vorherige LCD-Version. Z21 lässt nach App733 kein reguläres Downgrade auf App732 zu. [Firmware](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732) · [Color Studio 3.70.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2)

**AmiiboLink und AmiLoop** verwerfen eine laufende Übertragung, sobald ein Datenblock abgewiesen wird. So bleibt die gespeicherte Figur bei diesem Fehler erhalten. AmiLoop prüft auch die Reihenfolge der Fragmente. Beginne nach einem Abbruch die Übertragung von vorn.

**Einstellungen → Gerätetest** zeigt auf Seite 4 den freien Arbeitsspeicher, auf Seite 5 den letzten erfassten Fehler und auf Seite 6 die Flash-Kennung, Chiptemperatur und die tatsächlich gesendete LCD-Kontraststufe. Drücke die Mitte kurz zum Weiterblättern. Drücke auf Seite 6 rechts, um den Temperaturausgleich bis zum Neustart einzuschalten. Links schaltest du ihn wieder aus. Der gespeicherte Kontrast bleibt erhalten.

App732 berücksichtigt beim Anlegen des Lesepuffers die Blockausrichtung und den Platz für die Speicherverwaltung. Ist der freie Speicher knapp, kann der Puffer kleiner ausfallen oder entfallen. Die Prüfung der gespeicherten Daten bleibt aktiv.

**Color Studio 3.70.2** erkennt App731 und App732. Die Diagnose prüft Version, Zähler, LCD-Kennung, Quell-ID, Z21, S112 und Speicherprofil. Sie warnt bei App731 vor dem Speichern über AmiiboLink und bietet für App732 acht freiwillige Prüfungen an. Der Vergleich der gemeldeten Kennungen ersetzt keine Prüfsumme der installierten Anwendung.

### Was am LCD geprüft wurde

Auf einem ST7567-LCD wurden App732, Einstellungen und Akkukalibrierung nach dem Update bestätigt. Der Upload von 1.081 Dateien dauerte mit Web 3.70.2-beta.1 **6 min 16,594 s**. Im App730-Vergleichslauf mit einer früheren Webversion waren es 6 min 31,215 s. Die Differenz von 14,621 Sekunden gilt für diese beiden Läufe mit unterschiedlicher Software. Das LCD bestätigte den Neustart. Der Nachtest mit **App732** ergab eine Startzeit von **3,847 s** mit dem Testbestand. Nach dem Neustart stimmten bei allen 1.081 Dateien die SHA-256-Prüfsummen und die jeweils 128 Byte Rohmetadaten (Raw128) überein.

### Dateimanager 3.70.2

[Windows-Portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Public_Portable.zip) · [Handy-Starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/mobile/index.html) · [Webquellen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_Dateimanager_3_70_2_Quellcode.zip) · [SHA256SUMS.txt](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/SHA256SUMS.txt)

### Firmware · SHA-256

- [App732 ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · `baff6ca200cfad71e50c437e78e0f5e0b9eaec12d40297a0565f58c69285e8d5`
- [Android · Z21 + S112 + App732](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) · `3977fcceeba5f8b4105457223e6d5b55f3117c57dee07fb4f587a4228f2d90f4`
- [App732-Quellcode](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/Allmiibo_LCD_App732_Erweitert_Quellcode.zip) · `3632323069b002fd2725f0dcfc851a3241d133063965038cdfd6c19d51a77bf9`

## Archiv · LCD App730 Final und Color Studio 3.70.1

[App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730) · [Color Studio 3.70.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.1) · [Downloads für 3.70.1](https://bluecyber81.github.io/pixl.js/downloads/web3.70.1/)

App730 beschleunigt das Speichern im Zwischenordner und den Start bei vielen Dateien. Auf einem ST7567 dauerten 1.081 Dateien **6 min 31,215 s** gegenüber 8 min 59,122 s mit App722. Nach dem Neustart stimmten Inhalte und Raw128-Metadaten aller 1.081 Dateien. Vom Speicherstart bis zur ersten Menüverarbeitung vergingen bei dieser Belegung **3,802 s**. Die Dauer hängt von Gerät, Verbindung und Belegung ab.

Die Diagnose vergleicht LCD-Kennung, Z21, S112 und PFS1. Sie zeigt die Startzeit, das ausgehandelte Bluetooth-Intervall und das Watchdog-Flag beim Start, soweit das Gerät sie meldet. Bei passenden 2M-Verbindungen kann App730 15 ms anfragen. Das Gegenstück bestimmt mit, ob dieses Intervall zustande kommt.

Die Diagnose zeigt die Flash-Schreibsperre und den Status des Speicherjournals. „Nicht geprüft“ lässt den Zustand offen. Bei verfügbaren LiPo-Messdaten zeigt sie die Abweichung vom App730-Standard getrennt von der Glättung. Daraus lässt sich keine Kalibrierung bestätigen.

Nach dem Upload zeigen die Zeitdetails für bestätigte Gruppen im Zwischenordner die fünf Teilzeiten des Geräts (PXGT). Vorprüfung, Planung, Segmentaufbau, Manifestfreigabe und Nachlauf zählen bereits zur Uploadzeit. Fehlende Messwerte bleiben als „Nicht verfügbar“ erkennbar. Zu den 40 geführten LCD-Prüfungen kommen acht optionale Beobachtungen für App730, etwa zu Menüschrift, Watchdog und Akku. Sie starten weder Upload noch Update.

## Archiv · App719

Das Migrationsziel App719 meldet `2.22.0-DE4.6-t2` mit Zähler 719. Erst die Wiederherstellung und den vollständigen Raw128-Vergleich abschließen, dann App733 als Nur-App installieren. Wer PFS1 bereits vollständig eingerichtet hat, überspringt die Migration. [Anleitung zur Paketwahl und Umstellung](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs)

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [App719 fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [App719-Komplett-DFU für Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) · [App719-Migrationsset mit Anleitung](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · [Windows-Portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/Allmiibo_Dateimanager_3_70_0-beta_5_Public_Portable.zip) · [Handy-Starter und weitere Downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/)

## LCD DE4.4 / App707 · 2. Dezember 2026

DE4.4 verwendet die signierte App707 für das ST7567-LCD mit vorhandenem Packed LittleFS (PFS1), Z21 und Nordic S112 7.3.0 (FWID 0x0126). Unter **Gerät & Diagnose** erscheint weiterhin **2.22.0-DE4.4-t13 / App707**. Wer diesen Build bereits verwendet, kann direkt mit Dateimanager 3.69.0 weiterarbeiten.

Die kompaktere Figurentabelle spart gegenüber App706 1.280 Byte Programm-Flash. Auf einem LCD meldete App707 im Normalbetrieb und im Recovery ein eingebundenes Laufwerk E und fehlerfreie Diagnosebefehle. Im Recovery meldete das Gerät die Flash-Schreibsperre. Die Zeit für 1.081 Dateien sowie ein vollständiges Rücklesen nach Bluetooth-Abbruch mit diesem Versionspaar sind offen.

[App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.4/Allmiibo_LCD_DE4_4_App707_NUR_APP.zip) · [Freigabe](https://github.com/bluecyber81/pixl.js/releases/tag/de4.4) · [Paket- und Gerätenachweise](validation/DE4_4.json)

## LCD DE4.3-b7 / App688 · Testversion · 28. November 2026

Beim Neuaufbau eines Speicherblocks prüft und kopiert die App unveränderte Datensätze in einem Durchgang. Auf einem LCD dauerten zwei Uploads mit 13 Dateien und je 8.528 Nutzbytes 10,033 und 9,276 Sekunden. Alle Dateien und 15 Raw128-Metadatensätze wurden je Lauf zurückgelesen. Die App-ZIP setzt LCD, Packed LittleFS, Z21 und S112 7.3.0 voraus. [Handy-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.3-b7-lcd-test1/Allmiibo_LCD_DE4_3_b7_App688_NUR_APP_TEST.zip) · [Testrelease](https://github.com/bluecyber81/pixl.js/releases/tag/de4.3-b7-lcd-test1).

## LCD DE4.3-b4 / App685 · Testversion · 28. November 2026

Die signierte App-ZIP enthält nur die LCD-Anwendung. Sie setzt Packed LittleFS, Z21 und S112 7.3.0 voraus. Die App bündelt die CRC-Berechnung beim Schreiben, behält die vollständige Ordnerprüfung bei und schafft 128 Byte zusätzlichen Programmplatz gegenüber App684. Die Geräte-Diagnose lässt sich im Dateimanager 3.68.0-beta.5 mit dem signierten Quellstand vergleichen. [Testrelease und Handy-ZIP](https://github.com/bluecyber81/pixl.js/releases/tag/de4.3-b4-lcd-test1)

## LCD DE4.2 / App680 · Final · 25. November 2026

Der Besitzer hat App680 auf seinem LCD getestet und als final bestätigt. Das Paket enthält dieselbe signierte App wie DE4.2-b2. Unter **Gerät & Diagnose** erscheint daher **2.22.0-DE4.2-b2**, App-Zähler **680**. Wer diesen Stand bereits nutzt, braucht kein weiteres Update. Die App ist für ST7567-LCD mit PFS1, Z21 und S112 7.3.0 vorgesehen. PFS1 grenzt die Dateisuche nach dem übergeordneten Ordner ein. Eine vorhandene Manifestdatei wird in einer LittleFS-Transaktion aktualisiert. Bei Platzmangel prüft die Firmware vor einem neuen Versuch, welche Fassung bereits gespeichert wurde. [Handy-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_NUR_APP.zip) · [Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de4.2/Allmiibo_LCD_DE4_2_App680_Pruefpaket.zip)

## LCD DE4.1 / App678 · Final · 25. November 2026

Die reguläre LCD-Version übernimmt das Weckprofil aus App677 samt bestätigtem Löschen und erneutem Speichern nach Fehlern. Bildempfang, Player und der mobile Lauftext sind verfügbar. Dateimanager 3.66.1 unterstützt die neue Versionsnummer auch bei Diagnose und Dateizugriff. Die signierte Handy-ZIP aktualisiert die Anwendung auf einem LCD mit PFS1, Z21 und S112 7.3.0. Die Gerätebestätigung vom 24. November gilt für den Vorgänger App677. [Handy-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de4.1/Allmiibo_LCD_DE4_1_678_NUR_APP.zip) · [Versionshinweise](DE4_1_RELEASE.md) · [Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de4.1/Allmiibo_LCD_DE4_1_App678_Pruefpaket.zip)

## LCD DE3.104 / App677 · Testversion

Im Menü „Switch 2 wecken“ lässt sich das gespeicherte Profil über „Kopplung vergessen“ entfernen. Die Rückfrage beginnt mit „Abbrechen“. Nach erfolgreichem Entfernen ist auch das automatische Wecken beim Tastenstart aus. Die App-ZIP ist für LCD/ST7567 mit PFS1, Z21 und S112 7.3.0. Der Besitzer bestätigte am 24. November den Flash und den allgemeinen Betrieb eines LCD. [Gerätenachweis](https://github.com/bluecyber81/pixl.js/releases/tag/de3.104-lcd-test1)

## LCD DE3.103 / App676 · Testversion

Bei einem Lesefehler im Switch-2-Weckprofil lässt sich der Ladevorgang wiederholen oder das Menü verlassen. Das Gerät schützt die zuvor gespeicherte Zuordnung. „Verwerfen“ stellt den zuletzt erfolgreich geladenen oder gespeicherten Stand wieder her.

Die signierte App-ZIP ist für LCD/ST7567 mit PFS1, Z21 und S112 7.3.0 vorgesehen. Der erste Gerätetest für App676 steht aus. [Handy-ZIP](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_103_676_NUR_APP.zip) · [App676 im Web-Updater](https://bluecyber81.github.io/pixl.js/dfu/web.html?package=de3.103-lcd-app-test1#board=LCD). Für DE3.102 ist die [Bestätigung auf einem LCD](validation/DE3_102_LCD_READBACK.json) dokumentiert.

## DE3.102 / App675 · Player-Optionen und Bildempfang

Die normale LCD-App ergänzt **Endlosschleife** und **Bildzähler** im Dateimenü des Animationsplayers. Beide Optionen starten ausgeschaltet und gelten für die aktuelle Playersitzung. Beim Wiederholen wird die Datei erneut geöffnet und ihr Header vollständig geprüft; es bleibt bei einem Bildpuffer. Der BLE-Bildempfang zeichnet vollständige Bilder oder sichtbare Statusänderungen neu. Das App673-Protokoll und die PFS1-Engine bleiben unverändert.

App675 ist für LCD/ST7567, PFS1, Z21 und S112 7.3.0 bestimmt. Das signierte App-Update erhält Dateisystem und Systemkomponenten. Die Menüsymbole aus App674 bleiben enthalten. Web3.65.0 ergänzt gemerkte Bildoptionen, Rotation, Punktraster, Drag & Drop und lokalen Playerexport; der Websender bleibt mit App673+ kompatibel.

Zwei lokale Builds und der unabhängige GitHub-Build liefern dieselben BIN-/HEX-Bytes. 198 Hostskripte, 13 lokale ARM-Prüfgruppen und die aktuelle App675-Update-Datenphase sind bestanden. Die GitHub-Prüfung belegt zusätzlich die positive LeakSanitizer-Kontrolle. Am 24. November wurden App675 und die kompilierte SourceID auf einem LCD ausgelesen. Bilder, Animation, Schleife und Bildzähler hat der Besitzer bestätigt. Der Test von Switch-2-Wecken und einer echten DFU-Unterbrechung steht aus. [Firmware-Prüfbericht](validation/DE3_102.json) · [Releasehinweise](DE3_102_RELEASE.md) · [Signierte App675-ZIP](https://github.com/bluecyber81/pixl.js/raw/658d43a7fe2777778d8efa8439f73aa48210e033/fw/releases/Allmiibo_LCD_DE3_102_675_NUR_APP.zip).

## LCD DE3.101 / App674 · normale Firmware vom 22.11.2026

Eigene monochrome 32×32-Menübilder für „Switch 2 wecken“ und „BLE-Bildempfang“. Die acht übrigen Symbole und die PFS1-Engine bleiben unverändert; das Anwendungs-BIN wächst um 272 Byte. Ziel bleibt **LCD/ST7567 mit vorhandenem PFS1, Z21 und S112 7.3.0**. [Signierte Nur-App-ZIP fürs Handy](https://github.com/bluecyber81/pixl.js/raw/a39d43c7dea2681be1981695837b2cb8473db926/fw/releases/Allmiibo_LCD_DE3_101_674_NUR_APP.zip) · [Änderungen und Bildvorschau](DE3_101_RELEASE.md) · [Prüfnachweis](validation/DE3_101.json)

197/197 Hostskripte, 13 lokale ARM-Prüfgruppen, Signatur und vollständige Z21-Wiederaufnahmeprüfung bestanden. [CI 45060195633](https://github.com/bluecyber81/pixl.js/actions/runs/45060195633) auf dem qualifizierten Commit `a39d43c…` liefert dieselben BIN-/HEX-Bytes und bestätigt das aktuelle App674-Modell einschließlich ASan/UBSan/LSan mit positiver Leckkontrolle. Die Geräteabnahme der neuen Menübilder bleibt offen. Der Nutzerbericht zur funktionierenden Fernbedienung und die passende Diagnose gehören zum Vorgänger **App673/DE3.100**. OLED bleibt eine getrennte Version.

## LCD DE3.89 / App662 · Freigabe vom 19.11.2026

Die Firmware puffert den Inhalt jeder neuen kleinen Datei bis 572 Byte im RAM und prüft ihn nach dem Schreiben im Flash. Der Dateimanager kann einen unterbrochenen Ordnerauftrag auf demselben Gerät im offenen Browser-Tab fortsetzen. [LCD-Geräteprüfung](validation/DE3_89_LCD_READBACK.json) · [Firmware DE3.89](https://github.com/bluecyber81/pixl.js/releases/tag/de3.89) · [Dateimanager 3.58.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.58.2)

Auf einem ST7567-LCD mit PFS1, Z21 und S112 7.3.0 genügt die App-ZIP. Das Android-Komplettpaket enthält beide DFU-Stufen für ein kompatibles LCD mit Bootloader-Zähler unter 21. [Nur App](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_DE3_89_662_NUR_APP.zip) · [Komplettpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.89/Allmiibo_LCD_S112_7_3_0_Z21_DE3_89_662_KOMPLETT.zip) · [Installation](INSTALLATION.md)

## DE3.87 OLED Test 6 / App86 · Vorabversion

App86 enthält die deutsche und englische Anwendung für dreitastige OLED-Geräte mit SH1106, S112 7.2.0 und kompatiblem DFU-Bootloader. Am 18. November 2026 bestätigte ein Nutzer die Verbindung zur Fernbedienung und den Abruf des Displayfotos auf einem OLED mit Test 6. [App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/Allmiibo_OLED_DE3_87_Test6_APP.zip) · [Anleitung](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/ANLEITUNG_OLED_Test6_DE.txt) · [Quellen und Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-oled-t6/Allmiibo_OLED_DE3_87_Test6_Pruefpaket.zip)

## LCD DE3.87 / App660 · Vorabversion

Auf dem LCD zeigen die Slots Nummer und Schreibschutz. Beim Ersetzen stehen die Nummer und der bisherige Inhalt im Dialog. In Favoritenordnern erscheint beim Blättern die aktuelle Seite. Das App-Update setzt ST7567, PFS1, Z21 und S112 7.3.0 voraus. Die Gerätetests für App660 stehen aus. DE3.81 / App654 ist die reguläre LCD-Ausgabe. [App und Prüfunterlagen](https://github.com/bluecyber81/pixl.js/releases/tag/de3.87-lcd-test1)

## DE3.85 / App658 · LCD-Teststand vom 18.11.2026

Nur-App-Update für **LCD/ST7567, PFS1, Z21 und S112 7.3.0**. Bootloader, SoftDevice und Sammlung werden nicht ersetzt. [Flashbare Handy-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.85-lcd-test1/Allmiibo_LCD_DE3_85_658_NUR_APP.zip) · [Quellen, BIN/HEX/ELF und Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.85-lcd-test1/Allmiibo_LCD_DE3_85_App658_Pruefpaket.zip). **Neue Hardwareabnahme offen**; die frühere Besitzermeldung zu DE3.84/App657 wird nicht übernommen. DE3.81/App654 bleibt die reguläre LCD-Firmware.

Der Gerätetest hat drei Seiten: Pixel/Tasten, Fernbedienungsstatus, Lichttest. Mitte kurz schaltet weiter. Im Lichttest wählt links 5% PWM und rechts 100%; Mitte kurz kehrt zur Info zurück, Mitte lang beendet. Beim Verlassen und Schlafen wird die vorherige Beleuchtung wiederhergestellt. Der Test speichert keine neue Einstellung und setzt Auto-Dimmen während der Vorschau aus. Soll-/SDK-Rücklesewerte sind keine optischen Helligkeitsmessungen.

Die Fernbedienung verwendet eine eigene Adresse mit NUS-Dienstkennung im primären Werbepaket und vollem Namen in der Scanantwort. Nach lokaler Freigabe bis zum Ausschalten **Pixl.Remote** im Dateimanager frisch wählen. Web3.56.0 kann nach bestätigten Tasten optional ein Displayfoto aufnehmen. Die größere temporäre Mount-Cache-Konfiguration ist eine Teständerung; ein Geschwindigkeitsgewinn auf dem echten LCD ist noch nicht nachgewiesen. [DE/EN-Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#lcd-de385).

## DE3.84 / App657 · frühere LCD-Testversion

Für LCD-Geräte mit ST7567, PFS1, Z21 und S112 7.3.0 gibt es ein signiertes App-Update. Es ergänzt Spielrotation, Display-/Tastentest, einstellbares Dimmen und die Gerätediagnose für Dateimanager 3.55.6. Der Besitzer meldet erfolgreichen Betrieb auf einem LCD mit Z21. Die Android-DFU-Wiederaufnahme bleibt ein eigener Gerätetest. [App657 fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-lcd-test1/Allmiibo_LCD_DE3_84_657_NUR_APP.zip) · [Öffentliches Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-lcd-test1/Allmiibo_LCD_DE3_84_App657_Pruefpaket.zip) · [Besitzermeldung](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-lcd-test1/DE3_84_OWNER_REPORT.json)

## DE3.81 / App654 und Z21 · reguläre LCD-Firmware und Komplettpaket

DE3.81 / App654 hält die markierte Figur bei einem abgelehnten Wechsel und ermöglicht einen neuen Versuch, wenn AmiiboLink keine Tagdaten erzeugen kann. Z21 zeigt beim Fortsetzen einer DFU-Übertragung wieder den Empfang an. Der Besitzer meldet erfolgreichen Betrieb. Sein [Diagnoseexport](validation/DE3_81_LCD_READBACK.json) belegt die gemeldete App654 mit Z21 und S112 7.3.0. Die Wiederaufnahme nach einem echten Funkabbruch ist offen. [App654](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_654_NUR_APP.zip) · [Android-Kombi mit S112 7.3.0 und Z21](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_S112_7_3_0_Z21_DE3_81_654_KOMPLETT.zip) · [Quellen und Prüfnachweise](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_Z21_Pruefnachweise.zip)

## DE3.81 OLED Test 1 · App-Zähler 81

Die signierte OLED-App für SH1106 (128 × 64) und S112 7.2.0 verwendet vorhandenes SPIFFS oder natives LittleFS. Die DE3.81-Menüs und 55 unterschiedlichen Spielhinweise wurden auf Deutsch und Englisch am Rechner geprüft. Ein Nutzer meldet, dass die Testversion auf einem OLED funktioniert. Angaben zum dort verwendeten Dateisystem und zu einzelnen Funktionen stehen aus. [OLED-App fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de3.81-oled-t1/Allmiibo_OLED_DE3_81_Test1_APP.zip) · [Testanleitung auf Deutsch und Englisch](https://github.com/bluecyber81/pixl.js/releases/download/de3.81-oled-t1/Allmiibo_OLED_Test1_Deutsch_English.txt) · [OLED-Release und Quellstand](https://github.com/bluecyber81/pixl.js/releases/tag/de3.81-oled-t1)

## DE3.80 / App653 und Bootloader Z20 · LCD-Testversion

Die App reduziert beim Einbinden eines großen Figurenspeichers die Zahl der Flash-Lesezugriffe. Mit 952 Modellfiguren wurden 3.257 statt 3.433 Zugriffe gemessen. Z20 speichert nach jeweils 64 KiB bestätigter DFU-Nutzdaten einen Zwischenstand. Beim ersten Update von Z19 empfängt Z19 die Systemphase. Z20 übernimmt die anschließende App-Phase. Die normale Startzeit und ein unterbrochener Bluetooth-Transfer auf dem Gerät stehen als Praxistests aus. [Android-Kombi und App](https://github.com/bluecyber81/pixl.js/releases/tag/de3.80) · [Prüfnachweis](validation/DE3_80.json)

## DE3.75 / App648 · frühere LCD-Freigabe

Auf einem LCD kehrten Datei-Emulator und Amiibo-Datenbank nach „Zurück zur Liste“ zur richtigen Figur zurück. Nach dem Aufwachen war in beiden Apps dieselbe Figur aktiv. Der Gerätebericht mit Dateimanager 3.52.0 erfasst Deutsch und eingeschaltetes „App fortsetzen“. Die Animationseinstellung blieb offen. Separat erkannte die Switch eine bekannte Figur. [App-ZIP fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_LCD_DE3_75_648_NUR_APP.zip) · [Änderungen und Messwerte](RELEASE_DE3_75.md)

## DE3.74 / App647 und Dateimanager 3.50.0

**Finale LCD-Version.** Am 14. November 2026 bestätigte der Besitzer, dass das Displayfoto in der Fernbedienung auf seinem Allmiibo LCD mit DE3.74 und Dateimanager 3.50.0 funktioniert. Der Diagnoseexport weist App647, Bootloader Z19 und SoftDevice S112 7.3.0 aus. [Firmwarefreigabe](https://github.com/bluecyber81/pixl.js/releases/tag/de3.74)

Unter **Fernbedienung → Displaybild aktualisieren** zeigt das Handy das aktuelle Gerätemenü. Du kannst das Bild drehen, als PNG speichern und nach dem nächsten Tastendruck erneut aufnehmen. Aktiviere dazu am wachen LCD-Allmiibo die BLE-Fernbedienung und verbinde **Pixl.Remote**. DE3.74 fügt die Fotoaufnahme hinzu. Auch auf DE3.73 kannst du mit **Verbindung prüfen** die Uhrzeit der letzten angeforderten Geräteantwort sehen. Ein abgebrochener Verbindungsversuch kann eine neu aufgebaute Dateiübertragung nicht mehr versehentlich trennen.

[Signierte Android-DFU-ZIP für LCD mit PFS1, Z19 und S112 7.3.0](https://github.com/bluecyber81/pixl.js/releases/download/de3.74/Allmiibo_LCD_DE3_74_647_NUR_APP.zip) · [Dateimanager 3.50.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.50.0)

## DE3.73 / App646 · LCD-Testversion

Der Slotdialog bestätigt die Slotnummer. Nach einem Wechsel zur nächsten Figur markiert die Liste beim Zurückgehen die zuletzt betrachtete Figur. Die signierten Pakete enthalten dieselbe App646. Bei installiertem Z19 genügt die [Nur-App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.73-test646/Allmiibo_LCD_DE3_73_App646_TEST_DFU.zip). Für kompatible LCD-Geräte mit Bootloaderzähler unter 19 gibt es die [Android-Kombi mit Z19 und S112 7.3.0](https://github.com/bluecyber81/pixl.js/releases/download/de3.73-test646/Allmiibo_LCD_S112_7_3_0_Z19_DE3_73_646_KOMPLETT_TEST.zip). Zur Veröffentlichung von DE3.73 war DE3.65/App637 die stabile Vorauswahl. [Prüfbericht und Quellen](https://github.com/bluecyber81/pixl.js/releases/tag/de3.73-test646)

### Frühere Veröffentlichungen

Der Amiibo-Emulator sortiert die sichtbare Seite im Figurenordner einmal. Unter **Gerät & Diagnose → Alle Diagnosewerte auslesen** zeigt der Dateimanager mit DE3.70 die erkannten Mitteltastenereignisse bis zur ersten Auswahl im Hauptmenü und die Dauer des App-Aufrufs. Die Daten bleiben bis zum Neustart im RAM. [LCD DE3.70 (ZIP)](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_70_642_NUR_APP.zip) · [Web 3.47.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.47.0)


Stand 9. November 2026. Für ein LCD-Allmiibo mit eingerichtetem Packed LittleFS (PFS1) gibt es diese Anwendungsstände:

| Stand | Was du bekommst | Nachweis |
| --- | --- | --- |
| **[DE3.65 / App637](https://github.com/bluecyber81/pixl.js/releases/tag/de3.65) · stabil** | Korrigierter Scrollbalken für Figurennotizen und kompaktere Spielzuordnungen. | Am LCD mit Z19 und S112 7.3.0 ausgelesen. NFC-Erkennung, Scrollbalken und Aufwachen am Gerät bestätigt. [Abschlussbericht](FINAL_DE3_65.md) |
| **[DE3.70 / App642](https://github.com/bluecyber81/pixl.js/releases/tag/de3.70) · Vorabversion** | Weniger Sortierarbeit im Figurenordner, erste Menüauswahl auslesbar. | [Bedienung](RELEASE_DE3_70.md) · [Build](validation/DE3_70.json) |
| **[DE3.69 / App641](https://github.com/bluecyber81/pixl.js/releases/tag/de3.69) · Vorabversion** | Die fünf zuletzt geöffneten Figuren im LCD-Menü aufrufen. | [Bedienung und Gerätestand](RELEASE_DE3_69.md) · [Build](validation/DE3_69.json) |
| **[DE3.68 / App640](https://github.com/bluecyber81/pixl.js/releases/tag/de3.68) · Vorabversion** | Beim Verlassen einer App bleibt ihr Symbol im Hauptmenü ausgewählt. | [Vergleich, Installation und Gerätetest](RELEASE_DE3_68.md) · [Buildnachweise](validation/DE3_68.json) |
| **[DE3.67 / App639](https://github.com/bluecyber81/pixl.js/releases/tag/de3.67) · Vorabversion** | Enthält alle 54 deutschen Spielhinweise und korrigiert das Ende des Scrollbalkens. | Zwei ARM-Bauten mit identischer BIN/HEX, 822 gerenderte LCD-Bilder und 585 QR-Vergleiche. Deutsche Hinweise und QR-Scan am LCD bestätigt. [Praxistest](RELEASE_DE3_67.md). |
| **[DE3.66 / App638](https://github.com/bluecyber81/pixl.js/releases/tag/de3.66) · Vorabversion** | LCD-Bild über den Dateimanager als PNG lesen. Beim Fortsetzen einer Sicherung kann der Browser Dateien auf Laufwerk E bis 572 Byte anhand einer auf dem Gerät berechneten SHA-256 prüfen. | [Bau und Paketprüfung](validation/DE3_66.json) am Rechner. [Displayfoto, Sicherung, Bedienung und NFC am Gerät geprüft](validation/DE3_66_LCD_READBACK.md). [Bedienung](RELEASE_DE3_66.md) |

Die ZIPs enthalten die Anwendung. Der dazugehörige öffentliche [Dateimanager 3.44.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.44.0) läuft im Browser. Für Geräte mit SPIFFS oder einem anderen LittleFS-Layout gilt die [Anleitung zur Speicherumstellung](MIGRATION_PFS1.md).

## Anwendungen bis DE3.64

Die fett verlinkten Versionsnummern führen zu veröffentlichten Firmware-Releases. Die übrigen Zeilen dokumentieren Entwicklungsschritte. Wenn mehrere Änderungen zu einer Version gehören, nennt die Tabelle die für Bedienung oder Datenhaltung wichtigste. Die [Entwicklungsgeschichte](DEVELOPMENT_HISTORY.de.md), der [frühe Änderungsbericht](../CHANGELOG_DE3_SERIES.md) und die [Regressionstests](../fw/tests/de3/) erläutern die einzelnen Fehlerfälle.

| Version | Was sich geändert hat |
| --- | --- |
| DE1, DE2 und DE3 | Deutsche Oberfläche, Katalogsuche und Favoriten. Die frühe Entwicklung der Bluetooth-Übertragung, der Speicherprüfung und der Menüführung ist [nach Themen dokumentiert](../CHANGELOG_DE3_SERIES.md#historical-record-de1de316--historischer-stand-de1de316). |
| DE3.1 | LCD und Flash teilen einen SPI-Bus. Der Treiber schützt die zusammengehörigen Teile eines Transfers, damit kein anderer Gerätezugriff dazwischenkommt. |
| DE3.2 | Begrenzte Ereigniswarteschlange für das Menü, zuverlässigeres Aufräumen beim Appwechsel und direkter Zugriff auf Favoriten hinter Position 100. |
| DE3.3 | Ausstehende NFC-Schreibdaten werden beim Tag- und Appwechsel im Hauptprogramm zugestellt. |
| DE3.4 | AmiiboLink prüft die Länge eingehender Teilstücke und setzt den Transferzustand für die nächste Übertragung zurück. |
| DE3.5 | Vor dem Tiefschlaf wird der Eingang der Mitteltaste samt Pull-up wiederhergestellt, damit der kurze Druck das Gerät wecken kann. |
| DE3.6 | Langsamerer Lauftext auf dem LCD. SPIFFS verwirft ungültige Cacheeinträge nach fehlgeschlagenen Zugriffen. |
| DE3.7 | Verbesserte SPIFFS-Pfadprüfung und gezielte Lesediagnose zur Zuordnung auffälliger Verzeichniseinträge. |
| DE3.8 | Begrenzte Antworten und Aufteilung von Datei- und Verzeichnisdaten bei kleinem Bluetooth-Übertragungsfenster. |
| DE3.9 | Definierter Startzustand des Bluetooth-Bildschirms. Bei Spielen beeinflusst das Loslassen einer Richtungstaste einen gehaltenen Mitteldruck nicht mehr. |
| DE3.10 | Große oder wiederholt geöffnete Menüpfade belegen weniger Verwaltungs-RAM. Bei fehlendem Speicher kann die Mitteltaste das Hauptmenü erneut aufbauen. |
| DE3.11 | SPIFFS meldet Fehler beim Leeren des Schreibcaches. Vor dem Umbenennen eines Ordners werden Zielkollisionen und zu lange Pfade geprüft. |
| DE3.12 | Löschen während eines offenen Dateitransfers wird abgefangen. Korrekturen an Zeichenflächen und abgeschnittenem UTF-8-Text. |
| DE3.13 | Beim Rückweg aus den Einstellungen entfällt die zweite Prüfung eines gerade erfolgreich gespeicherten Zustands. Eine Warteanzeige erscheint vor dem Speichern. |
| DE3.14 | Ein abgewiesener Bluetooth-Lesebefehl kann beim nächsten freien Sendepuffer keine unerwünschten Dateidaten auslösen. |
| DE3.15 | Gezielte Diagnose für wechselnde SPIFFS-Namenseinträge und für Bluetooth-Verbindungen mit kleiner oder großer ATT-MTU. |
| **[DE3.16](https://github.com/bluecyber81/pixl.js/releases/tag/de3.16)** | Fehler beim Lesen belegter SPIFFS-Dateikennungen stoppen die Vergabe einer neuen Kennung. Der Player behandelt Speicher- und Verzeichnisfehler bei der Dateiauswahl. |
| DE3.17 | Die Laufzeitdiagnose liefert Heap-Stichproben, freie Blockgrößen und Fehlerzähler für Bluetooth und Dateisystem. |
| DE3.18 | Beim Wechsel in den DFU-Modus werden die dafür vorgesehenen Registerbits gelöscht und anschließend gesetzt. |
| DE3.19 | Lesediagnose für Bootloader, SoftDevice, Speichergrenzen und den Fingerabdruck der Bootregion. |
| DE3.20 | Der Bluetooth-Bildschirm folgt den tatsächlichen Verbindungs- und Sichtbarkeitsereignissen. |
| DE3.21 | Anwendungsstand zum ersten kombinierten LCD-Prüfpaket mit BL4 und S112 7.3.0. Die separate App akzeptiert auch S112 7.2.0. |
| DE3.22 | NFC-Zeitsteuerung beim Wechsel zwischen Karten- und Amiibo-Emulator. [Regression](../fw/tests/de3/test_nfc_frame_delay_de3_22.py) |
| DE3.23 | Figureninformationen auf dem LCD überarbeitet. [Darstellungstest](../fw/tests/de3/test_amiibo_info_de323.py) |
| DE3.24 | Beim Anlegen mehrerer Tags werden alle geplanten Namen vor dem ersten Schreiben auf Kollision geprüft. |
| DE3.25 | QR-Code bleibt beim Scrollen sichtbar. Langer Text und Scrollbalken bleiben innerhalb ihrer Zeichenfläche. |
| DE3.26 | Bluetooth-Dateisitzung und offene Dateien werden vor einer angeforderten Trennung bereinigt. |
| DE3.27 | Eine Verbindung ohne Anmeldung als Dateimanager wird nach 90 Sekunden freigegeben. |
| DE3.28 | Die Frist für diese erste Anmeldung sinkt auf 30 Sekunden. |
| DE3.29 | Ein Lesefehler liefert keine scheinbar vollständige Ordnerliste. Fehlgeschlagenes Löschen behält die Auswahl bei. |
| DE3.30-PREP / 600 | SPIFFS-Vorbereitung für die gesonderte Migration. Der Assistent kann die Quellsicherung mit den vollständigen 128-Byte-Metadaten prüfen. |
| DE3.31 / 603 | Gepackter PFS1-Zielspeicher auf LittleFS und Wiederherstellung der geprüften Sicherung. [Ablauf](MIGRATION_PFS1.md) |
| DE3.32 | Datenbanknavigation und große Emulatorordner laden die Einträge seitenweise. Das behebt die RAM-Meldung „Speicher voll“ in diesen Ansichten. |
| DE3.33 | Auch Favoriten und Zielordner laden höchstens 24 Einträge pro Seite. Start- und Akkudiagnose kommen hinzu. |
| DE3.34 | Der Speicherstart nutzt den bereits geprüften Index weiter. Ordnerlisten und Einstellungen sparen wiederholte Lesezugriffe. |
| DE3.35 | Ungenutzter Listenspeicher wird freigegeben. UTF-8-Zeichen werden im bestehenden Puffer gelöscht, Katalogbezüge kompakter gespeichert. |
| DE3.36 | Gezielte LittleFS-Korrekturen und Fehlerbehandlung an den Grenzen des Speicherzugriffs. [Regression](../fw/tests/de3/test_lfs_backports.py) |
| **[DE3.37](https://github.com/bluecyber81/pixl.js/releases/tag/de3.37)** | Scheitert die NFC-Speicherung, bleibt die Änderung für die Wiederholung erhalten. |
| DE3.38 | Der Mountvorgang baut den Index während der Inhaltsprüfung auf und spart einen zweiten Durchlauf. |
| DE3.39 | NFC wird beim Verlassen zuverlässig abgeschaltet. [Regression](../fw/tests/de3/test_nfc_nvic_de339.py) |
| DE3.40 | Beim Rückweg aus Einstellungs-Untermenüs bleibt die passende Auswahl im Fokus. |
| DE3.41 | Der PFS1-Start liest Kopf, Namen, Metadaten und Nutzdaten in einem zusammenhängenden Durchlauf. |
| DE3.42 | Korrekturen beim Initialisieren emulierter Karten und bei ungültigen Laufwerksnummern. |
| DE3.43 | Kurzer Mitteldruck, Tastenereignisse bei voller Warteschlange und Hintergrundbeleuchtung bei belegtem Treiber überarbeitet. |
| DE3.44 | AmiiboLink-Speicherung und Namenseditor korrigiert. [Speichertest](../fw/tests/de3/test_amiibolink_commit_de344.py) |
| DE3.45 | Optimierte CRC32-Berechnung beim Lesen von PFS1-Daten. |
| DE3.46 | Weniger wiederholte Bereinigung temporärer Speicherdaten. Zusätzliche Prüfungen für NFC-Rahmen und Fehlerzustände. |
| DE3.47 | Optionale Bluetooth-Fernbedienung für Links, Mitte und Rechts. Freigabe in den Einstellungen bis zum Ausschalten. |
| DE3.48 | Geänderte Datenbank-Slots werden nach NFC-Nutzung gespeichert, ungültige Slot-Einstellungen abgefangen. |
| DE3.49 | Beim Zurücksetzen von Karten werden Speicherfehler angezeigt. Neu initialisierte NTAG-/Ultralight-Karten erhalten konsistente UID-Bytes. |
| DE3.50 | Der Karten-Dateibrowser zeigt bis zu 24 Einträge pro Seite. Bestätigte Flash-Bereitschaft wird für weitere Lesezugriffe wiederverwendet. |
| DE3.51 | Beim vollständigen Raw128-Import werden Datei und Metadaten gemeinsam veröffentlicht. Die Fernbedienung kann direkt in den Dateimodus wechseln. |
| DE3.52 | Ungültige NFC-Sektorauswahl abgefangen. QR-Zuordnungen in der Figurenansicht aktualisiert. |
| DE3.53 | Optionales Disney-Infinity-Profil im Kartenemulator für geeignete eigene 320-Byte-MiFare-Mini-Dateien. |
| DE3.54 | Kartenänderungen bleiben bei fehlgeschlagener Shadow-Speicherung wiederholbar. Ein gleicher CRC16 löst einen Vergleich der gespeicherten Bytes aus. |
| **[DE3.55 / 627](https://github.com/bluecyber81/pixl.js/releases/tag/de3.55)** | PFS1 berechnet zwei CRC32-Zustände gemeinsam. Gezielte LittleFS-Korrektur zur Verschleißverteilung bei Metadaten. |
| **[DE3.56 / 628](https://github.com/bluecyber81/pixl.js/releases/tag/de3.56)** | Besser lesbare Listenmarkierungen. Bildschirmtastatur zeigt bei kurzer Eingabe die passende Groß-/Kleinschreibung. |
| **[DE3.57 / 629](https://github.com/bluecyber81/pixl.js/releases/tag/de3.57)** | [Bluetooth-Zustandssymbol](BLUETOOTH_STATUS_DE3_57.md) neben der Akkuspannung. |
| **[DE3.58 / 630](https://github.com/bluecyber81/pixl.js/releases/tag/de3.58)** | Beim Kartenplatzwechsel bleiben ungesicherte Änderungen für einen neuen Versuch erhalten. Unveränderte Karteninhalte sparen Flashzugriffe. |
| **[DE3.59 / 631](https://github.com/bluecyber81/pixl.js/releases/tag/de3.59)** | Vorhandene Cache-Seiten werden beim Mount nach letzter Nutzung wiederverwendet. Stackreserve messbar, Speicherfehler bei Änderung der Slotanzahl sichtbar. |
| **[DE3.60 / 632](https://github.com/bluecyber81/pixl.js/releases/tag/de3.60)** | QR-Seite im Bluetooth-Menü, Tastatur-Langdruck, lesbare Einstellungswerte und Abbruch beim Erstellen mehrerer Tags. |
| **[DE3.61 / 633](https://github.com/bluecyber81/pixl.js/releases/tag/de3.61)** | Weniger Mount-Lesezugriffe im Modell. Getrennte Zeitmessung für Einbinden, Journalprüfung und restlichen Speicherstart. |
| **[DE3.62 / 634](https://github.com/bluecyber81/pixl.js/releases/tag/de3.62)** | Typ- und Kartenpufferprüfung sowie detaillierte Cache- und Lesezähler beim Einbinden. [Rechnerprüfungen](RELEASE_DE3_62.md) |
| **[DE3.63 / 635](https://github.com/bluecyber81/pixl.js/releases/tag/de3.63)** | Persönliche Notiz und Spielhinweis bekommen getrennte Seiten. Die Geräteschrift zeigt auch Ä, Ö und Ü. [Bedienung](RELEASE_DE3_63.md) |
| **DE3.64 / 636 · lokaler Zwischenstand** | Figurenansichten brechen nach der verfügbaren Breite um, bevorzugt an Wortgrenzen und Bindestrichen. Am Gerät mit Z19 und S112 7.3.0 ausgelesen. Für diesen Stand gibt es keinen eigenen öffentlichen Firmware-Release. [Gerätebeleg](validation/Z19_APP636_BASELINE.json) |

## Bootloader und Nordic-Funksoftware

Die Bezeichnung **BL** beschreibt bei den frühen Fassungen den Programmstand. **Z** bezeichnet den Zähler, den der Bootloader beim Installieren eines Systempakets prüft. So kann dieselbe Bootloader-Software unter mehreren Zählern vorkommen. Ein Update der Anwendung hat einen eigenen Zähler.

| Stand | Änderung oder Zweck |
| --- | --- |
| Frühe Stände 1/2, BL4 und BL5 | Begrenztes Zeichnen auf dem Display, robustere SPI- und DMA-Fehlerbehandlung, geprüfte Updategrößen und sitzungsgebundene Bluetooth-Antworten. [Änderungen mit Quellverweisen](BOOTLOADER_SOFTDEVICE_CHANGES.md) |
| BL6 und BL7 | Abschlusserfolg erst nach bestätigtem Flashzugriff sowie geprüften Settings und deren Sicherung. BL7 gibt Puffer für abgewiesene Aufträge frei. |
| BL8, unter anderem Z9 und Z11 | Scheitert das erneute Einreihen eines angenommenen Abschlussbefehls, erhält dessen Sitzung eine Fehlerantwort. Die eigenständige Z9-Datei und der kombinierte Z11-Pfad enthalten denselben BL8-Code. Z12 war ein Rückkehrpaket mit BL7-Code. [Historischer Komponentenrelease](https://github.com/bluecyber81/pixl.js/releases/tag/bl8-s112-7.3.0) |
| Z13 und Z14 | Z13 ordnet wartende DFU-Aufträge ihrer Sitzung zu, berücksichtigt laufende Schreibvorgänge beim Neustart und unterscheidet Warten, Verbunden, Empfang und Fehler auf dem Display. Z14 war ein Rückkehrpaket mit dem früheren BL8-Code. [Komponenteneinordnung](COMPONENTS.md) |
| Z15 und Z16 | Z15 holt eine bei voller Ereigniswarteschlange versäumte Displayaktualisierung im Hauptprogramm nach. Der kompaktere Build schafft Platz in der Bootregion. Z16 enthält den Z13-Code als Rückkehrpaket. [Z15-Laborpakete und Angaben zu Z16](https://github.com/bluecyber81/pixl.js/releases/tag/bl-z15-lcd-labor) |
| Z17 und Z18 | Z17 zeigt Prüfen und Speichern während der tatsächlichen DFU-Abschlussphasen. Z18 enthält den früheren Z15-Code mit höherem Zähler für den Rückweg. [Quellen und Prüfungen](../bootloader-z17/README.md) |
| **Z19** | Der Abschluss eines Datenobjekts verlangt einen gültigen Updateauftrag und eine positive Bildgröße. Ein konkurrierender Befehl kann den wartenden Abschluss nicht ersetzen. Nach erneuter Verbindung kann der Client den gespeicherten Stand und seine CRC abfragen. Je nach letztem gesicherten Stand werden Daten erneut übertragen. [Quellen](../bootloader-z19/README.md) · [Test der Wiederaufnahme](validation/DE3_65_Z19_FINAL.json) |

Die historischen LCD-Testpakete enthielten BL4 mit Z4, BL5 mit Z6, BL6 mit Z7, BL7 mit Z8 und BL8 mit Z9 bzw. Z11. Daneben gab es Rückkehrpakete mit älterem Code unter höherem Zähler: BL2 mit Z5, BL4 mit Z7, BL5 mit Z8, BL6 mit Z9 sowie BL7 mit Z10 oder Z12. Beispielsweise kann Z9 auf zwei verschiedene Bootloader-Codebilder verweisen. Die Bootdiagnose liefert zusätzlich den SHA-256-Fingerabdruck der gesamten Bootregion. [Komponenten und Identifikation](COMPONENTS.md)

**Nordic S112.** Die frühere Reihe nutzte S112 7.2.0 (FWID `0x0103`). Auf dem qualifizierten LCD ist S112 7.3.0 (FWID `0x0126`) mit Z19, App637 und später [App638](validation/DE3_66_LCD_READBACK.md) ausgelesen worden. Nordic liefert die Funksoftware. Das Projekt hat sie integriert, die reservierten Interrupts im SDK-Header korrigiert und die verwendeten Herstellerbytes verglichen. [Herkunft und Lizenz](../softdevice-s112/README.md) · [Binärprüfung](validation/DE3_65_EINGANG_UND_S112.json)
