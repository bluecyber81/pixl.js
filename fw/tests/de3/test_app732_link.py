"""Compiled App732 transfer tests. Native ASan/UBSan or PIXL_ARM32=1 with qemu-arm."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

APP = Path(__file__).resolve().parents[2] / "application/src"


def block(path, start, end=None):
    text = (APP / path).read_text(encoding="utf-8")
    a = text.index(start)
    return text[a:text.index(end, a) if end else None]


def compile_probe(folder, arm):
    # Compile the actual queue, entire protocol implementation and slot callback.
    # Only the hardware, unrelated menu code and storage backends are simulated.
    tag = "ntag/ntag_emu_v2.c"
    scene = "app/amiibolink/scene/amiibolink_scene_main.c"
    units = {
        "queue": block("mod/ble/ble_work.c", "typedef struct {"),
        "tag": block(tag, "typedef struct {", "static const uint8_t NTAG215_Version")
        + block(tag, "void ntag_emu_save_failed(", "bool ntag_emu_session_used(")
        + block(tag, "static void publish_tag(", "void ntag_emu_set_uuid_only("),
        "link": block("mod/ble/ble_amiibolink.c", "#ifdef AMIIBOLINK_COMPACT_215"),
        "slots": block(scene, "static void ntag_save_error(", "static void amiibolink_scene_amiibo_detail_menu_msg_box_no_key_cb(")
        + block(scene, "static bool ntag_write_bytes(", "static bool ntag_reload_prepared(")
        + block(scene, "static bool save_link_update(", "void amiibolink_scene_main_on_enter("),
    }
    for name, text in units.items():
        (folder / (name + ".inc")).write_text(text, encoding="utf-8")
    exe = folder / "test-link"
    flags = ["-static"] if arm else ["-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-no-pie"]
    subprocess.run(["arm-linux-gnueabihf-gcc" if arm else "gcc", "-std=c11", "-O1",
                    "-Wall", "-Werror", "-fshort-enums", *flags, "-I", APP, "-I", folder,
                    Path(__file__).with_name("app732_link.c"), "-o", exe], check=True, timeout=60)
    return (["qemu-arm"] if arm else []) + [exe]


class App732Link(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        work = tempfile.TemporaryDirectory()
        cls.addClassCleanup(work.cleanup)
        cls.cmd = compile_probe(Path(work.name), os.getenv("PIXL_ARM32") == "1")

    def exercise(self, name):
        subprocess.run([*self.cmd, name], check=True, timeout=30)

    def test_sizes_overflow_and_clean_restart(self):
        self.exercise("sizes")

    def test_amiloop_rejected_final_and_indices(self):
        self.exercise("loop")

    def test_rejected_frame_and_v2_crypto_failure(self):
        self.exercise("frame")

    def test_mode_session_and_save_ownership(self):
        self.exercise("owner")


if __name__ == "__main__":
    unittest.main()
