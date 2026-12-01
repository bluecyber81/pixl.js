"""App705 actual settings MsgBox + reset entry/exit source, injected SDK/owner boundaries.
No device access. Actual NFC/launcher integration is independently checked.
"""
from pathlib import Path
import argparse, hashlib, json, os, re, subprocess
from test_recovery_lifecycle_app702 import actual
HERE = Path(__file__).resolve().parent
SRC = HERE.parents[1] / 'application/src'

def generate():
    utils = (SRC/'utils.c').read_text()
    widget = (SRC/'mui/view/mui_msg_box.c').read_text()
    scene = (SRC/'app/settings/scene/settings_scene_main.c').read_text()
    c = (HERE/'recovery_entry_app705.c.in').read_text()
    c = c.replace('@RESET@', '\n'.join(actual(utils,n) for n in ('system_read_only_reset','system_enter_read_only_recovery','system_leave_read_only_recovery')))
    c = c.replace('@WIDGET@', '\n'.join(actual(widget,n) for n in ('mui_msg_box_get_button_num','mui_msg_box_on_draw','mui_msg_box_on_input','mui_msg_box_on_enter','mui_msg_box_set_event_cb','mui_msg_box_set_header','mui_msg_box_set_message','mui_msg_box_set_btn_focus','mui_msg_box_set_btn_text','mui_msg_box_set_error')))
    c = c.replace('@SCENE@', '\n'.join(actual(scene,n) for n in ('settings_scene_main_close_error','settings_scene_main_recovery_choice','settings_scene_main_recovery_open')))
    callback = actual(scene,'settings_scene_main_list_view_on_selected')
    recovery_case = re.search(r'case SETTINGS_MAIN_MENU_RECOVERY:(.*?)break;',callback,re.S).group(1)
    assert 'settings_scene_main_recovery_open(app);' in recovery_case and 'settings_save' not in recovery_case
    assert '{0xe1cb, _L_RECOVERY_ENTER_ACTION, SETTINGS_MAIN_MENU_RECOVERY}' in actual(scene,'settings_scene_main_reload')
    return c

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',required=True,type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    code=generate();variants={'current':code,
      'unsafe_default_confirm':code.replace('mui_msg_box_set_btn_focus(app->p_msg_box, MUI_MSG_BOX_EVENT_SELECT_RIGHT);','mui_msg_box_set_btn_focus(app->p_msg_box, MUI_MSG_BOX_EVENT_SELECT_LEFT);'),
      'missing_visible_gate':code.replace('if (p_mui_msg_box->awaiting_frame) return;','/* removed negative control */'),
      'missing_frame_fence':code.replace('mui_fence_input_after_frame();','/* removed negative control */'),
      'missing_marker_rollback':code.replace('cache_request_read_only(previous);','(void)previous;'),
      'cancel_existing_reservation':code.replace('if (!prepared) system_cancel_reset();','system_cancel_reset();')}
    results=[]
    for variant,source in variants.items():
        path=a.out/(variant+'.c');path.write_text(source);exe=path.with_suffix('')
        cmd=['gcc','-std=c11','-O1','-g','-DBOARD_LCD=1','-DVFS_PACKED_LFS_ENABLE=1','-Wall','-Wextra','-Werror','-Wno-unused-parameter','-Wno-unused-function','-fno-pie','-no-pie','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer',str(path),'-o',str(exe)]
        built=subprocess.run(cmd,capture_output=True,text=True,timeout=60);(a.out/(variant+'_build.log')).write_text(built.stdout+built.stderr)
        if built.returncode:raise RuntimeError(built.stdout+built.stderr)
        cases=range(27) if variant=='current' else [3] if variant=='cancel_existing_reservation' else [1] if variant=='missing_marker_rollback' else [0]
        for case in cases:
            run=subprocess.run([str(exe),str(case)],capture_output=True,text=True,timeout=15,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
            expected=0 if variant=='current' else 71
            results.append(dict(variant=variant,case=case,expected=expected,returncode=run.returncode,passed=run.returncode==expected,stdout=run.stdout,stderr=run.stderr))
    paths=['utils.c','utils2.h','app/settings/scene/settings_scene_main.c','mui/view/mui_msg_box.c','ntag/ntag_emu_v2.c','ntag/ntag_emu.h']
    r=dict(passed=all(x['passed'] for x in results),cases=results,deviceAccess=False,scope=__doc__,sanitizers=['address','undefined'],leakSanitizer=False,sourceSha256={p:hashlib.sha256((SRC/p).read_bytes()).hexdigest() for p in paths})
    (a.out/'RESULTS.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
    print(('PASS' if r['passed'] else 'FAIL')+f' {len(results)} recovery entry checks')
    for x in results:
        if not x['passed']:print(x)
    if not r['passed']:raise SystemExit(1)
if __name__=='__main__':main()
