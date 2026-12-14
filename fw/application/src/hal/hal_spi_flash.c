#include "hal_spi_flash.h"
#include "hal_spi_bus.h"
#include "app_timer.h"
#include "app_util_platform.h"
#include <string.h>
#include "nordic_common.h"
#include "nrf_drv_spi.h"
#include "nrf_error.h"
#include "nrf_delay.h"
#include "nrf_gpio.h"

#include "nrf_log.h"
#include "nrf_log_ctrl.h"

#include "boards.h"
#include "../mod/app_wdt.h"
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
#include "../mod/runtime_diag.h"
#endif

#define PAGE_SIZE 256
#define CMD_ADDR_SIZE 4
#define FLASH_ADDRESS_LIMIT (1u << 24)

/* Only page program and 4-KiB sector erase are issued below. The supported
 * W25Q/MX25L parts need at most a few ms / hundreds of ms respectively;
 * allow generous margins, including the MX25L25645G 5-ms/600-ms limits.
 * app_timer's 24-bit RTC counter continues running while application IRQs
 * are masked. The poll cap also bounds failure if that clock stops. */
#define FLASH_PROGRAM_TIMEOUT_MS 100u
#define FLASH_READY_TIMEOUT_MS 5000u
#define FLASH_BUSY_POLL_LIMIT 1000000u
#define FLASH_STATUS_BUSY 0x01u
#define FLASH_STATUS_WEL 0x02u

/* command list */
#define CMD_WRSR (0x01)       /* Write Status Register */
#define CMD_PP (0x02)         /* Page Program */
#define CMD_READ (0x03)       /* Read Data */
#define CMD_WRDI (0x04)       /* Write Disable */
#define CMD_RDSR1 (0x05)      /* Read Status Register-1 */
#define CMD_WREN (0x06)       /* Write Enable */
#define CMD_FAST_READ (0x0B)  /* Fast Read */
#define CMD_ERASE_4K (0x20)   /* Sector Erase:4K */
#define CMD_RDSR2 (0x35)      /* Read Status Register-2 */
#define CMD_ERASE_32K (0x52)  /* 32KB Block Erase */
#define CMD_JEDEC_ID (0x9F)   /* Read JEDEC ID */
#define CMD_ERASE_full (0xC7) /* Chip Erase */
#define CMD_ERASE_64K (0xD8)  /* 64KB Block Erase */
#define CMD_DP (0xB9)         /* Deep Power Down Mode */
#define CMD_RDP (0xAB)        /* Release from Deep Power-Down */

/* JEDEC Device ID: Memory type and Capacity */
#define MTC_W25Q16_BV_CL_CV (0x4015) /* W25Q16BV W25Q16CL W25Q16CV  */
#define MTC_W25Q16_DW (0x6015)       /* W25Q16DW, TH25Q16HB (owner LCD: EB 60 15) */
#define MTC_W25Q32_BV (0x4016)       /* W25Q32BV */
#define MTC_W25Q32_DW (0x6016)       /* W25Q32DW */
#define MTC_W25Q64_BV_CV (0x4017)    /* W25Q64BV W25Q64CV */
#define MTC_W25Q64_DW (0x6017)       /* W25Q64DW */
#define MTC_W25Q128_BV (0x4018)      /* W25Q128BV */
#define MTC_W25Q256_FV (TBD)         /* W25Q256FV */
#define MTC_MX25L25645_GM2I (0x2019) /* MX25L25645GM2I-10G */

static spi_device_t m_dev;
#ifdef BOARD_LCD
/* One-way external-NOR barrier. Init/sleep/wake never clear it. */
static bool m_writes_locked;
void hal_spi_flash_lock_writes(void) { m_writes_locked = true; }
bool hal_spi_flash_writes_locked(void) { return m_writes_locked; }
#endif
/* One aligned word publishes a coherent snapshot to readers, even across an
 * interrupt. The low three bytes contain the RDID bytes in display order. */
static volatile uint32_t m_cached_jedec;

/* All program/erase calls are synchronous foreground VFS operations. No
 * external master or IRQ writer owns this flash. Once RDSR1 proves ready,
 * ordinary reads cannot make it busy; skip that redundant transaction until
 * init/sleep, a mutation or an I/O failure invalidates the observation.
 * This is a readiness hint, never a data cache or a concurrency lock. */
static volatile bool m_read_ready;
static volatile uint32_t m_io_fault_generation;

static inline void hal_spi_flash_command_begin(uint8_t command) {
    /* Called only after acquiring the bus IRQ guard. An IRQ reader before
     * acquisition may have refreshed the earlier readiness observation. */
    if (command == CMD_PP || command == CMD_ERASE_4K || command == CMD_DP || command == CMD_RDP) {
        m_read_ready = false;
    }
}

static inline void hal_spi_flash_io_result(ret_code_t result) {
    if (result != NRF_SUCCESS) {
        uint8_t nested;
        app_util_critical_region_enter(&nested);
        m_read_ready = false;
        m_io_fault_generation++;
        app_util_critical_region_exit(nested);
    }
}

static inline ret_code_t hal_spi_flash_write_read(uint8_t *tx_data, uint8_t tx_len, uint8_t *rx_data, uint32_t rx_len) {
    hal_spi_bus_aquire(&m_dev);
    hal_spi_flash_command_begin(tx_data[0]);

    spi_transaction_t trans_tx = {
        .p_tx_buffer = tx_data,
        .tx_length = tx_len,
        .p_rx_buffer = NULL,
        .rx_length = 0,
    };

    ret_code_t result = hal_spi_bus_xfer(&trans_tx);

    if (result == NRF_SUCCESS && rx_len > 0) {
        spi_transaction_t trans_rx = {
            .p_tx_buffer = NULL,
            .tx_length = 0,
            .p_rx_buffer = rx_data,
            .rx_length = rx_len,
        };

        result = hal_spi_bus_xfer(&trans_rx);
    }

    /* Invalidate before releasing the IRQ guard, so an interleaved reader
     * cannot reuse an observation made before this failed transaction. */
    hal_spi_flash_io_result(result);
    hal_spi_bus_release(&m_dev);
    return result;
}

static inline ret_code_t hal_spi_flash_write_write(uint8_t *tx_data, uint8_t tx_len, const uint8_t *tx_data2, uint32_t tx_len2) {
    hal_spi_bus_aquire(&m_dev);
    hal_spi_flash_command_begin(tx_data[0]);

    spi_transaction_t trans_tx = {
        .p_tx_buffer = tx_data,
        .tx_length = tx_len,
        .p_rx_buffer = NULL,
        .rx_length = 0,
    };

    ret_code_t result = hal_spi_bus_xfer(&trans_tx);

    if (result == NRF_SUCCESS && tx_len2 > 0) {
        spi_transaction_t trans_rx = {
            .p_tx_buffer = (void *)tx_data2,
            .tx_length = tx_len2,
            .p_rx_buffer = NULL,
            .rx_length = 0,
        };

        result = hal_spi_bus_xfer(&trans_rx);
    }

    hal_spi_flash_io_result(result);
    hal_spi_bus_release(&m_dev);
    return result;
}

#if defined(BOARD_LCD)
static inline ret_code_t hal_spi_flash_read_status(uint8_t cmd, uint8_t *status) {
    /* Clock command and status under one CS using one DMA transfer. The
     * first received byte belongs to the command and must be discarded.
     * Two RX bytes also avoid the nRF52832 single-byte RX anomaly (58). */
    uint8_t tx[2] = {cmd, 0xff};
    uint8_t rx[2];
    spi_transaction_t trans = {
        .p_tx_buffer = tx,
        .tx_length = sizeof(tx),
        .p_rx_buffer = rx,
        .rx_length = sizeof(rx),
    };
    hal_spi_bus_aquire(&m_dev);
    ret_code_t result = hal_spi_bus_xfer(&trans);
    hal_spi_flash_io_result(result);
    hal_spi_bus_release(&m_dev);
    if (result == NRF_SUCCESS) *status = rx[1];
    return result;
}
#else
static inline ret_code_t hal_spi_flash_read_status(uint8_t cmd, uint8_t *status) {
    uint8_t tx[1];
    tx[0] = cmd;
    return hal_spi_flash_write_read(tx, 1, status, 1);
}
#endif

static inline ret_code_t hal_spi_flash_write_cmd(uint8_t cmd) {
    uint8_t tx[1];
    tx[0] = cmd;
    return hal_spi_flash_write_read(tx, 1, NULL, 0);
}

static ret_code_t hal_spi_flash_wait_busy(uint32_t timeout_ticks) {
    m_read_ready = false;
    uint32_t started = app_timer_cnt_get();
    for (uint32_t polls = 0; polls < FLASH_BUSY_POLL_LIMIT; polls++) {
        uint8_t status;
        uint32_t fault_generation = m_io_fault_generation;
        ret_code_t result = hal_spi_flash_read_status(CMD_RDSR1, &status);
        if (result != NRF_SUCCESS) return result;
        if (!(status & FLASH_STATUS_BUSY)) {
            /* An IRQ reader can run at CS release. A newer failure must not
             * be hidden by the older successful status observation. */
            uint8_t nested;
            app_util_critical_region_enter(&nested);
            m_read_ready = fault_generation == m_io_fault_generation;
            app_util_critical_region_exit(nested);
            return NRF_SUCCESS;
        }
        if (app_timer_cnt_diff_compute(app_timer_cnt_get(), started) >= timeout_ticks) {
            hal_spi_flash_io_result(NRF_ERROR_TIMEOUT);
            return NRF_ERROR_TIMEOUT;
        }
    }
    hal_spi_flash_io_result(NRF_ERROR_TIMEOUT);
    return NRF_ERROR_TIMEOUT;
}

static ret_code_t hal_spi_flash_write_enable(void) {
    ret_code_t result = hal_spi_flash_write_cmd(CMD_WREN);
    if (result != NRF_SUCCESS) return result;
    uint8_t status;
    result = hal_spi_flash_read_status(CMD_RDSR1, &status);
    if (result != NRF_SUCCESS) return result;
    if ((status & (FLASH_STATUS_BUSY | FLASH_STATUS_WEL)) != FLASH_STATUS_WEL) {
        hal_spi_flash_io_result(NRF_ERROR_INVALID_STATE);
        return NRF_ERROR_INVALID_STATE;
    }
    return NRF_SUCCESS;
}

/* Pause after Release-from-Deep-Power-Down before the NOR is addressed again
 * and before a second ID read. The datasheet wake time (tRES1) of 2 MB parts
 * is in the low microseconds; 100 us is a generous margin. Check it against
 * the TH25Q16HB datasheet. */
#define FLASH_WAKE_DELAY_US 100u

ret_code_t hal_spi_flash_init() {
    m_cached_jedec = 0;
    m_read_ready = false;
    m_dev.cs_pin = FLASH_CS_PIN;
    hal_spi_bus_attach(&m_dev);

    ret_code_t wake = hal_spi_flash_write_cmd(CMD_RDP);
    if (wake == NRF_SUCCESS) nrf_delay_us(FLASH_WAKE_DELAY_US);
    return wake;
}

ret_code_t hal_spi_flash_info(flash_info_t *info) {
    uint8_t rx[3] = {0};
    uint8_t tx[1] = {CMD_JEDEC_ID};
    uint16_t memory_type_capacity;

    if (info == NULL) return NRF_ERROR_INVALID_PARAM;
    memset(info, 0, sizeof(*info));
    ret_code_t result = hal_spi_flash_write_read(tx, 1, rx, sizeof(rx));
    /* A missing manufacturer byte can accompany a plausible capacity. Read
     * the whole ID once more before accepting geometry from those bytes. */
    if (result == NRF_SUCCESS && (rx[0] == 0 || rx[0] == 0xff)) {
        nrf_delay_us(FLASH_WAKE_DELAY_US);
        result = hal_spi_flash_write_read(tx, 1, rx, sizeof(rx));
    }
    if (result != NRF_SUCCESS) {
        m_cached_jedec = 0;
        return result;
    }
    NRF_LOG_DEBUG("FLASH ID:");
    NRF_LOG_HEXDUMP_DEBUG(rx, 3);

    info->block_size = 4096;
    info->page_size = 256;
    if (rx[0] == 0 || rx[0] == 0xff) {
        m_cached_jedec = 0;
        return NRF_ERROR_INVALID_PARAM;
    }

    /* get memory type and capacity */
    memory_type_capacity = rx[1];
    memory_type_capacity = (memory_type_capacity << 8) | rx[2];

    switch (memory_type_capacity) {
    case MTC_MX25L25645_GM2I:
        info->block_count = 8192;
        break;
    case MTC_W25Q128_BV:
        info->block_count = 4096;
        break;
    case MTC_W25Q64_BV_CV:
    case MTC_W25Q64_DW:
        info->block_count = 2048;
        break;
    case MTC_W25Q32_BV:
    case MTC_W25Q32_DW:
        info->block_count = 1024;
        break;
    case MTC_W25Q16_BV_CL_CV:
    case MTC_W25Q16_DW:
        info->block_count = 512;
        break;
    default:
        break;
    }

    /* The geometry table matches type and capacity across vendors. The raw ID
     * does not establish a commercial model or individual part number. */
    uint8_t flags = info->block_count ? 3 : 1;
    m_cached_jedec = ((uint32_t)flags << 24) | ((uint32_t)rx[0] << 16) | memory_type_capacity;
    if (!info->block_count) {
        NRF_LOG_WARNING("Unsupported flash geometry: type/capacity 0x%04x", memory_type_capacity);
        return NRF_ERROR_INVALID_PARAM;
    }
    NRF_LOG_INFO("Flash JEDEC %02x %02x %02x, %lu sectors", rx[0], rx[1], rx[2],
                 (unsigned long)info->block_count);
    return NRF_SUCCESS;
}

#if defined(BOARD_LCD)
static bool sfdp_read(uint32_t address, uint8_t *out, uint8_t count) {
    uint8_t cmd[] = {0x5a, address >> 16, address >> 8, address, 0};
    return hal_spi_flash_write_read(cmd, sizeof(cmd), out, count) == NRF_SUCCESS;
}

/* JEDEC SFDP header and the mandatory first BFPT only. The optional
 * diagnostic must never override geometry, unlock writes or wake a chip. */
uint32_t hal_spi_flash_sfdp_bytes(void) {
    uint8_t h[16], table[8];
    if ((m_cached_jedec >> 24) != 3 || !m_read_ready ||
        !sfdp_read(0, h, sizeof(h)) || memcmp(h, "SFDP", 4) ||
        h[5] != 1 || h[8] != 0 || h[10] != 1 || h[11] < 2 || h[15] != 0xff) return 0;
    uint32_t offset = h[12] | ((uint32_t)h[13] << 8) | ((uint32_t)h[14] << 16);
    if (offset < 16u + 8u * h[6] || offset > 0xfffff8u || (offset & 3u) ||
        !sfdp_read(offset, table, sizeof(table))) return 0;
    uint32_t n = table[4] | ((uint32_t)table[5] << 8) |
                 ((uint32_t)table[6] << 16) | ((uint32_t)table[7] << 24);
    if (n & 0x80000000u) {
        uint32_t exponent = n & 0x7fffffffu;
        return exponent >= 13 && exponent <= 34 ? 1u << (exponent - 3) : 0;
    }
    return n >= 8191 && (n & 7u) == 7u ? (n + 1u) >> 3 : 0;
}
#endif

uint8_t hal_spi_flash_cached_jedec(uint8_t id[3]) {
    uint32_t sample = m_cached_jedec;
    id[0] = (uint8_t)(sample >> 16);
    id[1] = (uint8_t)(sample >> 8);
    id[2] = (uint8_t)sample;
    return (uint8_t)(sample >> 24);
}

#if defined(BOARD_LCD) && defined(PIXL_LCD_PAGE_READ_DUPLEX)
/* One CS interval, 260 wire bytes, two DMA starts instead of three.
 * During command/address the first four RX bytes are undefined. ORC
 * supplies the four following TX bytes; the next 252 RX bytes go straight
 * into the caller's page. Existing wait, AMOUNT and error guards apply to
 * both transfers. No extra persistent buffer or changed on-disk bytes. */
static __attribute__((noinline)) ret_code_t hal_spi_flash_read_page(uint8_t tx[4], void *buffer) {
    uint8_t prefix[8];
    spi_transaction_t first = {.p_tx_buffer = tx, .tx_length = 4,
                               .p_rx_buffer = prefix, .rx_length = sizeof(prefix)};
    spi_transaction_t rest = {.p_tx_buffer = NULL, .tx_length = 0,
                              .p_rx_buffer = (uint8_t *)buffer + 4, .rx_length = PAGE_SIZE - 4};
    hal_spi_bus_aquire(&m_dev);
    ret_code_t result = hal_spi_bus_xfer(&first);
    if (result == NRF_SUCCESS) result = hal_spi_bus_xfer(&rest);
    if (result == NRF_SUCCESS) memcpy(buffer, prefix + 4, 4);
    hal_spi_flash_io_result(result);
    hal_spi_bus_release(&m_dev);
    return result;
}
#endif

ret_code_t hal_spi_flash_read(uint32_t address, void *buffer, size_t size) {

    uint8_t tx[4];
    if (size == 0) return NRF_SUCCESS;
    /* The wire format below carries exactly 24 address bits. Subtraction
     * avoids overflow for both oversized size_t values and end addresses. */
    if (buffer == NULL || address >= FLASH_ADDRESS_LIMIT || size > FLASH_ADDRESS_LIMIT - address) {
        return NRF_ERROR_INVALID_PARAM;
    }
    if (!m_read_ready) {
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
        uint32_t profile = runtime_diag_profile_begin();
#endif
        ret_code_t result = hal_spi_flash_wait_busy(APP_TIMER_TICKS(FLASH_READY_TIMEOUT_MS));
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
        runtime_diag_profile_end(MOUNT_PROFILE_FLASH_WAIT, profile);
#endif
        if (result != NRF_SUCCESS) return result;
    }
    /* READ does not require WRDI. Do not clear another operation's WEL. */

    tx[0] = CMD_READ;
    tx[1] = (address >> 16);
    tx[2] = (address >> 8);
    tx[3] = (address);
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
    uint32_t profile = runtime_diag_profile_begin();
#endif
    ret_code_t result;
#if defined(BOARD_LCD) && defined(PIXL_LCD_PAGE_READ_DUPLEX)
    if (size == PAGE_SIZE && address % PAGE_SIZE == 0)
        result = hal_spi_flash_read_page(tx, buffer);
    else
#endif
        result = hal_spi_flash_write_read(tx, 4, buffer, size);
#if defined(BOARD_LCD) && (defined(PIXL_TEST_DIAGNOSTICS) || defined(PIXL_MOUNT_PROFILE_DIAGNOSTICS))
    runtime_diag_profile_end(MOUNT_PROFILE_FLASH_READ, profile);
#endif
    return result;
}

ret_code_t hal_spi_flash_prog(uint32_t address, const void *buffer, size_t size) {

    if (size == 0) return NRF_SUCCESS;
    /* A single Page Program must not wrap within its 256-byte page. The
     * filesystem uses 256-byte logical pages and performs page-local writes. */
    if (buffer == NULL || address >= FLASH_ADDRESS_LIMIT || size > FLASH_ADDRESS_LIMIT - address ||
        size > PAGE_SIZE - (address % PAGE_SIZE)) {
        return NRF_ERROR_INVALID_PARAM;
    }
#ifdef BOARD_LCD
    if (m_writes_locked) return NRF_ERROR_FORBIDDEN;
#endif
    ret_code_t result = hal_spi_flash_wait_busy(APP_TIMER_TICKS(FLASH_READY_TIMEOUT_MS));
    if (result != NRF_SUCCESS) return result;
    result = hal_spi_flash_write_enable();
    if (result != NRF_SUCCESS) return result;

    uint8_t tx[4];
    tx[0] = CMD_PP;
    tx[1] = (address >> 16);
    tx[2] = (address >> 8);
    tx[3] = (address);
    m_read_ready = false;
    result = hal_spi_flash_write_write(tx, 4, buffer, size);
    if (result != NRF_SUCCESS) return result;
    result = hal_spi_flash_wait_busy(APP_TIMER_TICKS(FLASH_PROGRAM_TIMEOUT_MS));
    /* A completed program is storage progress for the application watchdog. */
    if (result == NRF_SUCCESS) app_wdt_feed();
    return result;
}

ret_code_t hal_spi_flash_erase(uint32_t address) {
    /* Sector erase ignores the low 12 bits; every sector selected by a valid
     * 24-bit address lies entirely below this limit. Do not wrap high bits. */
    if (address >= FLASH_ADDRESS_LIMIT) return NRF_ERROR_INVALID_PARAM;
#ifdef BOARD_LCD
    if (m_writes_locked) return NRF_ERROR_FORBIDDEN;
#endif
    ret_code_t result = hal_spi_flash_wait_busy(APP_TIMER_TICKS(FLASH_READY_TIMEOUT_MS));
    if (result != NRF_SUCCESS) return result;
    result = hal_spi_flash_write_enable();
    if (result != NRF_SUCCESS) return result;

    uint8_t tx[4];
    tx[0] = CMD_ERASE_4K;
    tx[1] = (address >> 16);
    tx[2] = (address >> 8);
    tx[3] = (address);
    m_read_ready = false;
    result = hal_spi_flash_write_read(tx, 4, NULL, 0);
    if (result != NRF_SUCCESS) return result;
    result = hal_spi_flash_wait_busy(APP_TIMER_TICKS(FLASH_READY_TIMEOUT_MS));
    if (result == NRF_SUCCESS) app_wdt_feed();
    return result;
}

void hal_spi_flash_sleep() {
    m_read_ready = false;
    ret_code_t result = hal_spi_flash_write_cmd(CMD_DP);
    if (result != NRF_SUCCESS) NRF_LOG_WARNING("Flash sleep failed: %lu", (unsigned long)result);
}
