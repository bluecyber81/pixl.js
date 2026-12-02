"""Real GAP/NUS/work-queue and power-counter regression after a file disconnect.

The Nordic radio, wall clock and VFS close are explicit boundaries. The test
does not prove an owner-device root cause or over-the-air reconnection.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

import test_ble_session_de326 as session
from test_hardware_de3_3 import function

HERE = Path(__file__).resolve().parent
FW = HERE.parents[1]
SRC = FW / 'application/src'
CASES = ('timeout_15', 'timeout_30', 'timeout_120', 'timeout_180', 'timeout_off', 'legacy_timeout',
         'latest_setting', 'stale_disconnect', 'duplicate_disconnect',
         'remote_untouched', 'pending_shutdown', 'reconnect_same_handle',
         'cleanup_before_resume')


def replace_once(text, old, new):
    assert text.count(old) == 1, (old, text.count(old))
    return text.replace(old, new, 1)


def generate(ble, power):
    code = (HERE / 'ble_session_de326.c.in').read_text().split('int main(', 1)[0]
    code = replace_once(code, 'static unsigned power_feeds, standby_elapsed;',
                        'static unsigned power_feeds;')
    code = replace_once(code,
        'static uint16_t m_ble_nus_max_data_len, m_previous_pwr_mgmt_sleep_timeout, timeout=30;',
        'static uint16_t m_ble_nus_max_data_len, m_previous_pwr_mgmt_sleep_timeout;\n'
        'static volatile uint16_t m_standby_counter, m_timeout_counter=30;\n'
        'static volatile uint8_t m_input_idle_seconds;\n'
        'static bool m_shutdown_started;\nstatic unsigned shutdowns;\n'
        '#define standby_elapsed m_standby_counter\n')
    for name in ('nrf_pwr_mgmt_feed', 'nrf_pwr_mgmt_get_timeout', 'nrf_pwr_mgmt_set_timeout'):
        code = replace_once(code, function(code, name), '')
    power_code = '\n'.join(function(power, name) for name in (
        'pwr_mgmt_standby_timeout_clear', 'nrf_pwr_mgmt_feed',
        'nrf_pwr_mgmt_get_timeout', 'nrf_pwr_mgmt_set_timeout',
        'pwr_mgmt_standby_timeout_check'))
    declarations = '\n'.join(re.search(r'^static[^\n]*\b' + name + r'\b[^\n]*;[^\n]*',
                                       ble, re.M)[0] for name in session.GLOBALS)
    code = replace_once(code, '/* GLOBALS */', declarations + r'''
#define __STATIC_INLINE static inline
#define NRF_LOG_DEBUG(...) ((void)0)
#define NRF_PWR_MGMT_SHUTDOWN_GOTO_SYSOFF 1
#define PWR_MGMT_STANDBY_TIMEOUT_CLEAR() do {power_feeds++;pwr_mgmt_standby_timeout_clear();} while(0)
static void nrf_pwr_mgmt_shutdown(unsigned reason) {
    CHECK(reason == NRF_PWR_MGMT_SHUTDOWN_GOTO_SYSOFF);
    shutdowns++; m_shutdown_started=true;
}
''' + power_code)
    code = replace_once(code, '/* ACTUAL_JOIN_TIMEOUT */',
                        re.search(r'^#define BLE_FILE_JOIN_TIMEOUT_TICKS[^\n]*', ble, re.M)[0])
    work = (SRC / 'mod/ble/ble_work.c').read_text()
    work = re.sub(r'^#include[^\n]*\n', '', work, flags=re.M)
    code = replace_once(code, '/* ACTUAL_WORK */', work)
    names = ('remote_init_step', 'nus_data_handler', 'ble_file_join_poll',
             'ble_release_stopped_session', 'ble_process_pending', 'ble_link_state_get',
             'ble_status_state_get', 'ble_stop_transport', 'ble_disable',
             'ble_set_standby_timeout')
    code = replace_once(code, '/* ACTUAL_BLE */', '\n'.join(session.function(ble, name) for name in names))
    connect = ble.split('case BLE_GAP_EVT_CONNECTED:', 1)[1].split('case BLE_GAP_EVT_DISCONNECTED:', 1)[0]
    disconnect = ble.split('case BLE_GAP_EVT_DISCONNECTED:', 1)[1].split('case BLE_GAP_EVT_PHY_UPDATE_REQUEST:', 1)[0]
    code = replace_once(code, '/* CONNECT */', connect)
    code = replace_once(code, '/* DISCONNECT */', disconnect)
    cases_code = r'''
static void tick(unsigned seconds) {
    while(seconds--) pwr_mgmt_standby_timeout_check();
}
static void file_link(unsigned saved) {
    timeout=saved;connect_peer(4,true);CHECK(timeout==180&&m_timeout_overridden);
}
static void drop_link(void) {
    physical_handle=BLE_CONN_HANDLE_INVALID;
    m_advertising_active=true; /* SDK advertising event may precede this observer. */
    gap(false,4);
}
static void expiry_after_fresh_interval(unsigned saved) {
    file_link(saved);file_open=true;
    nus(BLE_NUS_EVT_RX_DATA,4);nus(BLE_NUS_EVT_TX_RDY,4);
    standby_elapsed=179;m_input_idle_seconds=70;
    unsigned feeds=power_feeds,closed=cleanups;
    drop_link();
    CHECK(timeout==saved&&!m_timeout_overridden&&power_feeds==feeds+1);
    CHECK(standby_elapsed==0&&m_input_idle_seconds==70);
    CHECK(file_open&&cleanups==closed&&!ble_work_can_send());
    ble_process_pending();
    CHECK(!file_open&&cleanups==closed+1&&!rx_calls&&!tx_calls);
    CHECK(ble_link_state_get()==BLE_LINK_ADVERTISING);
    if(saved) {
        tick(saved);CHECK(!shutdowns&&standby_elapsed==saved);
        tick(1);CHECK(shutdowns==1&&m_shutdown_started);
    } else {tick(1000);CHECK(!shutdowns&&standby_elapsed==0);}
}
int main(int argc,char **argv) {
    CHECK(argc==2);setup();const char *name=argv[1];
    if(!strncmp(name,"timeout_",8)) {
        expiry_after_fresh_interval(!strcmp(name,"timeout_off")?0:(unsigned)strtoul(name+8,NULL,10));
    } else if(!strcmp(name,"legacy_timeout")) {
        m_file_mode=false;timeout=15;connect_peer(4,false);
        CHECK(timeout==180&&m_timeout_overridden&&!m_file_join_pending);
        standby_elapsed=179;drop_link();CHECK(timeout==15&&standby_elapsed==0);
        tick(15);CHECK(!shutdowns);tick(1);CHECK(shutdowns==1);
    } else if(!strcmp(name,"latest_setting")) {
        file_link(120);ble_set_standby_timeout(15);
        CHECK(timeout==180&&m_previous_pwr_mgmt_sleep_timeout==15);
        standby_elapsed=179;drop_link();CHECK(timeout==15&&standby_elapsed==0);
        tick(15);CHECK(!shutdowns);tick(1);CHECK(shutdowns==1);
    } else if(!strcmp(name,"stale_disconnect")) {
        file_link(15);standby_elapsed=42;unsigned feeds=power_feeds,closed=cleanups;
        gap(false,9);CHECK(m_conn_handle==4&&m_timeout_overridden&&timeout==180);
        CHECK(standby_elapsed==42&&power_feeds==feeds&&cleanups==closed&&ble_work_can_send());
    } else if(!strcmp(name,"duplicate_disconnect")) {
        file_link(15);drop_link();ble_process_pending();tick(5);
        unsigned feeds=power_feeds,closed=cleanups;
        gap(false,4);CHECK(standby_elapsed==5&&power_feeds==feeds&&cleanups==closed);
        tick(10);CHECK(!shutdowns);tick(1);CHECK(shutdowns==1);
    } else if(!strcmp(name,"remote_untouched")) {
        m_remote_mode=true;m_file_mode=false;timeout=15;connect_peer(4,true);
        CHECK(!m_timeout_overridden&&timeout==15);standby_elapsed=14;
        unsigned feeds=power_feeds;drop_link();
        CHECK(timeout==15&&standby_elapsed==14&&power_feeds==feeds);
        tick(1);CHECK(!shutdowns);tick(1);CHECK(shutdowns==1);
    } else if(!strcmp(name,"pending_shutdown")) {
        file_link(15);m_shutdown_started=true;standby_elapsed=179;
        drop_link();CHECK(m_shutdown_started&&timeout==15&&standby_elapsed==0);
    } else if(!strcmp(name,"reconnect_same_handle")) {
        file_link(15);file_open=true;nus(BLE_NUS_EVT_RX_DATA,4);
        standby_elapsed=179;drop_link();CHECK(file_open&&!ble_work_can_send());
        connect_peer(4,true);CHECK(!file_open&&!rx_calls&&ble_work_can_send());
        nus(BLE_NUS_EVT_RX_DATA,4);ble_process_pending();
        CHECK(rx_calls==1&&!disconnects&&m_conn_handle==4&&timeout==180);
        drop_link();CHECK(timeout==15&&standby_elapsed==0);
    } else if(!strcmp(name,"cleanup_before_resume")) {
        file_link(30);file_open=true;nus(BLE_NUS_EVT_RX_DATA,4);standby_elapsed=179;
        unsigned closed=cleanups;drop_link();
        CHECK(file_open&&cleanups==closed&&!ble_work_can_send());
        tick(12);CHECK(!shutdowns);ble_process_pending();
        CHECK(!file_open&&!rx_calls&&cleanups==closed+1&&ble_work_cleanup_complete());
        connect_peer(4,true);nus(BLE_NUS_EVT_RX_DATA,4);ble_process_pending();
        CHECK(rx_calls==1&&!shutdowns&&ble_work_can_send());
    } else CHECK(false);
    CHECK(!irq&&!critical_depth);printf("PASS %s\n",name);return 0;
}
'''
    return code + re.sub(r'\btimeout\b', 'm_timeout_counter', cases_code)


def run(out):
    out.mkdir(parents=True, exist_ok=True)
    ble_path = SRC / 'mod/ble/ble_main.c'
    power_path = SRC / 'sdk/pwr_mgmt/nrf_pwr_mgmt.c'
    ble, power = ble_path.read_text(), power_path.read_text()
    start = ble.index('case BLE_GAP_EVT_DISCONNECTED:')
    end = ble.index('case BLE_GAP_EVT_PHY_UPDATE_REQUEST:', start)
    disconnect = ble[start:end]
    old = replace_once(disconnect, '            nrf_pwr_mgmt_feed();\n', '')
    unconditional = replace_once(disconnect, 'if (m_timeout_overridden) {', 'if (true) {')
    stale = replace_once(disconnect, '        if (p_ble_evt->evt.gap_evt.conn_handle != m_conn_handle) break;\n', '')
    variants = [
        ('current', ble, CASES, 0),
        ('old_counter_preserved', ble[:start]+old+ble[end:], ('timeout_15','timeout_120'), 71),
        ('remote_also_fed', ble[:start]+unconditional+ble[end:], ('remote_untouched',), 71),
        ('stale_handle_accepted', ble[:start]+stale+ble[end:], ('stale_disconnect',), 71),
    ]
    results=[]
    for name, source, cases, expected in variants:
        cfile=out/(name+'.c');exe=out/name;cfile.write_text(generate(source,power))
        command=[os.environ.get('CC','gcc'),'-std=c11','-O1','-g','-Wall','-Wextra','-Werror',
                 '-Wno-unused-function','-Wno-unused-parameter','-fsanitize=address,undefined',
                 '-fno-sanitize-recover=all','-fno-omit-frame-pointer','-fno-pie','-no-pie',
                 '-I',str(SRC/'mod/ble'),str(cfile),'-o',str(exe)]
        built=subprocess.run(command,capture_output=True,text=True,timeout=60)
        (out/(name+'-build.log')).write_text(built.stdout+built.stderr)
        if built.returncode:raise RuntimeError(built.stdout+built.stderr)
        for case in cases:
            proc=subprocess.run([str(exe),case],capture_output=True,text=True,timeout=10,
                                env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
            results.append(dict(variant=name,case=case,expected=expected,exit=proc.returncode,
                                passed=proc.returncode==expected,stdout=proc.stdout,stderr=proc.stderr))
    paths=[ble_path,power_path,SRC/'mod/ble/ble_work.c',SRC/'mod/ble/ble_work.h',
           Path(__file__),HERE/'ble_session_de326.c.in',HERE/'test_ble_session_de326.py']
    report=dict(passed=all(r['passed'] for r in results),positiveCases=len(CASES),
                negativeChecks=4,negativeVariants=3,deviceAccess=False,
                sourceSha256={str(p.relative_to(FW)):hashlib.sha256(p.read_bytes()).hexdigest() for p in paths},
                scope='Actual GAP/NUS/work queue and SDK power counter; radio, VFS close and wall time modeled.',
                limits=['Not proof of the owner App705 disconnect cause.',
                        'No physical advertising, GATT discovery or file-content readback.',
                        'A previously requested shutdown is deliberately not canceled.'],cases=results)
    (out/'RESULTS.json').write_text(json.dumps(report,indent=2)+'\n')
    print(('PASS' if report['passed'] else 'FAIL')+f' {len(CASES)} disconnect/power cases + 4 negative checks')
    if not report['passed']:
        for result in results:
            if not result['passed']:print(result)
        raise SystemExit(1)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    if args.out:run(args.out.resolve())
    else:
        with tempfile.TemporaryDirectory(prefix='app706-ble-power-') as tmp:run(Path(tmp))
