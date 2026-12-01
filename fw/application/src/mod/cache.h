#ifndef CACHE_H_
#define CACHE_H_

#include "ntag_def.h"
#include "vfs.h"

#define CACHEDATASIZE 312
#define CACHE_MAGIC 0x564D5649

typedef struct {
    int32_t enabled;
    uint32_t id;
    ntag_t ntag;
    uint8_t retain_data[CACHEDATASIZE];
} cache_data_t;

/* Fault-context safe: invalidate retained RAM with no CRC, logging or I/O. */
void cache_invalidate(void);
#ifdef BOARD_LCD
/* Retained RAM only, independent from tag cache validity. */
bool cache_read_only_requested(void);
void cache_request_read_only(bool enabled);
/* Configure retained RAM before a protected sleep tears down the UI. */
int32_t cache_prepare_retention(void);
#endif
int32_t cache_clean();
int32_t cache_save();
cache_data_t *cache_get_data();
bool cache_valid();

#endif /* CACHE_H_ */