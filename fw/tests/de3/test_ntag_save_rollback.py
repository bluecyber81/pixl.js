"""Real save_data_by_tag_type NTAG Shadow transition rollback contracts."""
from pathlib import Path
import unittest

from root_host import FW
from test_chameleon_state_load import definition
from test_chameleon_factory_errors_de349 import compile_actual


class NtagSaveRollbackTests(unittest.TestCase):
    def test_actual_save_transaction_rollback(self):
        tag_dir = FW/'components/chameleon-ultra/firmware/application/src/rfid/nfctag'
        tag = (tag_dir/'tag_emulation.c').read_text(encoding='utf8')
        ntag = (tag_dir/'hf/nfc_mf0_ntag.c').read_text(encoding='utf8')
        code = Path(__file__).with_suffix('.c.in').read_text(encoding='utf8')
        header = (tag_dir/'hf/nfc_mf1.h').read_text(encoding='utf8').replace('#include "netdata.h"', '').replace('"nfc_14a.h"', '"hf/nfc_14a.h"')
        header += '\n#include "hf/nfc_mf0_ntag.h"\n'
        code = code.replace('@HEADER@', header)
        code = code.replace('@CRC@', (tag_dir.parent/'crc_utils.c').read_text(encoding='utf8').replace('#include "crc_utils.h"', ''))
        # Deliberate rename for the temporary extracted harness: the NTAG size
        # helper is replaced by a fixed sentinel, everything else is actual.
        savecb = definition(ntag, 'nfc_tag_mf0_ntag_data_savecb', 'int')
        self.assertIn('get_information_size_by_tag_type', savecb)
        code = code.replace('@SAVECB@', savecb.replace('get_information_size_by_tag_type', 'ntag_information_size'))
        code = code.replace('@SAVE@', definition(tag, 'save_data_by_tag_type', 'bool'))
        compile_actual(self, code, tag_dir)


if __name__ == '__main__':
    unittest.main()