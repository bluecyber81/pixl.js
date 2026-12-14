/* SPDX-License-Identifier: GPL-2.0-only
 * Exercise the actual staged writer against a NOR image, with and without
 * optional pages. Both paths must leave the entire medium byte-identical.
 */
#define main run_de344
#include "packed_vfs_persistence_de344.c"
#undef main

static uint8_t expected_disk[NOR_BYTES];

static void verify_invalidation(void) {
    nor_init(&media);
    uint8_t page[256], changed[256];
    memset(changed,0x33,sizeof(changed));
    mount_pages_t *scope=begin_pages(4096);
    REQUIRE(scope && !begin_pages(4096));
    end_pages(NULL);
    REQUIRE(mount_pages==scope);
    REQUIRE(!flash_read(&media.config,5,0,page,256) && page[0]==255);
    REQUIRE(!flash_read(&media.config,6,0,page,256));
    unsigned prev=read_calls;
    REQUIRE(!flash_read(&media.config,5,0,page,256) && read_calls==prev);
    REQUIRE(!flash_prog(&media.config,5,0,changed,256));
    REQUIRE(!flash_read(&media.config,5,0,page,256) && !memcmp(page,changed,256));
    REQUIRE(!flash_read(&media.config,6,0,page,256) && read_calls==prev+1);
    REQUIRE(!flash_erase(&media.config,5));
    REQUIRE(!flash_read(&media.config,5,0,page,256) && page[0]==255);
    read_fail_at=read_calls+1;
    REQUIRE(flash_read(&media.config,3,0,page,256)==LFS_ERR_IO && scope->used==0);
    read_fail_at=0;
    end_pages(scope);
    REQUIRE(!mount_pages && !live);
    void *held=mui_mem_malloc(18432-3500);
    REQUIRE(held && !begin_pages(3072));
    mui_mem_free(held);
}

static uint64_t run_groups(bool cache){
    reset_baseline();
    size_t initial=live;
    char stage[]="/temporary";
    REQUIRE(!driver()->create_dir(stage));
    size_t num=0;
    nor_reset_observation(&media);
    for(unsigned b=0;b<136;b++){
        unsigned count=b==135 ? 1 : 8;
        char paths[8][48];
        pfs_small_item_t items[8];
        for(unsigned j=0;j<count;j++){
            snprintf(paths[j],sizeof(paths[j]),"/temporary/fig%04u.bin",(unsigned)num++);
            items[j]=(pfs_small_item_t){paths[j],new_data+j,540};
        }
        void *held=mui_mem_malloc(18432-live-5000);
        REQUIRE(held);
        if(!cache)fail_at=alloc_calls+1;
        uint64_t expected=vfs_packed_revision(),after=0;
        REQUIRE(vfs_packed_create_group(expected,items,count,&after)==0);
        REQUIRE(after!=expected && !mount_pages);
        fail_at=0;
        mui_mem_free(held);
        REQUIRE(live==initial);
        REQUIRE(vfs_packed_create_group(expected,items,count,&after)!=0);
        REQUIRE(live==initial && !mount_pages);
    }
    REQUIRE(num==1081 && store->current.count>32);
    uint64_t reads=media.stats.reads;
    printf("stage cache=%u, reads=%llu, programs=%llu, erases=%llu, slots=%u\n",cache,
           (unsigned long long)reads,(unsigned long long)media.stats.programs,
           (unsigned long long)media.stats.erases,store->current.count);
    drop();
    if(cache) REQUIRE(!memcmp(media.disk,expected_disk,NOR_BYTES));
    else memcpy(expected_disk,media.disk,NOR_BYTES);
    uint64_t before_mount = media.stats.reads;
    REQUIRE(driver()->mount()==0 && !mount_pages);
    uint64_t mount_reads = media.stats.reads - before_mount;
    printf("App731 mount reads=%llu\n", (unsigned long long)mount_reads);
    REQUIRE(mount_reads <= 4787);
    for(unsigned i=0;i<store->current.count;i++){
        uint32_t count,body;
        REQUIRE(!shard_dimensions(store,i,&count,&body));
        REQUIRE(count && body);
        uint32_t id=store->parent_catalog[i].id;
        store->parent_catalog[i].id=0;
        uint32_t n=0,s=0;
        REQUIRE(!shard_dimensions(store,i,&n,&s) && n==count && s==body);
        store->parent_catalog[i].id=id;
    }
    for(unsigned i=0;i<num;i++){
        char name[48];
        snprintf(name,sizeof(name),"/temporary/fig%04u.bin",i);
        REQUIRE(driver()->read_file_data(name,check,sizeof(check))==540);
        REQUIRE(!memcmp(check,new_data+(i%8),540));
        vfs_obj_t entry;
        REQUIRE(!driver()->stat_file(name,&entry));
        REQUIRE(!memcmp(entry.meta,meta,128));
    }
    drop();
    return reads;
}
int main(void){
    verify_invalidation();
    for(unsigned i=0;i<sizeof(new_data);i++)new_data[i]=(uint8_t)(i*11+23);
    memset(meta,0xff,sizeof(meta));
    baseline();
    reset_baseline();
    for(unsigned i=0;i<600;i++){
        char path[40];
        snprintf(path,sizeof(path),"/existing%04u.bin",i);
        REQUIRE(pfs_replace(store,path,old_data,540,meta)==540);
    }
    drop();
    memcpy(saved,media.disk,NOR_BYTES);
    uint64_t uncached=run_groups(false), cached=run_groups(true);
    REQUIRE(cached<uncached && live==0);
    puts("PASS 1081 staged records, byte-identical NOR, cache invalidation and all shard dimensions");
    return 0;
}
