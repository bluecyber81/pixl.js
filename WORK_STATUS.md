# Aktuelle Fortsetzung: LCD App708 / DE4.4-t14

Stand: 2. Dezember 2026. Eigenständige Testweiterentwicklung auf dem inzwischen
als DE4.4 veröffentlichten App707-Quellcommit 949a1dc5. Der Nutzer hat App707
normal und im lesenden Recovery-Zustand beobachtet. App708 wurde nicht auf
ein Gerät übertragen; reale und elektrische Tests bleiben zurückgestellt.

Die aktuelle vollständige Beschreibung steht in [README_APP708.md](README_APP708.md).
Umgesetzt sind präzise V3-Texte, die frühe physische Ein-Wippen-Recoveryfolge,
profilgebundene Notizzeiger, optionale VFS-/Crashdiagnosen, Formatwachstums-
prüfungen und ein persistentes Schnellmenü mit höchstens drei vorhandenen
Appzielen. Ein unabhängiger Review fand einen Late-v3-Pinmergefehler;
dieser ist korrigiert und gezielt geprüft. Der letzte deutsche Menütitel
wurde nach tatsächlicher Fontmessung von 117 auf 107 px gekürzt (115 px Platz).

Finaler SourceID:
`eb5fc7708108d30894e4a7d57f033a1160bb0cfdab9ee592b7f4137d313f3be8`

BIN359372B, SHA256:
`05dc697ad9acbf74e95193877781497951d091898107a24aaae2e11c45888e9f`

736 Produktionsinputs; Flash 359396 / Reserve 13340 / Heap-Stack-Abstand 1984 /
Stack 8192 Byte. Gates 12288/1536/8192 unverändert. Der tatsächliche finale
Notizprofil-A/B-Vergleich spart 880 Byte netto bei unverändertem RAM.
Elf finale ARM-Gruppen und die sechs neuen DE-/EN-Fontlabels sind bestanden;
gezielte Host-/ASan-/UBSan-Prüfumfänge stehen im README. Die vorherigen
`build_app708_final`-/Signaturartefakte sind durch `build_app708_final2`
ersetzt und bleiben als Vorlauf erhalten.

Wichtige Grenze: App708 liest 24-/26-/28-Byte-Einstellungen. Nach einem
v3-Save liest App707 die 28-Byte-Datei nicht; es bewahrt sie und verwendet
RAM-Standards. Eine frühere passende Sicherung ist für den geplanten
Downgrade sinnvoll. Kein automatischer v3→v2-Konverter.

A15 ist eine offene S112-Disable-Vertragsgrenze; kein beobachteter Ausfall,
kein unbelegter Hardwarefallback. OLED kompiliert getrennt, verfehlt mit
472 Byte Abstand die 1536-Byte-Grenze um 1064 Byte und erhält keine Payload.
Die private Webfortsetzung beta.22 bleibt getrennt.

Offen bleiben insbesondere der alte 8/13-Transfer, Rücklesen/Raw128,
Originalreferenz und fünf unbestätigte Dateien, Collection-Bereinigung,
1081 Dateien unter 600 s, physische App708-Bedienung sowie elektrische Werte.
Nächster Schritt: koordinierter Quellen-/Paketabschluss und Gesamtübergabe;
Gerätehandlungen später durch den Nutzer.

---

## Unveränderter historischer Arbeitsstand App707 / beta.21

# Aktuelle Fortsetzung: LCD App707 / private beta.21

Stand: 2. Dezember 2026. Der Nutzer hat reale Geräte- und elektrische Tests
vorerst zurückgestellt. Die Softwarefortsetzung umfasst kompaktere interne
LCD-Katalogverknüpfungen, korrekte RTC1-Kontextdokumentation und einen bewusst
zu startenden lesenden Fallbericht im getrennten privaten Dateimanager.

App707 / DE4.4-t13: 1.280 Byte weniger TotalFlashUsed, 13.836 Byte Flashreserve,
2.048 Byte Heap-/Stack-Abstand, unveränderter 8.192-Byte-Stack. 25 gezielte
Hostfälle, neun finale ARM-Gruppen, kompletter gelinkter Linktabellenvergleich
und die separate Signatur-/Init-Prüfung sind bestanden. Frühere App706-Suites
bleiben historische Nachweise; keine neue physische Abnahme wird behauptet.
Die exakten Produktionspins, Prüfumfänge und Buildhinweise stehen in
[README_APP707.md](README_APP707.md). Letzter realer Stand bleibt App705.

Private beta.21, OLED und zusätzliche Gerätefunktionen bleiben getrennt.
Die alten Originale und bereits gelieferten Pakete werden nicht überschrieben.
Nächster Schritt: private Paketübergabe; Gerätetests später durch den Nutzer.

---

## Unveränderter vorheriger Arbeitsstand App706 / beta.20

# Arbeitsstand: LCD App706 und privater Web-Dateimanager beta.20

**2. Dezember 2026.** Dieser Stand gehört zu `work/lcd-app706-reconnect-20261202`, auf dem öffentlichen App705-Commit `579d63db7e620667a605fcf89315d29daaea36d2`. Die stabile Releasebeschreibung bleibt eigenständig. Firmware, OLED und der private Web-Dateimanager sind getrennte Ziele.

## Abgeschlossene Firmwarearbeit

- BLE gibt eine vorübergehend übernommene Standbyfrist jetzt mit frisch gestartetem Zähler zurück. Veraltete/doppelte Disconnects, unveränderte Remote-Sitzungen, bestehender Shutdown und Vordergrund-Cleanup behalten ihre Grenzen. Das ist keine rückwirkend bewiesene Erklärung eines konkreten physischen Verbindungsabbruchs.
- Konstante Appdeskriptoren schaffen **448 Byte** zusätzlichen statischen Heap-/Stack-Abstand. Die bereits im Flash liegenden Registry-Zeiger sind zusätzlich const-typisiert. Keine Puffer werden zusammengelegt, die verschiedenen gleichzeitig lebenden Tag-/Snapshot-/IRQ-/DMA-Objekte bleiben erhalten.
- Vollständige kombinierte CRC mit linearer Differenzfortschreibung: **2.594 statt 2.848 ARM-Modellinstruktionen bei 256 Byte**. Einzelne kurze Eingaben sind geringfügig teurer; Prüfungen und 1-KiB-Tabelle bleiben vollständig.
- Vollständige LCD-Versionskennung ohne den abschneidenden Zusatz „App“; Detailseite und OLED bleiben unverändert. **624 DE-/EN-Menüzeilen** passen unter den unveränderten Breitenassertionen.
- Endgültiger Bau **App706 / 2.22.0-DE4.4-t12**, **732 Eingaben**, SourceID `27c1e5f108244b485a3c50c46823957ff94ab1d65a0c7aa54b7a132cc28cd2c6`; BIN **360.156 B**, SHA-256 `d83f22626cc9b9c2a1cadcf0aafebeed1dbfb017fca4f4f96b1a58fb8d68af84`.
- **12.556 B Flashreserve / 2.048 B Linkerabstand / 8.192 B reservierter Stack**. Gates **12.288 / 1.536 / 8.192 B** bleiben bestehen. Die tatsächliche Flashbelegung ist 360.180 B (+16 B gegenüber App705); die acht Byte kleinere BIN ist keine Flashersparnis.

## Abgeschlossene Softwareprüfung

- **222 von 222 Firmware-Testsuites ausgeführt und bestanden, null ausgelassen.** Quellen und Produktionseingaben blieben unverändert. Der ursprüngliche Fehlvorlauf bleibt separat erhalten: fehlende Ausgabeparameter und isolierte Buildwerkzeuge, veraltete Harness-Schnittstellen sowie die im ptrace-Host nicht verfügbare Leakprüfung wurden offen zugeordnet und behoben. Der danach sichtbar gewordene LCD-Layoutfehler wurde tatsächlich im Produkt korrigiert.
- Die vorhandenen ASan-/UBSan-Prüfungen bleiben aktiv. LeakSanitizer wurde ausdrücklich als nicht bewertet protokolliert; `--disable-leak-sanitizer` ist ein transparenter Hostschalter und keine Produktänderung.
- **Neun von neun ARM-Gruppen** am endgültigen BIN bestanden. Neue Bindung im Wrapper, unveränderte Unterprüfer.
- Unabhängiger Quell-/SDK-Review der BLE-Beobachter, **13 gezielte Schlafzählerfälle plus vier erkannte Negativkontrollen**, tatsächlich gelinkte Metadaten-/Registry-/CRC-Prüfung.
- Unverändertes historisches NOR-Abbild A/B: **1.081 Dateien / 55 Ordner / 658.806 Nutzbytes**, alle Nutzdaten und Raw128 identisch, beide Mounts 4.841 Modell-Reads und 1.239.296 Byte; keinerlei Program-/Erase-Versuche. Keine physische Zeitmessung daraus ableiten.
- App705 wurde aus seinem öffentlichen Commit bytegleich neu gebaut: BIN, HEX und 732 Eingabehashes stimmen mit der ursprünglichen Übergabe überein.

Die vollständigen privaten Rohprotokolle, signierten Nur-App-Pakete und Webartefakte werden in der gemeinsamen Arbeitsübergabe gebunden. Reproduktion, Identitäten und Grenzen: [README_APP706.md](README_APP706.md).

## Bewusst offen und getrennt

Der zuletzt belegte physische Stand bleibt App705. App706 wurde hier weder auf ein Gerät übertragen noch physisch abgenommen. Ein aktueller unterbrochener Transfer benötigt noch getrenntes Rücklesen, Raw128-, Revisions-, Restdatei- und Bereinigungsprotokoll. Erfolgreiche ältere Upload- und Akkureihen bleiben abgeschlossen und werden nicht pauschal wiederholt. Das Ziel unter 600 Sekunden für 1.081 Dateien ist nicht gemessen.

Der gemeinsame Worst Case aus NFC/BLE/Timer/IRQ/FPU/S112 ist weiter offen. Die letzte erhaltene Lastbeobachtung von 2.928 Byte freiem Stack gehört zum älteren physischen App704-Ablauf; neue Startwerte und Modellpfade ersetzen sie nicht. Elektrische Spannungsreferenz, Kalibrierung und reale Betriebs-/Schlaf-/Ladeströme benötigen Messungen.

Recovery-Abbrechen/Wippenbedienung, Bluetooth aus/ein mit anschließendem lesendem Backup, Schlafen/Aufwachen sowie NFC müssen ihren tatsächlichen Builds zugeordnet bleiben. Ein einzelner linker/mittlerer/rechter Wippschalter ist die verbindliche Bedienvoraussetzung. Keine Defekte oder großen Uploads als Voraussetzung erzeugen.

OLED bleibt ein eigenes Arbeitspaket: Der isolierte const-Vergleich linkt nun, sein Abstand von **472 B** erreicht das unveränderte **1.536-B-Ziel** jedoch nicht. Kein OLED-Release/OTA. Zusätzliche Hauptmenükürzel und Gerätespielprofile sind als Punkt13 getrennt von den Prüfaufgaben1–12 zu führen. Die private beta.20 besitzt eigene Engine-/WASM-, Paket-, Quellen- und native Browsernachweise; diese gehören nicht in diesen öffentlichen Firmwarebaum.
