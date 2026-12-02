"""App708 changed contracts: note profiles, wording source and physical boot gesture."""
import csv
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

FW = Path(__file__).resolve().parents[2]
SRC = FW / 'application/src'


class App708Contracts(unittest.TestCase):
    def run_c(self, code, definitions=(), expect_success=True):
        with tempfile.TemporaryDirectory() as tmp:
            source, binary = Path(tmp)/'test.c', Path(tmp)/'test'
            source.write_text(code)
            result = subprocess.run(['gcc', '-std=c11', '-O2', '-Wall', '-Wextra', '-Werror',
                '-I', str(SRC), '-I', str(SRC/'amiidb'), *('-D'+d for d in definitions),
                str(source), '-o', str(binary)], capture_output=True)
            if not expect_success:
                self.assertNotEqual(result.returncode, 0)
                return result.stderr
            self.assertEqual(result.returncode, 0, result.stderr.decode())
            result = subprocess.run([str(binary)], capture_output=True)
            self.assertEqual(result.returncode, 0, result.stderr.decode())
            return result.stdout

    def test_all_note_texts_and_profile_strides(self):
        # Compare the selected LCD strings byte-for-byte, not a copied literal
        # fixture. Full host data additionally retains its existing digest test.
        code = '''#include <assert.h>
#include <stdio.h>
#include "db_link_compact.c"
int main(void) {
  _Static_assert(sizeof(db_usage_notes)/sizeof(*db_usage_notes)==111,"note count");
#ifdef PIXL_CATALOG_EN_ONLY_NOTES
  _Static_assert(sizeof(db_notes_t)==sizeof(void*),"EN-only stride");
#else
  _Static_assert(sizeof(db_notes_t)==3*sizeof(void*),"full stride");
#endif
  for(unsigned i=0;i<111;++i) {
    const char *s[]={db_note_en(&db_usage_notes[i]),db_note_cn(&db_usage_notes[i]),db_note_it(&db_usage_notes[i])};
    for(unsigned j=0;j<3;++j) {fputs(s[j],stdout);putchar(0);}
  }
}'''
        base = ('BOARD_LCD', 'PIXL_CATALOG_PACKED_LINKS')
        self.assertEqual(self.run_c(code, base), self.run_c(code, base+('PIXL_CATALOG_EN_ONLY_NOTES',)))
        full = self.run_c(code, ('PIXL_CATALOG_PACKED_LINKS',))
        self.assertGreater(len(full), len(self.run_c(code, base)))

    def test_incompatible_note_profiles_fail_compilation(self):
        for definitions in (('PIXL_CATALOG_EN_ONLY_NOTES',),
                            ('BOARD_LCD','PIXL_CATALOG_EN_ONLY_NOTES'),
                            ('BOARD_LCD','PIXL_CATALOG_PACKED_LINKS','PIXL_CATALOG_EN_ONLY_NOTES','LANGUAGE_HAS_ZH_HANS'),
                            ('BOARD_LCD','PIXL_CATALOG_PACKED_LINKS','PIXL_CATALOG_EN_ONLY_NOTES','LANGUAGE_HAS_IT_IT')):
            with self.subTest(definitions=definitions):
                self.assertIn(b'EN-only notes require', self.run_c('#include "db_header.h"\nint main(void){}', definitions, False))

    def test_v3_wording_source_matches_generated_de_en(self):
        with (FW/'data/i18n.csv').open() as stream:
            rows = csv.DictReader(stream)
            row = next(r for r in rows if list(r.values())[0]=='_L_APP_AMIIDB_NOT_SUPPORT_V3')
        for language in ('de_DE', 'en_US'):
            self.assertIn('"'+row[language]+'"', (SRC/'i18n'/f'{language}.c').read_text())
            self.assertIn('ID', row[language])
            self.assertLessEqual(max(map(len,row[language].split('\\n'))), 22)
        self.assertIn('Datei',row['de_DE'])
        self.assertIn('file',row['en_US'])

    def test_actual_boot_gesture_phases_cancellation_and_timeouts(self):
        self.run_c(r'''#include <assert.h>
#include "mod/boot_recovery_gesture.h"
static unsigned feed(boot_recovery_gesture_t *g,unsigned key,unsigned n) {
 unsigned r=0; for(unsigned i=0;i<n;++i){r=boot_recovery_gesture_step(g,key);if(r)return r;} return r;
}
int main(void){
 boot_recovery_gesture_t g={0};
 assert(!feed(&g,2,200)); assert(g.phase==1);
 assert(!feed(&g,0,4)); assert(g.phase==1);
 assert(!feed(&g,2,1)); assert(!feed(&g,0,5)); assert(g.phase==2);
 assert(!feed(&g,0,199)); assert(!feed(&g,1,20)); assert(g.phase==4);
 assert(!feed(&g,0,4)); assert(feed(&g,0,1)==BOOT_RECOVERY_SELECTED);
 for(unsigned key=0;key<8;++key){
  if(key==2) continue;
  g=(boot_recovery_gesture_t){0};
  assert(feed(&g,key,1)==BOOT_RECOVERY_CANCELLED);
 }
 for(unsigned hold=0;hold<200;++hold){g=(boot_recovery_gesture_t){0};assert(!feed(&g,2,hold));assert(feed(&g,0,1)==2);}
 g=(boot_recovery_gesture_t){0};assert(!feed(&g,2,200));assert(feed(&g,2,301)==2);
 g=(boot_recovery_gesture_t){0};assert(!feed(&g,2,200));assert(!feed(&g,0,5));assert(feed(&g,0,201)==2);
 for(unsigned key=2;key<8;++key){g=(boot_recovery_gesture_t){0};assert(!feed(&g,2,200));assert(!feed(&g,0,5));assert(feed(&g,key,1)==2);}
 for(unsigned hold=1;hold<20;++hold){g=(boot_recovery_gesture_t){0};assert(!feed(&g,2,200));assert(!feed(&g,0,5));assert(!feed(&g,1,hold));assert(feed(&g,0,1)==2);}
 g=(boot_recovery_gesture_t){0};assert(!feed(&g,2,200));assert(!feed(&g,0,5));assert(!feed(&g,1,20));assert(feed(&g,1,301)==2);
 g=(boot_recovery_gesture_t){0};assert(!feed(&g,2,200));assert(!feed(&g,0,5));assert(!feed(&g,1,20));assert(feed(&g,4,1)==2);
}''')

    def test_growth_report_readonly_and_limits(self):
        result = subprocess.run(['python3', str(FW/'scripts/catalog_growth_report.py'), '--check'], capture_output=True)
        self.assertEqual(result.returncode,0,result.stderr.decode())
        import json
        report=json.loads(result.stdout)
        self.assertEqual((report['figures'],report['notes'],report['links']),(956,111,1348))
        self.assertEqual(report['remaining_note_entries'],17)
        self.assertEqual(report['max_decoded_name_utf8_bytes'],57)

    def test_actual_early_main_path_no_key_retention_and_complete_release(self):
        import re
        source = (SRC/'main.c').read_text()
        def function(name):
            start = re.search(r'^static [^\n]+\b'+name+r'\([^;]+?\)\s*\{',source,re.M).start()
            at = source.index('{',start)+1
            depth = 1
            while depth:
                depth += (source[at]=='{')-(source[at]=='}')
                at += 1
            return source[start:at]
        prelude = r'''#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include "mod/boot_recovery_gesture.h"
typedef unsigned ret_code_t;
#define BUTTON_1 5
#define BUTTON_2 6
#define BUTTON_3 7
#define BUTTON_PULL 1
#define BUTTONS_ACTIVE_STATE 0
#define VFS_OK 0
#define NRF_SUCCESS 0
#define NRF_ERROR_INVALID_STATE 8
static unsigned tick,scenario,initial,configs,writes,begins;
static bool retained;
static int vfs_result;
static void nrf_gpio_cfg_input(unsigned pin,unsigned pull){assert(pin>=5&&pin<=7&&pull==1);configs++;}
static unsigned keys(void){
 if(scenario==1)return tick<=200?2:tick<=205?0:tick<=225?1:0;
 if(scenario==2)return tick<20?2:0;
 return initial;
}
static unsigned nrf_gpio_pin_read(unsigned pin){return (keys()&(1u<<(pin-5)))?0:1;}
static void nrf_delay_ms(unsigned ms){assert(ms==10);tick++;assert(tick<1100);}
static bool cache_read_only_requested(void){return retained;}
static void cache_request_read_only(bool value){assert(value);retained=value;writes++;}
static int vfs_packed_begin_read_only(void){begins++;return vfs_result;}
'''
        test = r'''
int main(void){
 for(initial=0;initial<8;initial++){
  if(initial==2)continue;
  tick=configs=writes=begins=0;assert(select_read_only_before_storage()==0);
  assert(tick==0&&configs==3&&!writes&&!begins&&!retained);
 }
 retained=true;configs=tick=writes=begins=0;initial=7;
 assert(select_read_only_before_storage()==0&&configs==0&&tick==0&&writes==1&&begins==1);
 vfs_result=-1;assert(select_read_only_before_storage()==8&&retained);vfs_result=0;
 retained=false;scenario=2;tick=writes=begins=0;
 assert(select_read_only_before_storage()==0&&tick==20&&!writes&&!begins&&!retained);
 scenario=1;tick=writes=begins=0;
 assert(select_read_only_before_storage()==0&&tick==230&&keys()==0&&writes==1&&begins==1&&retained);
 retained=false;scenario=0;initial=2;tick=writes=begins=0;
 assert(select_read_only_before_storage()==0&&tick==501&&!writes&&!begins&&!retained);
}'''
        self.run_c(prelude+function('boot_recovery_keys')+function('select_read_only_before_storage')+test)


if __name__ == '__main__':
    unittest.main()
