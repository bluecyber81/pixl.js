"""Preserve App689's cache invalidation across the full LittleFS upgrade.

The negative control removes only the inherited guard. The public file API
must reject the first partial read and reload the bytes on retry.
"""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

HERE=Path(__file__).resolve().parent
LFS=HERE.parents[1]/'components/littlefs'
GUARD='            // A failed read may leave stale or partial data in this cache.\n            lfs_cache_drop(lfs, rcache);\n'

class CacheRetry(unittest.TestCase):
    def test_partial_failed_read_never_becomes_a_successful_cached_read(self):
        source=(LFS/'lfs.c').read_text()
        self.assertEqual(source.count(GUARD),1)
        arm=os.environ.get('PIXL_ARM32')=='1'
        sanitize=os.environ.get('PIXL_SANITIZE')=='1' and not arm
        with tempfile.TemporaryDirectory(prefix='lfs-cache-retry-') as temp:
            folder=Path(temp)
            for patched in (False,True):
                cfile=folder/('candidate.c' if patched else 'without_guard.c')
                cfile.write_text(source if patched else source.replace(GUARD,''))
                exe=cfile.with_suffix('.exe')
                cmd=['arm-linux-gnueabihf-gcc' if arm else 'gcc','-std=c11','-O1','-g',
                     '-Wall','-Wextra','-Werror','-DLFS_NO_MALLOC','-DLFS_NO_DEBUG','-DLFS_NO_WARN',
                     '-DLFS_NO_ERROR','-I'+str(LFS),'-I'+str(HERE),str(HERE/'lfs_cache_retry.c'),
                     str(HERE/'packed_vfs_nor_de344.c'),str(cfile),str(LFS/'lfs_util.c'),'-o',str(exe)]
                if arm:cmd+=['-static']
                elif sanitize:cmd+=['-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-pie','-no-pie']
                built=subprocess.run(cmd,text=True,capture_output=True,timeout=90)
                self.assertEqual(built.returncode,0,built.stdout+built.stderr)
                ran=subprocess.run((['qemu-arm'] if arm else [])+[str(exe)],text=True,capture_output=True,timeout=30)
                self.assertEqual(ran.returncode,0 if patched else 71,ran.stdout+ran.stderr)
                if patched:self.assertIn('"retry_physically_reloaded":true',ran.stdout)
                else:self.assertIn('memcmp(actual,data,sizeof(actual))==0',ran.stderr)
                print(('guard restored: ' if patched else 'negative control: ')+(ran.stdout+ran.stderr).strip())

if __name__=='__main__':unittest.main()
