#include "driver.h"
#include "app_error.h"
#include "ble_main.h"
#include "ble_remote.h"
#include "ntag_emu.h"
#include "game_view.h"
#include "game_session.h"
#include "mui_core.h"
#include "mui_u8g2.h"

#include "app_scheduler.h"
#include "boards.h"
#ifdef BOARD_LCD
#include "bat.h"
#include "mod/app_wdt.h"
#endif
#include "nrf_log.h"
#include "nrf_log_ctrl.h"

/* Send a rendered page while the display owns the shared SPI bus. Pixel
 * calculation happens before acquiring it, with application IRQs enabled. */
#ifdef BOARD_LCD
void JOY_OLED_write_page(uint8_t page, uint8_t *pixels, uint8_t count) {
    if (!pixels || count == 0 || count > 128 || page >= 8) return;
    uint8_t column = 0;
    /* U8g2 rotates in software. The ST7567 retains the same COM/SEG mapping
     * when a game takes over, including immediately after a settings change. */
    if (mui()->u8g2.cb == U8G2_R2) {
        page = 7 - page;
        column = 128 - count;
        for (unsigned x = 0; x < (count + 1u) / 2; ++x) {
            unsigned opposite = count - 1u - x;
            uint8_t first = pixels[x];
            pixels[x] = (uint8_t)(__RBIT(pixels[opposite]) >> 24);
            pixels[opposite] = (uint8_t)(__RBIT(first) >> 24);
        }
    }
    uint8_t address[] = {(uint8_t)(0xb0 | page), (uint8_t)(0x10 | (column >> 4)), (uint8_t)(column & 0x0f)};
    spi_transaction_t tx = {.p_tx_buffer = address, .tx_length = sizeof(address)};
    spi_device_t *display = mui_u8g2_get_spi_device();
    hal_spi_bus_aquire(display);
    nrf_gpio_pin_write(LCD_DC_PIN, 0);
    uint32_t result = hal_spi_bus_xfer(&tx);
    if (result == NRF_SUCCESS) {
        nrf_gpio_pin_write(LCD_DC_PIN, 1);
        tx.p_tx_buffer = pixels;
        tx.tx_length = count;
        result = hal_spi_bus_xfer(&tx);
    }
    hal_spi_bus_release(display);
    APP_ERROR_CHECK(result);
    uint8_t *frame = u8g2_GetBufferPtr(&mui()->u8g2);
    if (result == NRF_SUCCESS && frame) memcpy(frame + 128u * page + column, pixels, count);
}
#else
void JOY_OLED_end() { hal_spi_bus_release(mui_u8g2_get_spi_device()); }

void JOY_OLED_write_data(uint8_t is_data, uint8_t data) {
    spi_transaction_t trans = {
        .p_tx_buffer = &data,
        .tx_length = 1,
        .p_rx_buffer = NULL,
        .rx_length = 0,
    };
    nrf_gpio_pin_write(LCD_DC_PIN, is_data);
    uint32_t err_code = hal_spi_bus_xfer(&trans);
    if (err_code != NRF_SUCCESS) {
        hal_spi_bus_release(mui_u8g2_get_spi_device());
        APP_ERROR_CHECK(err_code);
    }
}

void JOY_OLED_write_cmd(uint8_t cmd) { JOY_OLED_write_data(0, cmd); }

void JOY_OLED_set_pos(uint8_t column, uint8_t page) {
    JOY_OLED_write_cmd(0xb0 + (0x07 & page));
    JOY_OLED_write_cmd(0x10 | column >> 4);
    JOY_OLED_write_cmd(column & 0x0f);
}

void JOY_OLED_send(uint8_t b) { JOY_OLED_write_data(1, b); }

void JOY_OLED_data_start(uint8_t y) {
    hal_spi_bus_aquire(mui_u8g2_get_spi_device());
    JOY_OLED_set_pos(0, y);
}
void JOY_OLED_write_page(uint8_t page, uint8_t *pixels, uint8_t count) {
    JOY_OLED_data_start(page);
    for (uint8_t x = 0; x < count; x++) JOY_OLED_send(pixels[x]);
    JOY_OLED_end();
}
#endif

void JOY_OLED_clear(void) {
    uint8_t pixels[128] = {0};
    for (uint8_t page = 0; page < 8; page++) {
        JOY_OLED_write_page(page, pixels, sizeof(pixels));
    }
}

void JOY_init() { JOY_OLED_clear(); }

static void game_service_once(void) {
#ifdef BOARD_LCD
    /* Games run their own loop; it counts as a live event loop. */
    app_wdt_feed();
    app_power_poll();
#endif
    ntag_emu_process_pending();
    ble_process_pending();
    app_sched_execute();
    mui_tick(mui());
    ble_remote_poll();
    NRF_LOG_FLUSH();
}

#ifdef BOARD_LCD
static void game_pause_indicator(void) {
    /* XOR directly in the physical pixel order. Repeating restores the
     * exact game pixels, including in the full-size remote snapshot. */
    u8g2_t *screen = &mui()->u8g2;
    bool flipped = screen->cb == U8G2_R2;
    uint8_t page = flipped ? 7 : 0;
    uint8_t tile = flipped ? 0 : 15;
    uint8_t *pixels = u8g2_GetBufferPtr(screen) + 128u * page + 8u * tile;
    for (unsigned i = 1; i < 7; i++)
        if (i != 3 && i != 4) pixels[i] ^= 0x7e;
    u8g2_UpdateDisplayArea(screen, tile, page, 1, 1);
}
#endif

void JOY_idle() {
    game_service_once();
#ifdef BOARD_LCD
    if (game_session_paused()) {
        game_pause_indicator();
        while (game_session_paused() && !JOY_exit()) {
            nrf_delay_ms(10);
            game_service_once();
        }
        game_pause_indicator();
    }
#endif
}

/* Yield during 33-2000 ms transitions without adding service time to
 * every slice. Keep a finite bound even if the RTC stops advancing. */
void JOY_DLY_ms(uint32_t duration) {
    uint32_t started = app_timer_cnt_get();
    uint32_t ticks = APP_TIMER_TICKS(duration);
    for (uint32_t remaining = duration; remaining > 0; ) {
        uint32_t slice = remaining < 16 ? remaining : 16;
        nrf_delay_ms(slice);
        remaining -= slice;
        JOY_idle();
        if (JOY_exit() || app_timer_cnt_diff_compute(app_timer_cnt_get(), started) >= ticks) break;
    }
}

uint8_t JOY_exit() {
    return game_view_center_key_repeat_cnt() > 10; // about 3 sec
}

uint32_t JOY_clock_ticks(void) { return app_timer_cnt_get(); }

/* Tris used the wall time of unbuffered SPI as its only gameplay clock.
 * The physics runs twice per partial redraw. Subtract actual processing time,
 * handle RTC rollover and never accumulate catch-up steps after a slow frame. */
void JOY_pace_tris_step(uint32_t start) {
    for (unsigned wait = 0; wait < 8; ++wait) {
        if (app_timer_cnt_diff_compute(JOY_clock_ticks(), start) >= APP_TIMER_TICKS(8)) break;
        DLY_ms(1);
    }
}

long map(long x, long in_min, long in_max, long out_min, long out_max) {
    return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min;
}

// Pseudo random number generator
uint16_t rnval = 0xACE1;
uint16_t JOY_random(void) {
    rnval = (rnval >> 0x01) ^ (-(rnval & 0x01) & 0xB400);
    return rnval;
}

// Buzzer
void JOY_sound(uint8_t freq, uint8_t dur) {
    //   while(dur--) {
    //     #if JOY_SOUND == 1
    //     if(freq) PIN_low(PIN_BEEP);
    //     #endif
    //     DLY_us(255 - freq);
    //     PIN_high(PIN_BEEP);
    //     DLY_us(255 - freq);
    //   }
}
