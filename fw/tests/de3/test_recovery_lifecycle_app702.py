"""Recovery early selection, retained request, sleep/wake and SVC fault retry.

Actual C functions; linker bounds, GPIO, power SVC and application boundaries
modeled. New App702 source-bound checks, no real device or storage access.
"""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess
from root_host import function
HERE=Path(__file__).resolve().parent
SRC=HERE.parents[1]/'application/src'

def actual(s,name):
    m=re.search(r'(?m)^(?:static )?(?:inline )?(?:[A-Za-z_][\w]*\s+)+\**'+re.escape(name)+r'\([^;]*?\)\s*\{',s)
    if not m:raise ValueError(name)
    return function(s[m.start():],name)

def generate():
    cache=(SRC/'mod/cache.c').read_text();main=(SRC/'main.c').read_text()
    c=(HERE/'recovery_lifecycle_app702.c.in').read_text()
    defs='\n'.join(line for line in cache.splitlines() if line.startswith('#define CACHE_RAM_') or line.startswith('#define READ_ONLY_MAGIC'))
    cache_funcs='\n'.join(actual(cache,n) for n in ('cache_read_only_requested','cache_request_read_only','cache_enable_retention','cache_prepare_retention','cache_save'))
    cache_funcs=cache_funcs.replace('&__start_noinit','model_start').replace('&__stop_noinit','model_end')
    main_funcs='\n'.join(actual(main,n) for n in ('select_read_only_before_storage','prepare_storage_recovery_ui','shutdown_handler','check_wakeup_src'))
    c=c.replace('@CACHE@',defs+'\n'+cache_funcs).replace('@MAIN@',main_funcs)
    # Verify the actual main() ordering, apart from the injected function tests.
    entry=actual(main,'main')
    order=[entry.index(s) for s in ('select_read_only_before_storage();','hal_spi_bus_init();','settings_init();')]
    assert order==sorted(order) and len(set(order))==3,order
    return c

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    c=generate();variants={'current':c,'skip_retention_guard':c.replace('vfs_packed_read_only() && cache_prepare_retention() != NRF_SUCCESS','false'),'latch_failed_retention':c.replace('if (result == NRF_SUCCESS) m_retention_ready = true;','m_retention_ready = true;'),'drop_retained_request':c.replace('if (held || cache_read_only_requested())','if (held)')}
    results=[]
    for name,code in variants.items():
        path=a.out/(name+'.c');path.write_text(code);exe=path.with_suffix('')
        cmd=['gcc','-std=c11','-DBOARD_LCD=1','-DVFS_PACKED_LFS_ENABLE=1','-O1','-g','-Wall','-Wextra','-Werror','-Wno-unused-parameter','-Wno-unused-function','-fno-pie','-no-pie','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer',str(path),'-o',str(exe)]
        built=subprocess.run(cmd,capture_output=True,text=True,timeout=60);(a.out/(name+'_build.log')).write_text(built.stdout+built.stderr)
        if built.returncode:raise RuntimeError(built.stdout+built.stderr)
        cases=range(12) if name=='current' else ([6] if name=='skip_retention_guard' else [7] if name=='latch_failed_retention' else [3,4])
        for case in cases:
            run=subprocess.run([str(exe),str(case)],capture_output=True,text=True,timeout=15,env=dict(os.environ,ASAN_OPTIONS='detect_leaks=0'))
            expected=0 if name=='current' else 71
            results.append({'variant':name,'case':case,'expected':expected,'exit_code':run.returncode,'passed':run.returncode==expected,'stdout':run.stdout,'stderr':run.stderr})
    paths=['mod/cache.c','main.c']
    r={'passed':all(c['passed'] for c in results),'cases':results,'source_sha256':{p:hashlib.sha256((SRC/p).read_bytes()).hexdigest() for p in paths},'earlySelectionBeforeSpiAndSettings':True,'deviceAccess':False,'sanitizers':['address','undefined'],'leakSanitizer':False,'scope':'Actual selection/retention/shutdown/wake C functions; GPIO, link-time addresses and SVC errors modeled, no real RAM retention timing.'}
    (a.out/'RESULTS.json').write_text(json.dumps(r,indent=2)+'\n');print(('PASS' if r['passed'] else 'FAIL')+f' {len(results)} Recovery lifecycle checks')
    if not r['passed']:
        for result in results:
            if not result['passed']:print(result)
        raise SystemExit(1)
if __name__=='__main__':main()
