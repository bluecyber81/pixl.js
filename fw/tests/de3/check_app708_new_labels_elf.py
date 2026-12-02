"""Measure changed App708 DE/EN labels with the actual linked font and wrapper."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import struct
from lcd_device_model import Model


def verify(build):
    model = Model(build / 'pixljs.out', build / 'pixljs.bin')
    symbols = model.symbols
    scratch = symbols['__HeapBase']
    model.gpio = 1 << 27
    model.call('mui_mem_init')
    framebuffer = model.call('mui') + 4
    model.call('u8g2_SetFont', framebuffer, symbols['u8g2_font_wqy12_t_gb2312a'])
    canvas = scratch + 256
    model.cpu.mem_write(canvas, struct.pack('<IBBBB', framebuffer, 0, 0, 128, 64))
    font = model.call('mui_canvas_current_font_height', canvas)
    ids = re.findall(r'^\s*(_L_\w+),', (Path(__file__).parents[2] / 'application/src/i18n/string_id.h').read_text(), re.M)
    layout = next(name for name in symbols if name.startswith('mui_element_text_layout.'))
    rows = []

    def height(width, pointer):
        # AAPCS: the 4-byte result returns width/height in R0. Arguments5..7
        # follow the four registers on a modeled, valid aligned call stack.
        top = model.top
        model.top -= 16
        model.cpu.mem_write(model.top, struct.pack('<III', 0, pointer, 0))
        try:
            return model.call(layout, canvas, 0, 0, width) >> 16
        finally:
            model.top = top

    for language in (0, 1):
        model.call('setLanguage', language)
        for identifier, width in (('_L_APP_AMIIDB_NOT_SUPPORT_V3', 128),
                                  ('_L_APP_SET_QUICK_MENU', 115), ('_L_APP_SET_QUICK_LIMIT', 112)):
            pointer = model.call('getLangString', ids.index(identifier))
            text = bytes(model.cpu.mem_read(pointer, 160)).split(b'\0', 1)[0].decode()
            ink_widths = []
            for line in text.split('\n'):
                model.cpu.mem_write(scratch, line.encode() + b'\0')
                ink_widths.append(model.call('mui_canvas_get_utf8_width', canvas, scratch))
                for char in set(line):
                    assert model.call('u8g2_font_get_glyph_data', framebuffer, ord(char)), (char, line)
            wrapped = height(width, pointer)
            if identifier.endswith('_V3'):
                assert max(ink_widths) <= 128 and wrapped - font < 64 - 3 * font - 4, (text, ink_widths, wrapped)
                assert height(112, pointer) <= (64 - 6) // font * font, 'toast text exceeds its bounded viewport'
            else:
                assert max(ink_widths) <= width and wrapped == font, (text, ink_widths, wrapped)
            rows.append(dict(language=('de', 'en')[language], id=identifier, text=text,
                             lineInkWidthsPixels=ink_widths, availableWidthPixels=width,
                             wrappedHeightPixels=wrapped, fontHeightPixels=font, allGlyphsPresent=True))
    return dict(passed=True, binarySha256=hashlib.sha256((build / 'pixljs.bin').read_bytes()).hexdigest(),
                labels=rows, deviceAccess=False,
                scope='Actual linked DE/EN lookup, WQY12 glyph/width and auto-wrap; V3 message box and toast fit. '
                      'Quick-menu settings label and limit hint fit. No physical display test.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build', type=Path)
    parser.add_argument('--json', type=Path, required=True)
    args = parser.parse_args()
    result = verify(args.build)
    args.json.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
    print('PASS6 linked DE/EN labels: glyphs, widths, V3 dialog/toast wrapping, quick menu and pin limit')
