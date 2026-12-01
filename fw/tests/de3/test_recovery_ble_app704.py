"""App704 source-bound Recovery BLE lifecycle regression, no device access.

Compiles unchanged production GAP/NUS handlers, deferred mode policy, work queue,
Recovery scene/view and mode configuration against explicit SDK/MUI boundaries.
The driver callback is a read-stream boundary model, not an actual NOR proof;
unchanged PackedFS/HAL write protection is qualified separately.
"""
from pathlib import Path
import argparse, csv, hashlib, json, os, re, subprocess
import test_ble_status_de320 as previous
HERE=Path(__file__).resolve().parent
FW=HERE.parents[1]
SRC=FW/'application/src'
BLE=SRC/'mod/ble'
VIEW=SRC/'app/ble/view'
KEYS=previous.KEYS+('_L_RECOVERY_READ_ONLY','_L_RECOVERY_BACKUP_ONLY','_L_RECOVERY_EXIT_HINT',
 '_L_RECOVERY_EXIT_ASK','_L_RECOVERY_EXIT_WRITES','_L_RECOVERY_EXIT_CANCEL','_L_RECOVERY_EXIT_BUSY',
 '_L_DE3_SAVE_CONFIRM','_L_DE331_STORAGE_RECOVERY','_L_DE331_STORAGE_CONTINUE')
CASES=('explicit_off_on','passive_expiry','late_gap','late_gap_during_start','cleanup_and_owners','stale_inactive_frame',
       'dispatch_and_old_work','sdk_busy','five_states')

def replace_once(text,old,new):
    assert text.count(old)==1,(old,text.count(old))
    return text.replace(old,new,1)

def strip_includes(text):return re.sub(r'(?m)^\s*#include[^\n]*\n','',text)

def generate(ble,view,scene):
    code=previous.HARNESS.split('static void setup(void)')[0]
    code=replace_once(code,'#define BOARD_LCD 1','#define BOARD_LCD 1\n#define VFS_PACKED_LFS_ENABLE 1')
    code=replace_once(code,'#include "ble_main.h"','#include "ble_main.h"\n#include "ble_work.h"')
    for name in ('ble_work_cleanup_complete','ble_work_can_send','ble_work_connected','ble_work_disconnected',
                 'ble_on_disconnected','ble_work_process','ble_pending_mode_poll','ble_work_receive','ble_work_tx_ready'):
        code=replace_once(code,previous.function(code,name),'')
    code=replace_once(code,'static bool m_mode_pending,m_mode_adv_requested,m_mode_handlers_ready,m_mode_wait_reply;','')
    code=replace_once(code,'static uint32_t app_timer_cnt_get(void) {return 0;}','static uint32_t clock_tick;\nstatic uint32_t app_timer_cnt_get(void) {return clock_tick;}')
    names=('m_conn_handle','m_ble_initialized','m_advertising_active','m_reported_link_state','m_link_state_handler',
       'm_reported_status_state','m_status_state_handler','m_nus_session_handle','m_release_handle','m_link_generation',
       'm_release_attempted','m_file_mode','m_sessions_enabled','m_file_join_pending','m_file_join_tick','m_remote_mode',
       'm_session_generation','m_timeout_overridden','m_file_link_handoff','m_remote_init_phase','m_remote_init_result',
       'm_mode_pending','m_mode_wait_reply','m_mode_wait_tick','m_pending_mode','m_pending_rx','m_pending_tx')
    declarations=[]
    for name in names:
        line=re.search(r'^static[^\n]*\b'+name+r'\b[^\n]*;[^\n]*',ble,re.M)[0]
        if line not in declarations:declarations.append(line)
    code=replace_once(code,', adv_starts, queues;',', adv_starts;')
    code=replace_once(code,'/* GLOBALS */','\n'.join(declarations))
    modes=(HERE/'recovery_ble_app704.c.in').read_text().replace('static unsigned clock_tick, mode_applies','static unsigned mode_applies')
    code=replace_once(code,'/* ACTUAL_BLE */',modes+'\n'+strip_includes((BLE/'ble_work.c').read_text())+'\n'+'\n'.join(
        previous.function(ble,n) for n in ('remote_init_step','ble_file_join_poll','ble_release_stopped_session',
        'ble_link_state_get','ble_status_state_get','ble_link_state_observe','ble_restart_advertising','ble_file_restart',
        'ble_stop_transport','ble_disable','ble_device_mode_prepare','ble_set_device_name','ble_addr_set',
        'ble_apply_device_mode','ble_adv_start','ble_nus_set_handler','ble_pending_mode_poll','ble_transport_idle',
        'ble_is_connected','on_adv_evt','ble_evt_handler','nus_data_handler','ble_process_pending')))
    code=replace_once(code,'/* ACTUAL_SCENE */','\n'.join(previous.function(scene,n) for n in
        ('ble_scene_connect_status_view_event_cb','ble_scene_link_state_changed')))
    code=replace_once(code,'/* ACTUAL_KILL */','')
    strings={r['CODE']:r for r in csv.DictReader((FW/'data/i18n.csv').open(encoding='utf-8-sig'))}
    tables=','.join('{'+','.join(json.dumps(strings[k][lang],ensure_ascii=False) for k in KEYS)+'}' for lang in ('de_DE','en_US'))
    code=replace_once(code,'/* STRINGS */','static unsigned selected_language;\nconst char *getLangString(int key) {static const char *strings[2]['+str(len(KEYS))+']={'+tables+'};return strings[selected_language][key];}')
    code+='\n'+(HERE/'recovery_ble_app704_cases.c.in').read_text()
    return code

def run_variant(out,name,ble,view,scene,cases,expected):
    path=out/name;path.mkdir(parents=True,exist_ok=True)
    (path/'i18n').mkdir(exist_ok=True);(path/'mod/ble').mkdir(parents=True,exist_ok=True);(path/'app/switch2_wake').mkdir(parents=True,exist_ok=True)
    (path/'mui_include.h').write_text(previous.UI_STUB+'\nstatic void mui_input_modal_boundary(void);\n')
    for filename in ('ble_main.h','ble_work.h'):(path/'mod/ble'/filename).write_bytes((BLE/filename).read_bytes())
    (path/'app/switch2_wake/switch2_protocol.h').write_bytes((SRC/'app/switch2_wake/switch2_protocol.h').read_bytes())
    (path/'ble_status_view.h').write_bytes((VIEW/'ble_status_view.h').read_bytes())
    (path/'ble_status_view.c').write_text(view)
    (path/'vfs_packed_runtime.h').write_text('/* boundaries in main translation unit */\n')
    (path/'mui_qrcode_helper.h').write_text('void draw_qrcode(mui_canvas_t*,int,int,int,const char*);\n')
    (path/'i18n/language.h').write_text('#pragma once\nenum {'+','.join(KEYS)+'};\nconst char *getLangString(int);\n')
    (path/'test.c').write_text(generate(ble,view,scene))
    exe=path/'test'
    cmd=['gcc','-std=c11','-fgnu89-inline','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-function','-Wno-unused-parameter',
         '-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-no-pie','-I',str(path),'-I',str(path/'mod/ble'),str(path/'test.c'),'-o',str(exe)]
    built=subprocess.run(cmd,capture_output=True,text=True,timeout=60)
    (path/'build.log').write_text(built.stdout+built.stderr)
    if built.returncode:raise RuntimeError(built.stdout+built.stderr)
    results=[]
    for case in cases:
        proc=subprocess.run([str(exe),case],capture_output=True,text=True,timeout=15,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
        (path/(case+'.log')).write_text(proc.stdout+proc.stderr)
        results.append({'variant':name,'case':case,'expectedExit':expected,'exit':proc.returncode,'passed':proc.returncode==expected,'stdout':proc.stdout,'stderr':proc.stderr})
    return results

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args();a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=True)
    ble=(BLE/'ble_main.c').read_text();view=(VIEW/'ble_status_view.c').read_text();scene=(SRC/'app/ble/scene/ble_scene_connect_start.c').read_text()
    results=run_variant(a.out,'current',ble,view,scene,CASES,0)
    variants=[('old_advertising_only',ble,view,replace_once(scene,'(void)ble_file_restart();','(void)ble_restart_advertising();'),['explicit_off_on']),
      ('gap_only_snapshot',ble,replace_once(view,'p_status_view->drawn_link_state = ble_status_state_get();','p_status_view->drawn_link_state = ble_link_state_get();'),scene,['five_states']),
      ('host_label_visible',ble,replace_once(view,'[BLE_LINK_HOST_CONNECTED] = _L_DE3_BLE_WAIT_CLIENT','[BLE_LINK_HOST_CONNECTED] = _L_DE3_BLE_VISIBLE'),scene,['five_states']),
      ('missing_link_guard',replace_once(ble,'if (m_ble_initialized && m_conn_handle == BLE_CONN_HANDLE_INVALID &&\n        !m_advertising_active && !m_mode_pending && ble_work_cleanup_complete())','if (m_ble_initialized &&\n        !m_advertising_active && !m_mode_pending && ble_work_cleanup_complete())'),view,scene,['explicit_off_on']),
      ('missing_cleanup_guard',replace_once(ble,'!m_advertising_active && !m_mode_pending && ble_work_cleanup_complete())','!m_advertising_active && !m_mode_pending)'),view,scene,['cleanup_and_owners']),
      ('missing_pending_guard',replace_once(ble,'!m_advertising_active && !m_mode_pending && ble_work_cleanup_complete())','!m_advertising_active && ble_work_cleanup_complete())'),view,scene,['cleanup_and_owners']),
      ('missing_owner_guard',replace_once(ble,'bool ble_file_restart(void) {\n    if (ble_miniapp_radio_busy()) return false;','bool ble_file_restart(void) {'),view,scene,['cleanup_and_owners']),
      ('repeat_disable',ble,replace_once(view,'p_ble_status_view->drawn_link_state != BLE_LINK_DISCONNECTING && p_ble_status_view->event_cb','p_ble_status_view->event_cb'),scene,['explicit_off_on'])]
    for name,b,v,s,cases in variants:results+=run_variant(a.out,name,b,v,s,cases,71)
    files=['mod/ble/ble_main.c','mod/ble/ble_main.h','mod/ble/ble_work.c','mod/ble/ble_work.h','app/ble/scene/ble_scene_connect_start.c','app/ble/view/ble_status_view.c']
    report={'passed':all(r['passed'] for r in results),'positiveCases':len(CASES),'negativeControls':len(variants),'cases':results,
        'deviceAccess':False,'sanitizers':['address','undefined'],'sourceSha256':{f:hashlib.sha256((SRC/f).read_bytes()).hexdigest() for f in files},
        'scope':'Actual production GAP/NUS/work-queue/mode/view/scene C; injected Nordic SDK and MUI. DE/EN exact CSV strings. Read-stream callback is modeled; actual NOR/HAL protection has separate source-bound proof.',
        'generatedFromCsvSha256':hashlib.sha256((FW/'data/i18n.csv').read_bytes()).hexdigest(),
        'harnessFixture':'13 synthetic callback bytes, not the owner 13-file / 8528-byte transfer fixture',
        'testSourcesSha256':{name:hashlib.sha256((HERE/name).read_bytes()).hexdigest() for name in ['test_recovery_ble_app704.py','recovery_ble_app704.c.in','recovery_ble_app704_cases.c.in','test_ble_status_de320.py']}}
    (a.out/'RESULTS.json').write_text(json.dumps(report,indent=2)+'\n')
    print(('PASS' if report['passed'] else 'FAIL')+f' {len(CASES)} Recovery BLE cases / {len(variants)} negative controls')
    if not report['passed']:
        for r in results:
            if not r['passed']:print(r)
        raise SystemExit(1)
if __name__=='__main__':main()
