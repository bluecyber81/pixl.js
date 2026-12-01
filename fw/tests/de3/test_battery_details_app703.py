"""Local LCD battery cache correctness against complete production C.

New App703 regression, not a reconstruction of historical tests. ADC, GPIO,
interrupt masking and 24-bit timer boundaries are injected; no device access.
"""
from pathlib import Path
import argparse, hashlib, json, os, re, subprocess
HERE=Path(__file__).resolve().parent
SRC=HERE.parents[1]/'application/src'

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    files=['bat.c','bat.h','app/settings/scene/settings_scene_main.c','app/settings/scene/settings_scene_version.c','app/settings/app_settings.h','main.c']
    for stub in ['app_error.h','app_timer.h','boards.h','nrf_drv_saadc.h','nrf_gpio.h','settings.h','app_util_platform.h']:(a.out/stub).write_text('')
    prefix='''#include <stdlib.h>\n#define BOARD_LCD 1\n#define LCD_SCREEN 1\n#define APP_TIMER_CLOCK_FREQ 32768u\n#define APP_TIMER_CONFIG_RTC_FREQUENCY 1u\nstatic unsigned mock_tick, critical_depth;\n#define CRITICAL_REGION_ENTER() do { ++critical_depth; } while (0)\n#define CRITICAL_REGION_EXIT() do { --critical_depth; } while (0)\nstatic unsigned app_timer_cnt_get(void) { return mock_tick; }\nstatic unsigned app_timer_cnt_diff_compute(unsigned to, unsigned from) { return (to - from) & 0x00ffffffu; }\n'''
    old=(HERE/'battery_host.c').read_text().replace('int main(void)', 'int legacy_battery_main(void)').replace('#define APP_TIMER_TICKS(ms) (ms)','#define APP_TIMER_TICKS(ms) ((ms) * 16384u / 1000u)').replace('timer_period == 1000','timer_period == 16384')
    source=(SRC/'bat.c').read_text()
    suffix=(HERE/'battery_details_app703.c.in').read_text()
    variants={'current':source,'skip_refreshes_timestamp':source.replace('idle_skipped = true;','idle_skipped = true; sample_tick = app_timer_cnt_get();'), 'failure_retains_sample':source.replace('if (!bat_read_adc(lipo, &adc_value)) {\n        sample_valid = false;','if (!bat_read_adc(lipo, &adc_value)) {\n        /* invalidation removed */'), 'mode_not_checked':source.replace('sample_valid && sample_lipo == !!settings_get_data()->bat_mode','sample_valid'), 'no_age_window':source.replace('ticks <= APP_TIMER_TICKS(3000)','true')}
    negatives={'skip_refreshes_timestamp':2,'failure_retains_sample':3,'mode_not_checked':6,'no_age_window':8};results=[]
    for name,code in variants.items():
        assert name=='current' or code!=source,name
        module=a.out/(name+'_bat.c');module.write_text(code)
        c=a.out/(name+'.c');c.write_text(prefix+old.replace('/* ACTUAL_BATTERY_INCLUDE */','#include "'+str(module.resolve())+'"')+'\n'+suffix)
        exe=a.out/name
        cmd=['gcc','-std=c11','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-parameter','-Wno-unused-function','-fno-pie','-no-pie','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-I',str(a.out),'-I',str(SRC),str(c),'-o',str(exe)]
        built=subprocess.run(cmd,capture_output=True,text=True,timeout=60);(a.out/(name+'_build.log')).write_text(built.stdout+built.stderr);assert built.returncode==0,built.stdout+built.stderr
        for case in range(10) if name=='current' else [negatives[name]]:
            run=subprocess.run([str(exe),str(case)],capture_output=True,text=True,timeout=30,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
            expected=0 if name=='current' else 71
            row={'variant':name,'case':case,'exit_code':run.returncode,'expected':expected,'passed':run.returncode==expected,'stdout':run.stdout,'stderr':run.stderr};results.append(row)
    stop_calls=[]
    for f in SRC.rglob('*.c'):
        text=f.read_text(errors='replace')
        if re.search(r'\bapp_timer_(pause|stop_all)\s*\(',text):stop_calls.append(str(f.relative_to(SRC)))
    assert not stop_calls,stop_calls
    result={'passed':all(r['passed'] for r in results),'cases':results,'sourceSha256':{str(f):hashlib.sha256((SRC/f).read_bytes()).hexdigest() for f in files},'deviceAccess':False,'sanitizers':['address','undefined'],'leakSanitizer':False,'timerStopsOrPausesInProduction':stop_calls,'addedTimer':False,'addedHeap':False,'scope':'Complete production bat.c; cached snapshot, both modes, failure/skip/RTC-wrap/reset lifetime with ADC/RTC SDK boundaries modeled. No real timing/current measurement. Age is bounded at query, not continuously changing LCD time. No inference for a debugger/interrupt/RTC frozen for a whole counter revolution.'}
    (a.out/'RESULTS.json').write_text(json.dumps(result,indent=2)+'\n')
    print(('PASS' if result['passed'] else 'FAIL')+f' {len(results)} battery cache checks')
    if not result['passed']:
        for r in results:
            if not r['passed']:print(r)
        raise SystemExit(1)
if __name__=='__main__':main()
