"""Check the 12-bit battery scale from bat.h for every raw value, plus the LiPo-default settings wiring."""

import re
import subprocess
import tempfile
import unittest
from pathlib import Path


SRC = Path(__file__).resolve().parents[2] / "application/src"
CONFIG = Path(__file__).resolve().parents[2] / "application/config/sdk_config.h"


def rounded(numerator, denominator):
    return (2 * numerator + denominator) // (2 * denominator)


class BatteryScale(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        harness = '''#include <stdio.h>
#include "bat.h"
int main(void) {
    for (unsigned raw = 0; raw <= BAT_ADC_MAX; ++raw)
        printf("%u %u %u\\n", raw, (unsigned)bat_input_millivolts(raw), (unsigned)bat_lipo_millivolts(raw));
    printf("max %u num %u den %u\\n", BAT_ADC_MAX, BAT_LIPO_NUM, BAT_LIPO_DEN);
    return 0;
}
'''
        cls.rows, cls.constants = [], None
        with tempfile.TemporaryDirectory() as tmp:
            source, program = Path(tmp) / "scale.c", Path(tmp) / "scale"
            source.write_text(harness)
            subprocess.run(["gcc", "-std=gnu11", "-Wall", "-Wextra", "-Werror", "-fsanitize=address,undefined",
                            "-fno-sanitize-recover=all", f"-I{SRC}", str(source), "-o", str(program)], check=True)
            out = subprocess.run([str(program)], check=True, capture_output=True, text=True).stdout.splitlines()
        for line in out:
            if line.startswith("max"):
                cls.constants = tuple(int(v) for v in line.split()[1::2])
            else:
                cls.rows.append(tuple(int(v) for v in line.split()))

    def test_every_raw_value_matches_the_exact_rounded_scale(self):
        self.assertEqual(self.constants, (4095, 12758, 10240))
        self.assertEqual(len(self.rows), 4096)
        for raw, vdd, lipo in self.rows:
            self.assertEqual(vdd, rounded(raw * 3600, 4096), raw)
            self.assertEqual(lipo, rounded(raw * 12758, 10240), raw)

    def test_products_fit_32_bit_and_results_fit_16_bit(self):
        self.assertLess(4095 * 12758 + 10240 // 2, 2 ** 32)
        self.assertLess(4095 * 225 + 128, 2 ** 32)
        self.assertLessEqual(max(row[2] for row in self.rows), 0xFFFF)

    def test_monotonic_and_neighbours_differ_by_at_most_two_millivolts(self):
        for (_, v0, l0), (_, v1, l1) in zip(self.rows, self.rows[1:]):
            self.assertTrue(0 <= v1 - v0 <= 1 and 0 <= l1 - l0 <= 2)

    def test_owner_comparison_point_is_reproduced(self):
        # 6 Dec 2026: 3.91 V shown by the old scale (raw * 13059 / 10240) at 3.82 V measured.
        raw = min(range(4096), key=lambda r: abs(rounded(r * 13059, 10240) - 3910))
        self.assertEqual(rounded(raw * 13059, 10240), 3910)
        self.assertLessEqual(abs(self.rows[raw][2] - 3820), 1)

    def test_new_scale_is_the_old_scale_times_3820_over_3910_within_a_tenth_of_a_percent(self):
        for raw, _, lipo in self.rows[400:]:
            expected = raw * 13059 / 10240 * 3820 / 3910
            self.assertLessEqual(abs(lipo - expected), 1.0, raw)

    def test_resolution_is_12_bit_in_both_sdk_config_blocks(self):
        text = CONFIG.read_text(errors="replace")
        for name in ("NRFX_SAADC_CONFIG_RESOLUTION", "SAADC_CONFIG_RESOLUTION"):
            values = re.findall(rf"^#define {name} (\d+)\s*$", text, re.M)
            self.assertEqual(values, ["2"], name)

    def test_lcd_defaults_and_validation_use_lipo(self):
        settings = (SRC / "mod/settings.c").read_text(errors="replace")
        self.assertRegex(settings, r"#if defined\(OLED_SCREEN\) \|\| defined\(BOARD_LCD\)\s+[^#]*#define DEFAULT_BAT_MODE 1")
        self.assertIn("BOOL_VALIDATE(m_settings_data.bat_mode, DEFAULT_BAT_MODE);", settings)
        self.assertNotIn("BOOL_VALIDATE(m_settings_data.bat_mode, 0);", settings)

    def test_bat_c_uses_the_shared_scale_and_the_12_bit_limit(self):
        code = (SRC / "bat.c").read_text()
        self.assertIn("bat_lipo_millivolts_num(raw, BAT_LIPO_SCALE)", code)
        self.assertIn("bat_input_millivolts(raw)", code)
        self.assertIn("<= (nrf_saadc_value_t)BAT_ADC_MAX", code)
        self.assertNotIn("1023", code)
        self.assertNotIn("13059u", code)


if __name__ == "__main__":
    unittest.main()
