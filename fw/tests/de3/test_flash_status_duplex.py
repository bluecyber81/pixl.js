"""Byte-level status SPI regression using actual HAL, not hardware timing.

The peripheral model supplies High-Z during the command byte, then status.
Every status value, both RDSR commands, transfer errors and short DMA counts
are checked. Optional --baseline compares status/wire counts with an older
source tree. ASan/UBSan are enabled when PIXL_SANITIZE=1.
"""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile

from test_hal_reliability import FLASH_MODEL
from test_spi_transactions import STUB, function

ROOT = Path(__file__).resolve().parents[3]

WIRE = r'''
static bool fixed_status;
static uint8_t fixed_value;
static unsigned short_rx, short_tx, status_starts, wire_bytes, anomaly58;
uint32_t nrfx_spim_xfer(const nrfx_spim_t*s,const nrfx_spim_xfer_desc_t*d,uint32_t f) {
    assert(masked && selected && f==NRFX_SPIM_FLAG_NO_XFER_EVT_HANDLER);
    assert(d->tx_length<=128 && d->rx_length<=128);
    transfers++;
    if(fail_at && transfers==fail_at)return 77;
    bool command_byte = !command;
    if(d->tx_length) {
        if(command_byte) {
            command=d->p_tx_buffer[0];
            if(d->tx_length==4)
                wire_address=((uint32_t)d->p_tx_buffer[1]<<16)|((uint32_t)d->p_tx_buffer[2]<<8)|d->p_tx_buffer[3];
        } else if(command==CMD_PP)payload=true;
    }
    unsigned clocks=d->tx_length>d->rx_length?d->tx_length:d->rx_length;
    wire_bytes+=clocks;
    if(d->rx_length==1 && d->tx_length<=1)anomaly58++;
    bool status_command=command==CMD_RDSR1 || command==CMD_RDSR2;
    if(status_command) {
        status_starts++;
        assert(clocks<=2);
        if(command_byte && clocks==2) {
            assert(d->rx_length==2 && d->tx_length==2 && d->p_tx_buffer[1]==0xff);
            assert(d->p_tx_buffer!=d->p_rx_buffer);
        }
    }
    if(d->rx_length) {
        unsigned first=command_byte?1:0;
        unsigned value=0;
        if(status_command) {
            if(fixed_status)value=fixed_value;
            else {
                polls++;ticks=(ticks+tick_step)&0xffffffu;
                value=wel?FLASH_STATUS_WEL:0;
                if(stuck||busy_left){value|=FLASH_STATUS_BUSY;if(busy_left)busy_left--;}
            }
        }
        unsigned received=d->rx_length-(short_rx?1u:0u);
        for(unsigned i=0;i<received;i++)
            d->p_rx_buffer[i]=i<first?0xa7:(uint8_t)value;
        if(command==CMD_JEDEC_ID && d->rx_length==3)
            memcpy(d->p_rx_buffer,jedec_id,sizeof jedec_id);
    }
    s->p_reg->TXD.AMOUNT=d->tx_length-(short_tx && d->tx_length?1u:0u);
    s->p_reg->RXD.AMOUNT=d->rx_length-(short_rx && d->rx_length?1u:0u);
    s->p_reg->events[NRF_SPIM_EVENT_END]=true;
    return NRF_SUCCESS;
}
'''

MAIN = r'''
static void observation(void) {
    fixed_status=false;fixed_value=0;short_rx=short_tx=status_starts=wire_bytes=anomaly58=0;
    reset();
    status_starts=wire_bytes=anomaly58=0;
}
int main(int argc,char**argv) {
    assert(argc==2);
    unsigned expected_starts=(unsigned)atoi(argv[1]);
    unsigned values=0, failures=0;
    for(unsigned cmd=0;cmd<2;cmd++)for(unsigned value=0;value<256;value++) {
        observation();fixed_status=true;fixed_value=(uint8_t)value;
        uint8_t actual=(uint8_t)~value;
        assert(hal_spi_flash_read_status(cmd?CMD_RDSR2:CMD_RDSR1,&actual)==0);
        assert(actual==value && transfers==expected_starts && wire_bytes==2);
        assert(status_starts==expected_starts && anomaly58==(expected_starts==2));
        clean();values++;
    }
    for(unsigned cmd=0;cmd<2;cmd++)for(unsigned failure=1;failure<=expected_starts;failure++) {
        observation();fixed_status=true;fixed_value=0x55;fail_at=failure;
        m_read_ready=true;uint32_t epoch=m_io_fault_generation;uint8_t actual=0x88;
        assert(hal_spi_flash_read_status(cmd?CMD_RDSR2:CMD_RDSR1,&actual)==77);
        assert(actual==0x88 && !m_read_ready && m_io_fault_generation==epoch+1);
        clean();failures++;
    }
    for(unsigned cmd=0;cmd<2;cmd++)for(unsigned which=0;which<2;which++) {
        observation();fixed_status=true;fixed_value=0x55;
        short_rx=!which;short_tx=which;m_read_ready=true;
        uint32_t epoch=m_io_fault_generation;uint8_t actual=0x88;
        assert(hal_spi_flash_read_status(cmd?CMD_RDSR2:CMD_RDSR1,&actual)==NRF_ERROR_DATA_SIZE);
        assert(!m_read_ready && m_io_fault_generation==epoch+1);
        if(expected_starts==1)assert(actual==0x88);
        clean();failures++;
    }
    printf("{\"status_values\":%u,\"status_failures\":%u,\"dma_starts_per_status\":%u,\"wire_bytes_per_status\":2}\n",values,failures,expected_starts);
    const unsigned busy[]={0,1,3,32};
    for(unsigned op=1;op<=2;op++)for(unsigned i=0;i<sizeof busy/sizeof *busy;i++) {
        observation();busy_left=busy[i];post_busy=busy[i];
        assert(operation(op)==NRF_SUCCESS);clean();
        assert(polls==2*busy[i]+3 && commits+erases==1 && !wel);
        assert(status_starts==polls*expected_starts);
        printf("{\"op\":%u,\"busy_polls_each_phase\":%u,\"status_polls\":%u,\"dma_starts\":%u,\"wire_bytes\":%u,\"programs\":%u,\"erases\":%u,\"anomaly58_conditions\":%u}\n",op,busy[i],polls,transfers,wire_bytes,commits,erases,anomaly58);
    }
    return 0;
}
'''


def build_source(tree, flash_override=None):
    hal = tree / 'fw/application/src/hal'
    prefix = '#include "mock_sdk.h"\n' + ''.join(
        '#include "' + str(p) + '"\n'
        for p in (hal / 'hal_spi_bus.c', flash_override or hal / 'hal_spi_flash.c'))
    model = FLASH_MODEL.split('int main(void){', 1)[0]
    model = model.replace(function(model, 'nrfx_spim_xfer').strip(), WIRE)
    return prefix + model + MAIN


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    compiler = shutil.which('gcc')
    if not compiler:
        raise RuntimeError('GCC required, no skipped tests')
    result = {'scope': 'actual HAL; byte-level modeled peripheral; no hardware timing', 'runs': {}}
    with tempfile.TemporaryDirectory(prefix='pixl-status-') as temp:
        folder = Path(temp)
        (folder / 'mock_sdk.h').write_text(STUB)
        for name in ['app_error.h', 'app_util_platform.h', 'app_timer.h', 'boards.h',
                     'nrfx_spim.h', 'nrf_delay.h', 'nrf_gpio.h', 'nrf_log.h',
                     'nrf_log_ctrl.h', 'nordic_common.h', 'nrf_drv_spi.h', 'nrf_error.h', 'nrfx.h']:
            (folder / name).write_text('#include "mock_sdk.h"\n')
        flags = ['-DBOARD_LCD', '-std=c11', '-O1', '-g', '-Wall', '-Wextra', '-Werror',
                 '-Wno-unused-parameter', '-Wno-unused-function', '-I', str(folder)]
        if os.environ.get('PIXL_SANITIZE') == '1':
            flags += ['-fsanitize=address,undefined', '-fno-omit-frame-pointer', '-no-pie']
        def run(label, tree, starts, override=None, expected=0, lcd=True, failure_reason=None):
            source = folder / (label + '.c')
            source.write_text(build_source(tree, override))
            binary = folder / label
            board_flags = flags if lcd else [x for x in flags if x != '-DBOARD_LCD']
            command = [compiler, *board_flags, '-I', str(tree / 'fw/application/src/hal'), str(source), '-o', str(binary)]
            subprocess.run(command, check=True, capture_output=True, timeout=60)
            completed = subprocess.run([str(binary), str(starts)], capture_output=True, text=True, timeout=60)
            if expected == 0 and completed.returncode != 0:
                raise RuntimeError(completed.stdout + completed.stderr)
            if expected != 0 and completed.returncode == 0:
                raise RuntimeError('Negative control unexpectedly passed: ' + label)
            if failure_reason and failure_reason not in completed.stderr:
                raise RuntimeError('Negative control failed for an unexpected reason: ' + completed.stderr)
            result['runs'][label] = {'returncode': completed.returncode, 'stderr': completed.stderr,
                                      'observations': [json.loads(line) for line in completed.stdout.splitlines()]}
        run('candidate', ROOT, 1)
        run('oled', ROOT, 2, lcd=False)
        if args.baseline:
            run('baseline', args.baseline.resolve(), 2)
            run('oled_reference', args.baseline.resolve(), 2, lcd=False)
            assert result['runs']['oled']['observations'] == result['runs']['oled_reference']['observations']
            oled_preprocessed = []
            for label, tree in [('current', ROOT), ('reference', args.baseline.resolve())]:
                source = folder / ('oled_preprocess_' + label + '.c')
                source.write_text('#include "mock_sdk.h"\n' + ''.join(
                    '#include "' + str(tree / 'fw/application/src/hal' / name) + '"\n'
                    for name in ['hal_spi_bus.c', 'hal_spi_flash.c']))
                output = subprocess.check_output([compiler, '-E', '-P', '-I', str(folder), str(source)], timeout=60)
                oled_preprocessed.append(output)
            assert oled_preprocessed[0] == oled_preprocessed[1], 'OLED preprocessed HAL differs'
            result['oled_hal_preprocessed_sha256'] = hashlib.sha256(oled_preprocessed[0]).hexdigest()
            for current, before in zip(result['runs']['candidate']['observations'][1:], result['runs']['baseline']['observations'][1:]):
                for key in ['op', 'busy_polls_each_phase', 'status_polls', 'wire_bytes', 'programs', 'erases']:
                    assert current[key] == before[key], (key, current, before)
                assert before['dma_starts'] - current['dma_starts'] == current['status_polls']
        hal_text = (ROOT / 'fw/application/src/hal/hal_spi_flash.c').read_text()
        assert '*status = rx[1]' in hal_text
        wrong_byte = folder / 'wrong_byte.c'
        wrong_byte.write_text(hal_text.replace('*status = rx[1]', '*status = rx[0]'))
        run('negative_wrong_received_byte', ROOT, 1, wrong_byte, expected=1, failure_reason='actual==value')
        selected = function(hal_text, 'hal_spi_flash_read_status')
        assert selected.count('hal_spi_flash_io_result(result);') == 1
        no_invalidation = folder / 'no_invalidation.c'
        no_invalidation.write_text(hal_text.replace(selected.strip(), selected.replace('hal_spi_flash_io_result(result);', '').strip()))
        run('negative_missing_fault_invalidation', ROOT, 1, no_invalidation, expected=1, failure_reason='!m_read_ready')
    result['status'] = 'passed'
    if args.report:
        args.report.write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
