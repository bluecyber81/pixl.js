"""Actual NTAG/MF0 write-mode command, save and transition contracts.

Extracts the real write/increment handlers, save callback and mode
setter/getter from nfc_mf0_ntag.c. Page geometry, lock state and the 14A TX
channel are deterministic mocks. Offline only; no NFC RF or device access.
"""
from pathlib import Path
import unittest

from root_host import FW
from test_chameleon_state_load import definition
from test_chameleon_factory_errors_de349 import compile_actual


class NtagWriteModeTests(unittest.TestCase):
    def test_actual_command_save_and_transition_contracts(self):
        tag_dir = FW/'components/chameleon-ultra/firmware/application/src/rfid/nfctag'
        text = (tag_dir/'hf/nfc_mf0_ntag.c').read_text(encoding='utf8')
        names = [('handle_write_command', 'int'),
                 ('handle_incr_cnt_command', 'void'),
                 ('nfc_tag_mf0_ntag_data_savecb', 'int'),
                 ('nfc_tag_mf0_ntag_set_write_mode', 'void'),
                 ('nfc_tag_mf0_ntag_get_write_mode', 'nfc_tag_mf0_ntag_write_mode_t')]
        functions = '\n'.join(definition(text, name, ret) for name, ret in names)
        end = text.index('nfc_tag_mf0_ntag_information_max_t;') + len('nfc_tag_mf0_ntag_information_max_t;')
        begin = text.rfind('typedef struct ', 0, end)
        code = Path(__file__).with_suffix('.c.in').read_text(encoding='utf8')
        code = code.replace('@MAX_TYPE@', text[begin:end]).replace('@FUNCTIONS@', functions)
        compile_actual(self, code, tag_dir)


if __name__ == '__main__':
    unittest.main()