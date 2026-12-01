"""Source-bound Recovery exit UI/failed-reset checks. No device access.

New App702 tests, not historical reconstructed results. Real view, scene event,
read-only exit function and string IDs are compiled; SDK/MUI boundaries injected.
Actual queue/frame timing is covered by check_recovery_ui_elf.py separately.
"""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess
from root_host import function
HERE=Path(__file__).resolve().parent
SRC=HERE.parents[1]/'application/src'

def source():
    strip=lambda s:re.sub(r'(?m)^\s*#include[^\n]*\n','',s)
    code=(HERE/'recovery_ui_app702.c.in').read_text()
    paths={'HEADER':'app/ble/view/ble_status_view.h','VIEW':'app/ble/view/ble_status_view.c','STRINGS':'i18n/string_id.h'}
    for key,path in paths.items():code=code.replace('@'+key+'@',strip((SRC/path).read_text()))
    code=code.replace('@LEAVE@','\n'.join(function((SRC/'utils.c').read_text(), name) for name in ('system_read_only_reset','system_leave_read_only_recovery')))
    code=code.replace('@SCENE@',function((SRC/'app/ble/scene/ble_scene_connect_start.c').read_text(),'ble_scene_connect_status_view_event_cb'))
    return code

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    base=source();results=[]
    variants={'current':base,'missing_visible_gate':base.replace('p_ble_status_view->recovery_choice_ready && event->type','event->type'),'missing_modal_boundary':base.replace('mui_input_modal_boundary();','/* removed negative control */'),'missing_frame_fence':base.replace('mui_fence_input_after_frame();','/* removed negative control */')}
    for name,c in variants.items():
        path=a.out/(name+'.c');path.write_text(c);exe=path.with_suffix('')
        cmd=['gcc','-std=c11','-fgnu89-inline','-DBOARD_LCD=1','-DVFS_PACKED_LFS_ENABLE=1','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-parameter','-Wno-unused-function','-fno-pie','-no-pie','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer',str(path),'-o',str(exe)]
        built=subprocess.run(cmd,capture_output=True,text=True,timeout=60);(a.out/(name+'_build.log')).write_text(built.stdout+built.stderr)
        if built.returncode:raise RuntimeError(built.stdout+built.stderr)
        for case in range(10) if name=='current' else [0]:
            run=subprocess.run([str(exe),str(case)],capture_output=True,text=True,timeout=15,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
            expected=0 if name=='current' else 71
            results.append({'variant':name,'case':case,'expected':expected,'exit_code':run.returncode,'passed':run.returncode==expected,'stdout':run.stdout,'stderr':run.stderr})
    paths=['app/ble/view/ble_status_view.h','app/ble/view/ble_status_view.c','app/ble/scene/ble_scene_connect_start.c','utils.c','i18n/string_id.h']
    result={'passed':all(c['passed'] for c in results),'cases':results,'source_sha256':{p:hashlib.sha256((SRC/p).read_bytes()).hexdigest() for p in paths},'deviceAccess':False,'sanitizers':['address','undefined'],'leakSanitizer':False,'scope':'Real production view+scene+read-only exit C; direct input and modeled SDK reset/idle/UI boundaries. No real queue/LCD latency.'}
    (a.out/'RESULTS.json').write_text(json.dumps(result,indent=2)+'\n')
    print(('PASS' if result['passed'] else 'FAIL')+f' {len(results)} recovery UI/exit checks')
    if not result['passed']:
        for r in results:
            if not r['passed']:print(r)
        raise SystemExit(1)
if __name__=='__main__':main()
