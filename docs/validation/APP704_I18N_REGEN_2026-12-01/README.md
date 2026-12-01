# App704: verlustfreie Erzeugung der LCD-Texte

## Reproduzierter Fehler

Im öffentlichen App703-Stand `66d35f835e0e4507343280f6f460855bb7f20281`
enthielten `string_id.h`, `de_DE.c` und `en_US.c` elf nachträglich ergänzte,
mit `BOARD_LCD` geschützte Recovery-/UID-Einträge. Sie fehlten in
`fw/data/i18n.csv`. Ein regulärer Lauf von `fw/scripts/i18n_gen.py` endete
erfolgreich, entfernte aber diese Kennungen und Texte. Ein anschließender
LCD-Compileraufruf mit den elf benötigten IDs scheiterte. Auch die beiden
vorhandenen Tests zum bytegleichen Regenerieren scheiterten auf dieser Basis.

## Korrektur

Die elf Einträge stehen jetzt in derselben Reihenfolge mit unveränderten
DE-/EN-Texten in der CSV. Die optionale letzte Spalte `BOARD` ist ein
Metadatum: leer oder nicht gesetzt bedeutet gemeinsam; `LCD` beziehungsweise
`OLED` erzeugt die entsprechende Präprozessorbedingung. Sie ist keine Sprache.
Der Generator lehnt unbekannte Boardwerte, falsch angeordnete Metadaten und
doppelte Textkennungen vor dem Schreiben der Ausgaben ab.

Die vier regulär erzeugten Dateien bleiben bytegleich zu App703. Die 274
gemeinsamen IDs behalten die Werte 0–273. Die elf LCD-IDs behalten 274–284;
`_L_COUNT` bleibt beim LCD 285 und beim OLED 274. Die vorhandene DE-/EN-
Sprachreihenfolge bleibt ebenfalls unverändert.

Die Akkuansicht benutzt bewusst vorhandene lokale DE-/EN-Literale in den
Settings-Quellen, geschützt durch `BOARD_LCD` und `PIXL_RUNTIME_DIAGNOSTICS`.
Der Übersetzungsgenerator verwaltet und verändert diese Dateien nicht.

## Gezielt wiederholbare Prüfungen

```sh
python3 fw/tests/de3/test_upstream_startup_i18n.py --report startup-i18n.json
python3 fw/tests/de3/test_i18n_scope_app704.py \
  --arm-gcc /pfad/zur/gepinnten/toolchain/bin/arm-none-eabi-gcc \
  --report i18n-scope.json
python3 fw/tests/de3/test_battery_ui_app703.py --out battery-ui
```

Die Scope-Suite kontrolliert zwei aufeinanderfolgende Regenerierungen gegen
die App703-Prüfsummen, alle numerischen IDs, die tatsächlichen DE-/EN-Tabellen
auf dem Host, die Sperre von LCD-IDs beim OLED sowie zwei absichtlich veränderte
CSV-Kontrollen. Die optionale ARM-Prüfung kompiliert ID-Assertions, DE und EN
jeweils für beide Boardmakros mit Cortex-M4-Optionen. Ohne `--arm-gcc` wird diese
eine Prüfung ausdrücklich als übersprungen gemeldet. Die Akku-Quellprüfung
zeichnet 16 DE-/EN-Ansichten und prüft zwei Negativkontrollen.

Diese Tests schreiben ausschließlich temporäre Prüfdateien. Ein vollständiger
LCD-/OLED-Bau ist eine eigene Prüfung; ein Compilererfolg belegt keine
Geräteabnahme. Rohprotokolle der App704-Übergabe sind getrennt beigefügt.

## Vollständiger OLED-Bauversuch

Der zusätzliche vollständige `BOARD=OLED`-Versuch mit gepinntem Nordic-SDK und
ARM-GCC kompilierte sowohl App704 als auch die unveränderte öffentliche
App703-Referenz bis zu 373 Objektdateien. Beide Links scheiterten an derselben
bestehenden RAM-Grenze: `__HeapLimit = 0x2000e028` liegt 40 Byte über
`__StackLimit = 0x2000e000`. Die Stackreservierung blieb 8.192 Byte. Dieser
Basisfehler wurde nicht durch Änderungen am OLED oder an den Reservierungen
umgangen. Es entstand kein OLED-Paket. Die isolierten Übersetzungseinheiten
für LCD und OLED kompilieren hingegen erfolgreich. Die Prüfung des finalen
LCD-Programms bleibt ein eigener Build- und ARM-Nachweis.
