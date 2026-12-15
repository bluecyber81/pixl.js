"""Exercise the production event loop against a deterministic RTC and SPI model."""
import os, subprocess, tempfile, unittest
from pathlib import Path

fw=Path(__file__).resolve().parents[2]

header = r'''
#include <stdbool.h>
#include <stdio.h>
#include <stdint.h>
#include <assert.h>
typedef unsigned nrf_spim_event_t;
static struct {void *p_reg;} m_spi;
enum {END = 0, STOPPED = 1};
static uint32_t checks, clocks, first, event_at, ticks_per_check, initial_tick, expected_event;
static bool nrf_spim_event_check(void *unused, unsigned event) {
    (void)unused;
    assert(event == expected_event);
    return ++checks >= event_at;
}
static uint32_t app_timer_cnt_get(void) {
    if (!clocks++) first=checks;
    return (initial_tick + (checks-first)*ticks_per_check)&0xffffffu;
}
static uint32_t app_timer_cnt_diff_compute(uint32_t a, uint32_t b) {
    return (a-b)&0xffffffu;
}
#define APP_TIMER_TICKS(n) ((uint32_t)(((n)*32768ull+1000u)/2000u))
'''
body = r'''
static void check_case(uint32_t evt, const char* text, uint32_t at, uint32_t advance, uint32_t start,
                       bool expected, unsigned expected_checks, unsigned reads) {
    clocks=checks=first=0;
    event_at=at;
    ticks_per_check=advance;
    initial_tick=start;
    expected_event=evt;
    bool ok=spi_wait_event(evt);
    printf("%u\t%s\t%s\t%u\t%u\t%u\n",732,evt?"STOPPED":"END",text,ok,checks,clocks);
    assert(ok==expected && checks==expected_checks && reads==clocks);
}
int main(void) {
    assert(APP_TIMER_TICKS(SPI_XFER_TIMEOUT_MS)==1638);
    assert(SPI_EVENT_POLL_LIMIT==1000000u);
    for (unsigned evt=END;evt<=STOPPED;evt++) {
        check_case(evt,"immediate",1,1,0,true,1,0);
        check_case(evt,"poll_8",8,1,0,true,8,1);
        check_case(evt,"poll_9",9,1,0,true,9,1);
        check_case(evt,"poll_10",10,1,0,true,10,2);
        check_case(evt,"poll_100",100,1,0,true,100,13);
        check_case(evt,"poll_100_rollover",100,1,0xfffff0,true,100,13);
        check_case(evt,"timeout",UINT32_MAX,1,0,false,1642,206);
        check_case(evt,"timeout_rollover",UINT32_MAX,1,0xfffff0,false,1642,206);
        check_case(evt,"timeout_first_clock",UINT32_MAX,1638,0,false,10,2);
        check_case(evt,"last_event",1642,1,0,true,1642,206);
        check_case(evt,"clock_stopped",UINT32_MAX,0,0,false,1000002,125001);
    }
    return 0;
}
'''

class SpiWaitTest(unittest.TestCase):
    def test_wait_event(self):
        config=(fw/'application/config/sdk_config.h').read_text()
        self.assertRegex(config, r'(?m)^#define APP_TIMER_CONFIG_RTC_FREQUENCY\s+1\s*$')
        text=(fw/'application/src/hal/hal_spi_bus.c').read_text()
        definitions='\n'.join(x for x in text.splitlines() if x.startswith(('#define SPI_XFER_TIMEOUT_MS ', '#define SPI_EVENT_POLL_LIMIT ')))
        fn=text[text.index('static bool spi_wait_event('):text.index('static ret_code_t spi_wait_complete(')]
        arm=os.getenv('PIXL_ARM32')=='1'
        cc='arm-linux-gnueabihf-gcc' if arm else 'gcc'
        flags=['-static'] if arm else ['-fsanitize=address,undefined','-fno-sanitize-recover=all','-no-pie']
        with tempfile.TemporaryDirectory() as work:
            src=Path(work)/'spi.c'
            src.write_text(header+definitions+'\n'+fn+body)
            exe=Path(work)/'spi'
            subprocess.run([cc,'-Wall','-Wextra','-Werror','-std=c11','-O2',*flags,src,'-o',exe],check=True,timeout=30)
            lines=subprocess.check_output((['qemu-arm'] if arm else [])+[exe],text=True,timeout=30).splitlines()
            self.assertEqual(len(lines),22)
            print('PASS 22 SPI END/STOPPED event cases incl. RTC wrap and stopped clock')
if __name__=='__main__':
    unittest.main()
