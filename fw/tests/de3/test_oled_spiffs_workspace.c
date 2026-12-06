/* Exercise the public VFS adapters and actual filesystem engines on RAM-backed NOR. */
#include <assert.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "hal_spi_flash.h"
#include "vfs_driver_fs.h"
#include "mui_conf.h"
#include "tlsf.h"

static uint8_t flash[2u * 1024u * 1024u];
static _Alignas(max_align_t) uint8_t pool[MUI_MEM_BUFF_SIZE];
static tlsf_t heap;
static unsigned writes, erases, pool_allocations;
static int deny_allocation;

void *mui_mem_malloc(size_t size) {
    if (deny_allocation) return NULL;
    if (size == 1280) ++pool_allocations;
    return tlsf_malloc(heap, size);
}
void mui_mem_free(void *memory) { tlsf_free(heap, memory); }
int hal_spi_flash_init(void) { return 0; }
int hal_spi_flash_info(flash_info_t *info) {
    *info = (flash_info_t){.page_size=256, .block_size=4096, .block_count=sizeof(flash)/4096};
    return 0;
}
int hal_spi_flash_read(uint32_t address, void *data, size_t length) {
    assert(address <= sizeof(flash) && length <= sizeof(flash) - address);
    memcpy(data, flash + address, length);
    return 0;
}
int hal_spi_flash_prog(uint32_t address, const void *data, size_t length) {
    assert(address <= sizeof(flash) && length <= sizeof(flash) - address);
    for (size_t i = 0; i < length; ++i) flash[address + i] &= ((const uint8_t *)data)[i];
    ++writes;
    return 0;
}
int hal_spi_flash_erase(uint32_t address) {
    assert(!(address % 4096) && address <= sizeof(flash)-4096);
    memset(flash + address, 0xff, 4096);
    ++erases;
    return 0;
}

int main(void) {
    const vfs_driver_t *v = &vfs_driver_fs;
    uint8_t source[537], received[sizeof(source)];
    heap = tlsf_create_with_pool(pool, sizeof(pool));
    assert(heap);
    memset(flash, 0xff, sizeof(flash));
#ifdef PIXL_OLED_SPIFFS_POOLED_BUFFERS
    deny_allocation = 1;
    assert(v->mount() == VFS_ERR_NOMEM && !v->mounted() && writes == 0 && erases == 0);
    deny_allocation = 0;
#endif
    v->mount(); /* SPIFFS may accept clean erased flash; native LittleFS needs formatting. */
    assert(v->format() == VFS_OK);
    assert(v->mount() == VFS_OK && v->mount() == VFS_OK);
    for (unsigned pass = 0; pass < 2; ++pass) {
        for (size_t i = 0; i < sizeof(source); ++i) source[i] = (uint8_t)(i + 11 * pass);
        assert(v->write_file_data("/figure.bin", source, sizeof(source)) == sizeof(source));
        assert(v->umount() == VFS_OK && v->mount() == VFS_OK);
        assert(v->read_file_data("/figure.bin", received, sizeof(received)) == sizeof(received));
        assert(!memcmp(source, received, sizeof(source)));
    }
    assert(v->umount() == VFS_OK);
    assert(v->format() == VFS_OK && v->mount() == VFS_OK);
    vfs_obj_t entry;
    assert(v->stat_file("/figure.bin", &entry) == VFS_ERR_NOOBJ);
    assert(v->umount() == VFS_OK);
#ifdef PIXL_OLED_SPIFFS_POOLED_BUFFERS
    assert(pool_allocations == 1 && tlsf_check(heap) == 0);
    puts("PASS OLED SPIFFS allocation failure, one workspace, format after unmount, update/readback");
#else
    puts("PASS native LittleFS format, update, remount, readback");
#endif
}

