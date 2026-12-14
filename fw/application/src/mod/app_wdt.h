#ifndef APP_WDT_H
#define APP_WDT_H

/* Host tests compile hal_spi_flash.c with stub headers and no nrf.h; there
 * the functions below are empty. The firmware build must always see it. */
#if defined(__has_include)
#if __has_include("nrf.h")
#include "nrf.h"
#endif
#else
#include "nrf.h"
#endif
#if defined(BOARD_LCD) && defined(SOFTDEVICE_PRESENT) && !defined(NRF_WDT)
#error "app_wdt.h: NRF_WDT missing in the firmware build"
#endif

/* LCD application watchdog (App726).
 * Started once, after the synchronous startup (mount, settings, display).
 * Fed by the main event loop, the game service loop and each successful
 * external-flash program/erase, so long storage work counts as progress.
 * 180 s is far above any single step seen so far (mount about 4 s, one
 * directory publication a few seconds) and still ends a real hang.
 * CONFIG: keep running in CPU sleep (nRF52832 anomaly 88: pausing costs
 * current), pause while a debugger halts the CPU. The WDT survives soft
 * resets; bootloader Z21 (SDK nrf_bootloader_wdt) feeds a running WDT
 * during DFU. It stops in System OFF and is configured again after wake
 * (anomaly 213). Registers are written directly: no driver, no IRQ. */
#define APP_WDT_TIMEOUT_S 180u

static inline void app_wdt_feed(void) {
#if defined(BOARD_LCD) && defined(NRF_WDT)
    /* Only this firmware starts the WDT, always with RR0 alone. A reload
     * write while the WDT is stopped has no effect. */
    NRF_WDT->RR[0] = WDT_RR_RR_Reload;
#endif
}

static inline void app_wdt_start(void) {
#if defined(BOARD_LCD) && defined(NRF_WDT)
    if (!(NRF_WDT->RUNSTATUS & WDT_RUNSTATUS_RUNSTATUS_Msk)) {
        NRF_WDT->CONFIG = (WDT_CONFIG_HALT_Pause << WDT_CONFIG_HALT_Pos) |
                          (WDT_CONFIG_SLEEP_Run << WDT_CONFIG_SLEEP_Pos);
        NRF_WDT->CRV = APP_WDT_TIMEOUT_S * 32768u - 1u;
        NRF_WDT->RREN = WDT_RREN_RR0_Msk;
        NRF_WDT->TASKS_START = 1;
    }
    app_wdt_feed();
#endif
}

#endif
