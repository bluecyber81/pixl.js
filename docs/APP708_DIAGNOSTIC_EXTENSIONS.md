# App708: optionale Diagnosen ohne Änderung bestehender Anfragen

Stand: App708 / 2.22.0-DE4.4-t14, LCD. Alle Mehrbytefelder sind Little Endian.
Anfragen müssen Status 0 und Chunk 0 verwenden. Unbekannte Selektoren,
zusätzliche Bytes oder abweichende Status-/Chunkwerte werden abgewiesen.
Die neue Webintegration fragt diese Erweiterungen nur mit passender
Firmware-/Board-/SourceID-/Engine-Bindung ab.

## PXBI v2: zusätzliche Fehlerstatusregister

Kommando `INFO_BUILD_FAULT` (`0x0c`):

- Leere Nutzlast: bestehendes PXBI-v1, unverändert 80 Byte.
- Ein Nutzbyte `[1]`: PXBI-v2, 88 Byte.

| Offset | Länge | Inhalt |
| ---: | ---: | --- |
| 0 | 4 | ASCII `PXBI` |
| 4 | 1 | Formatversion 2 |
| 5 | 1 | Länge 88 |
| 6 | 1 | Bestehende Profilkennzeichnung |
| 7 | 1 | Fehlerart; 0 bedeutet kein übernommener Fehler |
| 8 | 64 | Aktuell kompilierte SourceID als ASCII-Hex |
| 72 | 4 | SDK-Fehlerkennung |
| 76 | 4 | Bestehender geprüfter PC-Wert |
| 80 | 4 | CFSR |
| 84 | 4 | HFSR |

Die zusätzlichen Werte werden direkt aus den Cortex-M4-Statusregistern
gelesen. Es erfolgt kein neuer Zugriff auf einen möglicherweise beschädigten
Exception-Stackframe; LR, vollständige Registerbank oder Backtrace sind
dadurch nicht hinzugekommen. Der bestehende HardFault-Einstieg setzt vor dem
terminalen Fehlerpfad einen bekannten Stackpointer.

Der Retentiondatensatz wächst von 28 auf 44 Byte, erhält das neue MagicPXF 2
und Inverswerte auch für die beiden neuen Register. Der reservierte Slot
beträgt 48 Byte; Cache- und Retentionbereiche bleiben disjunkt. Ein alter
PXF1-Datensatz wird nicht als neues Format übernommen. Ein gültiger Befund
wird beim nächsten Start einmal übernommen; ungültige Formate-/Prüffelder
führen zu „kein vorheriger Fehler“.

Die SourceID im Drahtbericht identifiziert den **jetzt laufenden** Bau. Sie
ist keine zusätzlich im Retentiondatensatz gespeicherte Herkunft eines
früheren Fehlers. Bei einem zukünftigen Firmwarewechsel mit gleichem
Retentionformat muss dieser Unterschied weiter beachtet werden. Die
Erweiterung ist keine neue automatische Fehlerhistorie.

## PXVO v1: VFS-Fehler einer konkreten Drahtanfrage zuordnen

Kommando `INFO_RUNTIME_DIAGNOSTIC` (`0x06`):

- Leere Nutzlast: bestehendes PXDG-v1, unverändert 64 Byte.
- Ein Nutzbyte `[1]`: PXVO-v1, 32 Byte.

| Offset | Länge | Inhalt |
| ---: | ---: | --- |
| 0 | 4 | ASCII `PXVO` |
| 4 | 1 | Formatversion 1 |
| 5 | 1 | Länge 32 |
| 6 | 1 | Flags, siehe unten |
| 7 | 1 | Zuletzt gezähltes VFS-Kommando der aktuellen Verbindung |
| 8 | 4 | Aktuelle Verbindungsgeneration |
| 12 | 4 | Anzahl zugeordneter VFS-Drahtanfragen in dieser Generation |
| 16 | 4 | Generation des letzten gebundenen negativen Fehlers |
| 20 | 4 | Anfragenummer dieses Fehlers |
| 24 | 4 | Vorzeichenbehafteter Fehlercode |
| 28 | 2 | Chunk der fehlerhaften gebundenen Anfrage |
| 30 | 1 | Kommando, für das der Fehler aufgezeichnet wurde |
| 31 | 1 | Reserviert 0 |

Flags: Bit0 bedeutet mindestens eine gezählte VFS-Anfrage in der aktuellen
Generation, Bit1 einen aufgezeichneten negativen Fehler, Bit2 eine gültige
Bindung dieses Fehlers an Generation/Anfrage und Bit3 einen gesättigten
aktuellen Generations- oder Anfragenzähler. Übrige Bits bleiben 0.

Gezählt werden tatsächlich gefundene Einträge der VFS-Kommandogruppe. INFO-
und unbekannte Kommandos zählen nicht. Die erste gezählte Anfrage beginnt
bei Generation 1/Anfrage 1. Disconnect erhöht die Generation gesättigt und
setzt den aktuellen Anfragenzähler zurück. Generationen sind flüchtige
Boot-/Verbindungsbeobachtungen, keine Geräte- oder dauerhafte Transfer-ID.

Vor Ersatz-/Abbruch-Cleanup wird die Anfragenbindung gelöst. Ein dort
aufgezeichneter Fehler bleibt negativ sichtbar, erhält jedoch keine falsche
Zuordnung zur nächsten Anfrage. Nach Disconnect darf ein älterer gebundener
Fehler mit seiner alten Generation stehen bleiben. Erfolgreiche spätere
Anfragen löschen einen älteren Fehler nicht automatisch.

Bei `UINT32_MAX` bleiben Zähler gesättigt. Neue Fehler erhalten dann keine
vertrauenswürdige Anfragenbindung; Fehlergeneration/-nummer/-chunk bleiben 0.
Die vorhandenen generischen Fehlerantworten werden nicht verändert.

Die Diagnose umfasst tatsächlich über `runtime_diag_vfs_error` erfasste
negative VFS-Fehler. Sie verspricht keine Vollständigkeit sämtlicher
Transportfehler und kann den früheren unterbrochenen App705-Transfer nicht
rückwirkend erklären. Eine Anfragenummer ist eine Drahtanfrage einschließlich
Chunk, kein vollständiger Upload und kein Benutzerauftrag.

## Gezielte Prüfung

Die tatsächlichen C-Pfade wurden bei MTU23/185/250 geprüft. Der gelinkte
Cortex-M4-Pfad prüft zusätzlich DF-Dispatch, gültige/ungültige Selektoren,
unverändertes 64-Byte-PXDG, Fehler-/Chunkzuordnung, Cleanup, Disconnect und
beide Sättigungsgrenzen. PXBI-v1/v2, Retentionprüffelder, alte Magics,
SDK-/HardFault-/Exit-Einstiege und der unveränderte terminale Resetpfad sind
Bestandteil der finalen ARM-Qualifikation. Physischer BLE-Transport und
echte Hardwarefehler wurden nicht erzeugt.
