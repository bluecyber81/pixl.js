/* Battery indication: existing board calibration, filtered voltage and bar hysteresis. */
#include "bat.h"
#include "app_error.h"
#include "app_timer.h"
#include "boards.h"
#include "nrf_drv_saadc.h"
#include "nrf_gpio.h"
#include "settings.h"
#include "mod/runtime_diag.h"
#if defined(BOARD_LCD)
#include "app_util_platform.h"
#include "nrf_error.h"
#include "vfs.h"
#include "vfs_persist.h"
#ifdef VFS_PACKED_LFS_ENABLE
#include "vfs_packed_runtime.h"
#endif
#endif
#include <stddef.h>
#include <string.h>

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
/* Consecutive valid low samples for the deep-discharge rule (bat.h). */
static uint8_t low_count;
#if defined(BOARD_LCD)
/* Per-device LiPo scale. Written in thread mode inside a critical region,
 * read by the RTC1 sampling IRQ; one aligned halfword. */
static volatile uint16_t lipo_num = BAT_LIPO_NUM;
static bool lipo_custom;
#define BAT_LIPO_SCALE lipo_num
#else
#define BAT_LIPO_SCALE BAT_LIPO_NUM
#endif
#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
/* Completion of the latest successful conversion; never advanced by an idle
 * skip or a failed conversion. System OFF wakes through startup/BSS reset. */
static uint32_t sample_tick;
static uint16_t sample_adc_counts;
#endif
void chrg_set_idle_policy(bool (*policy)(void)) { idle_policy = policy; idle_skipped = false; }

static void saadc_callback(nrf_drv_saadc_evt_t const *p_event) { (void)p_event; }

static bool bat_read_adc(bool lipo, nrf_saadc_value_t *value) {
    nrf_saadc_channel_config_t config = NRF_DRV_SAADC_DEFAULT_CHANNEL_CONFIG_SE(
        lipo ? NRF_SAADC_INPUT_AIN0 : NRF_SAADC_INPUT_VDD);
    /* One SAMPLE task averages 8 conversions (BURST on this single channel, about
     * 0.1 ms). The mean and the 12-bit scale are unchanged, the noise is lower.
     * Acquisition time stays 10 us so the owner's calibration remains valid.
     * nRF52832 anomaly 241 needs BURST with several channels; one is used. */
    nrf_drv_saadc_config_t saadc_config = NRF_DRV_SAADC_DEFAULT_CONFIG;
    saadc_config.oversample = NRF_SAADC_OVERSAMPLE_8X;
    config.burst = NRF_SAADC_BURST_ENABLED;
    /* An ADC already in use is not ours to uninitialize. Retry next second. */
    if (nrf_drv_saadc_init(&saadc_config, saadc_callback) != NRF_SUCCESS) {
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
    return result == NRF_SUCCESS && *value > 0 && *value <= (nrf_saadc_value_t)BAT_ADC_MAX;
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
        low_count = 0;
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
        low_count = 0;
        return;
    }
    /* 12-bit sample. The scale (VDD path, LiPo divider and its one-point correction) is in bat.h.
     * No extra sampling, timer or low-voltage threshold changes. */
    uint32_t raw = (uint32_t)adc_value;
    uint16_t millivolts = lipo ? bat_lipo_millivolts_num(raw, BAT_LIPO_SCALE) : bat_input_millivolts(raw);
    last_raw_mv = millivolts;
    bat_update_voltage(millivolts, !sample_valid);
    /* A first active-low reading cancels shutdown immediately. Only the
     * status icon waits for the second reading to avoid flicker. */
    low_count = bat_low_count_step(low_count, lipo, !charge || !chrg.stats, voltage_mv);
#if defined(BOARD_LCD) && defined(PIXL_RUNTIME_DIAGNOSTICS)
    sample_tick = app_timer_cnt_get();
    sample_adc_counts = (uint16_t)adc_value;
#endif
    sample_valid = true;
}

bool bat_has_reading(void) { return sample_valid && sample_lipo == !!settings_get_data()->bat_mode; }
uint16_t bat_get_voltage_mv(void) { return bat_has_reading() ? voltage_mv : 0; }
uint8_t bat_get_level(void) { return bat_has_reading() ? chrg.level : 0; }
bool get_stats(void) { return bat_has_reading() && sample_lipo && chrg.stats == 0; }
bool bat_is_low(void) { return bat_has_reading() && low_voltage && !get_stats(); }
bool bat_shutdown_due(void) { return bat_has_reading() && sample_lipo && low_count >= BAT_SHUTDOWN_SAMPLES; }

#if defined(BOARD_LCD)
#define BAT_CAL_FILE "/battery.cal"
#define BAT_CAL_SIZE 8u
static const uint8_t bat_cal_magic[4] = {'B', 'C', 'A', 'L'};

bool bat_charge_active_now(void) {
    return settings_get_data()->bat_mode && !nrf_gpio_pin_read(CHRG_PIN);
}

static void bat_scale_apply(uint16_t num, bool custom) {
    CRITICAL_REGION_ENTER();
    lipo_num = num;
    lipo_custom = custom;
    /* The next sample restarts the filter on the new scale. */
    sample_valid = false;
    low_count = 0;
    if (mode_initialized) {
        /* Invalidate the cached PXPD sample in the same critical section.
         * No conversion was attempted and no counter should advance. */
        runtime_diag_power_sample(0, false, settings_get_data()->bat_mode, false,
                                  settings_get_data()->sleep_timeout_sec);
    }
    CRITICAL_REGION_EXIT();
}

uint16_t bat_calibration_num(void) { return lipo_num; }
bool bat_calibration_custom(void) { return lipo_custom; }

/* Read an extra byte so a foreign file with a valid prefix is never ours. */
static int32_t bat_calibration_read(vfs_driver_t *driver, uint16_t *value) {
    uint8_t raw[BAT_CAL_SIZE + 1u] = {0};
    int32_t size = driver->read_file_data(BAT_CAL_FILE, raw, sizeof(raw));
    if (size < 0) return size;
    if (size != (int32_t)BAT_CAL_SIZE) return VFS_ERR_CRPT;
    uint16_t num = (uint16_t)(raw[4] | (raw[5] << 8));
    uint16_t check = (uint16_t)(raw[6] | (raw[7] << 8));
    if (memcmp(raw, bat_cal_magic, sizeof(bat_cal_magic)) != 0 || (num ^ check) != UINT16_MAX ||
        num < BAT_LIPO_NUM_MIN || num > BAT_LIPO_NUM_MAX) return VFS_ERR_CRPT;
    *value = num;
    return VFS_OK;
}

void bat_calibration_load(void) {
    uint16_t num;
    vfs_driver_t *driver = vfs_get_default_driver();
    if (!driver || !driver->mounted()) return;
#ifdef VFS_PACKED_LFS_ENABLE
    if (vfs_packed_recovery_required()) return;
#endif
    if (bat_calibration_read(driver, &num) == VFS_OK) bat_scale_apply(num, true);
}

int32_t bat_calibration_save(uint16_t num) {
    vfs_driver_t *driver = vfs_get_default_driver();
    if (!driver || !driver->mounted()) return NRF_ERROR_INVALID_STATE;
#ifdef VFS_PACKED_LFS_ENABLE
    if (vfs_packed_read_only()) return VFS_ERR_READONLY;
    if (vfs_packed_recovery_required()) return NRF_ERROR_INVALID_STATE;
#endif
    if (num && (num < BAT_LIPO_NUM_MIN || num > BAT_LIPO_NUM_MAX)) return NRF_ERROR_INVALID_PARAM;
    int32_t err = vfs_persist_recover(driver);
    if (err != VFS_OK) return err;
    uint16_t previous;
    err = bat_calibration_read(driver, &previous);
    if (err != VFS_OK && err != VFS_ERR_NOOBJ) return err;
    if (!num) {
        if (err == VFS_OK) {
            err = driver->remove_file(BAT_CAL_FILE);
            if (err != VFS_OK) return err;
        }
        bat_scale_apply(BAT_LIPO_NUM, false);
        return NRF_SUCCESS;
    }
    if (err == VFS_OK && previous == num) {
        if (!lipo_custom || lipo_num != num) bat_scale_apply(num, true);
        return NRF_SUCCESS;
    }
    uint8_t data[BAT_CAL_SIZE];
    memcpy(data, bat_cal_magic, sizeof(bat_cal_magic));
    data[4] = (uint8_t)num;
    data[5] = (uint8_t)(num >> 8);
    uint16_t check = (uint16_t)~num;
    data[6] = (uint8_t)check;
    data[7] = (uint8_t)(check >> 8);
    /* Visible on E: on purpose: deleting it in the file manager restores the default. */
    err = vfs_persist_write_meta(driver, BAT_CAL_FILE, data, sizeof(data), NULL);
    if (err != (int32_t)sizeof(data)) return err < 0 ? err : NRF_ERROR_INVALID_STATE;
    bat_scale_apply(num, true);
    return NRF_SUCCESS;
}
#endif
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
    out->adc_counts = out->valid ? sample_adc_counts : 0;
    ticks = app_timer_cnt_diff_compute(app_timer_cnt_get(), sample_tick);
    CRITICAL_REGION_EXIT();
    /* Nominal single-ended input before the LiPo board divider correction. */
    out->input_mv = bat_input_millivolts(out->adc_counts);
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
