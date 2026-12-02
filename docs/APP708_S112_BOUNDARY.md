# A15: S112-Timeslot-Ende und begrenztes RADIO-Disable

Stand: 2. Dezember 2026. Reine Vertrags-/Quellenbewertung; dieser Pfad wird
in App708 nicht verändert. Kein beobachteter Gerätefehler wird behauptet.

Nordic verlangt, dass alle vom Timeslot gestarteten Peripherieoperationen
spätestens am Slotende abgeschlossen sind. Andernfalls ist das folgende
SoftDevice-Verhalten undefiniert. Primärquelle:
https://docs.nordicsemi.com/r/bundle/sds_s112/page/sds/s1xx/concurrent_multiprotocol_tsl_api/ending_tsl_in_time.html

Das verwendete SDK 17.1.0, `components/softdevice/s112/headers/nrf_soc.h`,
Zeilen 958–967, ordnet RADIO/TIMER0 dem begonnenen Slot zu und nennt
Callbackpriorität 0; dort können keine `sd_*`-Aufrufe ausgeführt werden.

Im Firmwarebaum `fw/application/src/mod/ble/ble_switch2_scan.c`, Funktion
`radio_stop_rx()` (Zeilen 47–64), wird DISABLE gestartet und höchstens 1600
Schleifeniterationen auf `EVENTS_DISABLED` oder den Zustand `Disabled`
gewartet. Das ist keine gemessene 1600-µs-Frist. Wenn beide Bedingungen nach
der letzten Iteration weiterhin falsch sind, ist der Abschluss des
Hardwarevorgangs nicht nachgewiesen. Der TIMER0-Zweig (169–174) gibt danach
trotzdem `NRF_RADIO_SIGNAL_CALLBACK_ACTION_END` zurück; dasselbe Stoppen
wird nach einem erfassten Paket (153–160) verwendet.

Die aktuell unbewiesene Eigenschaft lautet somit: Der begrenzt wartende
Randpfad muss den vertraglich erforderlichen DISABLED-Zustand vor der
Slotrückgabe tatsächlich erreichen. Die Softwarequelle allein beweist weder
einen real eingetretenen Ausfall noch eine sichere zusätzliche Resetsequenz.

Ein unbegrenztes Warten kann das Slotende selbst verletzen. Ein allgemeiner
SoftDevice-Aufruf im Callback verletzt dessen Ausführungskontext. Ein
unbelegtes RADIO-POWER-Umschalten oder Systemreset wäre eine andere
Nebenwirkung ohne qualifizierten Wiederherstellungsvertrag. Deshalb wird
keiner dieser Kandidaten als vermeintliche Reparatur eingebaut.

Nächster belastbarer Schritt ist eine getrennte, dokumentierte Prüfung des
ausgelaufenen Disablepfads gegen den konkreten S112/nRF52832-Vertrag und
später die Hardwaregrenze. Das bleibt A15-offen/Hardwarevertrag; es ist
kein Hindernis für die getrennt geprüften Diagnose-, Menü- und Datenlayouts.
