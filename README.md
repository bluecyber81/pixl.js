# Allmiibo LCD App717 · Firmwarequellen

Dieses Archiv gehört zur öffentlichen LCD-Firmware `2.22.0-DE4.5` mit Anwendungszähler 717. Es enthält die 737 Einträge im Produktionsmanifest, die verwendeten Bau- und Katalogprüfskripte, den korrigierten Nordic-Header und die Lizenztexte. Die Komponenten führen ihre ursprünglichen Hinweise auch im Quellcode. In `LICENSES/firmware/` stehen die gesammelten Komponentenlizenzen einschließlich der Hinweise zu Nordic, Chameleon, amiitool, littlefs, den Schriften und den Bibliotheken. Für die verwendeten Nintendo-Figurenabbildungen gelten die Urheberhinweise in `fw/application/src/app/amiidb/view/`.

## Neubau unter Linux oder WSL

Benötigt werden GNU Make, Python 3 mit `tarfile`-Datenfilter und separat bereitgestellte Bauwerkzeuge. Für den verifizierten nativen Bau dient der Linux-x86_64-Compiler Arm GNU Toolchain 12.2.Rel1, `arm-none-eabi-gcc`. Seine SHA-256 lautet `a3c5b9d3b1d05160462b6c86e46f3a3471db314f6406f0e6a98973524ab00da3`. Der Builder erwartet das Produktionsarchiv der Nordic-nRF5-SDK-17.1.0-Bauquellen mit SHA-256 `f726a4e717a0d8e00fe3de9f1e76b19a0c9646291de00097a75cda44c4bcd6d6`. Beide lokalen Pfade vor dem Aufruf einsetzen.

```bash
sha256sum --check --quiet SHA256SUMS
python3 -B tools/build_lcd.py \
  --mode development --version 2.22.0-DE4.5 --counter 717 \
  --backend native --sdk-archive /pfad/zum/SDK-Bauarchiv.tar.gz \
  --toolchain /pfad/zu/arm-gnu-toolchain-12.2.rel1-x86_64-arm-none-eabi \
  --output "$PWD/Build" --jobs 8 --stack-report --min-flash-reserve 12288
cmp production-inputs.json Build/production-inputs.json
sha256sum Build/pixljs.bin Build/pixljs.hex
```

Der Docker-Baupfad des beiliegenden Builders verwendet ein zuvor bereitgestelltes Image `solosky/nrf52-sdk@sha256:ef337de9a0504dc3cf0f94a0a8d09f06193b318b3cc9b1bc5bd0b92a7bc1ea16`. Dafür die Optionen `--backend native`, `--sdk-archive` und `--toolchain` durch `--backend docker` ersetzen. Die Ergebnisprüfung unten gilt für den nativen, reproduzierten Bau.

| Ergebnis | Erwarteter Wert |
| --- | --- |
| SourceID | `e6d0f7a28dfaf7654da901ec8a0a77a60490619f966070d692b85772612c73a5` |
| BIN · 360.356 Byte | `defe0e4556c3d3163207bc0d65aa7bec1c6b5225b4a9e7336fe031a989b33fc9` |
| HEX · 1.013.703 Byte | `964287e83ac493e1c6decb95f02443bedda5a40deb67cb96a80c6a5ea375d7c8` |
| Separates signiertes Nur-App-OTA · 265.813 Byte | `80cfc7b9e2f2b8ae3980bba8cf184af8e5040ebfd87e742fc9ef28f48407ab53` |

Das Skript erzeugt die unsignierte LCD-Anwendung im angegebenen leeren Ausgabeverzeichnis. Das signierte Installationspaket wird als eigener Download angeboten. `SHA256SUMS` deckt die Distributionsdateien ab. `production-inputs.json` bindet die für die SourceID verwendeten Dateien.
