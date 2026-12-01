"""Actual LCD battery view/font DE/EN R0/R2 and no-I/O input checks.

View functions from production; MUI fonts/canvas are real, cached sample,
settings-view registration and PWM restore boundary are modeled. No LCD device.
"""
from pathlib import Path
import argparse, hashlib, json, os, shutil, subprocess
from root_host import function
from test_text_input_render_de344 import LIBS
HERE=Path(__file__).resolve().parent
FW=HERE.parents[1];SRC=FW/'application/src'

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    for name in ('mui_canvas.c','mui_canvas.h','mui_event.h','mui_input.h','mui_view.h','mui_defines.h','mui_conf.h','u8g2_font_wqy12_t_gb2312a.c','u8g2_font_likeminecraft_te.c'):shutil.copyfile(SRC/'mui'/name,a.out/name)
    (a.out/'bsp.h').write_text('typedef int bsp_event_t;\n');(a.out/'mui_u8g2.h').write_text('#include "u8g2.h"\n');(a.out/'mui_common.h').write_text('#pragma once\n#include <stdbool.h>\n#include <stdint.h>\n#include <string.h>\n#include "u8g2.h"\n#include "mui_conf.h"\n')
    path=SRC/'app/settings/scene/settings_scene_version.c';production=path.read_text();code='\n'.join(function(production,n) for n in ('settings_device_test_restore','settings_battery_draw','settings_battery_input','settings_battery_open'))
    variants={'current':code,'invalid_prints_voltage':code.replace('if (sample.valid) snprintf','if (true) snprintf'),'unknown_age_printed_as_number':code.replace('if (sample.age_ms != UINT16_MAX)','if (true)')};results=[];u8=FW/'components/u8g2/csrc'
    for name,callbacks in variants.items():
        assert name=='current' or callbacks!=code
        c=a.out/(name+'.c');c.write_text((HERE/'battery_ui_app703.c.in').read_text().replace('/* PRODUCTION */',callbacks));exe=a.out/name
        cmd=['gcc','-std=c11','-O1','-g','-fno-pie','-no-pie','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-ffunction-sections','-fdata-sections','-I',str(a.out),'-I',str(u8),'-I',str(SRC),str(c),str(a.out/'mui_canvas.c'),str(a.out/'u8g2_font_wqy12_t_gb2312a.c'),str(a.out/'u8g2_font_likeminecraft_te.c'),*(str(u8/n) for n in LIBS),'-Wl,--gc-sections','-o',str(exe)]
        built=subprocess.run(cmd,capture_output=True,text=True,timeout=90);(a.out/(name+'_build.log')).write_text(built.stdout+built.stderr);assert built.returncode==0,built.stdout+built.stderr
        run=subprocess.run([str(exe),str(a.out)] if name=='current' else [str(exe)],capture_output=True,text=True,timeout=30,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'));(a.out/(name+'_run.log')).write_text(run.stdout+run.stderr)
        results.append({'variant':name,'passed':run.returncode==(0 if name=='current' else 71),'exit_code':run.returncode,'stdout':run.stdout,'stderr':run.stderr})
    result={'passed':all(r['passed'] for r in results),'cases':results,'currentFrames':16,'negativeControls':2,'productionSha256':{str(path.relative_to(SRC)):hashlib.sha256(path.read_bytes()).hexdigest(),'bat.h':hashlib.sha256((SRC/'bat.h').read_bytes()).hexdigest()},'deviceAccess':False,'scope':'Production battery draw/input/open/preview-restore functions, actual u8g2 fonts/canvas; sample getter and UI registration modeled. Actual linked ARM frame proof separate.'}
    (a.out/'RESULTS.json').write_text(json.dumps(result,indent=2)+'\n');print(('PASS' if result['passed'] else 'FAIL')+' battery UI 16 source-C frames + 2 negative controls')
    if not result['passed']:raise SystemExit(1)
if __name__=='__main__':main()
