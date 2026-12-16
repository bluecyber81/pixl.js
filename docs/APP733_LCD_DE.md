# App733 und App732 auf demselben Allmiibo LCD

[English](APP733_LCD_EN.md) · [App733 Final](../README.de.md) · [Anleitung](https://bluecyber81.github.io/pixl.js/guide/index.html#app733)

**16. Dezember 2026** · Mit App733 dauerte der Upload von 1.081 Dateien **5 min 59,291 s**. Gegenüber App732 waren das 17,303 s weniger. Nach dem Neustart stimmten bei allen 1.081 Dateien Pfad, Größe, SHA-256 und die 128 Rohmetadatenbytes je Datei.

## Was verglichen wurde

| Bedingung | App732 | App733 |
| --- | --- | --- |
| Testdatum | 14. Dezember 2026 | 16. Dezember 2026 |
| Dateimanager | 3.70.2-beta.1 | [3.70.3-beta.1](https://github.com/bluecyber81/pixl.js/releases/tag/web3.70.3-beta.1) |
| Aktives Laden gemeldet | Ja | Nein |

Pro Version gab es einen Lauf auf demselben ST7567-LCD mit Z21 und S112 7.3.0. Beide Läufe begannen mit 1.114.112 freien Byte. Der Plan enthielt dieselben 1.081 Dateien mit 658.806 Byte und 54 Verzeichnissen in derselben Reihenfolge. Beide Male war die automatische Gruppenauswahl aktiv. Die Bluetooth-Verbindung meldete 15 ms Intervall und 2M in beide Richtungen.

Die Werte gelten für diese beiden Läufe. Der Anteil der Firmware allein lässt sich daraus nicht bestimmen. App733 Final verwendet die unveränderte signierte Anwendung des Tests. Die Messung fand vor der Freigabe von Color Studio 3.70.3 Final statt.

## Zeiten

| Messung | App732 | App733 | Differenz | Relativ |
| --- | ---: | ---: | ---: | ---: |
| Gesamtupload | 376,594 s | 359,291 s | −17,303 s | −4,59 % |
| Im Zwischenordner speichern | 266,445 s | 243,455 s | −22,990 s | −8,63 % |
| Start mit Testbestand | 3,847 s | 3,772 s | −0,075 s | −1,95 % |
| Speicherprüfung beim Start mit Testbestand | 3,641 s | 3,567 s | −0,074 s | −2,03 % |
| Start vor dem Upload | 2,008 s | 1,976 s | −0,032 s | −1,59 % |
| Vorprüfung beim Upload | 34,476 s | 35,699 s | +1,223 s | +3,55 % |
| Direkt ins Ziel schreiben | 8,278 s | 7,708 s | −0,570 s | −6,88 % |
| Ordner ins Ziel übernehmen | 51,527 s | 54,657 s | +3,130 s | +6,08 % |
| Inhalte und Metadaten zurücklesen | 227,667 s | 211,109 s | −16,558 s | −7,27 % |

Negative Differenzen bedeuten kürzere Zeiten bei App733. Der Upload beginnt mit dem Bestätigungsklick und endet mit der Abschlussmeldung im Dateimanager. Die Startzeit reicht vom Beginn der Speicherinitialisierung bis zum ersten Aufruf der Anwendungsschleife. Bootloader und frühe Initialisierung sind ausgenommen. Die Speicherprüfung ist Teil der Startzeit. Das Rücklesen erfolgte separat. Die Phasen lassen sich nicht zur Gesamtzeit addieren.

## Wo sich die Zeiten änderten

App733 übertrug 27 weitere Dateien in Gruppen. Nur eine Datei mit 40.976 Byte blieb für eine Einzelübertragung übrig. Im Zwischenordner sparte der Lauf 22,990 s. Die Vorprüfung dauerte dagegen 1,223 s länger und die Übernahme der Ordner ins Ziel 3,130 s länger.

| Zähler | App732 | App733 |
| --- | ---: | ---: |
| Abgeschlossene Browserbefehle | 964 | 662 |
| Dateien im Zwischenordner | 1.076 | 1.076 |
| Dateien in Gruppen | 1.053 | 1.080 |
| Einzeln übertragene Dateien | 28 | 1 |
| Einzeln gemessene Dateiabschlüsse | 28 | 1 |
| Logisch mitkopierte Nutzbytes in bestätigten Gruppen | 1.781.332 | 1.954.080 |
| Freie Byte beim Start mit Testbestand | 200.704 | 200.704 |

Die Kopierzähler erfassen logische Nutzdaten bestätigter Gruppen. Sie erlauben keine Aussage zum physischen Flash-Verschleiß. Beide Detailprotokolle erreichten ihre Grenze von 4.096 Einträgen. Die getrennten Summenzähler erfassten alle 46 Abschnitte im Zwischenordner und lieferten die Zeiten für diesen Vergleich.

Von den 75 ms Unterschied beim Start mit Testbestand entfielen 74 ms auf die Speicherprüfung. Beide Versionen lasen dabei in 7.362 Zugriffen 1.884.672 Byte. Nach dem bestätigten Neustart meldeten zwei getrennte Verbindungen dieselbe Startzeit für App733. Beide Messwerte gehören zu diesem einen Start.

## Kontrolle nach dem Neustart

Die Startkennung hatte gewechselt. Während der Prüfung blieb die Speicherrevision unverändert. Alle Pfade, Dateigrößen und SHA-256-Prüfsummen stimmten mit dem lokalen Testsatz überein. Alle **138.368 Byte Rohmetadaten** stimmten mit der Rücklesung von App732 überein. Beim Upload und Rücklesen gab es keine neuen Zeitüberschreitungen, Verbindungsabbrüche, Warteschlangenüberläufe, Speicherzuteilungs- oder Dateisystemfehler.

Erst nach dieser Prüfung wurde ausschließlich der neue Testordner entfernt. Die Kontrolle des ursprünglichen Laufwerks ergab 1.089 Dateien und 56 Ordner. Alle Dateiinhalte und Rohmetadaten entsprachen der Sicherung. Einstellungen und Akkukalibrierung blieben unverändert. Danach waren wieder 1.114.112 Byte frei.

## Prüfsummen des Vergleichs

- Dateibaum · `6863edae47a40880bc839f005fe13a69bed6aded12c936c449333adfd8242267`
- Geplante Reihenfolge · `96f01b5e194192be9d1e69bdd12c13b09c8b18a224fe172090cc701be63e0182`
- Quell-ID der App733-Firmware · `6631c58729ce152c8d0482d37c6b74b0f10433224f5192754464adeec040c25e`

Die Quell-ID bezeichnet die Bauquellen. Die SHA-256-Prüfsummen der [Downloadpakete](https://bluecyber81.github.io/pixl.js/downloads/web3.70.3/SHA256SUMS.txt) beziehen sich jeweils auf die angebotenen Dateien. Eine Prüfsumme der installierten Anwendung wurde im Vergleich nicht erhoben.
