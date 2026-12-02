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
} bat_details_t;
/* Copies cached data only. No ADC, GPIO, timer start/stop, storage or allocation.
 * The running application RTC counter is read to determine the bounded age. */
void bat_get_details(bat_details_t *out);
#endif
void chrg_init(void);
bool get_stats(void);
/* Called synchronously by the charge-monitor timer (currently RTC1 IRQ).
 * Keep callbacks short and IRQ-safe; defer rendering and filesystem work. */
void chrg_set_callback(chrg_data_cb_t cb);
/* Optional policy called synchronously from battery sampling. Periodic calls
 * run in RTC1 IRQ with APP_TIMER_CONFIG_USE_SCHEDULER=0; keep the policy short,
 * read-only and IRQ-safe. NULL retains one ADC conversion per second. */
void chrg_set_idle_policy(bool (*policy)(void));


#endif /* BAT_H_ */
