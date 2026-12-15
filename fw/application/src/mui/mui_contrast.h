#ifndef MUI_CONTRAST_H
#define MUI_CONTRAST_H

#include <stdint.h>
#include "boards.h"

#ifdef LCD_SCREEN
/* Shared by the ST7567 slider, saved settings display and controller output. */
#define MUI_CONTRAST_MIN_PERCENT 45
#else
#define MUI_CONTRAST_MIN_PERCENT 0
#endif

static inline uint8_t mui_contrast_percent(int32_t value) {
    if (value < MUI_CONTRAST_MIN_PERCENT) return MUI_CONTRAST_MIN_PERCENT;
    if (value > 100) return 100;
    return (uint8_t)value;
}

#endif
