"""Run real SPIFFS and native LittleFS adapters on synthetic NOR without a device."""
import argparse
from pathlib import Path
import subprocess
import tempfile

FW = Path(__file__).resolve().parents[2]
SRC = FW / "application/src"
VFS = SRC / "mod/vfs"


def run(sanitize):
    with tempfile.TemporaryDirectory() as name:
        work = Path(name)
        headers = {
            "mui_mem.h": "#include <stddef.h>\nvoid *mui_mem_malloc(size_t); void mui_mem_free(void *);",
            "nrf_log.h": "#define NRF_LOG_INFO(...)\n#define NRF_LOG_WARNING(...)\n#define nrf_log_push(x) (x)",
            "nrf_log_ctrl.h": "",
            "m-string.h": "",
            "hal_spi_flash.h": """#pragma once
#include <stddef.h>
#include <stdint.h>
#define NRF_SUCCESS 0
typedef int ret_code_t;
typedef struct { uint32_t block_size, block_count, page_size; } flash_info_t;
int hal_spi_flash_init(void); int hal_spi_flash_info(flash_info_t *);
int hal_spi_flash_read(uint32_t, void *, size_t); int hal_spi_flash_prog(uint32_t, const void *, size_t);
int hal_spi_flash_erase(uint32_t);
""",
        }
        for path, content in headers.items():
            (work / path).write_text(content + "\n")
        flags = ["gcc", "-std=c11", "-O1", "-g", "-include", "stdint.h", "-ffunction-sections",
                 "-fdata-sections", "-Wl,--gc-sections", "-DLFS_NO_MALLOC", "-DLFS_NO_DEBUG",
                 "-DLFS_NO_WARN", "-DLFS_NO_ERROR"]
        if sanitize:
            flags += ["-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-fno-omit-frame-pointer", "-no-pie"]
        components = FW / "components"
        for inc in (work, VFS, SRC / "mod", SRC / "mod/df", SRC / "mui", components / "tlsf", components / "cwalk/include", components / "spiffs/src", components / "littlefs"):
            flags += ["-I", str(inc)]
        common = [Path(__file__).with_suffix(".c"), components / "tlsf/tlsf.c", SRC / "mod/cwalk2.c", components / "cwalk/src/cwalk.c",
                  VFS / "vfs_persist.c", VFS / "vfs_meta.c"]
        for backend in ("spiffs", "lfs"):
            (work / "boards.h").write_text("#define BOARD_OLED\n#define VFS_" + backend.upper() + "_ENABLE\n")
            sources = common + [VFS / ("vfs_driver_" + backend + ".c")]
            if backend == "spiffs":
                options = ["-DPIXL_OLED_SPIFFS_POOLED_BUFFERS"]
                sources += sorted((components / "spiffs/src").glob("*.c"))
            else:
                options = []
                sources += [components / "littlefs/lfs.c", components / "littlefs/lfs_util.c"]
            binary = work / backend
            subprocess.run(flags + options + list(map(str, sources)) + ["-o", str(binary)], check=True)
            subprocess.run([str(binary)], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sanitize", action="store_true")
    run(parser.parse_args().sanitize)

