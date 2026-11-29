/* SPDX-License-Identifier: GPL-2.0-only
 * Public LittleFS read retry after a backend returns a partially filled buffer.
 * Original App689 guard must survive a full upstream upgrade. */
#include "packed_vfs_nor_de344.h"
#include <stdio.h>
#include <string.h>
static nor_fixture_t n;
static unsigned inject,hits,calls;
static int (*real_read)(const struct lfs_config *,lfs_block_t,lfs_off_t,void *,lfs_size_t);
static int failing_read(const struct lfs_config *cfg,lfs_block_t b,lfs_off_t off,void *p,lfs_size_t size) {
    calls++;
    if(inject) {
        inject=0;hits++;
        memset(p,0x6e,size);
        memcpy(p,n.disk+b*NOR_BLOCK+off,size/2);
        return LFS_ERR_IO;
    }
    return real_read(cfg,b,off,p,size);
}
int main(void) {
    static uint8_t cache[256],data[900],actual[200];
    nor_init(&n);real_read=n.config.read;n.config.read=failing_read;
    lfs_t fs;lfs_file_t file;const struct lfs_file_config fc={.buffer=cache};
    for(size_t i=0;i<sizeof(data);i++)data[i]=(uint8_t)(19*i+5);
    REQUIRE(lfs_format(&fs,&n.config)==0 && lfs_mount(&fs,&n.config)==0);
    REQUIRE(lfs_file_opencfg(&fs,&file,"retry",LFS_O_CREAT|LFS_O_WRONLY,&fc)==0);
    REQUIRE(lfs_file_write(&fs,&file,data,sizeof(data))==sizeof(data));
    REQUIRE(lfs_file_close(&fs,&file)==0 && lfs_unmount(&fs)==0 && lfs_mount(&fs,&n.config)==0);
    REQUIRE(lfs_file_opencfg(&fs,&file,"retry",LFS_O_RDONLY,&fc)==0);
    unsigned before=calls;inject=1;
    REQUIRE(lfs_file_read(&fs,&file,actual,sizeof(actual))==LFS_ERR_IO && hits==1);
    unsigned failed_calls=calls;
    REQUIRE(lfs_file_read(&fs,&file,actual,sizeof(actual))==sizeof(actual));
    REQUIRE(memcmp(actual,data,sizeof(actual))==0);
    REQUIRE(calls>failed_calls);
    REQUIRE(lfs_file_close(&fs,&file)==0 && lfs_unmount(&fs)==0);
    printf("{\"passed\":true,\"fault_hits\":%u,\"read_calls\":%u,\"retry_physically_reloaded\":true}\n",hits,calls-before);
    return 0;
}
