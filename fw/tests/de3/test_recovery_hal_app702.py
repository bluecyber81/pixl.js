"""Actual HAL/SPI read-only barrier with modeled registers; no device access."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
from test_spi_transactions import STUB
from test_hal_reliability import FLASH_MODEL, SRC

TEST = r'''
int main(int argc,char **argv) {
    assert(argc==2);unsigned phase=(unsigned)atoi(argv[1]);
    reset();hal_spi_bus_init();
    assert(!hal_spi_flash_writes_locked());
    if(phase&1) {
        /* Mutable negative baseline proves this model reaches real opcodes. */
        assert(operation(1)==0 && commits==1);assert(operation(2)==0 && erases==1);
    }
    commits=erases=0;
    hal_spi_flash_lock_writes();hal_spi_flash_lock_writes();
    assert(hal_spi_flash_writes_locked());
    if(phase&2)assert(hal_spi_flash_init()==0);
    if(phase&4){hal_spi_flash_sleep();assert(hal_spi_flash_init()==0);}
    assert(hal_spi_flash_writes_locked());
    if(phase&8){assert(hal_spi_flash_init()==0);stuck=true;}
    if(phase&16)fail_at=transfers+1;
    unsigned before=transfers,enters_before=enters,polls_before=polls;
    uint8_t bytes[256]={0};
    for(unsigned sector=0;sector<512;sector++) {
        assert(hal_spi_flash_prog(sector*4096,bytes,sizeof(bytes))==NRF_ERROR_FORBIDDEN);
        assert(hal_spi_flash_erase(sector*4096)==NRF_ERROR_FORBIDDEN);
    }
    assert(hal_spi_flash_prog(0,NULL,1)==NRF_ERROR_INVALID_PARAM);
    assert(hal_spi_flash_prog(255,bytes,2)==NRF_ERROR_INVALID_PARAM);
    assert(hal_spi_flash_prog(0x1000000,bytes,1)==NRF_ERROR_INVALID_PARAM);
    assert(hal_spi_flash_erase(0x1000000)==NRF_ERROR_INVALID_PARAM);
    assert(hal_spi_flash_prog(0,NULL,0)==0);
    assert(transfers==before && enters==enters_before && polls==polls_before);
    assert(!commits&&!erases&&!wrdi&&!wel);clean();
    /* A blocked write cannot consume the next read's fault or busy state. */
    int read_result=hal_spi_flash_read(0,bytes,1);
    if(phase&16)assert(read_result==77);
    else if(phase&8)assert(read_result==NRF_ERROR_TIMEOUT);
    else assert(read_result==0);
    fail_at=0;stuck=false;
    assert(hal_spi_flash_read(0,bytes,256)==0);
    flash_info_t geometry;assert(hal_spi_flash_info(&geometry)==0);
    assert(hal_spi_flash_writes_locked()&&!commits&&!erases);clean();
    printf("PASS phase %u: all 512 NOR sectors blocked before SPI; reads and lifecycle retained\n",phase);
}
'''

def run(sanitize=False, mutation=None):
    with tempfile.TemporaryDirectory(prefix='ro-hal702-') as name:
        tmp=Path(name)
        (tmp/'mock_sdk.h').write_text(STUB)
        for header in ['app_error.h','app_util_platform.h','app_timer.h','boards.h','nrfx_spim.h','nrf_delay.h',
                       'nrf_gpio.h','nrf_log.h','nrf_log_ctrl.h','nordic_common.h','nrf_drv_spi.h','nrf_error.h','nrfx.h']:
            (tmp/header).write_text('#include "mock_sdk.h"\n')
        hal=(SRC/'hal/hal_spi_flash.c').read_text()
        if mutation:
            old,new=mutation;assert old in hal;hal=hal.replace(old,new,1)
        # Relative profiling header remains disabled in this HAL-only model.
        (tmp/'hal_spi_flash.c').write_text(hal)
        body='#include "mock_sdk.h"\n#include "'+str(SRC/'hal/hal_spi_bus.c')+'"\n#include "hal_spi_flash.c"\n'
        body+=FLASH_MODEL.replace('int main(void){','void baseline_main(void){')+TEST
        (tmp/'test.c').write_text(body)
        cmd=['gcc','-DBOARD_LCD','-std=c11','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-parameter',
             '-I',str(tmp),'-I',str(SRC/'hal')]
        if sanitize:cmd+=['-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-no-pie']
        result=subprocess.run(cmd+[str(tmp/'test.c'),'-o',str(tmp/'test')],capture_output=True,text=True)
        assert not result.returncode,result.stdout+result.stderr
        rows=[]
        for phase in range(32):
            result=subprocess.run([str(tmp/'test'),str(phase)],capture_output=True,text=True,timeout=10)
            rows.append(dict(phase=phase,exitCode=result.returncode,output=result.stdout+result.stderr))
            if mutation and result.returncode:break
            assert not result.returncode,rows[-1]
        if mutation:assert any(r['exitCode'] for r in rows),'missing barrier escaped negative control'
        return rows

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--sanitize',action='store_true');args=ap.parse_args()
    report=dict(deviceAccess=False,sanitize=args.sanitize,positive=run(args.sanitize),negative=[])
    for mutation in [('if (m_writes_locked) return NRF_ERROR_FORBIDDEN;','/* missing program guard */'),
                     ('if (m_writes_locked) return NRF_ERROR_FORBIDDEN;\n#endif\n    ret_code_t result = hal_spi_flash_wait_busy',
                      '/* missing erase guard */\n#endif\n    ret_code_t result = hal_spi_flash_wait_busy'),
                     ('ret_code_t hal_spi_flash_init() {','ret_code_t hal_spi_flash_init() { m_writes_locked = false;')]:
        report['negative'].append(dict(mutation=mutation,results=run(False,mutation),detected=True))
    report['sourceHashes']={str(p.relative_to(SRC)):hashlib.sha256(p.read_bytes()).hexdigest() for p in
                            [SRC/'hal/hal_spi_flash.c',SRC/'hal/hal_spi_bus.c']}
    report['passed']=True;args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(report,indent=2)+'\n')
    print('PASS 32 lifecycle/fault combinations, 512 blocked sector writes/erases each, 3 effective negative controls')
