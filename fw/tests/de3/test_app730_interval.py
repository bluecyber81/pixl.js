"""Exercise the production file-mode interval policy against a simulated GAP peer."""
from pathlib import Path
import subprocess
import tempfile
import unittest


class FileLink(unittest.TestCase):
    def test_negotiation(self):
        fw = Path(__file__).resolve().parents[2]
        source = (fw / 'application/src/mod/ble/ble_main.c').read_text()
        policy = source[source.index('static void ble_file_interval_poll(void) {'):
                        source.index('static void ble_phy_tuning_poll(void) {')]
        program = r'''
#include <stdbool.h>
#include <stdint.h>
#include <assert.h>
#define NRF_SDH_BLE_PERIPHERAL_LINK_COUNT 1
#define BLE_GAP_PHY_2MBPS 2
#define BLE_CONN_HANDLE_INVALID 65535
#define NRF_SUCCESS 0
#define NRF_ERROR_BUSY 17
#define NRF_LOG_WARNING(...) ((void)0)
#define CRITICAL_REGION_ENTER()
#define CRITICAL_REGION_EXIT()
#define APP_TIMER_TICKS(n) (n)
#define app_timer_cnt_diff_compute(a,b) ((a)-(b))
static struct {
    bool phy_valid,keep_fast_interval,params_valid,pending,retry;
    uint16_t rx_phy,tx_phy,latency,interval,timeout;
    uint32_t interval_attempts,retry_tick;
} m_link_profile;
static bool m_sessions_enabled=true,m_file_mode=true,m_remote_mode,m_mode_pending;
static int m_conn_handle=1,m_nus_session_handle=1,m_release_handle=BLE_CONN_HANDLE_INVALID;
typedef struct { uint16_t min_conn_interval,max_conn_interval,slave_latency,conn_sup_timeout; } ble_gap_conn_params_t;
static ble_gap_conn_params_t requested;
static uint32_t now,rc,calls,stops;
static bool ready=true,idle=true;
static bool ble_work_can_send(void) {return ready;}
static bool df_proto_vfs_is_idle(void) {return idle;}
static uint32_t ble_conn_params_stop(void) {stops++;return 0;}
static uint32_t app_timer_cnt_get(void){return now;}
static uint32_t sd_ble_gap_conn_param_update(int h,const ble_gap_conn_params_t *p){
    assert(h==1); requested=*p; calls++; return rc;
}
''' + policy + r'''
int main(void) {
    m_link_profile.phy_valid=m_link_profile.params_valid=true;
    m_link_profile.rx_phy=m_link_profile.tx_phy=2;
    m_link_profile.interval=24; m_link_profile.timeout=500;
    bool *guards[]={&m_sessions_enabled,&m_file_mode,&m_remote_mode,&m_mode_pending,
                     &ready,&idle,&m_link_profile.pending,&m_link_profile.retry,&m_link_profile.params_valid};
    for(unsigned i=0;i<sizeof(guards)/sizeof(*guards);i++){
        *guards[i]=!*guards[i]; ble_file_interval_poll(); *guards[i]=!*guards[i]; assert(!calls);
    }
    m_nus_session_handle=2; ble_file_interval_poll(); assert(!calls); m_nus_session_handle=1;
    m_release_handle=1; ble_file_interval_poll(); assert(!calls); m_release_handle=BLE_CONN_HANDLE_INVALID;
    m_link_profile.phy_valid=false; ble_file_interval_poll(); assert(!calls);
    m_link_profile.phy_valid=true; m_link_profile.tx_phy=1; ble_file_interval_poll(); assert(!calls);
    m_link_profile.tx_phy=2; m_link_profile.latency=1; ble_file_interval_poll(); assert(!calls);
    m_link_profile.latency=0; m_link_profile.keep_fast_interval=true;
    for(int i=6;i<=12;i++){m_link_profile.interval=i; ble_file_interval_poll(); assert(!calls && stops==1);}
    m_link_profile.interval=24; rc=NRF_ERROR_BUSY;
    ble_file_interval_poll(); assert(calls==1);
    assert(requested.min_conn_interval==12 && requested.max_conn_interval==12);
    assert(requested.slave_latency==0 && requested.conn_sup_timeout==500);
    now=999; ble_file_interval_poll(); assert(calls==1);
    now=1000; ble_file_interval_poll(); assert(calls==2);
    now=3000; ble_file_interval_poll(); assert(calls==2 && m_link_profile.interval==24);
    m_link_profile.interval_attempts=0; rc=22;
    ble_file_interval_poll(); ble_file_interval_poll(); assert(calls==3 && m_link_profile.interval==24);
    m_link_profile.interval_attempts=0; rc=0; m_link_profile.rx_phy=1;
    m_link_profile.interval=48; ble_file_interval_poll(); ble_file_interval_poll();
    assert(calls==4 && requested.min_conn_interval==16 && requested.max_conn_interval==24);
    assert(m_link_profile.interval==48);
}
'''
        with tempfile.TemporaryDirectory() as tmp:
            exe = Path(tmp) / 'interval'
            subprocess.run(['gcc', '-std=c11', '-Wall', '-Wextra', '-Werror', '-x', 'c', '-', '-o', exe],
                           input=program, text=True, check=True)
            subprocess.run([exe], check=True)
