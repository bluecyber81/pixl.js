"""App726 host checks: charge estimate, per-device calibration, deep-discharge counter,
display-reset boot gesture, watchdog and source wiring. No device access."""

import re
import subprocess
import tempfile
import unittest
from pathlib import Path


SRC = Path(__file__).resolve().parents[2] / "application/src"

HARNESS = r'''#include <stdio.h>
#include "bat.h"
#include "mod/boot_recovery_gesture.h"

static unsigned run_reset(const unsigned *keys, unsigned n, unsigned hold) {
    boot_display_reset_t g = {0};
    unsigned r = BOOT_RECOVERY_PENDING, i = 0, t;
    for (t = 0; t < hold && r == BOOT_RECOVERY_PENDING; ++t) r = boot_display_reset_step(&g, keys[0]);
    for (i = 1; i < n && r == BOOT_RECOVERY_PENDING; ++i)
        for (t = 0; t < 10 && r == BOOT_RECOVERY_PENDING; ++t) r = boot_display_reset_step(&g, keys[i]);
    for (t = 0; t < 400 && r == BOOT_RECOVERY_PENDING; ++t) r = boot_display_reset_step(&g, keys[n - 1]);
    return r;
}

int main(void) {
    for (unsigned mv = 2500; mv <= 4600; ++mv) printf("p %u %u\n", mv, (unsigned)bat_lipo_percent((uint16_t)mv));
    static const unsigned cases[][3] = {{12758, 3912, 3820}, {12758, 3820, 3820}, {12758, 3000, 3820},
                                        {12758, 4000, 3700}, {14034, 3600, 3800}, {11482, 3800, 3600},
                                        {12758, 0, 3800}, {12758, 3800, 0}, {0, 3800, 3800}, {12758, 7000, 3800}};
    for (unsigned i = 0; i < sizeof(cases) / sizeof(cases[0]); ++i)
        printf("c %u %u %u %u\n", cases[i][0], cases[i][1], cases[i][2],
               (unsigned)bat_lipo_calibrated_num(cases[i][0], cases[i][1], cases[i][2]));
    uint8_t c = 0;
    for (unsigned i = 0; i < 40; ++i) c = bat_low_count_step(c, true, false, 3290);
    printf("l sat %u\n", c);
    printf("l reset_charging %u\n", bat_low_count_step(c, true, true, 3290));
    printf("l reset_high %u\n", bat_low_count_step(c, true, false, 3300));
    printf("l reset_cr2032 %u\n", bat_low_count_step(c, false, false, 2000));
    printf("l reset_zero %u\n", bat_low_count_step(c, true, false, 0));
    printf("l first %u\n", bat_low_count_step(0, true, false, 3299));
    const unsigned both = BOOT_DISPLAY_RESET_KEYS, L = BOOT_RECOVERY_LEFT, C = BOOT_RECOVERY_CENTER,
                   R = BOOT_RECOVERY_RIGHT;
    const unsigned ok[] = {both, L, 0}, ok2[] = {both, 0}, right[] = {both, both | R, 0},
                   stuck[] = {both, both}, other[] = {both, R};
    printf("g ok %u\n", run_reset(ok, 3, 300));
    printf("g ok_direct %u\n", run_reset(ok2, 2, 300));
    printf("g short_hold %u\n", run_reset(ok2, 2, 299));
    printf("g right_on_release %u\n", run_reset(right, 3, 300));
    printf("g never_released %u\n", run_reset(stuck, 2, 300));
    printf("g right_after_hold %u\n", run_reset(other, 2, 300));
    const unsigned center_only[] = {C, 0}, left_only[] = {L, 0};
    printf("g center_only %u\n", run_reset(center_only, 2, 1));
    printf("g left_only %u\n", run_reset(left_only, 2, 1));
    printf("k %u %u %u\n", BOOT_RECOVERY_PENDING, BOOT_RECOVERY_SELECTED, BOOT_RECOVERY_CANCELLED);
    return 0;
}
'''


class App726Features(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            source, program = Path(tmp) / "t.c", Path(tmp) / "t"
            source.write_text(HARNESS)
            subprocess.run(["gcc", "-std=gnu11", "-Wall", "-Wextra", "-Werror", "-fsanitize=address,undefined",
                            "-fno-sanitize-recover=all", f"-I{SRC}", str(source), "-o", str(program)], check=True)
            out = subprocess.run([str(program)], check=True, capture_output=True, text=True).stdout.splitlines()
        cls.percent, cls.cal, cls.low, cls.gesture = {}, [], {}, {}
        for line in out:
            kind, *rest = line.split()
            if kind == "p":
                cls.percent[int(rest[0])] = int(rest[1])
            elif kind == "c":
                cls.cal.append(tuple(int(v) for v in rest))
            elif kind == "l":
                cls.low[rest[0]] = int(rest[1])
            elif kind == "g":
                cls.gesture[rest[0]] = int(rest[1])
            elif kind == "k":
                cls.pending, cls.selected, cls.cancelled = (int(v) for v in rest)

    # Charge estimate
    def test_percent_is_monotonic_bounded_and_hits_the_curve_points(self):
        values = [self.percent[mv] for mv in sorted(self.percent)]
        self.assertTrue(all(0 <= v <= 100 for v in values))
        self.assertTrue(all(b >= a for a, b in zip(values, values[1:])))
        curve = [3270, 3610, 3690, 3710, 3730, 3750, 3770, 3790, 3800, 3820, 3840,
                 3850, 3870, 3910, 3950, 3980, 4020, 4080, 4110, 4150, 4200]
        for index, mv in enumerate(curve):
            self.assertEqual(self.percent[mv], 5 * index, mv)
        self.assertEqual(self.percent[2500], 0)
        self.assertEqual(self.percent[4600], 100)
        self.assertEqual(self.percent[3300], 0)  # shutdown threshold reads as empty

    # Calibration
    def test_calibration_numerator(self):
        by_inputs = {row[:3]: row[3] for row in self.cal}
        # Owner pair at the default scale: shown 3912, measured 3820.
        self.assertEqual(by_inputs[(12758, 3912, 3820)], (12758 * 3820 + 3912 // 2) // 3912)
        self.assertEqual(by_inputs[(12758, 3820, 3820)], 12758)
        self.assertEqual(by_inputs[(12758, 3000, 3820)], 0)   # +27 %: rejected
        self.assertNotEqual(by_inputs[(12758, 4000, 3700)], 0)  # -7.5 %: accepted
        self.assertEqual(by_inputs[(14034, 3600, 3800)], 0)   # above the window
        self.assertEqual(by_inputs[(11482, 3800, 3600)], 0)   # below the window
        for zero in ((12758, 0, 3800), (12758, 3800, 0), (0, 3800, 3800), (12758, 7000, 3800)):
            self.assertEqual(by_inputs[zero], 0, zero)
        for num, shown, target, result in self.cal:
            if result:
                self.assertTrue(11482 <= result <= 14034)
                self.assertLess(num * target + shown, 2 ** 32)

    def test_calibration_round_trip_moves_the_shown_value_to_the_target(self):
        num = (12758 * 3820 + 3912 // 2) // 3912
        raw = round(3912 * 10240 / 12758)
        shown_after = (raw * num + 5120) // 10240
        self.assertLessEqual(abs(shown_after - 3820), 2)

    # Deep discharge
    def test_low_counter(self):
        self.assertEqual(self.low["sat"], 30)
        self.assertEqual(self.low["first"], 1)
        for name in ("reset_charging", "reset_high", "reset_cr2032", "reset_zero"):
            self.assertEqual(self.low[name], 0, name)

    # Boot gesture
    def test_display_reset_gesture(self):
        self.assertEqual(self.gesture["ok"], self.selected)
        self.assertEqual(self.gesture["ok_direct"], self.selected)
        for name in ("short_hold", "right_on_release", "never_released", "right_after_hold",
                     "center_only", "left_only"):
            self.assertEqual(self.gesture[name], self.cancelled, name)

    # Source wiring
    def test_bat_c_wiring(self):
        code = (SRC / "bat.c").read_text()
        self.assertIn("bat_lipo_millivolts_num(raw, BAT_LIPO_SCALE)", code)
        self.assertIn("NRF_SAADC_OVERSAMPLE_8X", code)
        self.assertIn("config.burst = NRF_SAADC_BURST_ENABLED", code)
        self.assertNotIn("acq_time", code)  # acquisition time unchanged (calibration stays valid)
        self.assertIn("bat_low_count_step(low_count, lipo, !charge || !chrg.stats, voltage_mv)", code)
        self.assertIn('#define BAT_CAL_FILE "/battery.cal"', code)

    def test_main_wiring(self):
        main = (SRC / "main.c").read_text()
        self.assertLess(main.index("bat_calibration_load();"), main.index("    chrg_init();"))
        self.assertLess(main.index("display_reset_apply(err_code);"), main.index("    mui_init(p_mui);"))
        self.assertLess(main.index("app_wdt_start();"), main.index("    while (1) {"))
        loop = main[main.index("    while (1) {"):]
        self.assertIn("app_wdt_feed();", loop[:200])
        self.assertIn("app_power_poll();", loop[:200])
        driver = (SRC / "app/game/port/common/driver.c").read_text()
        self.assertIn("app_wdt_feed();", driver)
        self.assertIn("app_power_poll();", driver)
        flash = (SRC / "hal/hal_spi_flash.c").read_text()
        self.assertEqual(flash.count("if (result == NRF_SUCCESS) app_wdt_feed();"), 2)

    def test_watchdog_constants(self):
        text = (SRC / "mod/app_wdt.h").read_text()
        timeout = int(re.search(r"#define APP_WDT_TIMEOUT_S (\d+)u", text).group(1))
        self.assertEqual(timeout, 180)
        self.assertLess(timeout * 32768 - 1, 2 ** 32)
        self.assertIn("WDT_CONFIG_SLEEP_Run", text)  # anomaly 88: do not pause in sleep
        self.assertIn("WDT_CONFIG_HALT_Pause", text)
        self.assertIn("RUNSTATUS", text)

    def test_errata_182_in_scanner(self):
        scan = (SRC / "mod/ble/ble_switch2_scan.c").read_text()
        power = scan.index("NRF_RADIO->POWER = 1;")
        fix = scan.index("if (nrf52_errata_182()) *(volatile uint32_t *)0x4000173CUL |= (1UL << 10);")
        self.assertLess(power, fix)
        self.assertLess(fix - power, 400)


if __name__ == "__main__":
    unittest.main()
