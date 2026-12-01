"""New source-bound UID feedback regression; no hardware or real user data.

Actual NTAG engine, UID transaction helpers, scene callbacks, timer guards and
view input compile together. SDK crypto/RNG/timers/display are injected.
Malloc/calloc/realloc all fail; notification must not request heap or a timer.
This is a new test, not a reconstruction of missing historical App701 scripts.
"""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess
from root_host import function
HERE=Path(__file__).resolve().parent
SRC=HERE.parents[1]/'application/src'

def actual(s,name):
    m=re.search(r'(?m)^(?:static )?(?:inline )?(?:[A-Za-z_][\w]*\s+)+\**'+re.escape(name)+r'\([^;]*?\)\s*\{',s)
    if not m: raise ValueError(name)
    return function(s[m.start():],name)

def strip_includes(s):return re.sub(r'(?m)^\s*#include[^\n]*\n','',s)

def generate(src,kind):
    prefix=(HERE/'nfc_lifecycle_host.c').read_text().split('/* ACTUAL_SOURCE */')[0]
    engine=prefix+strip_includes((src/'ntag/ntag_emu_v2.c').read_text())
    notice=strip_includes((src/'app/amiibo/uid_notice.h').read_text())
    helper=(src/'amiibo_helper.c').read_text()
    helpers='\n'.join(actual(helper,n) for n in ('to_little_endian_int32','is_valid_amiibo_ntag','amiibo_helper_rewrite_uid','amiibo_helper_rand_amiibo_uuid'))
    if kind=='file':
        rel='app/amiibo';scene=(src/rel/'scene/amiibo_scene_amiibo_detail.c').read_text();view=(src/rel/'view/amiibo_detail_view.c').read_text()
        view_header=strip_includes((src/rel/'view/amiibo_detail_view.h').read_text())
        app='''typedef struct { ntag_t ntag;amiibo_detail_view_t*p_amiibo_detail_view;void*p_scene_dispatcher;char *current_folder;bool focus_detail_file; } app_amiibo_t;
static void ntag_update(app_amiibo_t*a,ntag_t*n){(void)a;(void)n;save_calls++;}
static int app_amiibo_file_neighbor(app_amiibo_t*a,int8_t d,char*n,uint16_t*f,uint16_t*t){(void)a;(void)d;(void)n;*f=0;*t=0;navigations++;return 0;}
static void amiibo_scene_amiibo_detail_reload_error(app_amiibo_t*a,const char*p,int e){(void)a;(void)p;(void)e;}
static bool amiibo_scene_amiibo_detail_reload_ntag(app_amiibo_t*a,const char*p){(void)a;(void)p;return true;}
'''
        names=['ntag_gen','ntag_gen_retry','ntag_gen_timer','ntag_gen_timer_init','ntag_gen_stop','ntag_gen_schedule','amiibo_nfc_return_to_list','ntag_update_cb','app_amiibo_detail_view_on_event','amiibo_scene_amiibo_detail_on_exit']
        repl={'VIEW':'amiibo_detail_view_t','APP':'app_amiibo_t','VIEW_MEMBER':'p_amiibo_detail_view','VIEW_EVENT':'app_amiibo_detail_view_on_event','TIMER_INIT':'ntag_gen_timer_init','GENERATE':'ntag_gen','SCHEDULE':'ntag_gen_schedule','READ_CALLBACK':'ntag_update_cb','EXIT':'amiibo_scene_amiibo_detail_on_exit','VIEW_INPUT':'amiibo_detail_view_on_input','APP_NAME':'"file"','TAG_POINTER':'&app.ntag'}
        init='app.ntag=tag;'
    else:
        rel='app/amiibolink';scene=(src/rel/'scene/amiibolink_scene_main.c').read_text();view=(src/rel/'view/amiibolink_view.c').read_text()
        view_header=strip_includes((src/rel/'view/amiibolink_view.h').read_text())
        app='''typedef struct { amiibolink_view_t*p_amiibolink_view;void*p_scene_dispatcher; } app_amiibolink_t;
static uint8_t m_active_index;
static ble_amiibolink_mode_t m_active_mode=BLE_AMIIBOLINK_MODE_RANDOM_AUTO_GEN;
static bool ntag_update(app_amiibolink_t*a,uint8_t i,ntag_t*n){(void)a;(void)i;(void)n;save_calls++;return true;}
static void ntag_save_error(app_amiibolink_t*a){(void)a;ntag_emu_save_failed();}
static bool ntag_reload(app_amiibolink_t*a,uint8_t i){(void)a;(void)i;navigations++;return true;}
'''
        names=['ntag_generate_cb','ntag_generate_retry','ntag_generate_timer_request','ntag_generate_timer_init','ntag_generate_stop','ntag_generate_schedule','ntag_update_cb','amiibolink_scene_main_event_cb','amiibolink_scene_main_on_exit']
        repl={'VIEW':'amiibolink_view_t','APP':'app_amiibolink_t','VIEW_MEMBER':'p_amiibolink_view','VIEW_EVENT':'amiibolink_scene_main_event_cb','TIMER_INIT':'ntag_generate_timer_init','GENERATE':'ntag_generate_cb','SCHEDULE':'ntag_generate_schedule','READ_CALLBACK':'ntag_update_cb','EXIT':'amiibolink_scene_main_on_exit','VIEW_INPUT':'amiibolink_view_on_input','APP_NAME':'"link"','TAG_POINTER':'ntag_emu_get_current_tag()'}
        init=''
    code=(HERE/'uid_notice_failure.c.in').read_text()
    for key,value in {'ENGINE':engine,'NOTICE':notice,'HELPER':helpers,'VIEW_HEADER':view_header,'APP':app,'CALLBACKS':'\n'.join(actual(scene,n) for n in names),'VIEW_INPUT':actual(view,repl['VIEW_INPUT'])}.items():code=code.replace('@'+key+'@',value)
    code=code.replace('*APP_TAG=&tag; /* substituted to initialization, not retained pointer */',init)
    for key,value in repl.items():code=re.sub(r'\b'+key+r'\b',lambda m:value,code)
    return code

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--out',type=Path,required=True);args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    results=[]
    for kind in ['file','link']:
        base=generate(SRC,kind)
        variants={'normal':base,'no_failure_notice':base.replace('notice->visible = 1;','notice->visible = 0;'),'stale_timer_borrows_generation':base.replace('uint32_t generation = (uint32_t)(uintptr_t)token;','uint32_t generation = m_generate_generation; (void)token;')}
        for variant,code in variants.items():
            c=args.out/f'{kind}_{variant}.c';c.write_text(code);binary=c.with_suffix('')
            command=['gcc','-std=c11','-fgnu89-inline','-DBOARD_LCD=1','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-parameter','-Wno-unused-function','-Wno-unused-variable','-fno-pie','-no-pie','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-I',str(SRC/'ntag'),str(c),'-Wl,--wrap=malloc,--wrap=calloc,--wrap=realloc','-o',str(binary)]
            built=subprocess.run(command,capture_output=True,text=True,timeout=60);(args.out/(c.stem+'_build.log')).write_text(built.stdout+built.stderr)
            if built.returncode:raise RuntimeError(built.stdout+built.stderr)
            cases=range(16) if variant=='normal' else ([0,3] if variant=='no_failure_notice' else [8,9])
            for case in cases:
                run=subprocess.run([str(binary),str(case)],capture_output=True,text=True,timeout=15,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
                expected=0 if variant=='normal' else 71
                results.append({'kind':kind,'variant':variant,'case':case,'expected':expected,'exit_code':run.returncode,'passed':run.returncode==expected,'stdout':run.stdout,'stderr':run.stderr})
    paths=['app/amiibo/uid_notice.h','app/amiibo/scene/amiibo_scene_amiibo_detail.c','app/amiibo/view/amiibo_detail_view.c','app/amiibo/view/amiibo_detail_view.h','app/amiibolink/scene/amiibolink_scene_main.c','app/amiibolink/view/amiibolink_view.c','app/amiibolink/view/amiibolink_view.h','ntag/ntag_emu_v2.c','amiibo_helper.c']
    report={'passed':all(c['passed'] for c in results),'cases':results,'source_sha256':{p:hashlib.sha256((SRC/p).read_bytes()).hexdigest() for p in paths},'device_access':False,'sanitizers':['address','undefined'],'leak_sanitizer':False,'limits':['Production C and NTAG engine, modeled SDK crypto/RNG/timers/display.','No physical NFC/radio/LCD or S112 timing measurement.','All intercepted malloc/calloc/realloc return NULL; no allocation requested by the notification/retry UI.']}
    (args.out/'RESULTS.json').write_text(json.dumps(report,indent=2)+'\n')
    print(('PASS' if report['passed'] else 'FAIL')+f' {len(results)} UID feedback cases; including negative controls')
    if not report['passed']:
        for r in results:
            if not r['passed']:print(r)
        raise SystemExit(1)
if __name__=='__main__':main()
