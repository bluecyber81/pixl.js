# Versionsverlauf des Allmiibo-Dateimanagers

## Color Studio 3.70.3-beta.1 · Öffentliche Beta für App732 und App733

Der [Online-Dateimanager](https://bluecyber81.github.io/pixl.js/) unterstützt weiterhin App732 Final. Für die neuen Diagnosefunktionen und die größeren Gruppen beim Upload brauchst du die Testversion App733. Beide Handypakete enthalten die ZIPs für App732 und App733.

Die Diagnose bietet 14 Prüfungen für App733. Vergleiche die Startkennungen vor und nach einem Neustart. Zwei Aufnahmen mit derselben Kennung beschreiben denselben Start. Die optionale Akkureferenz dient zum lokalen Vergleich und ändert die Kalibrierung nicht.

App733 optimiert die Speicherprüfung beim Start. Beim Hochladen in neue Ordner können App733 und der neue Dateimanager bis zu acht Dateien bündeln. Jede Datei darf höchstens 2.048 Byte groß sein. Für den gesamten Datenblock gilt ein Limit von 5.073 Byte. Der Dateimanager fragt die Unterstützung vorab ab und behält für ältere Geräte das bisherige Verfahren bei.

Ein Besitzer hat die Installation und die Funktion auf seinem LCD bestätigt. Für App733 stehen der Upload mit 1.081 Dateien, die Startzeit mit diesem Bestand und das vollständige Rücklesen noch aus.

**App732 bleibt die stabile LCD-Version.** App733 (`2.22.0-DE4.6-t16`, Zähler 733) ist ein freiwilliger Test für das ST7567-LCD mit nRF52832, Z21, S112 7.3.0 und bereits eingerichtetem Packed LittleFS (PFS1). **Z21 sperrt nach dem Wechsel die Rückkehr auf App732.**

Sichere Laufwerk E einschließlich der Metadaten und prüfe die Sicherung. Verbinde das LCD in der Dateiübertragung. Wähle im Dateimanager „Gerät aktualisieren → LCD für App733 prüfen“. Halte bei einer Warnung an.

[Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#app733) · [Handy-Starter](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/mobile/index.html) · [Windows, Handy und Quellcode](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/) · [Prüfsummen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3-beta.1/SHA256SUMS.txt)

## LCD App732 Final · Color Studio 3.70.2

**App730 lässt sich direkt auf App732 aktualisieren. Überspringe App731.** Wer bereits `2.22.0-DE4.6-t15` mit Zähler 732 hat, kann die installierte Anwendung behalten. Trenne die Verbindung und lade den Dateimanager neu.

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [App732 fürs Handy](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_App732_NUR_APP.zip) · [Anleitung für Update und DFU](https://bluecyber81.github.io/pixl.js/guide/index.html#app732) · [Windows, Handy-Starter und Quellen](https://bluecyber81.github.io/pixl.js/downloads/web3.70.2/) · [Web 3.70.2 auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.2) · [Firmware App732 auf GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app732)

**Color Studio 3.70.2** erkennt App731 und App732. Die Diagnose prüft Version, Zähler, LCD-Kennung, Quell-ID, Z21, S112 und Speicherprofil. Sie warnt bei App731 vor dem Speichern über AmiiboLink und bietet für App732 acht freiwillige Prüfungen an. Der Vergleich der gemeldeten Kennungen ersetzt keine Prüfsumme der installierten Anwendung.

Die acht Prüfungen helfen beim Vergleich mit dem LCD. In den Berichten bleiben eigene Beobachtungen, importierte Ergebnisse, Softwaretests und ausgelesene Werte unterscheidbar. Aktualisiere die Diagnose nach dem Verbinden. Bei unbekannten oder widersprüchlichen Kennungen die Installation anhalten.

**AmiiboLink und AmiLoop** verwerfen eine laufende Übertragung, sobald ein Datenblock abgewiesen wird. So bleibt die gespeicherte Figur bei diesem Fehler erhalten. AmiLoop prüft auch die Reihenfolge der Fragmente. Beginne nach einem Abbruch die Übertragung von vorn.

**Einstellungen → Gerätetest** zeigt auf Seite 4 den freien Arbeitsspeicher, auf Seite 5 den letzten erfassten Fehler und auf Seite 6 die Flash-Kennung, Chiptemperatur und die tatsächlich gesendete LCD-Kontraststufe. Drücke die Mitte kurz zum Weiterblättern. Drücke auf Seite 6 rechts, um den Temperaturausgleich bis zum Neustart einzuschalten. Links schaltest du ihn wieder aus. Der gespeicherte Kontrast bleibt erhalten.

### Welches Paket passt?

- **ST7567-LCD mit PFS1, Z21 und S112 7.3.0** — Verbinde das LCD über „BLE Dateitransfer“ (ältere Versionen „Bluetooth-Dateiübertragung“). Sichere Laufwerk E einschließlich der Metadaten. Unter „Gerät aktualisieren“ wähle „Bootloader und Funksoftware prüfen“, dann „Gerät prüfen und App732 im Web-Updater öffnen“. Lade und prüfe das Paket. Alternativ kannst du die signierte Nur-App-ZIP unverändert in nRF Device Firmware Update auf Android wählen. Trenne die Dateiverbindung. Öffne am LCD „Einstellungen → Firmware-Update“ und wähle „pixl dfu“ auf dem Handy oder Rechner. Öffne nach dem Neustart wieder die Dateiübertragung und prüfe in der Diagnose Version und Zähler.
- **Älterer Bootloader auf PFS1** — Das [zweistufige Android-Komplettpaket](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_732_KOMPLETT.zip) ist ausschließlich für nachweislich passende Geräte vor Z21 mit Projektschlüssel und kompatiblem Speicherlayout vorgesehen. [Voraussetzungen und beide Schritte](https://bluecyber81.github.io/pixl.js/guide/index.html#android-app732). Die Archiv- und Signaturprüfung erfolgte per Software. Ein entsprechendes Altgerät stand für den Flash-Test nicht zur Verfügung.
- **SPIFFS** — Das [App719-Migrationsset](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) entpacken und die [Erstumstellung mit PREP600 und App719](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs) inklusive Raw128-Vergleich, Wiederherstellung und Prüfung abschließen. Erst dann App732 als Nur-App installieren. Die DFU-ZIPs selbst bleiben gepackt. Bei unbekanntem Speicher oder unvollständiger Wiederherstellung anhalten. Kein erneutes Formatieren eines eingerichteten PFS1.
- **Figurenkatalog** — Sichere eine vorhandene Datei vor dem Ersetzen. Lege die [optionale Katalogdatei](https://bluecyber81.github.io/pixl.js/downloads/lcd-app722/amiidb.pxc) direkt als `E:/amiidb.pxc` ab. Eine bereits vorhandene identische Katalogdatei kann bleiben. Die Schrift ist integriert. `E:/battery.cal` gehört zum jeweils kalibrierten LCD.
- **OLED** — Für ein dreitastiges SH1106-OLED mit S112 7.2.0 gilt weiter die [separate App88-Anleitung](https://bluecyber81.github.io/pixl.js/guide/ANLEITUNG_Allmiibo_OLED_App88_Test8_DE.txt). Keine LCD-ZIP verwenden.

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

## Archiv · Color Studio 3.70.0

[Downloads von 3.70.0](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0/) · [Gemeinsame Veröffentlichung mit App730](https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-app730)

## Archiv · App719

Das Migrationsziel App719 meldet `2.22.0-DE4.6-t2` mit Zähler 719. Erst die Wiederherstellung und den vollständigen Raw128-Vergleich abschließen, dann App732 als Nur-App installieren. Wer PFS1 bereits vollständig eingerichtet hat, überspringt die Migration. [Anleitung zur Paketwahl und Umstellung](https://bluecyber81.github.io/pixl.js/guide/index.html#littlefs)

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [App719 fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip) · [App719-Komplett-DFU für Android](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip) · [App719-Migrationsset mit Anleitung](https://github.com/bluecyber81/pixl.js/releases/download/de4.6/Allmiibo_LCD_DE4_6_App719_Migrationspaket.zip) · [Windows-Portable](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/Allmiibo_Dateimanager_3_70_0-beta_5_Public_Portable.zip) · [Handy-Starter und weitere Downloads](https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.5/)

## Dateimanager 3.69.0 · 2. Dezember 2026

Die öffentliche Ausgabe basiert auf beta.21 und erkennt die signierte LCD-App707. Die Diagnose unterscheidet im Normalbetrieb die Akkuspannung und im Recovery die Versorgungsspannung VDD. Beim ursprünglichen Abbruchtest mit 13 Dateien kann die Diagnose den festen Testordner lesen und Inhalte sowie Raw128-Metadaten mit dem Originalmanifest abgleichen. [Web-App](https://bluecyber81.github.io/pixl.js/) · [Windows-Portable](https://github.com/bluecyber81/pixl.js/releases/download/web3.69.0/Allmiibo_Dateimanager_3_69_0_Portable.zip) · [Web-Release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.69.0).

## 3.68.0-beta.6 · 28. November 2026

Der Dateimanager erkennt die signierte LCD-Testfirmware App688 anhand ihrer Firmware- und Speicherkennung. Beim Ordnerupload überträgt er bis zu vier geeignete kleine neue Dateien gemeinsam. Die Updateansicht enthält die App-ZIP und Web-DFU. Der Kapazitätstest verwendet das zugehörige Speichermodell. [Windows-Portable](https://github.com/bluecyber81/pixl.js/releases/download/web3.68.0-beta.6/Allmiibo_Dateimanager_3_68_0-beta_6_Portable.zip) · [Webquellen](https://github.com/bluecyber81/pixl.js/archive/refs/tags/web3.68.0-beta.6.zip).

## 3.68.0-beta.5 · 28.11.2026

Die portable Testversion unterstützt LCD DE4.3-b4 / App685. Diagnose, Vierergruppen, Speicherprüfung und Web-DFU verwenden das zum signierten Paket gehörende Profil. Die finale LCD-Auswahl ist weiterhin App680. [Download](https://github.com/bluecyber81/pixl.js/releases/tag/de4.3-b4-lcd-test1)

## 3.68.0-beta.4 · 28.11.2026

Der Dateimanager unterstützt die LCD-Testfirmware DE4.3-b3 / App684 mit ihrem eigenen Speicherprofil. Für die schnelle Abschlussprüfung nutzt er weiterhin die veröffentlichten Vierergruppen. Die Laufzeit für 1.081 Dateien mit App684 ist offen. [Webrelease](https://github.com/bluecyber81/pixl.js/releases/tag/web3.68.0-beta.4)

## 3.68.0-beta.3 · 28.11.2026

Beim Fortsetzen eines Ordneruploads prüft der Dateimanager, ob sich der Gerätespeicher seit dem Vergleich geändert hat. Bei durchgehend bestätigten Schreibgruppen genügt am Ende eine einzige Abfrage der Speicherrevision. Erkennt der Dateimanager eine zwischenzeitliche Änderung, fordert er einen neuen Vergleich an. Die Firmwareauswahl bietet App680 als stabile LCD-Version und App683 als Testversion an. [GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.68.0-beta.3)

## 3.68.0-beta.2 · 28.11.2026

Der Dateimanager prüft die Speicherrevision jetzt auch beim Vergleich einer einzelnen Datei. Bei LCD DE4.3-b2 / App683 lassen sich neue kleine Dateien direkt in vorhandenen Ordnern gemeinsam anlegen. Für bis zu vier Dateien prüft die Firmware Namen und Schreibrechte direkt auf dem Gerät. Nach einer unklaren Bestätigung vergleicht der Browser alle Dateien und Metadaten erneut. App680 bleibt die finale LCD-Firmware.

[App683 fürs Handy (ZIP)](https://github.com/bluecyber81/pixl.js/releases/download/de4.3-b2-lcd-test1/Allmiibo_LCD_DE4_3_b2_App683_NUR_APP_TEST.zip)

## Dateimanager 3.67.1 · 26. November 2026

Bei Noah und Mio nennt der Figurenkatalog jetzt die deutschen Spielnamen der Kostüme und die Varianten ohne Jacke. Für Xenoblade Chronicles 3 – Nintendo Switch 2 Edition führt er Nintendos Termin am 3. Dezember 2026 und die bestätigte amiibo-Unterstützung auf. [GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.67.1)

## Dateimanager 3.67.0 · 26. November 2026

Der Dateimanager bündelt beim Ordnervergleich die Prüfsummen kleiner Dateien auf unterstützten LCDs. Der Figurenkatalog lädt bei Bedarf und ergänzt acht deutsch-englische Spielhinweise. Für lange Dateinamen gibt es Kurzvorschläge. Der Umstiegsassistent kann den Platzbedarf direkt für App680 prüfen. [GitHub](https://github.com/bluecyber81/pixl.js/releases/tag/web3.67.0)

## Dateimanager 3.66.3 · 25. November 2026

Die normale Homepage und die Windows-Ausgabe bieten DE4.2 / App680 als reguläres LCD-Update an. Die getrennte OLED-Auswahl führt zu DE3.87 Test 6 / App86. Auf unterstützten LCDs liest der Dateimanager kleine Dateien gruppenweise. Die Auswahl **Schnellübersicht** im Figurenkatalog liest nur die Verzeichnisse, **Dateiinhalte prüfen** liest die passenden BIN-Dateien. [Dateimanager](https://bluecyber81.github.io/pixl.js/) · [Windows-Portable](https://github.com/bluecyber81/pixl.js/releases/download/web3.66.3/Allmiibo_Dateimanager_3_66_3_Portable.zip) · [Web-Release](https://github.com/bluecyber81/pixl.js/releases/tag/web3.66.3)

## Dateimanager 3.66.2 · 25. November 2026

Die normalen Datei- und Ordnerübertragungen, Sicherungen und die Inhaltsprüfung im Figurenkatalog verwenden die schnellen Wege auf unterstützten LCDs. Das LCD-Web-DFU verwendet nach der Gerätebestätigung größere Schreibfenster. DE4.1/App678 bleibt die stabile Vorauswahl. App680 und App679 stehen im LCD-Updater als Vorabversionen zur Auswahl. [Änderungen und Bedienung](../web/LIESMICH_3_66_2.txt)

## Dateimanager 3.66.1 · 25. November 2026

Die Versionsprüfung erkennt DE4.1/App678 und frühere Firmwarestände. Die Standardauswahl lädt die signierte Finalversion für LCD. OLED und ältere Downloads bleiben separat erreichbar. [Dateimanager](https://bluecyber81.github.io/pixl.js/) · [Windows-Portable](https://bluecyber81.github.io/pixl.js/downloads/web3.66.1/Allmiibo_Dateimanager_3_66_1_Portable.zip)

## Dateimanager 3.66.0 · Lauftext und Minerus Konstrukt

Im Bereich Bild & Video lässt sich ein eigener Lauftext am Handy eingeben, abspielen, auf ein kompatibles LCD senden oder als PIXV-Datei exportieren. Der zweisprachige Figurenkatalog ergänzt die von Nintendo beschriebenen Spielwirkungen von Minerus Konstrukt. Der OLED-Teststatus beschreibt die bestätigte Fernverbindung und das abgerufene Displayfoto.

## Dateimanager 3.65.1 · Ordnerupload und Wiederaufnahme

Nach einem Verbindungsabbruch kann derselbe Ordner erneut ausgewählt werden. Bereits bestätigte Dateien werden geprüft, der angefangene Schreibvorgang wird bereinigt. Bei wenig freiem Platz lässt sich der neue Ordner dateiweise füllen. Das Arbeitsverzeichnis für das abschließende Umbenennen des ganzen Baums entfällt bei dieser Auswahl.

[Webquellen zum Tag 3.65.1](https://github.com/bluecyber81/pixl.js/archive/refs/tags/web3.65.1.zip) · [Ordnerupload-Prüfung](validation/WEB3_65_1_UPLOAD.json) · [Bedienhinweise](../web/LIESMICH_3_65_1.txt)

## Dateimanager 3.65.0 · Bildoptionen und lokaler Playerexport

**Bild & Video** merkt die Einstellungen und behält eine ausgewählte Datei bis 128 MiB höchstens 30 Minuten in der geöffneten Seite. Rotation um 90°, 180° oder 270°, ein optionales Punktraster für Fotos und Drag & Drop ergänzen die 128 × 64-Vorschau. Zurücksetzen lädt die Ausgangswerte und die Demo. Auswahl und Senden bleiben getrennt; Bereichwechsel oder Ausblenden starten keine Übertragung neu.

Der neue lokale Export erzeugt eine Player-BIN aus Bild, Demo oder Videoausschnitt. Anfang/Ende, Bildrate und Dateigröße sind vor dem Start sichtbar; Fortschritt und Abbruch sind vorhanden. Die fertige Datei bis 1 MiB wird heruntergeladen und anschließend ausdrücklich nach E:/player/ übertragen. App675 ergänzt die Player-Optionen Endlosschleife und Bildzähler sowie sparsamere Neuzeichnungen im Empfänger; der Bildsender funktioniert weiterhin mit App673+.

Erneute Auswahl nach Ladefehler, Dateierkennung bei generischem Binärtyp und Wiederherstellung bei schnellen Bereichwechseln sind korrigiert. Ocarina-/Fatal-Fury-Hinweise werden zwischen Spielfilter, Spielübersicht und Figurendetails vereinheitlicht; 15 weitere Nintendo-belegte Kirby-Spielzuordnungen kommen hinzu. Die Katalogergänzungen sind Webdaten. App675 hat eigene Paket-, Diagnose- und Kapazitätsbindungen; frühere LCD- und OLED-Pakete bleiben erhalten.

[Bild & Video öffnen](https://bluecyber81.github.io/pixl.js/?workspace=stream) · [Windows-Portable (ZIP)](https://bluecyber81.github.io/pixl.js/downloads/web3.65.0/Allmiibo_Dateimanager_3_65_0_Portable.zip) · [Webquellen (ZIP)](https://github.com/bluecyber81/pixl.js/archive/refs/heads/web-app675.zip) · [Softwarequalifikation](validation/WEB3_65_0.json) · [Bedienung](../web/LIESMICH_3_65_0.txt). Reale Video-Codecs, Bildwirkung, Bluetooth und der LCD-Player werden am Gerät gesondert abgenommen.

## Dateimanager 3.64.0 · Bild & Video auf dem LCD

Der neue Bereich **Bild & Video** rechnet lokale Bilder und Videos in eine 128×64-Schwarz-Weiß-Vorschau um. Einpassen, Ausschnitt, Strecken, Hell-Dunkel-Grenze und Invertierung sind einstellbar; eine bewegte Demo ist enthalten. Verbinden und Senden sind getrennte Aktionen. Die Datei wird lokal verarbeitet. Der Sender benötigt den BLE-Bildempfang der LCD-Firmware ab DE3.100/App673; App674 ergänzt passende 32×32-Menüsymbole für Bildempfang und Switch-2-Wecken.

Der Browser wartet zuerst auf die Empfängerbestätigung und anschließend auf die Bestätigung jedes Datenstücks. Stoppen, Bereichswechsel, verborgene Seite und Verbindungsfehler beenden die Übertragung ohne automatische Wiederholung. Die LCD-Vorschau verwendet die tatsächliche ST7567-Pixelpolarität. Die eingestellte Bildrate ist ein Zielwert; die erreichte Rate hängt von Bildinhalt und Verbindung ab.

App674 erhält eine eigene Paket-, Diagnose- und PFS-Profilbindung. App673 sowie frühere LCD- und OLED-Ausgaben bleiben getrennt erhalten. Der direkte App674-Download verwendet den geprüften, commitfesten GitHub-ZIP-Link für den Handy-Öffnenweg. Die Geräteabnahme des Websenders und der neuen Symbole steht aus.

[Bild & Video öffnen](https://bluecyber81.github.io/pixl.js/?workspace=stream) · [Windows-Portable (ZIP)](https://bluecyber81.github.io/pixl.js/downloads/web3.64.0/Allmiibo_Dateimanager_3_64_0_Portable.zip) · [Webquellen (ZIP)](https://github.com/bluecyber81/pixl.js/archive/refs/heads/web-app674.zip) · [Softwarequalifikation](validation/WEB3_64_0.json) · [Bedienung](../web/LIESMICH_3_64_0.txt)

## Dateimanager 3.63.0 · normale LCD-Ausgabe DE3.100 / App673

PC-Dateien, Ordner oder Sicherungs-ZIP und die geprüfte Gerätesammlung erscheinen in einer gemeinsamen Bestandsansicht. Vollständigkeit und Aktualität entscheiden, ob fehlende Figuren behauptet werden dürfen. Gewählte lokale Dateien lassen sich an die bestehende sichere Synchronisation übergeben. Die Spielhinweise ergänzen Link’s Awakening und Yoshi and the Mysterious Book anhand offizieller Nintendo-Quellen; bisherige Übersetzungen bleiben erhalten. Die zusätzlichen Yoshi-Zuordnungen sind Webdaten ohne neue Firmwaregruppen-ID.

App673 erhält eine eigene genaue Firmware-/Paketbindung und verwendet den unveränderten App672-PFS-Simulator. Der gemeinsame Versionsursprung für Web, Python, PowerShell und HTTP-Health bleibt `web/package.json`.

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/?v=3.63.0) · [Windows-Portable (ZIP)](https://bluecyber81.github.io/pixl.js/downloads/web3.63.0/Allmiibo_Dateimanager_3_63_0_Portable.zip) · [Webquellen (ZIP)](https://github.com/bluecyber81/pixl.js/archive/refs/heads/web-app673.zip) · [Softwarequalifikation](validation/WEB3_63_0.json) · [Bedienung](../web/LIESMICH_3_63_0.txt)

## Dateimanager 3.62.0 · normale LCD-Ausgabe DE3.99 / App672

Der lokale Python-/CMD-Starter verwendet dieselbe Versionsquelle wie Weboberfläche und HTTP-Health. Der Akkuverlauf trennt Messwertspanne, sichtbare Protokollzeit, aktive Loggerzeit und Pausen. Die normale LCD-Auswahl ist exakt an App672 und dessen PFS-Simulator gebunden; frühere private Testprofile und OLED bleiben getrennt erhalten.

[Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/?v=3.62.0) · [Windows-Portable (ZIP)](https://bluecyber81.github.io/pixl.js/downloads/web3.62.0/Allmiibo_Dateimanager_3_62_0_Portable.zip) · [Webquellen (ZIP)](https://github.com/bluecyber81/pixl.js/archive/refs/heads/web-app672.zip) · [Softwarequalifikation](validation/WEB3_62_0.json) · [Lieferkorrektur](validation/WEB3_62_0_DOWNLOAD_DELIVERY.json)

Die Web3.62.0-Downloads verwenden GitHub Pages für das Portable und das Quellarchiv des gepflegten GitHub-Zweigs. Ein GitHub-Release-Asset ist dafür nicht erforderlich. Die folgenden Einträge behalten ihre damaligen Links.

## Dateimanager 3.58.2 · Ordnerübertragung mit DE3.89

Die Firmware puffert den Inhalt jeder neuen kleinen Datei bis 572 Byte im RAM und prüft ihn nach dem Schreiben im Flash. Der Dateimanager kann einen unterbrochenen Ordnerauftrag auf demselben Gerät im offenen Browser-Tab fortsetzen. [LCD-Geräteprüfung](validation/DE3_89_LCD_READBACK.json) · [Firmware DE3.89](https://github.com/bluecyber81/pixl.js/releases/tag/de3.89) · [Dateimanager 3.58.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.58.2)

## Dateimanager 3.58.1 · OLED Test 6

Unter **Update → OLED** findest du App86 für das Handy und für die Übertragung mit Chrome oder Edge am Computer. Öffne am dreitastigen OLED für die Fernbedienung **Einstellungen → Fernsteuern → bis Aus**, lass es wach und wähle im Browser **Pixl.Remote**. Dateitransfer und AmiiboLink vorher verlassen. [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [OLED-Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#oled) · [Web-Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.58.1)

## Dateimanager 3.58.0 · kompakte Fernbedienung und Spielordner

Unter **Fernbedienung → Allmiibo DE** zeigt die Kompaktansicht am Handy Displayfoto und Tasten gemeinsam. Im Spielkatalog lassen sich alle Suchtreffer gemeinsam markieren. Vor dem Schreiben zeigt die Vorschau neue, vorhandene und konfliktbehaftete Figuren. DE3.87 / App660 ist die LCD-Vorabversion für ST7567, PFS1, Z21 und S112 7.3.0. Die Geräteabnahme steht aus. [Dateimanager und Web-Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.58.0) · [LCD-Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.87-lcd-test1/Allmiibo_LCD_DE3_87_App660_Pruefpaket.zip)

## Dateimanager 3.56.0 · Displayfoto nach bestätigten Tasten

Unter **Fernbedienung → Allmiibo DE** ist **Displayfoto nach Tastendruck automatisch aktualisieren** optional und anfangs ausgeschaltet. Nach bestätigtem Links/Mitte/Rechts/Zurück wird ein Bild gelesen; schnelle Folgen werden zusammengefasst. Es gibt keine Dauerabfrage oder Wiederholung von Tasten. Trennen, Dateiübergabe und Blockierung verwerfen wartende Aufnahmen. Alte Firmware ohne Foto-Funktion wird nicht abgefragt; manuelle Fotos bleiben möglich.

Die neue **LCD-Testversion DE3.85 / App658** ist für ST7567, PFS1, Z21 und S112 7.3.0 vorgesehen. Sie erweitert den Gerätetest um Fernbedienungsstatus und einen 5-/100-PWM-Lichttest mit Wiederherstellung. Wegen der eigenen Remote-Adresse **Pixl.Remote** frisch auswählen. Bootloader und SoftDevice bleiben installiert. Ein frischer Gerätetest steht aus; frühere Bestätigungen zu App657 gelten nicht automatisch für App658. [Handy-App](https://github.com/bluecyber81/pixl.js/releases/download/de3.85-lcd-test1/Allmiibo_LCD_DE3_85_658_NUR_APP.zip) · [Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.85-lcd-test1/Allmiibo_LCD_DE3_85_App658_Pruefpaket.zip) · [Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#lcd-de385). **DE3.81 / App654 bleibt die reguläre LCD-Firmware.**

English: File manager 3.56.0 offers opt-in screenshots after acknowledged navigation keys, with coalescing and cancellation. LCD DE3.85 / App658 adds remote diagnostics and a reversible backlight PWM test; new hardware acceptance is pending. [English instructions](https://bluecyber81.github.io/pixl.js/guide/en.html#lcd-de385).

## Dateimanager 3.55.7 · OLED DE3.84 / App84

App84 meldet über die Diagnose ihre OLED-Buildkennung und eine gegebenenfalls erhaltene Fehlernotiz. Displayfoto, Flashkennung und Startwerte erkennen den neuen Teststand. Die Geräteauswahl führt zum passenden [OLED-Download](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-oled-t4/Allmiibo_OLED_DE3_84_Test4_APP.zip) und zur [Handy-Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#oled).

## Dateimanager 3.55.6 · Diagnose für LCD DE3.84 / App657

Unter **Gerät & Diagnose** meldet App657 ihre vollständige SourceID, das kompilierte Boardprofil und eine gegebenenfalls erhaltene Fehlernotiz vom vorigen Start. Der Startbericht zeigt die tatsächlich belegten Cache-Seiten beim letzten Einbinden des Dateisystems. Die Paketreferenz und der SHA-256-Wert der ausgelieferten App werden separat angezeigt. Der Prüfassistent enthält zusätzliche Fälle für Spiele, Drehung, Tasten, Dimmen und DFU. [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Windows-Version und Webquellen](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.6)

Das LCD-Testupdate setzt Z21, S112 7.3.0 und PFS1 voraus. Erfolgreicher Betrieb wurde auf einem LCD mit Z21 gemeldet. [DE3.84 nur App](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-lcd-test1/Allmiibo_LCD_DE3_84_657_NUR_APP.zip) · [Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.84-lcd-test1/Allmiibo_LCD_DE3_84_App657_Pruefpaket.zip) · [Reguläres Android-Komplettpaket DE3.81](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_S112_7_3_0_Z21_DE3_81_654_KOMPLETT.zip)

## Archiv · Dateimanager 3.55.5 und LCD-Firmware DE3.81

DE3.81 / App654 ist die reguläre LCD-Firmware. Mit eingerichtetem Packed LittleFS (PFS1), S112 7.3.0 und Z19, Z20 oder Z21 genügt die [App-ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_DE3_81_654_NUR_APP.zip). Für ein kompatibles LCD mit älterem Bootloader enthält das [Android-Komplettpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.81/Allmiibo_LCD_S112_7_3_0_Z21_DE3_81_654_KOMPLETT.zip) S112 7.3.0, Z21 und App654. [Installationsanleitung für LCD](https://bluecyber81.github.io/pixl.js/guide/index.html#flash) · [Separate OLED-Testversion](https://bluecyber81.github.io/pixl.js/guide/index.html#oled)

## Archiv · Dateimanager 3.55.4

Die Firmware-Auswahl und die Anleitung führen zum passenden Paket für das eigene Gerät. Bei Veröffentlichung von 3.55.4 standen DE3.75 Final und die Vorschau DE3.81 zur Wahl. Das OLED-Testpaket DE3.81 für S112 7.2.0 wird am Handy als App-Update installiert. [LCD-Freigabe](https://github.com/bluecyber81/pixl.js/releases/tag/de3.75) · [OLED-Testversion und Anleitung](https://github.com/bluecyber81/pixl.js/releases/tag/de3.81-oled-t1) · [Dateimanager 3.55.4](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.4)

## Dateimanager 3.55.3

Im Akkuverlauf unter **Gerät & Diagnose** siehst du Messdauer, Spannweite und Unterbrechungen. Der erste neue Messwert nach einer Pause markiert die Fortsetzung. Der CSV-Export enthält den Pausengrund in der fünften Spalte `pause_reason`. [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Windows-Paket und Quellcode](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.3)

## Dateimanager 3.55.2

Beim Vergleich zweier Startberichte kommen die Scanzeit, die Lesezugriffe und die gelesenen Bytes hinzu. Startberichte behalten gültige PREP- und Testversionsbezeichnungen. Das Hardwareprofil behält die gemeldete Laufwerksgröße bei Einzelabfragen in derselben Verbindung. Beim Versionsvergleich wird DE3.80 als bekannte Vorschau eingeordnet. Für App653 dokumentiert die Paketreferenz die auf einem LCD bestätigten Versions- und Bootdaten. [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [3.55.2 für Windows und als Quellcode](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.2)

## Dateimanager 3.55.1

Der Firmwarekatalog enthält die App DE3.80. Die Diagnose erkennt die Z20-Bootregion an Zähler und Prüfsumme. Der Hardwarebericht erklärt, ob der Flash-Treiber den gelesenen Kapazitätscode kennt. [Android ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.80/Allmiibo_LCD_S112_7_3_0_Z20_DE3_80_653_KOMPLETT.zip) · [App ZIP](https://github.com/bluecyber81/pixl.js/releases/download/de3.80/Allmiibo_LCD_DE3_80_653_NUR_APP.zip) · [Web 3.55.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.1)

## Hardwarediagnose und Akkuverlauf · Dateimanager 3.55.0

Unter **Gerät & Diagnose** kannst du den Akkuverlauf starten. Der Browser liest alle zehn Sekunden die zuletzt gemeldete Spannung und die Ladeanzeige aus. Die letzten 120 Einträge gelten für die aktuelle Verbindung. Während einer Dateiübertragung oder bei verborgenem Tab pausiert die Aufzeichnung. Steht „551520 · 180 mAh · 3,8 V · 0,684 Wh“ auf deinem Akku, kannst du das unter **Hardwareprofil → Akkuetikett diesem Gerät zuordnen** bestätigen. Der Diagnoseexport kennzeichnet diese Angabe als Akkuaufdruck.

Am LCD zeigt der Kontrastregler den wirksamen Bereich von 60 bis 100 %. Bei langen Listen verarbeitet die Zeichnung nur die sichtbaren Zeilen einschließlich der angeschnittenen Ränder. Im Dateimanager kannst du das Displayfoto in Originalgröße, 2× oder 3× ansehen und als PNG mit 128 × 64 Pixeln speichern.

Die LCD-Testfirmware **DE3.79 / App652** meldet die drei Kennbytes des externen Flashs. Der Dateimanager zeigt damit Herstellerkennung, Speichertyp und Kapazitätscode. Die Abfrage nutzt die beim Einrichten des Speichers gelesenen Bytes. Geräte mit älterer Firmware können die übrige Diagnose weiterhin nutzen. [App-ZIP fürs LCD mit PFS1, Z19 und S112 7.3.0](https://github.com/bluecyber81/pixl.js/releases/download/de3.79/Allmiibo_LCD_DE3_79_652_NUR_APP.zip) · [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Windows-Paket und Quellcode](https://github.com/bluecyber81/pixl.js/releases/tag/web3.55.0)

## Akkuanzeige · LCD-Firmware DE3.77 und Dateimanager 3.54.1

Auf dem LCD erscheinen Spannung und achtstufiges Akkusymbol größer. Ein Blitz zeigt den Ladevorgang an. Bei niedrigem Stand erscheint „Niedrig“, bei fehlendem Messwert ein Strich. Der Dateimanager zeigt die Spannung in beiden Diagnoseansichten einheitlich in Volt, auf Deutsch zum Beispiel **3,870 V**.

Die signierte App650 ist eine Testversion für das Allmiibo LCD mit PFS1, Z19 und S112 7.3.0. [App-ZIP fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de3.77/Allmiibo_LCD_DE3_77_650_NUR_APP.zip) · [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Stabile Firmware DE3.75](https://github.com/bluecyber81/pixl.js/releases/tag/de3.75)

## Junger Link und Junge Zelda · Dateimanager 3.54.0

Im Figurenkatalog findest du beide für 2027 angekündigten Figuren über ihren deutschen oder englischen Namen und über das Switch-2-Spiel *The Legend of Zelda: Ocarina of Time*. Jede Figur hat ein eigenes Bild und einen deutschen Spielhinweis. Nintendo nennt besondere Masken, die Link tragen kann. [Spielinformationen bei Nintendo](https://www.nintendo.com/de-de/Spiele/Nintendo-Switch-2-Spiele/The-Legend-of-Zelda-Ocarina-of-Time-3115664.html)

Auch alle sieben Figuren aus *Kirby Air Riders* haben jetzt auf dem LCD ein eigenes Bild und deutsche Spielhinweise, darunter Kirby mit Schwert & Dragoon und Dedede Noir & Hydra. [Versionshinweise zu Kirby Air Riders](https://www.nintendo.com/de-de/Support/Kaufe-und-Mitgliedschaften/Spiele/Das-Aktualisieren-von-Kirby-Air-Riders--2967700.html)

Für die eingebaute Datenbank auf dem **Allmiibo LCD** gibt es die signierte **DE3.76 / App649** als Testversion für PFS1 mit Z19 und S112 7.3.0. Im Dateimanager findest du die ZIP unter **Update**. [App-ZIP fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de3.76/Allmiibo_LCD_DE3_76_649_NUR_APP.zip) · [Stabile Firmware DE3.75](https://github.com/bluecyber81/pixl.js/releases/tag/de3.75)

## Web 3.53.0 · 15.11.2026

Ordnersicherungen lassen sich mit einer früheren ZIP beschleunigen. Der Dateimanager vergleicht kleine Dateien mit der aktuellen Prüfsumme vom Gerät. Du kannst die ZIP komprimieren, die Dauer je Sicherungsphase sehen und einen gesicherten Figurenordner offline prüfen. Beim Umbenennen und vor dem ZIP-Import wird die verbleibende Pfadlänge angezeigt. Unter Gerät & Diagnose lassen sich MIFARE-Mini-Slots lesend prüfen.

## Dateimanager 3.52.1

**DE3.75 / App648 war die damalige stabile LCD-Firmware** für Geräte mit PFS1, Z19 und S112 7.3.0. Auf einem LCD gelangen die Rückkehr zur gewählten Figur und das Aufwachen in beiden Apps. Die Switch erkannte außerdem eine bekannte Figur. Wer die signierte App648 bereits geflasht hat, kann sie weiterverwenden. [App-ZIP fürs Handy](https://github.com/bluecyber81/pixl.js/releases/download/de3.75/Allmiibo_LCD_DE3_75_648_NUR_APP.zip) · [Änderungen und Gerätetests](RELEASE_DE3_75.md)

Unter **Gerät & Diagnose** kannst du mehrere gespeicherte Geräteprüfungen vergleichen und das Ergebnis als JSON speichern. Bei gleichzeitiger Bearbeitung in zwei Tabs kannst du beide Entwürfe wieder öffnen. Der Prüftext passt auch bei großer Schrift auf ein schmales Display. Die Figuren-ID lässt sich direkt kopieren. [Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.52.1)

## Dateimanager 3.52.0

Unter **Gerät & Diagnose** dokumentierst du die Rückkehr zur letzten Figur und das Aufwachen. Die Figurenauswahl bleibt nach einer Onlineprüfung alphabetisch. Der Dateimanager lädt die Werkzeuge für Sicherung, Update und Fernbedienung beim ersten Öffnen. [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.52.0)

Nach einem Verbindungsabbruch beim Umbenennen prüft der Dateimanager beim Wiederverbinden mit demselben Gerät den Ordnerinhalt. Alte und neue Namen werden dabei exakt verglichen. Die Kapazitätsprüfung umfasst auch die LCD-Testversion DE3.75/App648.

## Dateimanager 3.51.1 · Figurenbild beim Scrollen

Wähle unter **Dateien** eine Figur aus. Am Laptop bleibt die **Auswahl** mit Bild und Figurendaten rechts sichtbar, während du durch einen langen Ordner scrollst. Klickst du eine andere Figur an, erscheint dort ihre Vorschau. [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Windows und Quellcode](https://github.com/bluecyber81/pixl.js/releases/tag/web3.51.1)

## Dateimanager 3.51.0 · Dateien und Ordnerupload

Ordner stehen oben. Tippe eine Figurendatei an, um ihr Bild und ihre Informationen zu öffnen. Am Handy stehen Dateityp und Größe unter dem Namen, die Aktionen findest du rechts. Ist ein lokaler Name für das Allmiibo ungeeignet, kannst du den Zielnamen vor dem Hochladen korrigieren oder den Eintrag überspringen. [Dateimanager öffnen](https://bluecyber81.github.io/pixl.js/) · [Downloads für Windows und Quellcode](https://github.com/bluecyber81/pixl.js/releases/tag/web3.51.0)

## DE3.74 / App647 und Dateimanager 3.50.0

**Finale LCD-Version.** Am 14. November 2026 bestätigte der Besitzer, dass das Displayfoto in der Fernbedienung auf seinem Allmiibo LCD mit DE3.74 und Dateimanager 3.50.0 funktioniert. Der Diagnoseexport weist App647, Bootloader Z19 und SoftDevice S112 7.3.0 aus. [Firmwarefreigabe](https://github.com/bluecyber81/pixl.js/releases/tag/de3.74)

Unter **Fernbedienung → Displaybild aktualisieren** zeigt das Handy das aktuelle Gerätemenü. Du kannst das Bild drehen, als PNG speichern und nach dem nächsten Tastendruck erneut aufnehmen. Aktiviere dazu am wachen LCD-Allmiibo die BLE-Fernbedienung und verbinde **Pixl.Remote**. DE3.74 fügt die Fotoaufnahme hinzu. Auch auf DE3.73 kannst du mit **Verbindung prüfen** die Uhrzeit der letzten angeforderten Geräteantwort sehen. Ein abgebrochener Verbindungsversuch kann eine neu aufgebaute Dateiübertragung nicht mehr versehentlich trennen.

[Signierte Android-DFU-ZIP für LCD mit PFS1, Z19 und S112 7.3.0](https://github.com/bluecyber81/pixl.js/releases/download/de3.74/Allmiibo_LCD_DE3_74_647_NUR_APP.zip) · [Dateimanager 3.50.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.50.0)

## Dateimanager 3.49.0

Auf dem iPhone erklärt der Dateimanager die Möglichkeiten für Katalog und Bluetooth. Beim erneuten Ordnerabgleich lassen sich Änderungen auf beiden Seiten erkennen. Für Geräte mit cylin577s Firmware gibt es einen eigenen PixLink-Zugang. [Veröffentlichung und Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.49.0)

## Dateimanager 3.48.4

Bei der Online-Katalogprüfung zeigt der Dateimanager an, wenn Spielhinweise oder Schreibangaben in der Quelle fehlen. Die geprüften Spielhinweise bleiben verfügbar. Die Fernbedienung unterstützt die Tastatur und zeigt an, welchen Befehl das Gerät bestätigt hat. Für Dragoon und Hydra nennt die Dateiprüfung beide möglichen Maschinen, weil sie den gleichen Platinencode verwenden. [Veröffentlichung und Downloads](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.4)

## Dateimanager 3.48.3

Der Offline-Katalog umfasst 954 Figuren. Unter **Figurenkatalog → Spiel → Kirby Air Riders** findest du sieben Fahrer, darunter Kirby mit Schwert & Dragoon sowie Dedede Noir & Hydra. Beide lassen sich auch unter ihrem deutschen Namen finden. Der Firmware-Namensfilter umfasst die 952 IDs der veröffentlichten App646. [Windows und Quellcode](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.3)

## Dateimanager 3.48.2

Die lokale Platzprüfung unterstützt App646. Beim Ändern des Schreibschutzes bleiben die vorhandenen Metadaten erhalten. Reservierte Namen im Stammordner werden bereits vor dem Schreiben erkannt. Die Sicherungsansicht erklärt, wann die ZIP im Browser gespeichert ist und wann sie heruntergeladen wurde. [Dateimanager und Quellcode](https://github.com/bluecyber81/pixl.js/releases/tag/web3.48.2) · [ChatGPT-Prüfpaket](https://github.com/bluecyber81/pixl.js/releases/download/de3.73-test646/Allmiibo_DE3_73_App646_Z19_Web3_48_2_ChatGPT_Pruefpaket.zip)

### Frühere Veröffentlichungen

Der Amiibo-Emulator sortiert die sichtbare Seite im Figurenordner einmal. Unter **Gerät & Diagnose → Alle Diagnosewerte auslesen** zeigt der Dateimanager mit DE3.70 die erkannten Mitteltastenereignisse bis zur ersten Auswahl im Hauptmenü und die Dauer des App-Aufrufs. Die Daten bleiben bis zum Neustart im RAM. [LCD DE3.70 (ZIP)](https://bluecyber81.github.io/pixl.js/firmware/Allmiibo_LCD_DE3_70_642_NUR_APP.zip) · [Web 3.47.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.47.0)


**Stand am 9. November 2026.** Damals war 3.47.0 veröffentlicht. Der Updater bot für LCD mit bestehendem PFS1 und S112 7.3.0 die stabile App DE3.65/637 und die neue Testversion DE3.70/642. [Online-Dateimanager](https://bluecyber81.github.io/pixl.js/) · [Bedienung](DATEIMANAGER_WEB.md) · [Prüfprotokoll](validation/WEB3_47_0.json)

## Veröffentlichungen auf GitHub

Jede verlinkte Version führt zu ihren damaligen Hinweisen und Downloads. 3.34.0 ist im Release DE3.56 enthalten. Die Versionsnummer des Dateimanagers steht für die Software im Browser. Funktionen mit einer angegebenen DE-Version erfordern zusätzlich die entsprechende Unterstützung am Gerät.

| Dateimanager | Änderung gegenüber dem vorherigen Stand |
| --- | --- |
| [3.47.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.47.0) | Hauptmenü und Einstellungen mit eigener Tastendiagnose. |
| [3.46.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.46.0) | Zwei Sicherungen offline vergleichen und veröffentlichte LCD-Pakete direkt in der Android-DFU-App öffnen. |
| [3.45.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.45.0) | Figuren nach Spiel, vollständiger Ordnervergleich in beide Richtungen und eigener Anzeigename pro verbundenem Gerät. |
| [3.44.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.44.0) | Beim Öffnen wählt der Dateimanager die erste unterstützte Sprache aus der Sprachliste des Browsers. Im Sprachmenü kannst du eine feste Sprache wählen oder wieder zur automatischen Auswahl wechseln. [Anleitung](DATEIMANAGER_WEB.md#dateimanager-3440) |
| [3.43.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.43.1) | Die lokale LittleFS-Platzprüfung zeigt DE3.67 mit App-Zähler 639 als neueste geprüfte Firmware. Das Speicherprofil gilt für DE3.55 bis DE3.67. [Anleitung](DATEIMANAGER_WEB.md#dateimanager-3431) |
| [3.43.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.43.0) | Ordnersicherungen nach Browserneustart fortsetzen, Webfavoriten und Filter speichern, Linklisten austauschen und LCD-PNG drehen. [Anleitung](DATEIMANAGER_WEB.md#dateimanager-3430) |
| [3.42.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.42.2) | Kompaktere Schnelleinstiege zu Figurenimport und Firmwareupdate. Die [Handy-Downloads](DATEIMANAGER_WEB.md#dateimanager-3422) bieten Quellcode und ChatGPT-Prüfpaket für 3.42.2 und 3.42.1 getrennt an. |
| [3.42.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.42.1) | Sechs farblich gekennzeichnete Arbeitsbereiche und eine Gerätekarte mit breitem Speicherbalken. Der mobile Figurenimport öffnet sich auch bei langsamem Laden mit dem ersten Klick. Die Anleitung ergänzt Bluetooth-DFU am PC mit passender Nordic-Hardware. |
| [3.42.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.42.0) | Zwei bebilderte Schnelleinstiege, lokaler BIN-Vergleich nach externem Download, Download aus Suchtreffern, Sammlungs-CSV und eine [Anleitung für Firmware und Speicher](https://bluecyber81.github.io/pixl.js/guide/index.html). |
| [3.41.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.41.0) | Direkten HTTPS-Link bei einer Figuren-ID speichern. Ein Klick auf ihren Namen lädt die geprüfte BIN-Datei herunter. |
| [3.40.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.40.1) | Die Paketkarte übernimmt die Auswahl in den DFU-Updater. Auch Serien mit ausschließlich angekündigten Figuren sind filterbar. Nach einer Sicherung zeigt der Dateimanager, wie viele Dateien frisch gelesen oder nach Prüfung wiederverwendet wurden. |
| [3.40.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.40.0) | Neun Nintendo-Ankündigungen getrennt von 952 bestätigten Katalog-IDs. Gerätesuche mit Bild, Restzeit beim Web-DFU und Inhaltsvergleich beim Fortsetzen einer Sicherung. Mit DE3.66 zusätzlich LCD-Displayfoto und Geräteprüfsumme für kleine Dateien bis 572 Byte auf E:. |
| [3.39.5](https://github.com/bluecyber81/pixl.js/releases/tag/web3.39.5) | DE3.65/637 als mitgelieferte LCD-App. Die Synchronisation erklärt Änderungen seit dem Vergleich. Sicherungshinweise, Textkontrast und Fehlerbehandlung im Windows-Starter verbessert. |
| [3.39.4](https://github.com/bluecyber81/pixl.js/releases/tag/web3.39.4) | Verständliche Pfadhinweise beim Dateiabgleich, deutsche Texte für alle 54 unterschiedlichen englischen Spielhinweise und Wachhaltefunktion auf der DFU-Seite. Zuordnung von Z19 und den Apps DE3.64/65 in der Diagnose. |
| [3.39.3](https://github.com/bluecyber81/pixl.js/releases/tag/web3.39.3) | DFU kennzeichnet eine vom Browser angeforderte Trennung nach bestätigtem Abschluss. Bei zu langen Namen und Pfaden zeigt der Dateimanager die betroffene Stelle und ihr UTF-8-Bytebudget. Beide Korrekturen wurden zuvor als `3.39.3-local.1` erprobt. |
| [3.39.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.39.2) | Der Figurenkatalog zeigt den tatsächlich eingebauten Datenstand. DE3.63/635 in Paketauswahl und PFS1-Platzprüfung aufgenommen. |
| [3.39.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.39.1) | Der sichtbare Browser-Tab kann bei langen Sicherungen, Übertragungen und Abfragen den Bildschirm wach halten. Status, Ausschalten und erneuter Versuch sind sichtbar. |
| [3.39.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.39.0) | Sammlungsprüfung unterscheidet gleiche Figuren-ID und bytegleichen Inhalt. Kataloghinweise, lokale Prüfung bestimmter Karten-Slots und Regeln für interne Journaldateien beim ZIP-Import. |
| [3.38.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.38.1) | Bei fehlgeschlagenem Öffnen eines Sicherungslaufwerks bleibt die Fehlermeldung auch nach erfolgreichem Neuladen der Laufwerksliste sichtbar. |
| [3.38.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.38.0) | Zeigt das Speicherstartprofil von DE3.62 sowie die Aussagekraft weniger RAM-Stichproben. Präzisere Laufwerksmeldungen und Unterscheidung der Bootloaderprofile Z17/Z18. |
| [3.37.5](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.5) | **Sicherung → Laufwerk E: öffnen** führt direkt zur Sicherung des gesamten Laufwerks. Bei fehlenden Laufwerksdaten lässt sich die Liste neu einlesen. |
| [3.37.4](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.4) | Getrennte Zeiten für Dateisystem, Journal und restlichen Speicherstart mit DE3.61. Diagnose unterscheidet ATT-MTU, GATT-Kapazität und Nutzdaten sowie Z15/Z16. |
| [3.37.3](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.3) | Web-DFU macht Übertragung, Prüfung, Abschlussbestätigung und Wiederverbinden sichtbar. Mitgeliefertes App-Paket DE3.60. |
| [3.37.2](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.2) | Nach Bluetooth-Abbruch beim Hochladen einer Figur bleiben Zielpfad und ursprüngliche Sitzung für die Wiederaufnahme im geöffneten Tab sichtbar. |
| [3.37.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.1) | Restzeitschätzung beim Prüfen der Sammlung und beim Sichern von Ordnern. Orange markierte Figuren erhalten einen konkreten Prüfhinweis. |
| [3.37.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.37.0) | Stackreserve von DE3.59 und Vergleich mehrerer Kaltstartberichte mit Median und Spannweite. |
| [3.36.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.36.0) | Vergleicht zwei Startberichte in Millisekunden. Zeigt Paketgröße, SHA-256, Anwendungszähler, Hardwarefeld und SoftDevice-IDs bei der DFU-Paketprüfung. |
| [3.35.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.35.1) | Eingebundene App und Paketvergleich auf DE3.57/629 aktualisiert. |
| [3.35.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.35.0) | **Gerät & Diagnose → Alle Diagnosewerte auslesen** sammelt die verfügbaren Start-, RAM-, Speicher-, Funk- und Tastenwerte. Jede Teilabfrage erhält ihren eigenen Status und Zeitstempel. |
| [3.34.0](https://github.com/bluecyber81/pixl.js/releases/tag/de3.56) | Galerie und Filter für den geprüften Figurenbestand. Gerätesuche, Vorschau, Eigenschaften und lokale Dateiprüfung verwenden denselben aktualisierten Katalog. |
| [3.33.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.33.1) | Deutlich sichtbare Rahmen an den Figurenkarten. Rot setzt eine vollständige Inhaltsprüfung des ganzen Laufwerks voraus. Nach dem Trennen bleibt der datierte letzte Prüfstand sichtbar. |
| [3.33.0](https://github.com/bluecyber81/pixl.js/releases/tag/web3.33.0) | Öffentliche Katalogaktualisierungen, Sammlungsabgleich und Übernahme eigener Figurendateien mit Prüfung der ID. |
| [3.32.5](https://github.com/bluecyber81/pixl.js/releases/tag/web3.32.5) | Erste Ausgabe für GitHub Pages. Die Online-Seite und das portable Paket haben passende Pfade für Flasher, Downloads und die sieben Speicherprüfprofile. |

## Frühere Browserstände

Vor GitHub Pages wurde der Dateimanager als Browserpaket für den lokalen Betrieb bereitgestellt. Die Tabelle nennt die in den Projektquellen und archivierten Paketanleitungen belegten Stände. Wo ein passender historischer GitHub-Download vorliegt, ist er verlinkt. Zusätzliche technische Einzelheiten stehen im [kumulativen Änderungsbericht](../CHANGELOG_DE3_SERIES.md) und in der [Entwicklungsgeschichte](DEVELOPMENT_HISTORY.de.md).

| Dateimanager | Änderung oder dokumentierter Paketstand |
| --- | --- |
| 3.32.4 | Eigenes Platzprüfprofil für den PFS1-Kern von DE3.55. |
| 3.32.3 | Aktualisierte Patchversionen der Web-Bauwerkzeuge und korrigierte Zuordnung einer Abhängigkeit in der Paketliste. |
| 3.32.2 | Optionale begrenzte Inhaltssuche für Figuren ohne gespeicherte ID. |
| 3.32.1 | Verwirft überholte Vorschauaktionen nach Ordnerwechsel oder Löschen. |
| 3.32.0 | Suche über Geräteordner, direkte Figurenvorschau und ein gemeinsamer Einstieg für Datei-, Ordner- und ZIP-Uploads. |
| 3.31.1 | Korrigierte Figurenlinks und Browser-QR-Codes für Mario (Melody Car) und Toad aus My Mario. Aktualisierte Übersetzungsbibliothek. |
| 3.31.0 | Mit DE3.51 direkter Wechsel von der Fernbedienung zur Dateiübertragung. Die gebundene Raw128-Wiederherstellung schreibt Inhalt und Metadaten gemeinsam. |
| 3.30.3 | Notizlänge wird in UTF-8-Bytes angezeigt. Ungültige oder zu lange Eingaben werden vor dem Speichern erklärt. |
| 3.30.2 | Fortschritt und Fehler bei der Laufzeitdiagnose bleiben sichtbar. Verspätete Antworten einer alten Verbindung beeinflussen die neue Sitzung nicht mehr. |
| 3.30.1 | Bessere Behandlung verspäteter Fernbedienungsantworten und bereits vorhandener Startpakete bei der Wiederaufnahme eines DFU-Updates. |
| 3.30.0 | Optionale Bluetooth-Fernbedienung für unterstützte Firmware, im Gerätemenü aktivierbar. |
| 3.29.5 | Eigenes Platzprüfprofil für DE3.46. Ein längeres früheres DFU-Startpaket kann beim erneuten Versuch innerhalb der erlaubten Größe ersetzt werden. |
| 3.29.4 | Platzprüfprofil und Komponentenvergleich für DE3.45/617. |
| 3.29.3 | Der Ordner wird nach der Übertragung aus dem Dateiabgleich auch bei Teilfehlern oder Abbruch aktualisiert. |
| 3.29.2 | Vergleichsangaben auf DE3.43/615 und BL8 mit Bootloaderzähler 11 abgestimmt. |
| 3.29.1 | Platzprüfung erkennt die gemeinsame Speicherimplementierung von DE3.42/614 und DE3.43/615. |
| 3.29.0 | Ordnerwechsel setzt alte Filter zurück, Fehler beim Ordnerlesen sind sichtbar, Startdiagnose zeigt den längsten Abschnitt. |
| 3.28.0 | Direkte Navigation im Ordnerpfad, wählbare Seitengröße und gezieltes Auslesen der Startmarken mit JSON-Export. |
| [3.27.0](https://github.com/bluecyber81/pixl.js/releases/tag/de3.37) | Prüft Ordnerattribute vor Abschluss des ZIP-Imports erneut, damit zwischenzeitliche Änderungen erhalten bleiben. |
| 3.26.1 | Diagnoseexport mit JSON-Vorschau, Speicherdialog und Kopiermöglichkeit bei blockiertem Download. |
| 3.26.0 | Eigene Arbeitsbereiche für Dateien, Sicherung, Update und Diagnose. Der Migrationsassistent führt zum vollständigen Abschlussvergleich. |
| 3.25.6 | ZIP-Import und direkter Upload beachten den Schreibschutz im Zielordner und seinen übergeordneten Ordnern. |
| 3.25.5 | Der Ordnerabgleich prüft geschützte und ungültige Ordnerattribute auch vor dem Schreiben. |
| 3.25.4 | Prüfberichte bleiben beim Statuslesen und Neustart erhalten. Der bestätigte Importabschluss erhält einen exportierbaren Beleg. |
| 3.25.3 | Weniger wiederholte Ordnerabfragen im bereits gebundenen PFS1-Import. Der vollständige Vergleich erfolgt am Ende. |
| 3.25.2 | Kapazitätssimulation als eigenständig gebauter Hintergrundprozess. Der Produktionstest führt den ausgelieferten Worker mit dem echten Speichersimulator aus. |
| 3.25.1 | An den PFS1-Kern gebundenes Platzprüfprofil und Wiederaufnahme eines bereits an die Sicherung gebundenen Imports. Die zweite Paketfassung derselben Version richtet Gerätevergleich und Migrationsprofil auf DE3.31/603 aus. |
| 3.25.0 | Ablauf für die PFS1-Umstellung mit Quellvergleich, Platzsimulation, bestätigter Ersteinrichtung und Abschlussprüfung. |
| 3.24.0 | Vollständige Raw128-Quellsicherung für die SPIFFS-Vorbereitungsfirmware. Bei diesem Stand war die Wiederherstellung noch gesperrt. |
| 3.23.0 | Schutz vor kollidierenden Dateinamen, Fortschritt innerhalb der Übertragungsdialoge und Auswahl nur neuer Dateien. |
| 3.22.2 | Geordneter Abbau der Bluetooth-Dateisitzung beim Trennen. |
| 3.22.1 | Vergleichsziel für DE3.25 und BL6 korrigiert. |
| 3.22.0 | Import von Sicherungs-ZIPs mit Originalnamen und Zusatzdaten sowie fortsetzbare Ordnersicherung. |
| 3.21.0 | Kompakte Figurendetails mit ausklappbaren Angaben, Bild und lokal erzeugtem QR-Code. |
| 3.20.0 | Figurendetails aus dem Katalog und gezieltes Lesen der ID aus einer unterstützten Datei. |
| 3.19.0 | Zeitgrenzen und Abbruch für hängende Bluetooth-Verbindungen sowie präzisere Meldungen bei Gerätefehlern. |
| 3.18.0 | Der Web-Flasher wartet beim Senden auf die vom Bootloader bestätigte Byteposition und prüft vor dem Abschluss die CRC. |
| 3.17.0 | Manuell abrufbare Bootloader- und SoftDevice-Diagnose mit JSON-Export. |
| 3.16.0 | Integrierte DFU-Seite mit lokaler Paketprüfung vor der Geräteauswahl. |
| 3.15.0 | Sicherer Upload mit temporärer Kopie, Rücklesen der Prüfsumme und Erhalt vorhandener Metadaten. |
| 3.14.0 | Geräte- und Speicherübersicht, Restzeitschätzung für Übertragungen und Diagnoseexport. |
| 3.13.0 | Ordnersicherung als ZIP mit Metadaten und Prüfsummen, Schutz vor unbeabsichtigtem Überschreiben und Vorschau ohne Gerät. |
| [3.12.0](https://github.com/bluecyber81/pixl.js/releases/tag/de3.16) | Beachtet die UTF-8-Grenzen von Pfaden und Dateinamen und weist ungültige Zeichenfolgen beim Ordnerlesen zurück. Als Begleitsoftware von DE3.16 veröffentlicht. |
| 3.10.0 | Teilt lange Bluetooth-Anfragen für kleine Paketgrößen auf. Dieser Browserstand wurde auch mit der Gerätesoftware DE3.11 geführt. |
| 3.9.0 | Lokaler Dateimanager mit Vue 3, Vite und Windows-Starter. |
