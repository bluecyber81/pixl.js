#define _POSIX_C_SOURCE 200809L
#include <unistd.h>
#include <sys/wait.h>
/* Offline integration: exact PackedFS, VFS adapter and persistence path.
 * Only physical SPI NOR and malloc are host substitutes. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#include "packed_vfs_nor_de344.h"
#include "hal_spi_flash.h"
#include "mui_mem.h"

#ifdef SMALL_CREATE_FAULT_TEST
static bool report_full_media;
static lfs_ssize_t available_space_fault(lfs_t *fs) {
    return report_full_media ? (lfs_ssize_t)NOR_BLOCKS : lfs_fs_size(fs);
}
#define lfs_fs_size available_space_fault
#endif

static nor_fixture_t media;
static uint8_t saved[NOR_BYTES];
static void *owners[128];
static size_t sizes[128], live, peak;
static unsigned alloc_calls, fail_at, cases, fault_cases, old_states, new_states;
static unsigned read_calls, read_fail_at, read_fault_cases;
static uint8_t old_data[2048], new_data[2048], check[4096], meta[128];
#ifndef TEST_REAL_TLSF
void mui_mem_monitor(mui_mem_monitor_t *mon) {
    memset(mon, 0, sizeof(*mon));
    mon->free_biggest_size = (uint32_t)(18432 - live);
}
void *mui_mem_malloc(size_t size) {
    ++alloc_calls;
    if (alloc_calls==fail_at || size>18432-live) return NULL;
    for(unsigned i=0;i<128;i++)if(!owners[i]){
        void *p=malloc(size?size:1);REQUIRE(p);owners[i]=p;sizes[i]=size;live+=size;
        if(live>peak)peak=live;return p;
    }
    REQUIRE(0);return NULL;
}
void mui_mem_free(void *p) {
    if(!p)return;
    for(unsigned i=0;i<128;i++)if(owners[i]==p){live-=sizes[i];free(p);owners[i]=NULL;return;}
    REQUIRE(0);
}
#endif
uint32_t hal_spi_flash_init(void){return 0;}
uint32_t hal_spi_flash_info(flash_info_t *out){*out=(flash_info_t){4096,512,256};return 0;}
uint32_t hal_spi_flash_read(uint32_t at,void *p,size_t n){if(++read_calls==read_fail_at)return 1;return (uint32_t)media.config.read(&media.config,at/4096,at%4096,p,n);}
uint32_t hal_spi_flash_prog(uint32_t at,const void *p,size_t n){return (uint32_t)media.config.prog(&media.config,at/4096,at%4096,p,n);}
uint32_t hal_spi_flash_erase(uint32_t at){return (uint32_t)media.config.erase(&media.config,at/4096);}
void vfs_packed_latch_recovery(void){}
#include STORE_CORE
#include STORE_ADAPTER

static vfs_driver_t *driver(void){return (vfs_driver_t *)&vfs_driver_fs;}
static void drop(void){
    REQUIRE(vfs_packed_handles_idle());REQUIRE(!vfs_persist_active(driver()));
    REQUIRE(driver()->umount()==0);REQUIRE(pfs_destroy(store)==0);store=NULL;REQUIRE(live==0);
}
static void baseline(void){
    fail_at=0;nor_disarm(&media);nor_init(&media);REQUIRE(driver()->format()==0);
    uint8_t identity[32]={1};REQUIRE(vfs_packed_bind_import(identity)==0);
    REQUIRE(vfs_persist_write_meta(driver(),"/saved",old_data,sizeof(old_data),meta)==sizeof(old_data));
    REQUIRE(vfs_packed_finish_import()==0);REQUIRE(pfs_gc(store)==0);drop();
    memcpy(saved,media.disk,sizeof(saved));
}
static void reset_baseline(void){
    if(store)drop();fail_at=0;nor_disarm(&media);memcpy(media.disk,saved,sizeof(saved));
    nor_reset_observation(&media);REQUIRE(driver()->mount()==0);REQUIRE(vfs_packed_handles_idle());
}
static unsigned state(void){
    fail_at=0;int n=driver()->read_file_data("/saved",check,sizeof(check));REQUIRE(n==2048);
    vfs_obj_t info;REQUIRE(driver()->stat_file("/saved",&info)==0);REQUIRE(!memcmp(info.meta,meta,128));
    if(!memcmp(check,old_data,2048))return 0;
    REQUIRE(!memcmp(check,new_data,2048));return 1;
}
static void boundary_api(void){
    reset_baseline();size_t initial=live;vfs_file_t f={0};vfs_dir_t d={0};
    const char *invalid[]={"", "relative", "/", "/a/", "/a//b", "/a/../b", "/a/./b"};
    for(unsigned i=0;i<sizeof(invalid)/sizeof(*invalid);i++){
        REQUIRE(driver()->open_file(invalid[i],&f,VFS_MODE_CREATE|VFS_MODE_WRITEONLY)<0);REQUIRE(!f.handle);
        REQUIRE(vfs_packed_handles_idle());REQUIRE(live==initial);cases++;
    }
    for(unsigned n=0;n<=2049;n+=(n<1?1:n<2048?2047:1)){
        int r=vfs_persist_write(driver(),"/boundary",new_data,n);
        if(n<=2048){REQUIRE(r==(int)n);REQUIRE(driver()->read_file_data("/boundary",check,sizeof(check))==(int)n);REQUIRE(!memcmp(check,new_data,n));}
        else REQUIRE(r==VFS_ERR_UNSUPT);
        REQUIRE(vfs_packed_handles_idle());REQUIRE(live==initial);cases++;
    }
    for(unsigned n=0;n<=129;n+=(n==0?127:1)){
        int r=driver()->update_file_meta("/saved",meta,n);REQUIRE(r==(n<=128?0:VFS_ERR_FAIL));
        REQUIRE(live==initial);cases++;
    }
    REQUIRE(driver()->open_file("/saved",&f,VFS_MODE_READONLY)==0);
    REQUIRE(driver()->read_file(&f,NULL,1)==VFS_ERR_FAIL);
    REQUIRE(driver()->read_file(&f,check,(size_t)INT32_MAX+1)==VFS_ERR_FAIL);
    REQUIRE(driver()->write_file(&f,check,1)<0);REQUIRE(driver()->close_file(&f)==0);REQUIRE(!f.handle);
    REQUIRE(driver()->close_file(&f)<0);REQUIRE(driver()->abort_file(&f)==0);
    REQUIRE(driver()->open_dir("/",&d)==0);REQUIRE(driver()->umount()<0);REQUIRE(driver()->format()<0);
    REQUIRE(driver()->close_dir(&d)==0);REQUIRE(!d.handle);REQUIRE(live==initial);cases+=8;
    puts("PASS VFS paths, lengths0/1/2048/2049, raw128 bounds, readonly and lifecycle");
}
static void handles(void){
    reset_baseline();size_t initial=live;vfs_file_t files[9]={0};vfs_dir_t dirs[9]={0};
    for(unsigned split=0;split<=8;split++){
        for(unsigned i=0;i<split;i++)REQUIRE(driver()->open_file("/saved",&files[i],VFS_MODE_READONLY)==0);
        for(unsigned i=split;i<8;i++)REQUIRE(driver()->open_dir("/",&dirs[i])==0);
        REQUIRE(driver()->open_file("/saved",&files[8],VFS_MODE_READONLY)<0);REQUIRE(!files[8].handle);
        REQUIRE(driver()->open_dir("/",&dirs[8])<0);REQUIRE(!dirs[8].handle);
        REQUIRE(driver()->umount()<0);REQUIRE(driver()->format()<0);
        for(unsigned i=0;i<split;i++)REQUIRE(driver()->close_file(&files[i])==0);
        for(unsigned i=split;i<8;i++)REQUIRE(driver()->close_dir(&dirs[i])==0);
        REQUIRE(vfs_packed_handles_idle());REQUIRE(live==initial);cases++;
    }
    REQUIRE(driver()->open_file("/saved",&files[0],VFS_MODE_WRITEONLY|VFS_MODE_TRUNC)==0);
    REQUIRE(driver()->write_file(&files[0],new_data,2048)==2048);
    REQUIRE(vfs_persist_write(driver(),"/saved",old_data,2048)<0);
    REQUIRE(driver()->open_file("/second",&files[1],VFS_MODE_CREATE|VFS_MODE_WRITEONLY)<0);
    REQUIRE(driver()->open_file("/saved",&files[1],VFS_MODE_READONLY)==0);
    REQUIRE(driver()->read_file(&files[1],check,2048)==2048);REQUIRE(!memcmp(check,old_data,2048));
    REQUIRE(driver()->abort_file(&files[0])==0);REQUIRE(driver()->close_file(&files[1])==0);
    REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);
    REQUIRE(live==initial);cases++;puts("PASS mixed8-handle boundary, pinned reader and external-writer ownership");
}
static void oom(void){
    reset_baseline();alloc_calls=0;REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);
    unsigned attempts=alloc_calls;REQUIRE(attempts>2);
    for(unsigned nth=1;nth<=attempts;nth++){
        reset_baseline();size_t initial=live;alloc_calls=0;fail_at=nth;
        int r=vfs_persist_write(driver(),"/saved",new_data,2048);REQUIRE(r<0);fail_at=0;
        REQUIRE(!vfs_persist_active(driver()));REQUIRE(vfs_packed_handles_idle());REQUIRE(live==initial);
        unsigned present=state();old_states+=!present;new_states+=present;
        REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);REQUIRE(state()==1);
        REQUIRE(live==initial);cases++;
    }
    for(unsigned kind=0;kind<3;kind++){
        reset_baseline();size_t initial=live;alloc_calls=0;fail_at=1;
        vfs_file_t f={0};vfs_dir_t d={0};
        int r=kind==0?driver()->open_dir("/",&d):driver()->open_file("/saved",&f,kind==1?VFS_MODE_READONLY:VFS_MODE_WRITEONLY);
        REQUIRE(r==VFS_ERR_NOMEM);REQUIRE(!f.handle&&!d.handle);fail_at=0;
        REQUIRE(vfs_packed_handles_idle());REQUIRE(live==initial);cases++;
    }
    printf("PASS one-shot OOM at all%u persistence allocations; old/new committed state and retry remain valid\n",attempts);
}
static void fault_io(void){
    reset_baseline();nor_reset_observation(&media);REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);
    unsigned count=media.stats.event_count;REQUIRE(count>1&&count<1000);
    for(unsigned nth=1;nth<=count;nth++){
        reset_baseline();size_t initial=live;nor_arm(&media,NOR_RETURN_IO_BEFORE,nth,NULL);
        int r=vfs_persist_write(driver(),"/saved",new_data,2048);
        REQUIRE(media.fault_triggered);
        /* A maintenance I/O failure after durable publication must preserve
         * success. It still poisons new writes; remount must find the new data. */
        REQUIRE(r<0 || (r==2048 && pfs_poisoned(store)));nor_disarm(&media);
        REQUIRE(!vfs_persist_active(driver()));REQUIRE(vfs_packed_handles_idle());REQUIRE(live==initial);
        drop();REQUIRE(driver()->mount()==0);unsigned present=state();
        if(r>=0)REQUIRE(present==1);old_states+=!present;new_states+=present;
        REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);REQUIRE(state()==1);
        fault_cases++;
    }
    printf("PASS I/O failures at all%u program/erase calls, no handle leak and exact old/new after remount\n",count);
}
static void fault_read(void){
    reset_baseline();read_calls=0;REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);
    unsigned count=read_calls;REQUIRE(count>1&&count<1000);
    for(unsigned nth=1;nth<=count;nth++){
        reset_baseline();size_t initial=live;read_calls=0;read_fail_at=nth;
        int r=vfs_persist_write(driver(),"/saved",new_data,2048);
        REQUIRE(read_calls>=read_fail_at);
        REQUIRE(r<0 || (r==2048 && pfs_poisoned(store)));read_fail_at=0;
        REQUIRE(!vfs_persist_active(driver()));REQUIRE(vfs_packed_handles_idle());REQUIRE(live==initial);
        drop();REQUIRE(driver()->mount()==0);unsigned present=state();
        if(r>=0)REQUIRE(present==1);old_states+=!present;new_states+=present;
        REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);REQUIRE(state()==1);
        read_fault_cases++;
    }
    printf("PASS read I/O failures at all%u calls; no stranded owner, no partial data/raw128 after remount\n",count);
}
static void mount_oom(void){
    for (unsigned i = 1; i <= 2; ++i) {
        reset_baseline();drop();REQUIRE(configure()==0);size_t initial=live;
        alloc_calls=0;fail_at=i;unsigned writes=media.stats.event_count;
        REQUIRE(driver()->mount()==0);REQUIRE(alloc_calls==2);fail_at=0;
        REQUIRE(media.stats.event_count==writes);REQUIRE(live==initial);REQUIRE(state()==0);cases++;
    }
    puts("PASS either mount cache or index allocation may fail without skipped validation, writes or leaks");
}

static void mount_io(void) {
    reset_baseline();
    char path[20];
    for (unsigned i = 0; i < 100; ++i) {
        snprintf(path, sizeof(path), "/figure%03u.bin", i);
        REQUIRE(pfs_replace(store, path, new_data, 540, meta) == 540);
    }
    drop();
    REQUIRE(configure() == 0);
    nor_reset_observation(&media);
    REQUIRE(pfs_mount(store) == 0); /* Same production scanner without the adapter's cache. */
    uint64_t uncached = media.stats.reads;
    REQUIRE(!media.stats.programs && !media.stats.erases);
    drop();
    REQUIRE(configure() == 0);
    void *reserve = mui_mem_malloc(18432 - live - 5500);
    REQUIRE(reserve);
    nor_reset_observation(&media);
    REQUIRE(driver()->mount() == 0);
    uint64_t four_pages = media.stats.reads;
    mui_mem_free(reserve);
    REQUIRE(!media.stats.programs && !media.stats.erases);
    drop();
    REQUIRE(configure() == 0);
    reserve = mui_mem_malloc(18432 - live - 7000);
    REQUIRE(reserve);
    nor_reset_observation(&media);
    REQUIRE(driver()->mount() == 0);
    uint64_t eight_pages = media.stats.reads;
    mui_mem_free(reserve);
    REQUIRE(!media.stats.programs && !media.stats.erases);
    drop();
    REQUIRE(configure() == 0);
    reserve = mui_mem_malloc(18432 - live - 9000);
    REQUIRE(reserve);
    nor_reset_observation(&media);
    REQUIRE(driver()->mount() == 0);
    uint64_t sixteen_pages = media.stats.reads;
    mui_mem_free(reserve);
    REQUIRE(!media.stats.programs && !media.stats.erases);
    drop();
    nor_reset_observation(&media);
    REQUIRE(driver()->mount() == 0);
    REQUIRE(!media.stats.programs && !media.stats.erases && !mount_pages);
    unsigned mount_reads = (unsigned)media.stats.reads;
    REQUIRE(media.stats.reads <= sixteen_pages && sixteen_pages < eight_pages && eight_pages < four_pages && four_pages < uncached);
    printf("BENCH same 100-figure cold mount: %llu uncached / %llu four-page / %llu eight-page / %llu sixteen-page / %llu twenty-four-page physical reads of 256 bytes\n",
           (unsigned long long)uncached, (unsigned long long)four_pages,
           (unsigned long long)eight_pages, (unsigned long long)sixteen_pages, (unsigned long long)media.stats.reads);
    for (unsigned i = 0; i < 100; ++i) {
        snprintf(path, sizeof(path), "/figure%03u.bin", i);
        vfs_obj_t obj;
        REQUIRE(driver()->stat_file(path, &obj) == 0 && !memcmp(obj.meta, meta, sizeof(meta)));
        REQUIRE(driver()->read_file_data(path, check, sizeof(check)) == 540 && !memcmp(check, new_data, 540));
    }
    /* Host-only saved medium proves the complete cached-mount failure sweep
     * never alters flash. Each physical read fails once, then a clean retry
     * must validate the same collection again without retained cache data. */
    uint8_t *unchanged_media = malloc(NOR_BYTES);
    REQUIRE(unchanged_media);
    memcpy(unchanged_media, media.disk, NOR_BYTES);
    for (unsigned fault = 1; fault <= mount_reads; ++fault) {
        drop();
        read_calls = 0;
        read_fail_at = fault;
        nor_reset_observation(&media);
        REQUIRE(driver()->mount() != 0 && !pfs_mounted(store) && !mount_pages);
        REQUIRE(read_calls == fault);
        read_fail_at = 0;
        REQUIRE(driver()->mount() == 0 && !mount_pages);
        REQUIRE(!media.stats.programs && !media.stats.erases);
        REQUIRE(!memcmp(unchanged_media, media.disk, NOR_BYTES));
    }
    free(unchanged_media);
    printf("PASS cached cold mount I/O failure at all %u physical reads; clean retry, unchanged NOR and no retained cache\n", mount_reads);

    /* Extend the same medium; all four mounts see identical flash contents. */
    for (unsigned i = 100; i < 1081; ++i) {
        snprintf(path, sizeof(path), "/figure%03u.bin", i);
        REQUIRE(pfs_replace(store, path, new_data, 540, meta) == 540);
    }
    uint64_t prior_reads[2] = {0};
    for (unsigned run = 0; run < 4; ++run) {
        unsigned tier = run % 2; /* alternate 16 and 24 */
        drop();
        REQUIRE(configure() == 0);
        reserve = tier ? NULL : mui_mem_malloc(18432 - live - 9000);
        REQUIRE(tier || reserve);
        nor_reset_observation(&media);
        REQUIRE(driver()->mount() == 0 && !mount_pages);
        REQUIRE(!media.stats.erases && !media.stats.programs);
        REQUIRE(media.stats.read_bytes == media.stats.reads * NOR_UNIT);
        if (run >= 2) REQUIRE(prior_reads[tier] == media.stats.reads);
        prior_reads[tier] = media.stats.reads;
        if (reserve) mui_mem_free(reserve);
    }
    /* Automatic cleanup changes metadata-block layout. This 1081-file trace
     * can fit the same working set in both tiers (3047 reads each); a larger
     * cache need not strictly improve every image. It must not regress, and
     * the smaller 100-file trace above still exercises strict tier savings. */
    REQUIRE(prior_reads[1] <= prior_reads[0] && prior_reads[1] <= 3057);
    for (unsigned i = 0; i < 1081; ++i) {
        snprintf(path, sizeof(path), "/figure%03u.bin", i);
        vfs_obj_t obj;
        REQUIRE(driver()->stat_file(path, &obj) == 0 && !memcmp(obj.meta, meta, sizeof(meta)));
        REQUIRE(driver()->read_file_data(path, check, sizeof(check)) == 540 && !memcmp(check, new_data, 540));
    }
    printf("BENCH same 1081-figure cold mount: %llu sixteen-page / %llu twenty-four-page physical reads of 256 bytes, two runs each, all payloads and metadata verified\n",
           (unsigned long long)prior_reads[0], (unsigned long long)prior_reads[1]);
}

/* Create a genuine old journal record on the synthetic NOR. The canonical
 * bytes may agree with the incoming save before recovery, but differ after. */
static void pending_replacement(const char *path, const uint8_t tag[540]) {
    uint8_t record[212 + 540] = {0}, pending[80] = {0};
    put32(record, 0x31524750u);
    put32(record + 4, 1);
    put32(record + 8, 540);
    put32(record + 12, ~crc(~0u, tag, 540));
    memcpy(record + 16, path, strlen(path) + 1);
    memcpy(record + 80, meta, sizeof(meta));
    put32(record + 208, ~crc(~0u, record, 208));
    memcpy(record + 212, tag, 540);
    put32(pending, 0x31545050u);
    memcpy(pending + 8, record + 208, 4);
    memcpy(pending + 12, path, strlen(path) + 1);
    put32(pending + 76, ~crc(~0u, pending, 76));
    REQUIRE(pfs_replace(store, "/.pixl_txn_new", record, sizeof(record), NULL) == sizeof(record));
    REQUIRE(pfs_replace(store, "/.pixl_txn_pending", pending, sizeof(pending), NULL) == sizeof(pending));
}

static void recovery_before_compare(void) {
    const char *path = "/tag.bin";
    for (unsigned requested_old = 0; requested_old <= 1; ++requested_old) {
        reset_baseline();
        REQUIRE(vfs_persist_write_meta(driver(), path, old_data, 540, meta) == 540);
        pending_replacement(path, new_data);
        const uint8_t *requested = requested_old ? old_data : new_data;
        REQUIRE(vfs_persist_write(driver(), path, requested, 540) == 540);
        REQUIRE(driver()->read_file_data(path, check, sizeof(check)) == 540 && !memcmp(check, requested, 540));
        vfs_obj_t obj;
        REQUIRE(driver()->stat_file(path, &obj) == VFS_OK && !memcmp(obj.meta, meta, sizeof(meta)));
        REQUIRE(driver()->stat_file("/.pixl_txn_pending", &obj) == VFS_ERR_NOOBJ);
    }
}

static void repeated_saves(void) {
    reset_baseline();
    const char *path = "/tag.bin";
    uint8_t tag[540], changed_meta[128];
    memcpy(tag, old_data, sizeof(tag));
    memcpy(changed_meta, meta, sizeof(meta));
    REQUIRE(vfs_persist_write_meta(driver(), path, tag, sizeof(tag), meta) == sizeof(tag));
    uint64_t original_revision = vfs_packed_revision();
    nor_reset_observation(&media);
    for (unsigned i = 0; i < 100; ++i) {
        REQUIRE(vfs_persist_write_meta(driver(), path, tag, sizeof(tag), i % 2 ? meta : NULL) == sizeof(tag));
    }
    REQUIRE(media.stats.programs == 0 && media.stats.erases == 0);
    REQUIRE(vfs_packed_revision() == original_revision);
    uint64_t equal_reads = media.stats.reads;
    nor_reset_observation(&media);
    for (unsigned i = 0; i < 100; ++i) {
        ++tag[sizeof(tag)-1]; /* Differ only in the final partial comparison buffer. */
        REQUIRE(vfs_persist_write(driver(), path, tag, sizeof(tag)) == sizeof(tag));
    }
    REQUIRE(media.stats.programs >= 100 && media.stats.erases > 0);
    printf("BENCH 100 identical NTAG saves: %llu reads, 0 programs, 0 erases; 100 changed: %llu reads, %llu programs, %llu erases\n",
        (unsigned long long)equal_reads, (unsigned long long)media.stats.reads,
        (unsigned long long)media.stats.programs, (unsigned long long)media.stats.erases);
    original_revision = vfs_packed_revision();
    changed_meta[127] ^= 1;
    REQUIRE(vfs_persist_write_meta(driver(), path, tag, sizeof(tag), changed_meta) == sizeof(tag));
    REQUIRE(vfs_packed_revision() != original_revision);
    drop(); REQUIRE(driver()->mount() == 0);
    vfs_obj_t obj;
    REQUIRE(driver()->stat_file(path, &obj) == 0 && !memcmp(obj.meta, changed_meta, sizeof(meta)));
    REQUIRE(driver()->read_file_data(path, check, sizeof(check)) == sizeof(tag) && !memcmp(check, tag, sizeof(tag)));
    nor_reset_observation(&media);
    REQUIRE(vfs_persist_write_meta(driver(), path, tag, sizeof(tag), changed_meta) == sizeof(tag));
    REQUIRE(media.stats.programs == 0 && media.stats.erases == 0);
    /* An invalid legacy pending marker must stop even an identical save. */
    uint8_t bad_marker[8] = {0};
    REQUIRE(pfs_replace(store, "/.pixl_txn_pending", bad_marker, sizeof(bad_marker), NULL) == sizeof(bad_marker));
    REQUIRE(vfs_persist_write(driver(), path, tag, sizeof(tag)) == VFS_ERR_CRPT);
}
/* Repeated directory lookups use LittleFS's global read cache. Its buffer is
 * reused across pages/blocks; the physical flash page, not that pointer, is the key. */
static void mount_metadata_cache(void) {
    nor_init(&media);
    mount_pages_t *pages = mount_cache_alloc();
    REQUIRE(pages && pages->capacity == MOUNT_SLOTS);
    uint8_t payload[PFS_CACHE_SIZE];
    uint8_t *metadata = media.config.read_buffer;
    for (unsigned b = 0; b < 2; ++b)
        for (unsigned page = 0; page < 16; ++page)
            memset(media.disk + b * PFS_BLOCK_SIZE + page * PFS_CACHE_SIZE,
                   16 * b + page, PFS_CACHE_SIZE);
    mount_pages = pages;
    read_calls = 0;
    REQUIRE(flash_read(&media.config, 0, 256, metadata, 256) == 0 && metadata[0] == 1);
    REQUIRE(flash_read(&media.config, 0, 512, metadata, 256) == 0 && metadata[0] == 2);
    REQUIRE(flash_read(&media.config, 1, 256, metadata, 256) == 0 && metadata[0] == 17);
    REQUIRE(flash_read(&media.config, 0, 256, metadata, 256) == 0 && metadata[0] == 1 && read_calls == 3);
    REQUIRE(flash_read(&media.config, 0, 256, payload, 256) == 0 && payload[255] == 1 && read_calls == 4);
    read_fail_at = 5;
    REQUIRE(flash_read(&media.config, 0, 768, metadata, 256) == LFS_ERR_IO);
    REQUIRE(flash_read(&media.config, 0, 768, metadata, 256) == 0 && metadata[255] == 3 && read_calls == 6);
    mount_pages = NULL;
    mui_mem_free(pages);
    REQUIRE(flash_read(&media.config, 0, 256, metadata, 256) == 0 && read_calls == 7);
    read_fail_at = read_calls = 0;
}

static void mount_cache_allocation_boundaries(void) {
    const size_t largest = 24u * 260u + 2u * sizeof(size_t) + 4096u;
    const size_t large = 16u * 260u + 2u * sizeof(size_t) + 4096u;
    const size_t medium = 8u * 260u + 2u * sizeof(size_t) + 4096u;
    const size_t available[] = {largest, largest - 1, large, large - 1, medium, medium - 1};
    const unsigned expected[] = {24, 16, 16, 8, 8, 4};
    REQUIRE(!live);
    for (unsigned i = 0; i < sizeof(expected) / sizeof(expected[0]); ++i) {
        void *held = mui_mem_malloc(18432 - available[i]);
        REQUIRE(held);
        size_t prior = live;
        mount_pages_t *cache = mount_cache_alloc();
        REQUIRE(cache && cache->capacity == expected[i] && cache->used == 0);
        REQUIRE(18432 - live >= 4096 + sizeof(size_t));
        mui_mem_free(cache);
        REQUIRE(live == prior);
        alloc_calls = 0;
        fail_at = 1;
        REQUIRE(mount_cache_alloc() == NULL && live == prior);
        fail_at = 0;
        mui_mem_free(held);
        REQUIRE(!live);
    }
    puts("PASS exact largest-block tier thresholds, 4KiB reserve and cache allocation failures without leaks");
}


/* Exercise the real last page in the highest slot of each tier, eviction, and
 * all memory-pressure tiers on a genuine payload CRC mismatch. */
static void mount_cache_limits(void) {
    const size_t headroom[] = {12000, 9000, 8192, 5136 + 2*sizeof(size_t), 5140, 5139, 4096, 64};
    const unsigned slots[] = {24, 16, 8, 4, 0, 0, 0, 0};
    reset_baseline();
    pfs_file_t *file = NULL;
    uint8_t value;
    REQUIRE(pfs_open(store, "/saved", LFS_O_RDONLY, &file) == 0);
    REQUIRE(pfs_read(file, &value, 1) == 1 && value == old_data[0]);
    REQUIRE(file->io.f.block < NOR_BLOCKS && file->io.f.off > 0 && file->io.f.off <= NOR_BLOCK);
    size_t location = file->io.f.block * NOR_BLOCK + file->io.f.off - 1;
    REQUIRE(media.disk[location] == value && pfs_close(file) == 0);
    drop();
    for (unsigned i = 0; i < sizeof(slots) / sizeof(slots[0]); ++i) {
        REQUIRE(configure() == 0 && live + headroom[i] < 18432);
        void *reserve = mui_mem_malloc(18432 - live - headroom[i]);
        REQUIRE(reserve);
        size_t initial = live;
        mount_pages = mount_cache_alloc();
        REQUIRE((mount_pages ? mount_pages->capacity : 0) == slots[i]);
        if (mount_pages) {
            unsigned capacity = mount_pages->capacity;
            unsigned last = NOR_BLOCKS * (NOR_BLOCK / NOR_UNIT) - 1;
            unsigned first = last + 1 - capacity;
            uint8_t *buffer = media.config.read_buffer;
            read_calls = 0;
            for (unsigned pass = 0; pass < 2; ++pass) {
                for (unsigned page = first; page <= last; ++page) {
                    REQUIRE(flash_read(&media.config, page / (NOR_BLOCK / NOR_UNIT), (page * NOR_UNIT) % NOR_BLOCK, buffer, NOR_UNIT) == 0);
                    REQUIRE(!memcmp(buffer, media.disk + page * NOR_UNIT, NOR_UNIT));
                }
                REQUIRE(read_calls == capacity);
            }
            REQUIRE(flash_read(&media.config, 0, 0, buffer, NOR_UNIT) == 0);
            REQUIRE(read_calls == capacity + 1);
            REQUIRE(flash_read(&media.config, first / (NOR_BLOCK / NOR_UNIT), (first * NOR_UNIT) % NOR_BLOCK, buffer, NOR_UNIT) == 0);
            REQUIRE(read_calls == capacity + 2);
            mui_mem_free(mount_pages);
            mount_pages = NULL;
        }
        media.disk[location] ^= 1;
        nor_reset_observation(&media);
        REQUIRE(driver()->mount() == VFS_ERR_CRPT && !pfs_mounted(store));
        REQUIRE(!mount_pages && live == initial);
        media.disk[location] ^= 1;
        REQUIRE(driver()->mount() == 0 && !mount_pages && live == initial);
        REQUIRE(!media.stats.programs && !media.stats.erases);
        mui_mem_free(reserve);
        REQUIRE(state() == 0);
        drop();
    }
    puts("PASS last physical page, LRU eviction, 24/16/8/4/0 pages; corrupt payload rejected and clean media remounted without any writes");
}


/* POWER-LOSS: every program/erase/sync of a persistence write is cut right
 * after it (CUT_AFTER) or half done (TORN_HALF). The child dies like the
 * device; the parent starts from the exact NOR image, mounts and recovers
 * exactly like settings_init(), and demands old-or-new, never mixed. Every
 * recovery that itself programs/erases is then cut again (second outage). */
static unsigned cut_cases, nested_cases, cut_old, cut_new, cut_completed, torn_differs;
static uint8_t cut_base[NOR_BYTES], cut_img[NOR_BYTES];
static uint32_t cut_sum[2][1000];
static const uint8_t *cut_data;
static int cut_child(const char *name, enum nor_fault_mode mode, unsigned nth, int recover_only){
    pid_t pid=fork();REQUIRE(pid>=0);
    if(pid==0){
        jmp_buf jb;nor_arm(&media,mode,nth,&jb);
        int cut=setjmp(jb)!=0;
        if(!cut){
            if(recover_only){if(driver()->mount()==0)(void)vfs_persist_recover(driver());}
            else (void)vfs_persist_write(driver(),"/saved",cut_data,2048);
        }
        nor_disarm(&media);
        FILE *f=fopen(name,"wb");if(!f)_exit(90);
        if(fwrite(media.disk,1,NOR_BYTES,f)!=NOR_BYTES)_exit(91);
        fclose(f);_exit(cut?0:3);
    }
    int status=0;REQUIRE(waitpid(pid,&status,0)==pid);REQUIRE(WIFEXITED(status));
    int code=WEXITSTATUS(status);REQUIRE(code==0||code==3);
    FILE *f=fopen(name,"rb");REQUIRE(f);REQUIRE(fread(cut_img,1,NOR_BYTES,f)==NOR_BYTES);fclose(f);remove(name);
    return code;
}
static void cut_verify(void){
    memcpy(media.disk,cut_img,NOR_BYTES);nor_reset_observation(&media);
    REQUIRE(driver()->mount()==0);REQUIRE(vfs_persist_recover(driver())==VFS_OK);
    unsigned present=state();cut_old+=!present;cut_new+=present;
    REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);REQUIRE(state()==1);
}
static void fault_cut(void){
    reset_baseline();nor_reset_observation(&media);
    REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);
    unsigned count=media.stats.event_count;REQUIRE(count>1&&count<1000);
    static const enum nor_fault_mode modes[]={NOR_CUT_AFTER,NOR_TORN_HALF};
    char name[64];snprintf(name,sizeof name,"/tmp/pwrcut_%d.img",(int)getpid());
    cut_data=new_data;
    for(unsigned m=0;m<2;m++)for(unsigned nth=1;nth<=count;nth++){
        reset_baseline();
        cut_completed+=(cut_child(name,modes[m],nth,0)==3);
        uint32_t sum=0;for(size_t i=0;i<NOR_BYTES;i++)sum=sum*31u+cut_img[i];cut_sum[m][nth]=sum;
        if(m==1&&cut_sum[1][nth]!=cut_sum[0][nth])torn_differs++;
        drop();memcpy(cut_base,cut_img,NOR_BYTES);
        memcpy(media.disk,cut_img,NOR_BYTES);nor_reset_observation(&media);
        REQUIRE(driver()->mount()==0);REQUIRE(vfs_persist_recover(driver())==VFS_OK);
        unsigned ev2=media.stats.event_count;
        unsigned present=state();cut_old+=!present;cut_new+=present;
        REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);REQUIRE(state()==1);
        cut_cases++;
        for(unsigned m2=0;m2<2;m2++)for(unsigned n2=1;n2<=ev2;n2++){
            drop();memcpy(media.disk,cut_base,NOR_BYTES);nor_reset_observation(&media);
            REQUIRE(cut_child(name,modes[m2],n2,1)==0);
            cut_verify();nested_cases++;
        }
    }
    printf("PASS power-cut and torn-write at all %u program/erase/sync events x2 modes (%u cases, torn image differs from clean cut at %u of %u events) plus %u second outages during recovery; old=%u new=%u, %u ran to completion; recovery+rewrite always ok\n",count,cut_cases,torn_differs,count,nested_cases,cut_old,cut_new,cut_completed);
}

static unsigned used_blocks(void){
    unsigned used=0;
    for(unsigned b=0;b<NOR_BLOCKS;b++){
        int erased=1;for(unsigned i=0;i<NOR_BLOCK&&erased;i++)if(media.disk[b*NOR_BLOCK+i]!=0xff)erased=0;
        used+=!erased;
    }
    return used;
}
/* 1500 outages in a row on the SAME flash, alternating old/new content, never
 * resetting: leftovers of aborted writes must not accumulate or block writing. */
static void fault_cut_chain(void){
    reset_baseline();
    unsigned before=used_blocks(),peak_used=before,done=0,present=0,olds=0,news=0;
    static const enum nor_fault_mode modes[]={NOR_CUT_AFTER,NOR_TORN_HALF};
    char name[64];snprintf(name,sizeof name,"/tmp/pwrchain_%d.img",(int)getpid());
    const unsigned rounds=1500;
    for(unsigned it=0;it<rounds;it++){
        cut_data=present?old_data:new_data;
        done+=(cut_child(name,modes[it&1],1u+(it*7u)%30u,0)==3);
        drop();memcpy(media.disk,cut_img,NOR_BYTES);nor_reset_observation(&media);
        REQUIRE(driver()->mount()==0);REQUIRE(vfs_persist_recover(driver())==VFS_OK);
        present=state();olds+=!present;news+=present;
        unsigned u=used_blocks();if(u>peak_used)peak_used=u;
    }
    REQUIRE(vfs_persist_write(driver(),"/saved",new_data,2048)==2048);REQUIRE(state()==1);
    REQUIRE(vfs_persist_write(driver(),"/saved",old_data,2048)==2048);REQUIRE(state()==0);
    printf("PASS %u consecutive power cuts/torn writes on one flash: old=%u new=%u, %u ran to completion; used 4K blocks start=%u peak=%u end=%u of %u; clean writes still ok\n",rounds,olds,news,done,before,peak_used,used_blocks(),NOR_BLOCKS);
}

static void fault_clean_control(void){
    reset_baseline();
    unsigned before=used_blocks(),peak_used=before,present=0;
    for(unsigned it=0;it<1500;it++){
        const uint8_t *d=present?old_data:new_data;
        REQUIRE(vfs_persist_write(driver(),"/saved",d,2048)==2048);
        present=state();
        unsigned u=used_blocks();if(u>peak_used)peak_used=u;
    }
    printf("CONTROL 1500 clean alternating writes without any outage: used 4K blocks start=%u peak=%u end=%u of %u\n",before,peak_used,used_blocks(),NOR_BLOCKS);
}
int main(void){
    mount_metadata_cache();
    mount_cache_allocation_boundaries();
    for(unsigned i=0;i<2048;i++){old_data[i]=(uint8_t)(i*7+3);new_data[i]=(uint8_t)(i*13+5);}
    for(unsigned i=0;i<128;i++)meta[i]=(uint8_t)(i*9+17);
    baseline();mount_cache_limits();boundary_api();handles();oom();fault_io();fault_read();fault_cut();fault_cut_chain();fault_clean_control();mount_oom();mount_io();repeated_saves();recovery_before_compare();drop();
    printf("{\"passed\":true,\"pointerBytes\":%zu,\"cases\":%u,\"faultCases\":%u,\"readFaultCases\":%u,\"peakRequestedHeap\":%zu,\"oldStates\":%u,\"newStates\":%u,\"liveAtEnd\":%zu}\n",sizeof(void*),cases,fault_cases,read_fault_cases,peak,old_states,new_states,live);
    return 0;
}

