/* LCD checked crypto path. The byte layout and primitives are unchanged.
 * mbed TLS is the selected backend in the nRF52832 SDK configuration.
 * Explicit init/free on every path avoids abandoning an allocated HMAC context.
 * This internal header is included only by the two Amiitool C units. */
#ifndef NFC3D_LCD_CRYPTO_CHECKED_H
#define NFC3D_LCD_CRYPTO_CHECKED_H
#include "mbedtls/md.h"
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

static inline void lcd_crypto_clear(void *p, size_t n) {
    volatile uint8_t *b = p;
    while (n--) *b++ = 0;
}

static inline bool lcd_hmac256(const uint8_t key[16], uint8_t out[32],
                               const uint8_t *a, size_t an,
                               const uint8_t *b, size_t bn,
                               const uint8_t *c, size_t cn) {
    mbedtls_md_context_t ctx;
    mbedtls_md_init(&ctx);
    const mbedtls_md_info_t *info = mbedtls_md_info_from_type(MBEDTLS_MD_SHA256);
    bool ok = info && !mbedtls_md_setup(&ctx, info, 1) &&
              !mbedtls_md_hmac_starts(&ctx, key, 16) &&
              (!an || !mbedtls_md_hmac_update(&ctx, a, an)) &&
              (!bn || !mbedtls_md_hmac_update(&ctx, b, bn)) &&
              (!cn || !mbedtls_md_hmac_update(&ctx, c, cn)) &&
              !mbedtls_md_hmac_finish(&ctx, out);
    mbedtls_md_free(&ctx);
    return ok;
}
#endif
