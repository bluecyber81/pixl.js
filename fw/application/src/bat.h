/*
 * bat.h
 *
 *  Created on: 2021年9月25日
 *      Author: solos
 */

#ifndef BAT_H_
#define BAT_H_
#include <stdint.h>
#include <stdbool.h>


typedef void (*chrg_data_cb_t)(void);
typedef struct chrg {
	uint8_t stats;
    uint8_t level;
	chrg_data_cb_t callback;
} chrg_data_t;

/* SAADC: 12 bit (0..4095), gain 1/6, internal 0.6 V reference, so 3.6 V full scale.
 * Integer-only and header-only so that the host test can check every raw value. */
#define BAT_ADC_MAX 4095u
/* Voltage at the ADC input (also the VDD path): raw * 3600 / 4096, rounded. */
static inline uint16_t bat_input_millivolts(uint32_t raw) { return (uint16_t)((raw * 225u + 128u) / 256u); }
/* LiPo path (AIN0). The earlier firmware used the board divider 1.451 (= 13059 / 9000), i.e. raw * 13059 / 10240.
 * On 6 Dec 2026 the owner measured 3.82 V at B+/B- while the LCD showed 3.91 V. The scale is corrected by
 * 3820 / 3910 (one point, single device): raw * 13059 * 3820 / 3910 / 10240 = raw * 12758 / 10240, rounded.
 * Largest product 4095 * 12758 stays far below 2^32. Re-measure and adjust BAT_LIPO_NUM if needed. */
#define BAT_LIPO_NUM 12758u
#define BAT_LIPO_DEN 10240u
/* A per-device calibration (Akkudetails, page 3) may replace BAT_LIPO_NUM, within +/-10 %. The SAADC
 * internal reference alone is specified to +/-3 %, so one fixed factor cannot fit every LCD. */
#define BAT_LIPO_NUM_MIN 11482u
#define BAT_LIPO_NUM_MAX 14034u
static inline uint16_t bat_lipo_millivolts_num(uint32_t raw, uint32_t num) {
    return (uint16_t)((raw * num + BAT_LIPO_DEN / 2u) / BAT_LIPO_DEN);
}
static inline uint16_t bat_lipo_millivolts(uint32_t raw) { return bat_lipo_millivolts_num(raw, BAT_LIPO_NUM); }
/* New numerator so that the voltage shown now (shown_mv) becomes the measured one (target_mv).
 * Rounded; 0 if an input is zero or the result leaves the +/-10 % window. */
static inline uint16_t bat_lipo_calibrated_num(uint32_t num, uint32_t shown_mv, uint32_t target_mv) {
    if (!num || !shown_mv || !target_mv || shown_mv > 6000u || target_mv > 6000u) return 0;
    uint32_t value = (num * target_mv + shown_mv / 2u) / shown_mv;
    return value < BAT_LIPO_NUM_MIN || value > BAT_LIPO_NUM_MAX ? 0 : (uint16_t)value;
}

/* Approximate state of charge of one LiPo cell from its resting voltage: typical curve,
 * 3.27 V = 0 %, 4.20 V = 100 %, 5 % steps, linear in between. Under load it reads lower.
 * Only an orientation; the bars and the low-battery logic still use the voltage. */
static inline uint8_t bat_lipo_percent(uint16_t mv) {
    static const uint16_t curve[21] = {3270, 3610, 3690, 3710, 3730, 3750, 3770, 3790, 3800, 3820, 3840,
                                       3850, 3870, 3910, 3950, 3980, 4020, 4080, 4110, 4150, 4200};
    if (mv <= curve[0]) return 0;
    for (unsigned i = 1; i < 21; ++i) {
        if (mv < curve[i]) {
            uint32_t span = curve[i] - curve[i - 1];
            return (uint8_t)(5u * (i - 1u) + (5u * (mv - curve[i - 1]) + span / 2u) / span);
        }
    }
    return 100;
}

/* Deep-discharge protection (LCD, LiPo only): after BAT_SHUTDOWN_SAMPLES consecutive valid
 * one-second samples with the filtered voltage below BAT_LIPO_SHUTDOWN_MV while not charging,
 * the application shows a notice and enters the normal sleep path (System OFF). */
#define BAT_LIPO_SHUTDOWN_MV 3300u
#define BAT_SHUTDOWN_SAMPLES 30u
static inline uint8_t bat_low_count_step(uint8_t count, bool lipo, bool charging, uint16_t filtered_mv) {
    if (!lipo || charging || filtered_mv == 0u || filtered_mv >= BAT_LIPO_SHUTDOWN_MV) return 0;
    return count < BAT_SHUTDOWN_SAMPLES ? (uint8_t)(count + 1u) : count;
}

uint8_t bat_get_level(void);
/* Filtered voltage, not a capacity percentage. Valid only with bat_has_reading(). */
uint16_t bat_get_voltage_mv(void);
bool bat_has_reading(void);
bool bat_is_low(void);
#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
typedef struct {
    uint16_t filtered_mv, raw_mv;
    /* Milliseconds at query, or UINT16_MAX if invalid/delayed/unknown. */
    uint16_t age_ms;
    bool valid, lipo, charging;
    /* Latest valid 12-bit SAADC sample and nominal voltage at its input. */
    uint16_t adc_counts, input_mv;
} bat_details_t;
/* Copies cached data only. No ADC, GPIO, timer start/stop, storage or allocation.
 * The running application RTC counter is read to determine the bounded age. */
void bat_get_details(bat_details_t *out);
#endif
void chrg_init(void);
bool get_stats(void);
/* True once the deep-discharge rule above has fired and is still met. */
bool bat_shutdown_due(void);
#if defined(BOARD_LCD)
/* Per-device LiPo scale. Load before chrg_init(); save 0 to restore the default.
 * Both run in thread mode; save writes the visible file E:/battery.cal. */
void bat_calibration_load(void);
int32_t bat_calibration_save(uint16_t num);
uint16_t bat_calibration_num(void);
bool bat_calibration_custom(void);
/* Active-low charger signal only. This is not a USB cable detector. */
bool bat_charge_active_now(void);
/* main.c: deep-discharge notice and sleep request, from the main and game loops. */
void app_power_poll(void);
#endif
/* Called synchronously by the charge-monitor timer (currently RTC1 IRQ).
 * Keep callbacks short and IRQ-safe; defer rendering and filesystem work. */
void chrg_set_callback(chrg_data_cb_t cb);
/* Optional policy called synchronously from battery sampling. Periodic calls
 * run in RTC1 IRQ with APP_TIMER_CONFIG_USE_SCHEDULER=0; keep the policy short,
 * read-only and IRQ-safe. NULL retains one ADC conversion per second. */
void chrg_set_idle_policy(bool (*policy)(void));


#endif /* BAT_H_ */
