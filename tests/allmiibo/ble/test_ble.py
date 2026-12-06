"""Run the PixLink connection, Nordic MTU and file-protocol DFU host tests."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import tempfile


HERE = Path(__file__).resolve().parent


def extract_handler(source, name):
    """Select one complete top-level function, preserving its firmware code."""
    pattern = rf"^(?:static )?(?:void|uint8_t) {name}\([^;{{}}]+\)\s*\{{.*?^\}}"
    matches = re.findall(pattern, source.read_text(encoding="utf-8"), re.MULTILINE | re.DOTALL)
    if len(matches) != 1:
        raise ValueError(f"{source}: expected exactly one definition of {name}")
    return matches[0]


def run(root, compiler):
    application = root / "fw/application"
    modules = application / "src/mod"
    with tempfile.TemporaryDirectory(prefix="pixl-ble-") as directory:
        build = Path(directory)
        for file, name in (
            ("ble/ble_control_plane.c", "on_ble_evt"),
            ("ble/ble_control_plane.c", "cp_pending_flush"),
            ("ble/ble_main.c", "gatt_evt_handler"),
            ("df/df_proto_info.c", "df_proto_handler_info_enter_dfu"),
        ):
            (build / f"{name}.inc").write_text(
                extract_handler(modules / file, name), encoding="utf-8"
            )
        binary = build / ("ble.exe" if os.name == "nt" else "ble")
        subprocess.run(
            [compiler, "-std=c11", "-Wall", "-Wextra", "-Werror", "-Wno-unused-parameter",
             "-I", str(build), "-I", str(application / "config"), "-I", str(modules / "df"),
             str(HERE / "pixlink.c"), str(HERE / "mtu_dfu.c"), "-o", str(binary)],
            check=True,
        )
        subprocess.run([str(binary)], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=HERE.parents[2], help="pixl.js source root")
    parser.add_argument("--cc", default=os.environ.get("CC", "gcc"), help="C11 compiler executable")
    args = parser.parse_args()
    run(args.source.resolve(), args.cc)
