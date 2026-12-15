"""Actual LCD layouts from the current firmware, including the 51 px list viewport."""
from pathlib import Path
import os
import subprocess
import tempfile
import unittest
import song12_subset

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]
APP = FW / "application/src"
MUI = APP / "mui"
U8 = FW / "components/u8g2/csrc"


def block(source, left, right):
    return source[source.index(left):source.index(right, source.index(left))]


def build(exe, src=APP):
    """Compile the real list, scrollbar and battery drawing code with host data providers."""
    def read(rel):
        return (src / rel).read_text(encoding="utf-8")
    main = read("mui/view/mui_list_view.c")
    bat = read("app/settings/scene/settings_scene_version.c")
    bar = read("app/status_bar/view/status_bar_view.c")
    parts = [
        block(bar, "static const uint8_t ble_status_bitmap", "static void chrg_callback"),
        block(bar, "static const uint8_t voltage_digits", "static void status_bar_view_on_draw"),
        block(read("mui/mui_element.c"), "void mui_element_scrollbar", "void mui_element_multiline_text"),
        block(main, "#define LIST_ITEM_HEIGHT", "static void mui_list_view_on_input"),
        block(read("bat.h"), "static inline uint8_t bat_lipo_percent", "\n}").rstrip() + "\n}",
    ]
    if "static void settings_battery_row" in bat:
        parts.append(block(bat, "static void settings_battery_row", "enum { BAT_CAL_IDLE"))
    parts.append(block(bat, "static void settings_battery_draw", "static void settings_battery_input"))
    (exe.parent / "lcd_draw.inc").write_text("\n".join(parts), encoding="utf-8")
    flags = ["-DMUI_COMMON_H", "-DMUI_U8G2_H", "-DBOARD_LCD", "-include", "stdbool.h",
             "-include", "string.h", "-include", "u8g2.h", "-DLCD_SCREEN",
             "-DPIXL_CATALOG_COMPRESSED", "-DPIXL_CATALOG_SIDECAR",
             "-I", U8, "-I", src / "mui", "-I", exe.parent, "-I", src / "amiidb", "-I", src]
    if os.environ.get("PIXL_SANITIZE") == "1":
        flags += ["-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-no-pie"]
    sources = [U8 / (name + ".c") for name in (
        "u8g2_font", "u8g2_setup", "u8g2_hvline", "u8g2_ll_hvline", "u8g2_box", "u8g2_bitmap",
        "u8g2_intersection", "u8x8_8x8")]
    sources += [src / "mui" / (name + ".c") for name in (
        "mui_canvas", "u8g2_font_profont12_tf", "u8g2_font_likeminecraft_te", "u8g2_font_siji_t_6x10")]
    sources.extend([MUI / "allmiibo_song12_de_en.c", MUI / "u8g2_font_wqy12_t_gb2312a.c",
                    src / "amiidb/db_amiibo_sidecar.c", src / "amiidb/db_game_sidecar.c",
                    HERE / "lcd_layout_app730.c"])
    subprocess.run(["gcc", "-std=c11", "-O1", "-Werror=implicit-function-declaration",
                    "-fdata-sections", "-ffunction-sections", *flags, *sources,
                    "-Wl,--gc-sections", "-o", exe], check=True)


class LcdLayout(unittest.TestCase):
    def test_font_subset(self):
        self.assertEqual(song12_subset.OUT.read_bytes(), song12_subset.render().encode("ascii"))
        self.assertLess(len(song12_subset.build()), 2700)

    def test_list_alignment_visibility_and_battery_columns(self):
        with tempfile.TemporaryDirectory() as tmp:
            exe = Path(tmp) / "lcd_layout"
            build(exe)
            subprocess.run([exe], check=True)


if __name__ == "__main__":
    unittest.main()
