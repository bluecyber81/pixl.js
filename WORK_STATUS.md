# Arbeitsstand: LCD App705 und private beta.18

**1. Dezember 2026 — neue Softwareprüfung abgeschlossen, gemeinsame Signier-/Paketübergabe getrennt.** Dieser Stand gehört zum Entwicklungszweig `work/lcd-app705-rocker-recovery-20261201`. Die stabile Releasebeschreibung in `README.md` wird dadurch nicht zu einer öffentlichen App705-Freigabe.

## Fertig

- Erreichbarer LCD-Recovery-Einstieg über **Einstellungen → Im Lesemodus neu starten**. Eine Wippe genügt; keine gleichzeitige Links-/Rechtsbetätigung erforderlich.
- Vorhandene MsgBox mit vorausgewähltem Abbrechen, klarer DE-/EN-Frage ohne Settings-Speicherung, Auswahl links/rechts und bewusster Mitte-Bestätigung nach dem gezeichneten Frame.
- Einstieg nur aus dem laufenden Settings-Besitzer, mit inaktivem Dateiprotokoll und geschlossenen VFS-Handles. IRQ-/Maskenkontext, fremde Reservationen und nicht inaktives NFC weisen ab.
- Atomare NFC-Idle/Pause-Reservierung verhindert einen unbeabsichtigten WRITTEN-/Speichern-Callback auf dem Recovery-Einstiegsweg. Normaler NFC-Getter bleibt unverändert in seiner Wirkung.
- Bestehender Retentionsmarker vor Reset; früher nächster Start vor Speicherinitialisierung. Fehlerrollbacks erhalten den Live-Schreibschutz und fremde/vorhandene Reservierungen. Bestehender Ausstieg bleibt fail-closed.
- Zwei neue LCD-Textkennungen 285/286 aus CSV; IDs 0–284 bytegleich, keine neuen OLED-Texte. Zehn I18n-Prüfgruppen mit LCD/OLED-Host-/ARM-Übersetzung bestanden.
- Neue reproduzierbare Host- und ARM-UI-Tests im Firmwaretree, vorhandene Ausstiegs-/Retention-/NFC-Regressionen weiter bestanden. Unabhängiger Integrationsreview: 493 Szenarien, sieben erkannte Negativkontrollen; 128 Frühstart-/Settings-Fälle.
- Gebundener LCD-Bau: App705, DE4.4-t11, **732 Inputs**, SourceID `d0607ca38e1f45b3305b29b2f1b0530ceebb63688672f396ef27096d9ff285f1`; BIN `b61e4dba9c659a271b29fd40381604d39de1c9f8ad689226554bdbe4f3ecec21`, **360.164 B**.
- Unveränderte Gates eingehalten: **12.572 B Flashreserve / 1.600 B Heap-Stack-Abstand / 8.192 B Stack**. Kein zusätzliches dauerhaftes RAM-Feld, Engine/WASM-Zuordnung bleibt unverändert.

## Aktuelle Hardwareaussage

Der neue App705-Menüeinstieg ist im Host- und ARM-Modell geprüft, **noch nicht am LCD bedient**. Seine Hardwareabnahme bleibt offen. Der alte App704-Recovery-Einstieg war wegen der einzelnen Wippe unbedienbar; daraus darf keine bestandene physische Recovery-Prüfung abgeleitet werden.

Die neuen App704/beta.17-Upload- und Akkudaten sind echte erhaltene Besitzerprotokolle. Drei Einzel- und drei Auto-Gruppenläufe sind abgeschlossen. Tatsächlich 12 gruppierte Dateien plus eine große Einzeldatei; Staged wurde dabei nicht verwendet. 128 Befehle ohne Gruppen, 24/22/22 mit Auto. Die normale Quelle und der neue Rohdatensatz passen zusammen. 3.360 B freier Stack während der Uploads und später **2.928 B** in der Akkureihe sind getrennte Beobachtungen. Die frühere 19,305-s-Differenz App701/App702 wird daraus weiterhin nicht kausal erklärt.

App701-NFC als Besitzermeldung und frühere erfolgreiche Diagnosen werden nicht zurückgesetzt. Die vorliegende App705-Änderung ist kein neuer physischer NFC-Nachweis.

## Abschluss durch die gemeinsame Übergabe

- **Neun von neun übergreifenden ARM-Gruppen bestanden**, exakt auf dem oben gebundenen App705-Build. Aktueller Wrapper `tools/qualification/run_app705_arm.py`; Einzelprotokolle unter `app705_review/arm_final/` der gemeinsamen Übergabe.
- Eine eindeutige signierte Nur-App-ZIP und passende private beta.18 mit konkreter Paket-/Quellenreferenz bereitstellen. Historische signierte Dateien unverändert lassen. Der Implementierungsbau selbst ist unsigniert.
- Lokalen Abschluss und tatsächlich verfügbare öffentliche Quellenreferenz unterscheiden. 732 Produktionshashes/BIN reproduzieren; keine erfundene Commitkennung verwenden.
- Private Browser-/Starter-/Transferdiagnoseänderungen liegen getrennt vom Firmwaretree. Keine Aussage über deren Abschluss allein aus diesem Firmwarebericht.

## Nächster konkreter Geräteschritt

Nach Bereitstellung des neuen Builds: Einstellungen öffnen, den Recovery-Eintrag zunächst abbrechen, erneut öffnen und bewusst bestätigen. Lesemodus und lesende Sicherung prüfen; Bluetooth aus/ein und wieder lesend verbinden; anschließend explizit aussteigen und Normalstart beobachten. Schlafen/Aufwachen im Lesemodus separat beobachten. Das erfordert Chris’ Wippenbedienung und ein verbundenes Lesegerät. Kein vollständiger 1.081-Dateien-Upload und keine allgemeinen wiederholten NFC-/Diagnosetests sind für diesen neuen Einstieg nötig.

Weitere offene Messpunkte bleiben getrennt: tatsächliche Browser-Platzabfragen nach Aufrufer, Aufteilung der übrigen Uploadzeit mit begrenzten Opcode-/Queuezeiten, reale Stromaufnahme mit Messgerät und physischer Worst-Case-Stack einschließlich IRQ/FPU/S112. CRC-/Integritätsprüfungen und 8-KiB-Stackreservierung bleiben erhalten. Einzelheiten und Reproduktionsbefehle: [README_APP705.md](README_APP705.md).
