"""LCD 256-byte page SPI transport: actual HAL, byte/CS/AMOUNT model.

Checks aligned page reads against the legacy path, exact wire clocks and data,
readiness invalidation, SDK completion/abort guards and unchanged fallback.
No device access, elapsed-time claim, or change of storage format.
"""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import tempfile

from test_spi_transactions import STUB, function
from test_hal_reliability import FLASH_MODEL
from test_flash_read_ready_de350 import HEADERS, source as readiness_source
import test_spi_completion as sdk_completion

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]
HAL = FW / 'application/src/hal'

WIRE = r'''
static unsigned wire_pos, wire_read_bytes, read_cs, data_starts;
static unsigned tx_seen[4], rx_seen[4], short_rx_at, short_tx_at;
static uint8_t expected_byte(uint32_t address) {
    return (uint8_t)((address * 73u) ^ (address >> 8) ^ (address >> 16));
}
'''

# Keep the existing NOR/IRQ lifecycle mock, replacing only the wire-transfer
# response. Count clocks, not RX bytes (command bytes have undefined RX data).
MODEL = FLASH_MODEL.split('int main(void){', 1)[0]
MODEL = MODEL.replace('selected=true;command=0;payload=false;',
                      'selected=true;command=0;payload=false;wire_pos=0;')
MODEL = MODEL.replace('command=transfers=enters=exits=0;',
                      'command=transfers=enters=exits=0;\n'
                      '    wire_pos=wire_read_bytes=read_cs=data_starts=short_rx_at=short_tx_at=0;')
old_transfer = function(MODEL, 'nrfx_spim_xfer')
MODEL = MODEL.replace(old_transfer, r'''
uint32_t nrfx_spim_xfer(const nrfx_spim_t*s,const nrfx_spim_xfer_desc_t*d,uint32_t f) {
    (void)s; assert(f==NRFX_SPIM_FLAG_NO_XFER_EVT_HANDLER && masked && selected);
    assert(d->tx_length<=255 && d->rx_length<=255);
    transfers++;
    if(fail_at && transfers==fail_at) return 77;
    if(d->tx_length && !command) {
        command=d->p_tx_buffer[0];
        if(command==CMD_READ || command==CMD_PP || command==CMD_ERASE_4K) {
            assert(d->tx_length==4);
            wire_address=((uint32_t)d->p_tx_buffer[1]<<16)|((uint32_t)d->p_tx_buffer[2]<<8)|d->p_tx_buffer[3];
        }
        if(command==CMD_READ) { read_cs++; data_starts=0; }
    } else if(d->tx_length && command==CMD_PP) payload=true;
    unsigned clocks=d->tx_length>d->rx_length?d->tx_length:d->rx_length;
    if(command==CMD_READ) {
        assert(!stuck && !busy_left);
        assert(data_starts<4 && (wire_pos==0 || !d->tx_length));
        tx_seen[data_starts]=d->tx_length; rx_seen[data_starts]=d->rx_length;
        data_starts++;
        for(unsigned i=0;i<d->rx_length;i++) {
            unsigned clock=wire_pos+i;
            d->p_rx_buffer[i]=clock<4?0xc7:expected_byte(wire_address+clock-4);
        }
        wire_read_bytes+=clocks;
    } else if(d->rx_length) {
        unsigned value=0;
        if(command==CMD_RDSR1){polls++;ticks=(ticks+tick_step)&0xffffffu;value=wel?FLASH_STATUS_WEL:0;
            if(stuck||busy_left){value|=FLASH_STATUS_BUSY;if(busy_left)busy_left--;}}
        memset(d->p_rx_buffer,value,d->rx_length);
        if(command==CMD_JEDEC_ID&&d->rx_length==3)memcpy(d->p_rx_buffer,jedec_id,sizeof jedec_id);
    }
    wire_pos+=clocks;
    s->p_reg->TXD.AMOUNT=d->tx_length-(short_tx_at==transfers && d->tx_length?1u:0u);
    s->p_reg->RXD.AMOUNT=d->rx_length-(short_rx_at==transfers && d->rx_length?1u:0u);
    s->p_reg->events[NRF_SPIM_EVENT_END]=true;
    return NRF_SUCCESS;
}
''')
assert MODEL.count('uint32_t nrfx_spim_xfer(') == 1

MAIN = r'''
#if defined(BOARD_LCD) && defined(PIXL_LCD_PAGE_READ_DUPLEX)
#define FAST 1
#else
#define FAST 0
#endif
static void check_read(uint32_t address, unsigned size, bool full) {
    uint8_t buffer[258];memset(buffer,0xa5,sizeof buffer);
    unsigned before=wire_read_bytes,cs=read_cs;
    assert(hal_spi_flash_read(address,buffer+1,size)==NRF_SUCCESS);clean();
    assert(buffer[0]==0xa5 && buffer[size+1]==0xa5);
    for(unsigned i=0;i<size;i++)assert(buffer[i+1]==expected_byte(address+i));
    assert(wire_address==address && wire_read_bytes-before==size+4 && read_cs-cs==1);
    if(full && FAST) {
        assert(data_starts==2 && tx_seen[0]==4 && rx_seen[0]==8);
        assert(tx_seen[1]==0 && rx_seen[1]==252);
    }else{
        assert(data_starts==1+(size+127)/128 && tx_seen[0]==4 && rx_seen[0]==0);
        if(size)assert(tx_seen[1]==0 && rx_seen[1]==(size>128?128:size));
    }
}
int main(void) {
    reset();assert(operation(0)==0);clean();check_read(0,256,true);
    check_read(0x123400,256,true);check_read(0xffff00,256,true);
    check_read(1,256,false);check_read(0,252,false);
    /* RX-only 252 bytes also fits a single DMA transfer in the fallback.
     * This size is intentionally excluded above in the actual page test. */
    return 0;
}
'''
# The bus optimization applies to RX-only length 252 on FLASH_CS, also for
# legacy 252-byte reads. Check that specific fallback without claiming it
# uses the page helper, and leave all other fallback lengths unchanged.
MAIN = MAIN.replace('assert(data_starts==1+(size+127)/128 && tx_seen[0]==4 && rx_seen[0]==0);\n        if(size)assert(tx_seen[1]==0 && rx_seen[1]==(size>128?128:size));',
'''assert(data_starts==(FAST && size==252?2:1+(size+127)/128) && tx_seen[0]==4 && rx_seen[0]==0);
        if(size)assert(tx_seen[1]==0 && rx_seen[1]==(FAST && size==252?252:size>128?128:size));''')
MAIN = MAIN.replace('    /* RX-only 252 bytes also fits a single DMA transfer in the fallback.\n     * This size is intentionally excluded above in the actual page test. */\n    return 0;', r'''
    check_read(0,2,false);check_read(0,16,false);check_read(0,127,false);
    check_read(0,128,false);check_read(0,129,false);check_read(0,255,false);
    /* Fail every read DMA phase independently, including short AMOUNTs.
     * No partial transaction may be accepted, and readiness must be rechecked. */
    for(unsigned phase=1;phase<=(FAST?2:3);phase++) {
        reset();check_read(0,256,true);uint8_t out[258];memset(out,0xa5,sizeof out);
        unsigned before=polls;fail_at=transfers+phase;
        assert(hal_spi_flash_read(256,out+1,256)==77);clean();assert(!m_read_ready);
        assert(out[0]==0xa5 && out[257]==0xa5);
        fail_at=0;check_read(256,256,true);assert(polls==before+1);
        if(phase>1 || FAST) {
            before=polls;short_rx_at=transfers+phase;
            assert(hal_spi_flash_read(256,out+1,256)==NRF_ERROR_DATA_SIZE);clean();assert(!m_read_ready);
            short_rx_at=0;check_read(256,256,true);assert(polls==before+1);
        }
    }
    reset();check_read(0,256,true);uint8_t out[256];unsigned before=polls;
    short_tx_at=transfers+1;
    assert(hal_spi_flash_read(0,out,256)==NRF_ERROR_DATA_SIZE);clean();assert(!m_read_ready);
    short_tx_at=0;check_read(0,256,true);assert(polls==before+1);
    /* Invalid address/size stays rejected without clocking the bus. */
    unsigned started=transfers;assert(hal_spi_flash_read(0xffff01,out,256)==NRF_ERROR_INVALID_PARAM);
    assert(hal_spi_flash_read(0,NULL,256)==NRF_ERROR_INVALID_PARAM && transfers==started);
    reset();
    for(unsigned i=0;i<4096;i++)check_read(i*256u,256,true);
    #ifdef BOARD_LCD
    const unsigned status_starts=1;
#else
    const unsigned status_starts=2;
#endif
    assert(polls==1 && transfers==status_starts+4096u*(FAST?2u:3u));
    assert(wire_read_bytes==4096u*260u && read_cs==4096 && !commits && !erases && !wrdi);
    printf("PASS page wire model: fast=%u reads=4096 readBytes=1048576 readClocksBytes=%u dmaStarts=%u statusPolls=%u\n",
           FAST,wire_read_bytes,transfers,polls);
    return 0;''')


def run(cmd, expected=0):
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if p.returncode != expected:
        raise AssertionError(f'{cmd}\nexit {p.returncode}, expected {expected}\n{p.stdout}\n{p.stderr}')
    if p.stdout.strip(): print(p.stdout.strip())
    return p


def main():
    cc = shutil.which('gcc'); assert cc
    with tempfile.TemporaryDirectory(prefix='pixl-page-duplex-') as tmp:
        folder = Path(tmp)
        (folder/'mock_sdk.h').write_text(STUB)
        for header in HEADERS:
            (folder/header).write_text('#include "mock_sdk.h"\n')
        include_hal = ''.join('#include "'+(HAL/n).as_posix()+'"\n' for n in ('hal_spi_bus.c','hal_spi_flash.c'))
        common = [cc,'-std=c11','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-parameter',
                  '-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-no-pie','-I',str(folder)]
        c=folder/'wire.c'; c.write_text('#include "mock_sdk.h"\n'+WIRE+include_hal+MODEL+MAIN)
        for name,flags in [('legacy',['-DBOARD_LCD']),('lcd',['-DBOARD_LCD','-DPIXL_LCD_PAGE_READ_DUPLEX']),
                           ('oled',['-DPIXL_LCD_PAGE_READ_DUPLEX'])]:
            exe=folder/name; run(common+flags+[str(c),'-o',str(exe)]); run([str(exe)])
        # Execute the existing exhaustive readiness and interleaving model
        # with the new compile flag (rather than only the legacy path).
        ready=readiness_source(FW).replace('transfers==12289','transfers==8193').replace(
            'for(unsigned n=1;n<=3;n++) {','for(unsigned n=1;n<=2;n++) {')
        c=folder/'ready.c'; c.write_text(ready)
        exe=folder/'ready'; run(common+['-DBOARD_LCD','-DPIXL_LCD_PAGE_READ_DUPLEX',str(c),'-o',str(exe)])
        run([str(exe)]);run([str(exe),'stream'])
        # Exercise the actual pinned nrfx SDK transfer functions, incl. 252
        # RX-only, all completion/timeout cases, and fatal reset fallback.
        pins=json.loads((sdk_completion.SDK/'pins.json').read_text());pieces=[]
        for name,digest in pins['functions'].items():
            data=(sdk_completion.SDK/(name+'.c.inc')).read_bytes()
            assert hashlib.sha256(data).hexdigest()==digest
            pieces.append(data.decode())
        sdk_model=sdk_completion.MODEL.replace('/* ACTUAL_SDK */','\n'.join(pieces)).replace(
            '129,205,256,540','129,205,252,256,540').replace(
            'mode=NO_END;if(case_id==7)', 'mode=NO_END;if(case_id==7)')
        # In cases exercising RX timeouts/short counts use the optimized
        # transfer length; keep TX-short cases and SDK BUSY cases unchanged.
        sdk_model=sdk_model.replace('assert(transaction(4,16)==NRF_ERROR_TIMEOUT);','assert(transaction(0,252)==NRF_ERROR_TIMEOUT);')
        c=folder/'sdk.c';c.write_text('#define MOCK_SPIM_CUSTOM_EVENTS 1\n#include "mock_sdk.h"\n'+
            '#include "'+(HAL/'hal_spi_bus.c').as_posix()+'"\n'+sdk_model)
        exe=folder/'sdk'; run(common+['-DBOARD_LCD','-DPIXL_LCD_PAGE_READ_DUPLEX',str(c),'-o',str(exe)])
        for case in range(11): run([str(exe),str(case)])
        run([str(exe),'11'],86)
    print('PASS LCD fast-page, legacy/OLED, readiness, pinned SDK completion; ASan/UBSan; no hardware timing')

if __name__=='__main__':main()
