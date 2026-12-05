# Allmiibo LCD App719 · Firmwarequellen

Dieses Archiv gehört zur öffentlichen LCD-Firmware `2.22.0-DE4.6-t2` mit Anwendungszähler 719. Es enthält die 737 Einträge im Produktionsmanifest, die verwendeten Bau- und Katalogprüfskripte, den korrigierten Nordic-Header und die Lizenztexte. Die Komponenten führen ihre ursprünglichen Hinweise auch im Quellcode. In `LICENSES/firmware/` stehen die gesammelten Komponentenlizenzen einschließlich der Hinweise zu Nordic, Chameleon, amiitool, littlefs, den Schriften und den Bibliotheken. Für die verwendeten Nintendo-Figurenabbildungen gelten die Urheberhinweise in `fw/application/src/app/amiidb/view/`.

Die LCD-Finalversion heißt DE4.6 Final. Die veröffentlichte, signierte Anwendung behält die am Gerät auslesbare Versionskennung `2.22.0-DE4.6-t2`. Der folgende Aufruf verwendet die ursprünglichen Parameter dieser Anwendung und ergibt die unten aufgeführte BIN-Prüfsumme.

## Neubau unter Linux oder WSL

Benötigt werden GNU Make, Python 3 mit `tarfile`-Datenfilter und separat bereitgestellte Bauwerkzeuge. Für den verifizierten nativen Bau dient der Linux-x86_64-Compiler Arm GNU Toolchain 12.2.Rel1, `arm-none-eabi-gcc`. Seine SHA-256 lautet `a3c5b9d3b1d05160462b6c86e46f3a3471db314f6406f0e6a98973524ab00da3`. Der Builder erwartet das Produktionsarchiv der Nordic-nRF5-SDK-17.1.0-Bauquellen mit SHA-256 `f726a4e717a0d8e00fe3de9f1e76b19a0c9646291de00097a75cda44c4bcd6d6`. Beide lokalen Pfade vor dem Aufruf einsetzen.

```bash
sha256sum --check --quiet SHA256SUMS
python3 -B tools/build_lcd.py \
  --mode development --version 2.22.0-DE4.6-t2 --counter 719 \
  --backend native --sdk-archive /pfad/zum/SDK-Bauarchiv.tar.gz \
  --toolchain /pfad/zu/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi \
  --output "$PWD/Build" --jobs 8 --stack-report --min-flash-reserve 12288
cmp production-inputs.json Build/production-inputs.json
sha256sum Build/pixljs.bin Build/pixljs.hex
```

Der Docker-Baupfad des beiliegenden Builders verwendet ein zuvor bereitgestelltes Image `solosky/nrf52-sdk@sha256:ef337de9a0504dc3cf0f94a0a8d09f06193b318b3cc9b1bc5bd0b92a7bc1ea16`. Dafür die Optionen `--backend native`, `--sdk-archive` und `--toolchain` durch `--backend docker` ersetzen. Die Ergebnisprüfung unten gilt für den nativen, reproduzierten Bau.

| Ergebnis | Erwarteter Wert |
| --- | --- |
| SourceID | `f3fc36c41edf56a3ae6199f887d4dad73df0dbcda701d24928a33a4b0c57e197` |
| BIN · 360.356 Byte | `d5fbe48fea6c624659f4153bc26fe7b4b1f37c567eacac37926d02653eb0a066` |
| HEX · 1.013.703 Byte | `1d2667ce7fd2f82c11944b9bd455d283fe6a85d90fb0a00332da5f76d3ced9e5` |
| Separates signiertes Nur-App-OTA · 265.778 Byte | `12ff98b823ea536985a6aa91ebf2e80569e9ad4facdf040a827dc617187d76f6` |

Das Skript erzeugt die unsignierte LCD-Anwendung im angegebenen leeren Ausgabeverzeichnis. Das signierte Installationspaket wird als eigener Download angeboten. `SHA256SUMS` deckt die Distributionsdateien ab. `production-inputs.json` bindet die für die SourceID verwendeten Dateien.
