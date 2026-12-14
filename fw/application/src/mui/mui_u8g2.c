#include "mui_u8g2.h"
#include "mui_contrast.h"
#include "mui_core.h"

/*
 * u8g2 Demo Application running on Nordic Semiconductors nRF52 DK with nRF SDK 17.02 and:
 *
 * - TWIM and a Waveshield SH1106 OLED 128x64 display
 * or
 * - SPIM and a Waveshield SSD1327 OLED 128x128 16 grey level display
 * that can be found on Ebay/Amazon for few EUR.
 *
 * Created 20200102 by @daubsi, based on the great u8g2 library
 * https://github.com/olikraus/u8g2 Probably not the cleanest code but it works :-D
 *
 * TWI: Set up with i2c/TWIM in 400 kHz (100 kHz works equally well) in non-blocking mode
 * SPI: Setup up in SPIM with 4 MHz in non-blocking mode
 *
 * Wiring TWI:
 * Connect VCC and GND of the display with VDD and GND on the nRF52 DK
 * Connect SCL to pin 27 ("P0.27") and SDA to pin 26 ("P0.26") on the nRF52 DK
 *
 * Wiring SPI:
 * Connect VCC and GND of the diplay with VDD and GND on the NRF52 DK
 * Connect CLK (yellow wire) to pin 27 ("P0.27") and DIN (blue wire) to pin 26 ("P0.26")
 * on the nRF52 DK Connect CS (orange wire) to pin 12 ("P0.12") and DC (green wire) to pin
 * 11 ("P0.11") on the nRF52 DK Connect Reset (white wire) to pin 31 ("P0.31") on the
 * nRF52 DK
 *
 * Settings in sdk_config.h
 *
 * TWI:
 * #define NRFX_TWIM_ENABLED 1
 * #define NRFX_TWIM0_ENABLED 1
 * #define NRFX_TWIM1_ENABLED 0
 * #define NRFX_TWIM_DEFAULT_CONFIG_FREQUENCY 104857600
 * #define NRFX_TWIM_DEFAULT_CONFIG_HOLD_BUS_UNINIT 0
 * #define TWI_ENABLED 1
 * #define TWI_DEFAULT_CONFIG_FREQUENCY 104857600
 * #define TWI_DEFAULT_CONFIG_CLR_BUS_INIT 0
 * #define TWI_DEFAULT_CONFIG_HOLD_BUS_UNINIT 0
 * #define TWI0_ENABLED 1
 * #define TWI0_USE_EASY_DMA 1
 * #define TWI1_ENABLED 0
 * #define TWI1_USE_EASY_DMA 1
 *
 * SWI:
 * #define NRFX_SPIM_ENABLED 1
 * #define NRFX_SPIM0_ENABLED 0
 * #define NRFX_SPIM1_ENABLED 1
 * #define NRFX_SPIM_EXTENDED_ENABLED 0 // Only available on NRF52840 on SPIM3
 * #define NRFX_SPIM_MISO_PULL_CFG 1
 * #define NRFX_SPIM_DEFAULT_CONFIG_IRQ_PRIORITY 6
 *
 * Probably most of those configs are not needed apart from TWI_ENABLED and TWI0_ENABLED
 * but I kept them there
 *
 * When compiling for SPI (== #define USE_SPI 1) and TWI (== #define USE_TWI 1) at the
 * same time, make sure, that you use different HW resources, e.g. TWI_INSTANCE_ID = 0 and
 * SPI_INSTANCE_ID = 1 (and the corresponding TWI0_ENABLED 1, SPIM1_ENABLED 1 in
 * sdk_config.h Otherwise there vill be linker conflicts when using the same id.
 * https://devzone.nordicsemi.com/f/nordic-q-a/35182/irq-handler-compile-error
 *
 * The u8g2 sources have to be unpacked and the csrc subfolder of that archive should be
 * placed in the main directory of this project in a folder u8g2.
 */

#include <stdio.h>

#include "hal_spi_bus.h"

#include "app_error.h"
#include "nrf_delay.h"
#include "nrf_gpio.h"
#include "nrf_log.h"
#include "settings.h"
#include "nrf_pwr_mgmt.h"

#include "u8g2.h"
#include "u8x8.h"

#include "app_pwm.h"
#include "app_timer.h"

#include "boards.h"

u8g2_t u8g2;
static spi_device_t m_dev;

#ifdef LCD_SCREEN
APP_PWM_INSTANCE(pwm1, 1); // Create the instance "PWM1" using TIMER1.
static bool m_pwm_initialized;
#ifdef BOARD_LCD
#include "nrf_sdh.h"
#include "nrf_soc.h"
static bool m_temperature_auto;
static bool m_temperature_page;
static uint8_t m_contrast_step;
static int16_t m_temperature_c = INT16_MIN;
static int8_t m_contrast_offset;
static uint32_t m_temperature_tick;
static void refresh_temperature(void);
#endif
static bool m_dimmed;
static bool m_dim_retry_pending;
static bool m_backlight_preview_active;
static bool m_backlight_restore_pending;
static uint8_t m_backlight_saved;
static uint32_t m_backlight_retry_tick;
#define BACKLIGHT_PWM_MAX_ATTEMPTS 200u

static ret_code_t backlight_pwm_duty_set(app_pwm_duty_t duty) {
    /* 200-us PWM period. Wait nominally less than 2 ms for synchronization;
     * IRQ preemption can extend wall time. Never retry forever or in mainloop. */
    for (unsigned attempt = 0; attempt < BACKLIGHT_PWM_MAX_ATTEMPTS; attempt++) {
        ret_code_t result = app_pwm_channel_duty_set(&pwm1, 0, duty);
        if (result != NRF_ERROR_BUSY) return result;
        if (attempt + 1u < BACKLIGHT_PWM_MAX_ATTEMPTS) nrf_delay_us(10);
    }
    return NRF_ERROR_TIMEOUT;
}

static ret_code_t pwm_init(void) {
    /* One channel, 200-us period (5 kHz), LCD backlight. */
    app_pwm_config_t pwm1_cfg = APP_PWM_DEFAULT_CONFIG_1CH(200L, LCD_BL_PIN);

    /* Switch the polarity of the second channel. */
    pwm1_cfg.pin_polarity[0] = APP_PWM_POLARITY_ACTIVE_HIGH;

    /* Initialize and enable PWM. */
    if (!m_pwm_initialized) {
        ret_code_t err_code = app_pwm_init(&pwm1, &pwm1_cfg, NULL);
        if (err_code != NRF_SUCCESS) return err_code;
        m_pwm_initialized = true;
    }

    settings_data_t *p_settings = settings_get_data();
    app_pwm_duty_t init_duty = p_settings->lcd_backlight <= 100 ? p_settings->lcd_backlight : 0;
    NRF_LOG_INFO("init bl = %d", init_duty);
    return mui_u8g2_set_backlight_level(init_duty);
}

#endif

uint8_t u8x8_HW_com_spi_nrf52832(u8x8_t *u8x8, uint8_t msg, uint8_t arg_int, void *arg_ptr);
uint8_t u8g2_nrf_gpio_and_delay_spi_cb(u8x8_t *u8x8, uint8_t msg, uint8_t arg_int, void *arg_ptr);

uint8_t u8g2_nrf_gpio_and_delay_spi_cb(u8x8_t *u8x8, uint8_t msg, uint8_t arg_int, void *arg_ptr) {
    switch (msg) {
    case U8X8_MSG_GPIO_DC:
        nrf_gpio_pin_write(LCD_DC_PIN, arg_int);
        break;

    case U8X8_MSG_GPIO_RESET:
        nrf_gpio_pin_write(LCD_RESET_PIN, arg_int);
        break;

    case U8X8_MSG_DELAY_MILLI:
        nrf_delay_ms(arg_int);
        break;

    case U8X8_MSG_DELAY_10MICRO:
        nrf_delay_us(10 * arg_int);
        break;

    default:
        u8x8_SetGPIOResult(u8x8, 1); // default return value
        break;
    }
    return 1;
}

uint8_t u8x8_HW_com_spi_nrf52832(u8x8_t *u8x8, uint8_t msg, uint8_t arg_int, void *arg_ptr) {

    ret_code_t err_code;

    switch (msg) {
    case U8X8_MSG_BYTE_SEND: {

        spi_transaction_t trans = {
            .p_tx_buffer = arg_ptr,
            .tx_length = arg_int,
            .p_rx_buffer = NULL,
            .rx_length = 0,
        };
        hal_spi_bus_aquire(&m_dev);
        err_code = hal_spi_bus_xfer(&trans);
        hal_spi_bus_release(&m_dev);
        APP_ERROR_CHECK(err_code);
        break;
    }
    case U8X8_MSG_BYTE_SET_DC: {
        u8x8_gpio_SetDC(u8x8, arg_int);
        break;
    }
    case U8X8_MSG_BYTE_START_TRANSFER: {
        break;
    }
    case U8X8_MSG_BYTE_END_TRANSFER: {
        break;
    }
    default:
        return 0;
    }
    return 1;
}
void mui_u8g2_init(u8g2_t *p_u8g2) {
    m_dev.cs_pin = LCD_CS_PIN;
    hal_spi_bus_attach(&m_dev);

    nrf_gpio_cfg_output(LCD_RESET_PIN);
    nrf_gpio_cfg_output(LCD_DC_PIN);

#ifdef LCD_SCREEN
    nrf_gpio_cfg_output(LCD_BL_PIN);
    nrf_gpio_pin_clear(LCD_BL_PIN);

    u8g2_Setup_st7567_enh_dg128064_f(p_u8g2, settings_get_data()->flip_display ? U8G2_R2 : U8G2_R0,
                                     u8x8_HW_com_spi_nrf52832, u8g2_nrf_gpio_and_delay_spi_cb);

    u8g2_InitDisplay(p_u8g2);

    settings_data_t *p_settings = settings_get_data();
    mui_u8g2_set_contrast_level(p_settings->oled_contrast);

    u8g2_SetPowerSave(p_u8g2, 0);

    ret_code_t backlight_result = pwm_init();
    if (backlight_result != NRF_SUCCESS)
        NRF_LOG_WARNING("Backlight initialization failed: %u", backlight_result);
#endif

#ifdef OLED_SCREEN
    u8g2_Setup_sh1106_128x64_noname_f(p_u8g2, settings_get_data()->flip_display ? U8G2_R2 : U8G2_R0,
                                      u8x8_HW_com_spi_nrf52832, u8g2_nrf_gpio_and_delay_spi_cb);
    u8g2_InitDisplay(p_u8g2);

    settings_data_t *p_settings = settings_get_data();
    mui_u8g2_set_contrast_level(p_settings->oled_contrast);

    u8g2_SetPowerSave(p_u8g2, 0);

#endif
}

void mui_u8g2_deinit(u8g2_t *p_u8g2) {
    u8g2_SetPowerSave(p_u8g2, 1);

#ifdef LCD_SCREEN
    m_dimmed = false;
    m_dim_retry_pending = false;
    m_backlight_preview_active = false;
    m_backlight_restore_pending = false;
    mui_u8g2_set_backlight_level(0);
    nrf_gpio_pin_clear(LCD_BL_PIN);
    nrf_gpio_cfg_default(LCD_BL_PIN);
#endif
}

#ifdef LCD_SCREEN
void mui_u8g2_set_backlight(uint8_t bl) { nrf_gpio_pin_write(LCD_BL_PIN, bl); }

uint8_t mui_u8g2_get_backlight() { return nrf_gpio_pin_out_read(LCD_BL_PIN); }

static ret_code_t backlight_level_apply(uint8_t value) {
    if (!m_pwm_initialized) return NRF_ERROR_INVALID_STATE;
    if (value > 100) value = 100;
    if (value == 0) {
        app_pwm_disable(&pwm1);
        return NRF_SUCCESS;
    } else {
        bool enabled_now = pwm1.p_cb->state != NRFX_DRV_STATE_POWERED_ON;
        if (enabled_now) app_pwm_enable(&pwm1);
        ret_code_t result = backlight_pwm_duty_set(value);
        /* A failed change of an active output leaves the previous duty intact.
         * A newly enabled output returns to its previous disabled state. */
        if (result != NRF_SUCCESS && enabled_now) app_pwm_disable(&pwm1);
        return result;
    }
}

ret_code_t mui_u8g2_set_backlight_level(uint8_t value) {
    ret_code_t result = backlight_level_apply(value);
    if (result == NRF_SUCCESS) {
        /* A new normal setting owns the output. A delayed preview restore or
         * dim transition must not overwrite it; failed requests retain both. */
        m_backlight_preview_active = false;
        m_backlight_restore_pending = false;
        m_dimmed = false;
        m_dim_retry_pending = false;
    }
    return result;
}

ret_code_t mui_u8g2_backlight_preview(uint8_t level) {
    if (m_backlight_restore_pending) return NRF_ERROR_BUSY;
    int8_t actual = mui_u8g2_get_backlight_level();
    if (actual < 0) return NRF_ERROR_INVALID_STATE;
    ret_code_t result = backlight_level_apply(level);
    if (result == NRF_SUCCESS) {
        if (!m_backlight_preview_active) m_backlight_saved = (uint8_t)actual;
        m_backlight_preview_active = true;
        m_dim_retry_pending = false;
    }
    return result;
}

ret_code_t mui_u8g2_backlight_restore(void) {
    if (!m_backlight_preview_active && !m_backlight_restore_pending) return NRF_SUCCESS;
    m_backlight_preview_active = false;
    ret_code_t result = backlight_level_apply(m_backlight_saved);
    m_backlight_restore_pending = result != NRF_SUCCESS;
    if (m_backlight_restore_pending) m_backlight_retry_tick = app_timer_cnt_get();
    return result;
}

void mui_u8g2_poll_dim(bool before_sleep) {
#ifdef BOARD_LCD
    if (m_temperature_auto && !before_sleep &&
        app_timer_cnt_diff_compute(app_timer_cnt_get(), m_temperature_tick) >= APP_TIMER_TICKS(30000)) {
        int16_t previous = m_temperature_c;
        uint8_t step = m_contrast_step;
        refresh_temperature();
        /* Only the Flash page displays these fields. No additional wakeups. */
        if (m_temperature_page && (previous != m_temperature_c || step != m_contrast_step))
            mui_update(mui());
    }
#endif
    static uint32_t failed_tick;
    if (m_backlight_preview_active) return;
    if (m_backlight_restore_pending) {
        if (app_timer_cnt_diff_compute(app_timer_cnt_get(), m_backlight_retry_tick) < APP_TIMER_TICKS(250)) return;
        if (mui_u8g2_backlight_restore() != NRF_SUCCESS) return;
    }
    uint8_t brightness = settings_get_data()->lcd_backlight;
    bool requested = before_sleep && settings_get_lcd_dim() && brightness > 1;
    if (requested == m_dimmed) {
        m_dim_retry_pending = false;
        return;
    }
    uint32_t now = app_timer_cnt_get();
    if (m_dim_retry_pending && app_timer_cnt_diff_compute(now, failed_tick) < APP_TIMER_TICKS(250)) return;
    /* A quarter of the configured duty, rounded up. Zero stays off. */
    uint8_t duty = requested ? (brightness + 3u) / 4u : brightness;
    if (backlight_level_apply(duty) == NRF_SUCCESS) {
        m_dimmed = requested;
        m_dim_retry_pending = false;
    } else {
        failed_tick = now;
        m_dim_retry_pending = true;
    }
}

int8_t mui_u8g2_get_backlight_level(void) {
    if (!m_pwm_initialized) return -1;
    if (pwm1.p_cb->state != NRFX_DRV_STATE_POWERED_ON) return 0;
    return (int8_t)app_pwm_channel_duty_get(&pwm1, 0);
}

#endif

/* An open slider owns its live preview. On exit use the latest settings,
 * which can include a selection confirmed since the late record was read. */
static bool m_settings_slider;
static bool m_levels_deferred;

void mui_u8g2_recover_levels(void) {
    m_levels_deferred = m_settings_slider;
    if (m_levels_deferred) return;
    settings_data_t *settings = settings_get_data();
    mui_u8g2_set_contrast_level(settings->oled_contrast);
#ifdef LCD_SCREEN
    uint8_t level = settings->lcd_backlight;
    m_dimmed = level > 1 && settings_get_lcd_dim() && nrf_pwr_mgmt_dim_window(settings_lcd_dim_idle_seconds());
    m_backlight_saved = m_dimmed ? (level + 3u) / 4u : level;
    /* The device test keeps its temporary duty. Its restore (or the normal
     * foreground retry after a busy PWM) now targets the recovered level. */
    if (!m_backlight_preview_active) {
        m_backlight_restore_pending = true;
        (void)mui_u8g2_backlight_restore();
    }
#endif
}

void mui_u8g2_settings_slider(bool active) {
    m_settings_slider = active;
    if (!active && m_levels_deferred) mui_u8g2_recover_levels();
}

#ifdef BOARD_LCD
/* The chip is a proxy for panel temperature. Opt-in trial, no stored
 * calibration or changed settings. Keep a dead band at each transition. */
static int8_t temperature_offset(int16_t c, int8_t old) {
    if (c <= 5 || (old == 2 && c < 8)) return 2;
    if (c <= 15 || (old > 0 && c < 18)) return 1;
    if (c >= 45 || (old == -2 && c > 42)) return -2;
    if (c >= 35 || (old < 0 && c > 32)) return -1;
    return 0;
}

static void refresh_temperature(void) {
    if (m_settings_slider) return;
    m_temperature_tick = app_timer_cnt_get();
    int32_t quarter;
    int8_t delta = 0;
    m_temperature_c = INT16_MIN;
    if (nrf_sdh_is_enabled() && sd_temp_get(&quarter) == NRF_SUCCESS &&
        quarter >= -160 && quarter <= 340) {
        m_temperature_c = (int16_t)(quarter / 4);
        if (m_temperature_auto) delta = temperature_offset(m_temperature_c, m_contrast_offset);
    }
    if (m_contrast_offset != delta) {
        m_contrast_offset = delta;
        mui_u8g2_set_contrast_level(settings_get_data()->oled_contrast);
    }
}
void mui_lcd_temperature_page(bool visible) {
    m_temperature_page = visible;
    if (visible) refresh_temperature();
}
void mui_lcd_temperature_mode(bool enable) {
    m_temperature_auto = enable;
    refresh_temperature();
}
bool mui_lcd_temperature_status(int16_t *degrees, uint8_t *step) {
    *degrees = m_temperature_c;
    *step = m_contrast_step;
    return m_temperature_auto;
}
#endif

void mui_u8g2_set_contrast_level(uint8_t value) {
    mui_t *p_mui = mui();
#ifdef BOARD_LCD
    value = mui_contrast_percent((int32_t)mui_contrast_percent(value) + m_contrast_offset);
#else
    value = mui_contrast_percent(value);
#endif
    if (value == 0) value = 1;
    /* Preserve truncation for all clamped inputs without software double math. */
    uint8_t command = ((uint32_t)value - 1u) * 255u / 99u;
    u8g2_SetContrast(&p_mui->u8g2, command);
#ifdef BOARD_LCD
    /* ST7567 ENH DG128064 sends the upper six bits after both clamps.
     * Record the commanded step, never a claim of physical panel readback. */
    m_contrast_step = command >> 2;
#endif
}

void mui_u8g2_set_flip_display(bool flip) {
    mui_t *p_mui = mui();
    u8g2_SetDisplayRotation(&p_mui->u8g2, flip ? U8G2_R2 : U8G2_R0);
}

spi_device_t *mui_u8g2_get_spi_device() { return &m_dev; }
