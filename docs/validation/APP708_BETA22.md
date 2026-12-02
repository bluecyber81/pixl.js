# LCD App708 · Gerätetest / hardware check

Am 2. Dezember 2026 wurde ein ST7567-LCD mit PFS1, Bootloader Z21 und S112 7.3.0 über Windows Chrome von App707 auf App708 aktualisiert. Der Dateitest lief mit der Projektfassung des Dateimanagers 3.69.0-beta.22. Die öffentliche Webausgabe verwendet dieselbe Versionsnummer und hat eine eigene Buildkennung.

| Prüfung / check | Ergebnis / result |
|---|---|
| Signiertes Anwendungsupdate über Bluetooth / signed application DFU | 359.372 Byte, letzte Bootloader-Bestätigung nach 50,815 s. Nach dem Neustart meldete das LCD App708, DE4.4-t14 und die erwartete Quellkennung. |
| Vorhandene Dateien nach früherem Abbruch / existing files after an earlier interruption | Vor und nach dem Firmwareupdate waren 8 von 13 Dateien vollständig vorhanden. Für alle acht stimmten Inhalt und Raw128 mit den Originalen überein. Fünf Dateien fehlten. |
| Gezieltes Fortsetzen / selective completion | Eine neue Browsersitzung verglich den Testordner und schrieb die fünf fehlenden Dateien mit 4.208 Byte in 4,892 s. |
| Vollständiges Rücklesen / full readback | Alle 13 Dateien, zusammen 8.528 Byte, stimmten in Inhalt (SHA-256) und Raw128-Metadaten überein. Keine zusätzliche Datei im Testordner. |
| Zehn-Minuten-Ziel / ten-minute upload target | Testordner mit 1.081 Quelldateien und 658.806 Nutzbytes. Bei 600,031 s meldete die Anwendung 580 im Ziel bestätigte Dateien (53,7 %) und null weitere bestätigte Dateien im Arbeitsordner. Der reguläre Abbruch war nach 600,578 s abgeschlossen. Das Ziel wurde auf diesem LCD verfehlt. Eine Gesamtzeit für alle Dateien wurde dabei nicht gemessen. |
| Kontrolle nach dem Stopp / check after stopping | Zusätzlich zu den 580 Dateien im Ziel fanden sich drei vollständige Dateien im temporären Arbeitsordner des aktiven Auftrags. Insgesamt entsprachen 583 Dateien mit 389.886 Byte ihren erwarteten SHA-256-Werten. Der Abgleich dauerte 160,016 s. Nach dem Entfernen des zuvor leeren, eigens für diese Messung angelegten Testordners waren wieder 1.110.016 Byte frei. Die wiederhergestellte 13er-Sammlung blieb erhalten. |
| Start / startup | App707 erreichte die erste Anwendungsaktion in 2.109 ms, App708 in 2.122 ms. Der PackedFS-Scan dauerte jeweils 1.986 ms und las jeweils 937.728 Byte in 3.663 Zugriffen. Je ein Start bei vergleichbarem Datenbestand. |
| Speicher und Funk / memory and radio | Nach der gezielten Nachlieferung meldete App708 mindestens 3.736 Byte freien Stack. Nach dem Großtest und dessen Bereinigung betrug der gemessene Tiefstwert 3.280 Byte bei 8.192 Byte Reservierung. Keine gemeldeten Überläufe, Zeitüberschreitungen, Zuweisungs- oder VFS-Fehler. Die Funkverbindung meldete zu Beginn 15 ms und nach der Belastung 30 ms Intervall, jeweils BLE 2M in beide Richtungen. Der abschließende LiPo-Messwert betrug 4.095 mV. Eine Stromstärke wurde nicht gemessen. |

Beim Laden einer vorhandenen 26-Byte-Einstellungsdatei behielt die LCD-Implementierung im separaten Rechnervergleich alle bisherigen Einstellungen bei. Erst beim Speichern entstand das 28-Byte-Format. Vor dem Gerätetest wurde die alte Datei gesichert.

**English.** An ST7567 LCD completed the signed App708 update and subsequently reported the expected source ID. A fresh comparison recovered a previously interrupted upload by sending the five missing originals. Reading all 13 files back confirmed the content hashes, all Raw128 metadata and the absence of extra files. In a separate transfer, 580 of 1,081 files had been confirmed in the destination after ten minutes. The test stopped at that point. These measurements cover one LCD.

Die kombinierte Spitzenlast aus NFC, BLE, Interrupts und FPU, das Spielverhalten, die frühen Wippengesten, der vollständige Schlaf-/Aufwachablauf und der Stromverbrauch benötigen weitere Geräteprüfungen. Auch der seltene Zeitablauf am Ende eines S112-Funkzeitfensters ist offen. Die gemessene Startzeit umfasst den Abschnitt von der Anwendungs-Speicherinitialisierung bis zur ersten Aktion. Für den Start ab Einschalten fehlt eine externe Zeitmessung.

[Firmware und Signatur](https://github.com/bluecyber81/pixl.js/releases/tag/de4.4-t14) · [Test-Dateimanager](https://bluecyber81.github.io/pixl.js/test/app708/) · [Funkzeitfenster](https://github.com/bluecyber81/pixl.js/blob/6e3918621f86cea8544593c44b7000de04d0ae86/docs/APP708_S112_BOUNDARY.md)
