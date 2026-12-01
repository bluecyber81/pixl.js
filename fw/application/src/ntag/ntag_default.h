/* Compact, byte-identical NTAG215 template for LCD. No dynamic allocation,
 * shared scratch or caller-visible metadata survives initialization. */
#ifndef NTAG_DEFAULT_H_
#define NTAG_DEFAULT_H_
#include "ntag_def.h"
#include <string.h>

#if defined(BOARD_LCD)
/* The 27 nonzero bytes are bound by the App702 golden fixture. Both callers
 * own their destination: a full tag or the existing 540-byte packing stage. */
static inline void ntag215_default_fill(void *destination, size_t size) {
    static const uint8_t prefix[] = {
        0x04, 0x68, 0x95, 0x71, 0xfa, 0x5c, 0x64, 0x80,
        0x42, 0x48, 0x00, 0x00, 0xe1, 0x10, 0x3e, 0x00, 0x03, 0x00, 0xfe
    };
    static const uint8_t marker[] = {0xf1, 0x10, 0xff, 0xee};
    uint8_t *data = destination;
    memset(data, 0, size);
    memcpy(data, prefix, sizeof(prefix));
    memcpy(data + 40, marker, sizeof(marker));
    memcpy(data + 476, marker, sizeof(marker));
    data[523] = 0xbd;
    data[524] = 0x04;
    data[527] = 0xff;
    data[529] = 0x05;
}
static inline void ntag_store_default(ntag_t *tag) {
    _Static_assert(offsetof(ntag_t, data) == 0, "default tag data must be first");
    ntag215_default_fill(tag, sizeof(*tag));
    tag->type = NTAG_215;
}
static inline void ntag_store_default_data(uint8_t data[NTAG_DATA_SIZE]) {
    ntag215_default_fill(data, NTAG_DATA_SIZE);
}
#else
/* Keep the existing non-LCD object and initialization unchanged. */
extern const ntag_t default_ntag215;
static inline void ntag_store_default(ntag_t *tag) {
    memcpy(tag, &default_ntag215, sizeof(*tag));
}
#endif
#endif
