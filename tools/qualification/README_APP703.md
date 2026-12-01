# App703: gezielte ARM-, Rahmen- und DFU-Prüfung

Die Skripte prüfen das **LCD-App703 / DE4.4-t9** mit SourceID `812dd391d3e510c4e19f45e1785a69b6c5cd64377f0e6a58e39581601261c5b1` und BIN-SHA `5d9a23d29a95194c6f99e61e45b39524c70f54b4f9ba9e224d54a71fdc4fd7e1`. Sie sprechen kein Gerät an und lesen keinen privaten Signierschlüssel.

## Voraussetzungen und Eingaben

- Python mit Unicorn **2.1.4** und `cryptography`; die tatsächlich verwendeten Versionen stehen im Prüfbericht `ENVIRONMENT.json`.
- Gepinnte ARM GNU **12.2.Rel1**-Werkzeuge. `--toolchain` erwartet deren Hauptordner oder dessen `bin`-Unterordner.
- Aktuelle Projektquellen. `production-inputs.json` aus dem Build muss alle **732** Produktionsdateien dieses Baums binden.
- App703-Buildordner mit `BUILD_RESULT.json`, `pixljs.bin`, `pixljs.out`, `pixljs.map`, `STACK_USAGE.json` und `production-inputs.json`.
- App702-Buildordner aus öffentlichem Quellcommit `560f65f7edb00575c1f0f1d830e8001092ea8f9d`, BIN-SHA `f374c034bbcdcb3f92b79b9a72d85a3202060498ae368982f627b52c7eb720bf`. Benötigt für den vollständigen Byte-/Stackvergleich. Dieser Pfad wird ausdrücklich übergeben und nicht aus einer früheren Arbeitsumgebung abgeleitet.

Ein frischer Rebuild darf abweichende ELF-Debugpfade haben. Sein BIN muss exakt übereinstimmen, das ELF wird vom Prüfer wieder in BIN umgewandelt und verglichen. Das ursprüngliche vollständige ELF-Hash bleibt als gesonderte Identitätsangabe erhalten.

## Neun ARM-Gruppen

Aus dem Repositoryverzeichnis, mit der geeigneten Python-Umgebung:

```bash
python -B tools/qualification/run_app703_arm.py \
  --build /pfad/pruefung/app703 \
  --baseline-build /pfad/pruefung/app702 \
  --toolchain /pfad/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi \
  --out /pfad/pruefung/app703-arm
```

Der Runner verwendet acht vorhandene Gruppen und eine neue gezielte Default-/RNG-Gruppe. Der BLE-Adapter löst ausschließlich einen eindeutigen `.lto_priv.*`-Symbolnamen auf; die Assertions des ursprünglichen BLE-Prüfers bleiben unverändert. Mehrdeutige Symbole werden abgewiesen.

Die neue Default-/RNG-Gruppe führt zwölf Fälle der begrenzten RNG-Policy und zehn öffentliche Tagpfade am wirklichen gelinkten ARM-Programm aus. Alle **2.178 Ausgabe-Bytes** werden gegen das gelinkte App702-Programm verglichen. Erfolgreiche manuelle und zufällige UID-Erneuerung müssen dabei eine andere, ausdrücklich erwartete UID erzeugen. RNG-/Allokationsfehler müssen das alte Objekt unverändert erhalten. Reguläre Kryptopfadaufrufe laufen durch die eingebundene Nordic-Bibliothek; RNG-SVC, RTC-Lesen und Konsolenausgabe sind nachgebildete Grenzen.

## Rahmen-/MAP-Vergleich

```bash
python -B tools/qualification/compare_build_frames.py \
  --before /pfad/pruefung/app702 \
  --after /pfad/pruefung/app703 \
  --toolchain /pfad/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi \
  --tag-report /pfad/pruefung/app703-arm/default-and-rng.json \
  --out /pfad/pruefung/app703-vergleich
```

Compilerrahmen und tatsächlich gelinkte Aufrufpfade stehen getrennt im Ergebnis. Die `.su`-Dateien enthalten nicht alle LTO-Pfade. Ein fehlender Eintrag bedeutet nicht null Byte, ein Wrapperrahmen von null bedeutet keinen gesamten Stackverbrauch von null. Die ARM-Werte beginnen am Funktionseintritt und schließen aufrufende Funktionen, IRQ-/FPU-Überlagerung und S112 nicht ein. **8.192 Byte reservierten Stack beibehalten.**

## Signierte Nur-App-ZIP unabhängig prüfen

Benötigt werden zusätzlich die unveränderte signierte App703-ZIP, der über Bootregion-SHA `d3f9da7c477ce56a38d4458585222bffca793fddf614f54937012e4819d717fb` gebundene Z21-ELF/BIN, das originale S112-7.3.0-Archiv sowie die unveränderten App701- und App702-BINs. Die Z21-Quell-/Baubindung steht unter `bootloader-z21/SOURCE_BINDING.json`; diese Prüfskripte ersetzen sie nicht. Die vorhandenen drei Z21-Prüfmodelle und der öffentliche Verifikationsschlüssel liegen vollständig und hashgebunden unter `z21_models/`. Historische Standardpfade in diesen unveränderten Modulen werden vom Wrapper nicht verwendet.

```bash
python -B tools/qualification/verify_signed_app703.py \
  --ota /pfad/Allmiibo_LCD_DE4_4_t9_App703_NUR_APP_TEST.zip \
  --expected-ota-sha256 da0e3c3e1bddc2066a9a2f186df2e39e898e1769e2fbe2a13b1b457e403ca3dd \
  --build /pfad/pruefung/app703 \
  --boot-elf /pfad/pruefung/z21/bootloader.out \
  --boot-bin /pfad/pruefung/z21/BOOTLOADER_UNSIGNED_ANALYSIS.bin \
  --softdevice-zip /pfad/s112_nrf52_7.3.0.zip \
  --installed-app701 /pfad/pruefung/app701/pixljs.bin \
  --installed-app702 /pfad/pruefung/app702/pixljs.bin \
  --out /pfad/pruefung/app703-dfu
```

Zwei unveränderte Hostprüfer einschließlich Negativkontrollen, sieben tatsächliche Z21-ARM-Krypto-/Hash-/CRC-Fälle sowie fünf Init-Fälle werden ausgeführt. Die Init-Fälle decken installierte App701, installierte App702, leere Anwendungsbank und Ablehnung von falschem FWID bzw. veränderter Signatur ab.

Die beiden Hostprüfer verwenden dieselbe `cryptography`-Bibliothek. Der tatsächliche Z21-Code verwendet seine separate Nordic-/Micro-ECC-Implementierung. Die Kompatibilitätssignatur belegt keine exklusive Herausgeberschaft. Kein kompletter Funktransfer, physischer Flashzyklus, Settings-Commit oder Bootübergang wird simuliert oder behauptet.

Bestehende erfolgreiche Ergebnisdateien werden nicht still überschrieben. Für einen neuen Gruppen-/DFU-Lauf ein neues Ausgabeverzeichnis angeben.
