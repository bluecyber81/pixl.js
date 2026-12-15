#ifndef HAL_SPI_FLASH_H
#define HAL_SPI_FLASH_H

#include "nrf_error.h"
#include "nrf_log.h"
#include "nrfx.h"

typedef struct {
    uint32_t block_size;
    uint32_t block_count;
    uint32_t page_size;
} flash_info_t;

#ifdef BOARD_LCD
/* Set before storage startup; no unlock except a new application lifecycle. */
void hal_spi_flash_lock_writes(void);
/* Explicit foreground diagnostic only. No geometry changes. Zero if unavailable. */
uint32_t hal_spi_flash_sfdp_bytes(void);
bool hal_spi_flash_writes_locked(void);
#endif
ret_code_t hal_spi_flash_init();
ret_code_t hal_spi_flash_info(flash_info_t *info);
/* Copies manufacturer, type and capacity from the last geometry probe. Returns
 * bit 0 for usable ID bytes and bit 1 for recognized type/capacity. No SPI I/O. */
uint8_t hal_spi_flash_cached_jedec(uint8_t id[3]);
ret_code_t hal_spi_flash_read(uint32_t address, void *buffer, size_t size);
ret_code_t hal_spi_flash_prog(uint32_t address, const void *buffer, size_t size);
ret_code_t hal_spi_flash_erase(uint32_t address);
void hal_spi_flash_sleep(void);
void hal_spi_flash_wakeup(void);

#endif