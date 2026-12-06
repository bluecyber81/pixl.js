"""Build and run the littlefs regression against the project's pinned submodule."""

import argparse
import os
from pathlib import Path
import subprocess
import tempfile


HERE = Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=HERE.parents[2],
                        help="pixl.js checkout containing fw/components/littlefs")
    parser.add_argument("--cc", default=os.environ.get("CC", "gcc"),
                        help="path or name of a GCC-compatible host C compiler")
    args = parser.parse_args()
    lfs = args.source.resolve() / "fw" / "components" / "littlefs"
    sources = [lfs / "lfs.c", lfs / "lfs_util.c", lfs / "bd" / "lfs_rambd.c"]
    if not all(path.is_file() for path in sources):
        parser.error("Initialize the source checkout's submodule with "
                     "'git submodule update --init -- fw/components/littlefs'.")

    with tempfile.TemporaryDirectory(prefix="allmiibo-lfs-") as tmp:
        executable = Path(tmp) / ("lfs_retry.exe" if os.name == "nt" else "lfs_retry")
        subprocess.run([args.cc, "-std=c11", "-O1", "-DLFS_NO_DEBUG", "-DLFS_NO_WARN",
                        "-DLFS_NO_ERROR", "-I", str(lfs), str(HERE / "lfs_retry.c"),
                        *map(str, sources), "-o", str(executable)], check=True)
        subprocess.run([str(executable)], check=True)


if __name__ == "__main__":
    main()
