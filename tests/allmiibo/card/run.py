"""Compile and exercise the checkout's card-save transaction with an in-memory FDS."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import tempfile


HERE = Path(__file__).resolve().parent


def definition(source, name):
    # These firmware files put the terminating brace of a function in column 1.
    # Exclude declarations and refuse ambiguous definitions after a source change.
    pattern = rf"^(?:static\s+)?(?:int|void|bool)\s+{name}\s*\([^;{{}}]*\)\s*\{{.*?^\}}"
    matches = re.findall(pattern, source, flags=re.MULTILINE | re.DOTALL)
    if len(matches) != 1:
        raise ValueError(f"Expected one definition of {name}, found {len(matches)}")
    return matches[0]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=HERE.parents[2],
                        help="pixl.js checkout containing fw/")
    args = parser.parse_args()
    rfid = args.source.resolve() / "fw/components/chameleon-ultra/firmware/application/src/rfid"
    tag = rfid / "nfctag"
    if not (tag / "tag_emulation.c").is_file():
        parser.exit(2, "Missing Chameleon sources. From the selected checkout run:\n"
                    "  git submodule update --init -- fw/components/chameleon-ultra\n")
    mf1 = (tag / "hf/nfc_mf1.c").read_text(encoding="utf-8")
    save = (tag / "tag_emulation.c").read_text(encoding="utf-8")
    with tempfile.TemporaryDirectory(prefix="pixl-card-save-") as tmp:
        work = Path(tmp)
        for header in ("netdata.h", "utils.h"):
            (work / header).write_text("/* No radio/SDK calls in these functions. */\n")
        (work / "app_util.h").write_text(
            "#define PACKED __attribute__((packed))\n"
            "#define STATIC_ASSERT(expr) _Static_assert(expr, #expr)\n")
        (work / "mf1_functions.inc").write_text("\n".join(definition(mf1, name) for name in (
            "get_block_max_by_tag_type", "get_information_size_by_tag_type",
            "nfc_tag_mf1_data_savecb")), encoding="utf-8")
        (work / "save_function.inc").write_text(definition(save, "save_data_by_tag_type"), encoding="utf-8")
        exe = work / ("card_save.exe" if os.name == "nt" else "card_save")
        cc = os.environ.get("CC") or "gcc"
        flags = ["-std=c11", "-O1", "-fshort-enums"]
        if "mingw" in subprocess.check_output([cc, "-dumpmachine"], text=True).lower():
            flags.append("-mno-ms-bitfields")
        subprocess.run([cc, *flags, "-I", str(work), "-I", str(tag), "-I", str(rfid),
                        str(HERE / "card_save.c"), str(rfid / "crc_utils.c"), "-o", str(exe)], check=True)
        return subprocess.run([str(exe)]).returncode


if __name__ == "__main__":
    raise SystemExit(main())
