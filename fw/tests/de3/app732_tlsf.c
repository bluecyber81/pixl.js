/* Real TLSF with exactly one free block at, above and below each threshold. */
#define main run_de344
#define TEST_REAL_TLSF
#include "packed_vfs_persistence_de344.c"
#undef main
#include "tlsf.h"

static _Alignas(16) unsigned char storage[18432];
static tlsf_t heap;
static void largest(void *ptr, size_t n, int used, void *ctx) {
    (void)ptr;
    mui_mem_monitor_t *m = ctx;
    if (!used && n > m->free_biggest_size) m->free_biggest_size = n;
}
static size_t available(void) {
    mui_mem_monitor_t m = {0};
    tlsf_walk_pool(tlsf_get_pool(heap), largest, &m);
    return m.free_biggest_size;
}
void mui_mem_monitor(mui_mem_monitor_t *m) {
    memset(m,0,sizeof(*m));
    m->free_biggest_size=available();
}
void *mui_mem_malloc(size_t size) { return tlsf_malloc(heap,size); }
void mui_mem_free(void *ptr) { tlsf_free(heap,ptr); }
static void check_threshold(unsigned slots, unsigned reserve, int step, int mount) {
    size_t align = tlsf_align_size();
    size_t used = (mount_cache_bytes(slots) + align - 1) / align * align + tlsf_alloc_overhead();
    REQUIRE(cache_block_cost(slots) == used);
    size_t bytes = reserve + used + step * (int)align;
    size_t pool = tlsf_size() + tlsf_pool_overhead() + bytes;
    REQUIRE(pool <= sizeof(storage));
    heap = tlsf_create_with_pool(storage, pool);
    REQUIRE(heap && available() == bytes);
    unsigned count = mount ? MOUNT_SLOTS : OPERATION_SLOTS;
    while (count >= 4 && cache_block_cost(count) + reserve > available()) {
        if (!mount) --count;
        else if (count == 24) count=16;
        else count/=2;
    }
    mount_pages_t *block = mount ? mount_cache_alloc() : begin_pages(reserve);
    if (count >= 4) {
        REQUIRE(block && block->capacity==count);
        REQUIRE(block && available() >= reserve);
        REQUIRE(step || available() == reserve);
        void *index = tlsf_malloc(heap, reserve);
        REQUIRE(index);
        tlsf_free(heap,index);
        if(mount) mui_mem_free(block); else end_pages(block);
    } else REQUIRE(!block && slots == 4 && step < 0);
    REQUIRE(available() == bytes && !tlsf_check(heap) && !tlsf_check_pool(tlsf_get_pool(heap)));
    tlsf_destroy(heap);
}
int main(void) {
    const unsigned tiers[] = {4,8,16,24};
    unsigned cases_tested = 0;
    for (int step=-1;step<=1;step++) {
        for (unsigned i=0;i<4;i++) {
            check_threshold(tiers[i],4096,step,1);
            cases_tested++;
        }
        for (unsigned i=4;i<=26;i++) {
            check_threshold(i,3072,step,0);
            check_threshold(i,4096,step,0);
            cases_tested += 2;
        }
    }
    printf("PASS TLSF %u cases, align=%zu overhead=%zu\n",cases_tested,tlsf_align_size(),tlsf_alloc_overhead());
    return 0;
}
