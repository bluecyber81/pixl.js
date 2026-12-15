"""Reproduce the App720 SDK tar from the pinned host archive and Nordic SDK ZIPs."""

import argparse
import hashlib
import io
from pathlib import Path
import tarfile
from tempfile import NamedTemporaryFile
from zipfile import ZipFile


HOST = "f726a4e717a0d8e00fe3de9f1e76b19a0c9646291de00097a75cda44c4bcd6d6"
VENDOR_1710 = "5bfe38e744c39fd7f30e10077ba12df306ef91f368894795d6a3e7a62dc68061"
VENDOR_1711 = "8c3e6a1b9b70c2fb79180e6d9e05d8cfae35f94bf504f15c5fc1a8a9f1f97e7d"
RESULT = "3bb388e81cc2fd12cccf273356bbf58f418ddc9448703a9ed7b1a559a71ab1a5"


def verify(path, wanted):
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != wanted:
            raise ValueError(f"Unexpected SHA-256 for {path.name}")


def convert(host, old, new, output):
    verify(host, HOST)
    verify(old, VENDOR_1710)
    verify(new, VENDOR_1711)
    if output.exists():
        verify(output, RESULT)
        return
    with NamedTemporaryFile(dir=output.parent, delete=False) as tmp:
        stage = Path(tmp.name)
    try:
        with ZipFile(old) as previous, ZipFile(new) as current, \
                tarfile.open(host, "r|gz") as source, \
                tarfile.open(stage, "w", format=tarfile.GNU_FORMAT) as target:
            old_names = set(previous.namelist())
            for entry in source:
                if entry.isdir():
                    target.addfile(entry)
                    continue
                if not entry.isfile():
                    raise ValueError(f"Unsupported SDK file type for {entry.name}")
                content = source.extractfile(entry).read()
                old_name = "nRF5_SDK_17.1.0_ddde560/" + entry.name
                if old_name in old_names:
                    old_data = previous.read(old_name)
                    new_data = current.read(entry.name)
                    if content == old_data:
                        content = new_data
                    elif old_data != new_data:
                        raise ValueError(f"Conflicting local SDK changes for {entry.name}")
                entry.size = len(content)
                target.addfile(entry, io.BytesIO(content))
        verify(stage, RESULT)
        stage.replace(output)
    finally:
        stage.unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("host", "sdk-1710", "sdk-1711", "output"):
        parser.add_argument("--" + arg, type=Path, required=True)
    args = parser.parse_args()
    convert(args.host, args.sdk_1710, args.sdk_1711, args.output)
    print(RESULT, args.output)
