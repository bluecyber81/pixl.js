/* Battery indication: existing board calibration, filtered voltage and bar hysteresis. */
#include "bat.h"
#include "app_error.h"
#include "app_timer.h"
#include "boards.h"
#include "nrf_drv_saadc.h"
#include "nrf_gpio.h"
#include "settings.h"
#include "mod/runtime_diag.h"
#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
#include "app_util_platform.h"
#endif
#include <stddef.h>

#define ADC_CHANNEL 0
#define BAT_LEVEL_NUM 9
#define BAT_BAR_HYSTERESIS_MV 30
#define BAT_LOW_HYSTERESIS_MV 50

APP_TIMER_DEF(m_chrg_timer);

/* Same thresholds as before; these are deliberately not capacity percentages. */
static const uint16_t cr2032_voltage_map[] = {2900, 2800, 2700, 2600, 2500, 2400, 2300, 2100, 2000};
static const uint16_t lipo_voltage_map[] = {4100, 3980, 3920, 3870, 3800, 3700, 3600, 3500, 3400};

static chrg_data_t chrg;
static bool sample_valid;
static bool sample_lipo;
static bool mode_initialized;
static bool low_voltage;
static int32_t filtered_mv_q8;
static uint16_t voltage_mv;
static uint8_t charge_candidate;
static uint8_t charge_samples;
/* LCD installs this policy during foreground startup. Periodic sampling calls
 * it from RTC1 IRQ, so it only inspects state and must remain IRQ-safe. A skipped
 * conversion is allowed at most once between real conversions. */
static bool (*idle_policy)(void);
static bool idle_skipped;
static uint16_t last_raw_mv;
#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
/* Completion of the latest successful conversion; never advanced by an idle
 * skip or a failed conversion. System OFF wakes through startup/BSS reset. */
static uint32_t sample_tick;
#endif
void chrg_set_idle_policy(bool (*policy)(void)) { idle_policy = policy; idle_skipped = false; }

static void saadc_callback(nrf_drv_saadc_evt_t const *p_event) { (void)p_event; }

static bool bat_read_adc(bool lipo, nrf_saadc_value_t *value) {
    nrf_saadc_channel_config_t config = NRF_DRV_SAADC_DEFAULT_CHANNEL_CONFIG_SE(
        lipo ? NRF_SAADC_INPUT_AIN0 : NRF_SAADC_INPUT_VDD);
    /* An ADC already in use is not ours to uninitialize. Retry next second. */
    if (nrf_drv_saadc_init(NULL, saadc_callback) != NRF_SUCCESS) {
        return false;
    }
    if (nrf_drv_saadc_channel_init(ADC_CHANNEL, &config) != NRF_SUCCESS) {
        nrf_drv_saadc_uninit();
        return false;
    }
    /* SDK17.1 checks missing END only with a release-disabled ASSERT and can
     * return SUCCESS without DMA output. Zero is an invalid reading below,
     * so a timed-out conversion cannot reuse an old or indeterminate sample. */
    *value = 0;
    ret_code_t result = nrfx_saadc_sample_convert(ADC_CHANNEL, value);
    nrfx_saadc_channel_uninit(ADC_CHANNEL);
    nrf_drv_saadc_uninit();
    return result == NRF_SUCCESS && *value > 0 && *value <= 1023;
}

static void bat_update_voltage(uint16_t measured_mv, bool first) {
    const uint16_t *map = sample_lipo ? lipo_voltage_map : cr2032_voltage_map;
    if (first) {
        filtered_mv_q8 = (int32_t)measured_mv * 256;
    } else {
        /* One sample/second, EMA alpha=1/4. Fixed-point avoids rounding stalls. */
        filtered_mv_q8 += ((int32_t)measured_mv * 256 - filtered_mv_q8) / 4;
    }
    voltage_mv = (uint16_t)((filtered_mv_q8 + 128) / 256);
    if (first) {
        chrg.level = 0;
        for (uint8_t i = 0; i < BAT_LEVEL_NUM; i++) {
            if (voltage_mv >= map[i]) {
                chrg.level = BAT_LEVEL_NUM - i - 1;
                break;
            }
        }
        low_voltage = voltage_mv < map[6];
    } else {
        while (chrg.level < BAT_LEVEL_NUM - 1 &&
               voltage_mv >= map[BAT_LEVEL_NUM - chrg.level - 2] + BAT_BAR_HYSTERESIS_MV) {
            chrg.level++;
        }
        while (chrg.level > 0 && voltage_mv + BAT_BAR_HYSTERESIS_MV < map[BAT_LEVEL_NUM - chrg.level - 1]) {
            chrg.level--;
        }
        if (voltage_mv < map[6]) {
            low_voltage = true;
        } else if (voltage_mv >= map[6] + BAT_LOW_HYSTERESIS_MV) {
            low_voltage = false;
        }
    }
}

static void bat_measure(void) {
    bool lipo = settings_get_data()->bat_mode;
    bool changed_mode = !mode_initialized || lipo != sample_lipo;
    if (changed_mode) {
        sample_lipo = lipo;
        mode_initialized = true;
        sample_valid = false;
        charge_samples = 0;
        if (lipo) {
            nrf_gpio_cfg_input(CHRG_PIN, NRF_GPIO_PIN_PULLUP);
        }
    }

    /* CHRG is only meaningful on the existing LiPo hardware. */
    uint8_t charge = lipo ? (nrf_gpio_pin_read(CHRG_PIN) != 0) : 1;
    if (changed_mode) {
        chrg.stats = charge;
        charge_candidate = charge;
    } else if (charge != charge_candidate) {
        charge_candidate = charge;
        charge_samples = 1;
    } else if (charge_samples < 2) {
        charge_samples++;
        if (charge_samples == 2) {
            chrg.stats = charge_candidate;
        }
    }

    /* The charger pin is still read/debounced each second. Never slow a
     * low, charging, changing, invalid, CR2032 or actively used device.
     * Both the most recent real sample and filtered voltage must be high
     * and agree. With a one-second timer, max conversion spacing is 2 s. */
    if (idle_policy && !idle_skipped && !changed_mode && sample_valid && lipo &&
        charge && chrg.stats && charge_samples >= 2 && !low_voltage &&
        voltage_mv >= 3950u && last_raw_mv >= 3950u &&
        last_raw_mv <= voltage_mv + 20u && voltage_mv <= last_raw_mv + 20u && idle_policy()) {
        idle_skipped = true;
        return;
    }
    idle_skipped = false;
    nrf_saadc_value_t adc_value = 0;
    if (!bat_read_adc(lipo, &adc_value)) {
        sample_valid = false;
        return;
    }
    /* Preserve the board's existing VDD / AIN0 divider calibration. */
    /* Exactly the existing divider calibration, rounded to millivolts.
     * Reduced fractions keep the product below 2^32 even at ADC=1023.
     * No extra sampling, timer or low-voltage threshold changes. */
    uint32_t raw = (uint32_t)adc_value;
    uint16_t millivolts = (uint16_t)(lipo ? (raw * 13059u + 1280u) / 2560u
                                         : (raw * 225u + 32u) / 64u);
    last_raw_mv = millivolts;
    bat_update_voltage(millivolts, !sample_valid);
#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
    sample_tick = app_timer_cnt_get();
#endif
    sample_valid = true;
}

bool bat_has_reading(void) { return sample_valid && sample_lipo == !!settings_get_data()->bat_mode; }
uint16_t bat_get_voltage_mv(void) { return bat_has_reading() ? voltage_mv : 0; }
uint8_t bat_get_level(void) { return bat_has_reading() ? chrg.level : 0; }
bool get_stats(void) { return bat_has_reading() && sample_lipo && chrg.stats == 0; }
bool bat_is_low(void) { return bat_has_reading() && low_voltage && !get_stats(); }
void chrg_set_callback(chrg_data_cb_t cb) { chrg.callback = cb; }

#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
void bat_get_details(bat_details_t *out) {
    if (!out) return;
    uint32_t ticks;
    CRITICAL_REGION_ENTER();
    out->valid = bat_has_reading();
    out->lipo = !!settings_get_data()->bat_mode;
    out->charging = out->valid && sample_lipo && chrg.stats == 0;
    out->filtered_mv = out->valid ? voltage_mv : 0;
    out->raw_mv = out->valid ? last_raw_mv : 0;
    ticks = app_timer_cnt_diff_compute(app_timer_cnt_get(), sample_tick);
    CRITICAL_REGION_EXIT();
    /* The existing 1 s timer keeps running until System OFF/reset. Each ADC
     * failure invalidates the sample; an idle decision can skip only once.
     * Thus valid samples span at most two regular ticks, including RTC wrap.
     * Do not turn a delayed/stopped timer into a purported precise old age.
     * This is sample age at this query, not a live LCD clock or ADC trigger. */
    out->age_ms = out->valid && ticks <= APP_TIMER_TICKS(3000)
        ? (uint16_t)(ticks * 1000u / (APP_TIMER_CLOCK_FREQ / (APP_TIMER_CONFIG_RTC_FREQUENCY + 1u)))
        : UINT16_MAX;
}
#endif

static void bat_diagnostic_sample(void) {
    runtime_diag_power_sample_ex(bat_get_voltage_mv(), bat_has_reading(), settings_get_data()->bat_mode,
                                 get_stats(), settings_get_data()->sleep_timeout_sec,
                                 last_raw_mv, idle_skipped);
}

static void chrg_read(void *p_context) {
    (void)p_context;
    uint8_t old_level = bat_get_level();
    uint16_t old_voltage = bat_get_voltage_mv() / 10;
    bool old_charging = get_stats();
    bool old_low = bat_is_low();
    bool old_valid = bat_has_reading();
    bat_measure();
    bat_diagnostic_sample();
    if (chrg.callback && (old_level != bat_get_level() || old_charging != get_stats() ||
                          old_low != bat_is_low() || old_valid != bat_has_reading() ||
                          old_voltage != bat_get_voltage_mv() / 10)) {
        chrg.callback();
    }
}

void chrg_init(void) {
    bat_measure();
    bat_diagnostic_sample();
    ret_code_t error = app_timer_create(&m_chrg_timer, APP_TIMER_MODE_REPEATED, chrg_read);
    APP_ERROR_CHECK(error);
    error = app_timer_start(m_chrg_timer, APP_TIMER_TICKS(1000), NULL);
    APP_ERROR_CHECK(error);
}
