# Vorhandene Z21-Prüfmodelle

Diese drei Pythondateien und die öffentliche Verifikationsschlüsseldatei wurden bytegleich aus der zuvor verwendeten Z21-Prüfübergabe übernommen. SOURCE_BINDING.json bindet jede Datei. Sie wurden für App703 weder neu erfunden noch in ihren Assertions geändert.

Der umgebende Prüfer verify_signed_app703.py übergibt ELF, BIN und S112-ZIP ausdrücklich. Historische Standardpfade in den unveränderten Modulen werden nicht benutzt. Es ist kein privater Schlüssel, kein Bootloader-Paket und kein SoftDevice-Abbild enthalten. Zwei Hostprüfer nutzen cryptography; der ARM-Prüfer führt die im Bootloader gelinkte Nordic-/Micro-ECC-Implementierung aus. Ein erfolgreicher Modelllauf ist kein physischer DFU-Test.
