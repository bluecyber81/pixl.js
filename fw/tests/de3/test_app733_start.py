"""Verify the exact PXST marker code from df_proto_info.c, without a radio."""
import os
from pathlib import Path
import tempfile
import subprocess
import unittest

class StartMarker733(unittest.TestCase):
    def test_application_marker_is_optional_and_stable(self):
        src=(Path(__file__).resolve().parents[2]/'application/src/mod/df/df_proto_info.c').read_text()
        self.assertIn('case 8: ready = lcd_startup_with_marker',src)
        self.assertIn('case 4: ready = runtime_diag_startup_profile_snapshot',src)
        fn=src.split('static bool lcd_startup_with_marker',1)[1].split('\n}',1)[0]
        code='''#include <assert.h>
#include <stdint.h>
#include <stdbool.h>
#include <string.h>
#define NRF_SUCCESS 0
#define STARTUP_PROFILE_DIAG_SIZE 112u
static int calls;
static bool ready;
static bool runtime_diag_startup_profile_snapshot(uint8_t *o, size_t n) {
    assert(n>=112); memset(o,0x55,112); return ready;
}
static unsigned sd_rand_application_vector_get(uint8_t *v,uint8_t n) {
    assert(n==8); ++calls;
    memset(v, calls==2 ? 0 : 0x9a, n);
    return calls==1 ? 1:0;
}
static bool lcd_startup_with_marker'''+fn+'''
}
int main(void){
    uint8_t out[121]={0}; out[120]=0xbc;
    assert(!lcd_startup_with_marker(out,119) && !out[0]);
    assert(!lcd_startup_with_marker(out,120) && calls==0);
    ready=true;
    for(int t=0;t<6;t++){
        assert(lcd_startup_with_marker(out,120));
        assert(out[4]==6 && out[5]==120 && out[120]==0xbc && out[111]==0x55);
        for(int i=112;i<120;i++)assert(out[i]==(t>=2?0x9a:0));
        assert(calls==(t<2?t+1:3));
        memset(out,0xcc,120);
    }
    return 0;
}'''
        arm=os.environ.get('PIXL_ARM32')=='1'
        flags=['-static'] if arm else ['-fsanitize=address,undefined','-fno-sanitize-recover=all','-no-pie']
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/'test'
            subprocess.run(['arm-linux-gnueabihf-gcc' if arm else 'gcc','-x','c','-std=c11','-Wall','-Wextra','-Werror',*flags,'-o',str(out),'-'],input=code,text=True,check=True)
            subprocess.run((['qemu-arm'] if arm else [])+[str(out)],check=True,timeout=10)
