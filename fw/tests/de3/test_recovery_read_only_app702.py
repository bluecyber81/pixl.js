"""Reconstructed actual-source recovery integration; no historical-byte claim."""
import argparse, hashlib, json, os, subprocess, tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
FW=HERE.parents[1]
SRC=FW/'application/src'

def build_and_run(out, sanitize=False, mutation=None):
    core=SRC/'mod/vfs';lfs=FW/'components/littlefs'
    with tempfile.TemporaryDirectory(prefix='recovery702-') as tmp:
        tmp=Path(tmp)
        sources=['packed_fs.c','packed_fs.h','vfs_driver_packed.c','vfs_persist.c','vfs_persist.h',
                 'vfs.h','vfs_driver_fs.h','vfs_packed_runtime.c','vfs_packed_runtime.h','vfs_packed_identity.h','vfs_meta.h']
        for name in sources:(tmp/name).write_bytes((core/name).read_bytes())
        # Relative runtime_diag include resolves from the copied headers.
        (tmp/'runtime_diag.h').write_bytes((SRC/'mod/runtime_diag.h').read_bytes())
        for name in ['vfs_packed_runtime.h','vfs_driver_packed.c']:
            p=tmp/name;p.write_text(p.read_text().replace('"../runtime_diag.h"','"runtime_diag.h"'))
        if mutation:
            file,old,new=mutation;p=tmp/file;s=p.read_text();assert old in s;s=s.replace(old,new,1);p.write_text(s)
        contract=(HERE/'packed_vfs_persistence_de344.c').read_text()
        contract=contract.replace('void vfs_packed_latch_recovery(void){}','')
        contract=contract.replace('return (uint32_t)media.config.prog(',
            '++ro_prog_attempts;if(model_locked)return 15;return (uint32_t)media.config.prog(')
        contract=contract.replace('return (uint32_t)media.config.erase(',
            '++ro_erase_attempts;if(model_locked)return 15;return (uint32_t)media.config.erase(')
        (tmp/'contract.c').write_text(contract)
        (tmp/'test.c').write_text('#include <stdbool.h>\n'+(HERE/'recovery_read_only_app702.c.in').read_text())
        (tmp/'boards.h').write_text('#pragma once\n#define BOARD_LCD 1\n#define VFS_PACKED_LFS_ENABLE 1\n')
        (tmp/'mui_mem.h').write_bytes((HERE/'packed_test_mui_mem.h').read_bytes())
        (tmp/'cache.h').write_text('#pragma once\n#include <stdbool.h>\nbool cache_read_only_requested(void);\n')
        (tmp/'hal_spi_flash.h').write_text('''#pragma once
#include <stdint.h>
#include <stddef.h>
#include <stdbool.h>
#define NRF_SUCCESS 0
typedef struct { uint32_t block_size,block_count,page_size; } flash_info_t;
uint32_t hal_spi_flash_init(void);uint32_t hal_spi_flash_info(flash_info_t*);
uint32_t hal_spi_flash_read(uint32_t,void*,size_t);uint32_t hal_spi_flash_prog(uint32_t,const void*,size_t);
uint32_t hal_spi_flash_erase(uint32_t);
void hal_spi_flash_lock_writes(void);bool hal_spi_flash_writes_locked(void);
''')
        exe=tmp/'test'
        cmd=['gcc','-std=c11','-O1','-g','-Wall','-Wextra','-Werror','-Wno-misleading-indentation','-Wno-sign-compare',
             '-DLFS_NO_MALLOC','-DLFS_NO_DEBUG','-DLFS_NO_WARN','-DLFS_NO_ERROR',
             '-DBOARD_LCD','-DVFS_PACKED_LFS_ENABLE','-DPIXL_GROUP_CREATE_ENABLE',
             '-DSTORE_CORE="'+str(tmp/'packed_fs.c')+'"','-DSTORE_ADAPTER="'+str(tmp/'vfs_driver_packed.c')+'"',
             '-DCONTRACT="'+str(tmp/'contract.c')+'"','-DRUNTIME_SOURCE="'+str(tmp/'vfs_packed_runtime.c')+'"']
        for inc in (tmp,lfs,HERE):cmd+=['-I',str(inc)]
        if sanitize:cmd+=['-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-no-pie']
        cmd += [str(tmp/'test.c'),str(HERE/'packed_vfs_nor_de344.c'),str(tmp/'vfs_persist.c'),str(lfs/'lfs.c'),str(lfs/'lfs_util.c'),'-o',str(exe)]
        r=subprocess.run(cmd,capture_output=True,text=True);assert r.returncode==0,r.stdout+r.stderr
        logs=[]
        cases=range(14) if not mutation else range(4)
        for scenario in cases:
            r=subprocess.run([str(exe),str(scenario)],capture_output=True,text=True,timeout=120)
            logs.append({'scenario':scenario,'exitCode':r.returncode,'output':r.stdout+r.stderr})
            if mutation and r.returncode:break
            assert r.returncode==0,logs[-1]
        if mutation:assert any(r['exitCode'] for r in logs),'negative control not detected'
        return logs

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--sanitize',action='store_true');ap.add_argument('--negative',action='store_true');args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    report={'sourceKind':'reconstructed qualification of documented historical semantics plus new integration','deviceAccess':False,'sanitize':args.sanitize,'cases':build_and_run(args.out,args.sanitize)}
    if args.negative:
        mutations=[
            ('packed_fs.c','if (!fs->read_only && fs->gc_state','if (fs->gc_state'),
            ('packed_fs.c','if (write && fs->read_only)','if (false && write && fs->read_only)'),
            ('packed_fs.c','if (fs && fs->read_only) return PFS_ERR_READ_ONLY;','if (false && fs && fs->read_only) return PFS_ERR_READ_ONLY;'),
            ('vfs_driver_packed.c','if (vfs_packed_read_only()) return map_error(pfs_lock_read_only(store));','/* missing core lock */'),
            ('vfs_persist.c','return vfs_packed_read_only();','return false; /* missing journal policy */'),
        ]
        report['negativeControls']=[{'mutation':m,'cases':build_and_run(args.out,False,m),'detected':True} for m in mutations]
    report['sourceHashes']={str(p.relative_to(FW)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (SRC/'mod/vfs').glob('*.[ch]')}
    report['passed']=True
    (args.out/'RECOVERY_READ_ONLY.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'passed':True,'scenarios':len(report['cases']),'negativeControls':len(report.get('negativeControls',[])),'sanitize':args.sanitize}))
