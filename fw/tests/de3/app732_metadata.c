/* Standalone simulated NOR. Never reads or writes a real tag. */
#define main run_de344
#include "packed_vfs_persistence_de344.c"
#undef main
static void fixture(unsigned k) {
    for(unsigned i=0;i<540;i++)new_data[i]=(uint8_t)(k+31*i+(k>>8));
    for(unsigned i=0;i<128;i++)meta[i]=(uint8_t)(k*17+i*11+(k>>8));
    /* Valid, bounded notes plus non-uniform padding, including 00 and FF. */
    meta[0]=6; meta[1]=1; meta[2]=4;
    for(unsigned i=0;i<4;i++) {meta[3+i]='0'+k%10; k/=10;}
    meta[126]=0; meta[127]=255;
}
int main(void) {
    baseline();reset_baseline();
    unsigned total=0;
    for(unsigned f=0;f<53;f++) {
        char stage[20],dest[20],file[48];
        snprintf(stage,sizeof(stage),"/stage%02u",f);
        snprintf(dest,sizeof(dest),"/dir%02u",f);
        REQUIRE(driver()->create_dir(stage)==VFS_OK);
        for(unsigned i=0;i<20+(f<21);i++) {
            fixture(total);
            snprintf(file,sizeof(file),"%s/file%04u.bin",stage,total++);
            REQUIRE(vfs_persist_write_meta(driver(),file,new_data,540,meta)==540);
        }
        REQUIRE(driver()->rename_dir(stage,dest)==VFS_OK);
    }
    REQUIRE(total==1081);
    drop();
    REQUIRE(driver()->mount()==VFS_OK);
    total=0;
    for(unsigned f=0;f<53;f++) {
        char file[48];
        vfs_obj_t entry;
        snprintf(file,sizeof(file),"/stage%02u",f);
        REQUIRE(driver()->stat_file(file,&entry)==VFS_ERR_NOOBJ);
        for(unsigned i=0;i<20+(f<21);i++) {
            fixture(total);
            snprintf(file,sizeof(file),"/dir%02u/file%04u.bin",f,total++);
            REQUIRE(driver()->read_file_data(file,check,sizeof(check))==540);
            REQUIRE(!memcmp(check,new_data,540));
            REQUIRE(driver()->stat_file(file,&entry)==VFS_OK);
            REQUIRE(!memcmp(entry.meta,meta,128));
        }
    }
    drop();
    REQUIRE(total==1081 && !live);
    puts("PASS 1081 files in 53 folders renamed and remounted with mixed 128-byte metadata");
    return 0;
}
