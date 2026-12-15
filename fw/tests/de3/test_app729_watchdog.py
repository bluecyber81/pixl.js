"""Exercise the LCD watchdog against mock registers, without resetting a device."""

import subprocess
import tempfile
import unittest
from pathlib import Path


SRC = Path(__file__).resolve().parents[2] / "application/src"

# Only the fields used by app_wdt.h. Values match nrf52_bitfields.h.
NRF_H = r"""
#include <stdint.h>
typedef struct {
    uint32_t RUNSTATUS, CONFIG, CRV, RREN, TASKS_START, RR[8];
} registers_t;
static volatile registers_t wdt;
#ifndef OMIT_WDT
#define NRF_WDT (&wdt)
#endif
#define WDT_RUNSTATUS_RUNSTATUS_Msk 1u
#define WDT_RREN_RR0_Msk 1u
#define WDT_CONFIG_HALT_Pos 3u
#define WDT_CONFIG_HALT_Pause 0u
#define WDT_CONFIG_SLEEP_Pos 0u
#define WDT_CONFIG_SLEEP_Run 1u
#define WDT_RR_RR_Reload 0x6E524635u
"""

HARNESS = r"""
#include <assert.h>
#include "mod/app_wdt.h"

int main(void) {
    /* A mock does not autonomously start counting or change RUNSTATUS. */
    wdt.RUNSTATUS = INITIAL_STATUS;
    wdt.CONFIG = 8;
    wdt.CRV = 123456;
    wdt.RREN = 3;
    for (unsigned i = 0; i < 8; ++i) wdt.RR[i] = i;
    app_wdt_start();
    assert(wdt.RUNSTATUS == INITIAL_STATUS);
    if (EXPECT_START) {
        assert(wdt.CONFIG == 1);  /* Run in CPU sleep, pause on debugger halt. */
        assert(wdt.CRV == 180u * 32768u - 1u);
        assert(wdt.RREN == 1);
        assert(wdt.TASKS_START == 1);
    } else {
        assert(wdt.CONFIG == 8 && wdt.CRV == 123456);
        assert(wdt.RREN == 3 && wdt.TASKS_START == 0);
    }
    assert(wdt.RR[0] == (EXPECT_FEED ? 0x6E524635u : 0u));
    for (unsigned n = 1; n <= 3; ++n) {
        wdt.RR[0] = n;
        app_wdt_feed();
        assert(wdt.RR[0] == (EXPECT_FEED ? 0x6E524635u : n));
    }
    for (unsigned i = 1; i < 8; ++i) assert(wdt.RR[i] == i);
    return 0;
}
"""


class WatchdogRegisters(unittest.TestCase):
    def exercise(self, *macros, status=0, start=False, feed=False, reject=False):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "nrf.h").write_text(NRF_H)
            exe = root / "test_wdt"
            args = ["gcc", "-std=c11", "-Wall", "-Wextra", "-Werror", "-O2",
                    "-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-no-pie",
                    f"-I{root}", f"-I{SRC}", f"-DINITIAL_STATUS={status}",
                    f"-DEXPECT_START={int(start)}", f"-DEXPECT_FEED={int(feed)}",
                    *(f"-D{name}" for name in macros), "-x", "c", "-", "-o", str(exe)]
            build = subprocess.run(args, input=HARNESS, capture_output=True, text=True)
            if reject:
                self.assertNotEqual(build.returncode, 0)
                self.assertIn("NRF_WDT missing in the firmware build", build.stderr)
                return
            self.assertEqual(build.returncode, 0, build.stderr)
            subprocess.run([exe], check=True)

    def test_lcd_cold_start_and_repeated_feed(self):
        self.exercise("BOARD_LCD", "SOFTDEVICE_PRESENT", start=True, feed=True)

    def test_lcd_running_watchdog_only_reload(self):
        self.exercise("BOARD_LCD", "SOFTDEVICE_PRESENT", status=1, feed=True)

    def test_non_lcd_does_not_touch_registers(self):
        self.exercise("SOFTDEVICE_PRESENT")

    def test_lcd_host_stub_without_hardware(self):
        self.exercise("BOARD_LCD", "OMIT_WDT")

    def test_lcd_firmware_cannot_silently_omit_watchdog(self):
        self.exercise("BOARD_LCD", "SOFTDEVICE_PRESENT", "OMIT_WDT", reject=True)


if __name__ == "__main__":
    unittest.main()
