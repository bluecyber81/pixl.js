#ifndef PIXL_BOOT_RECOVERY_GESTURE_H
#define PIXL_BOOT_RECOVERY_GESTURE_H

#include <stdint.h>

/* Physical, unswapped rocker before storage/UI initialization. Call only when
 * the initial sample is CENTER alone. No key (including ordinary NFC wake)
 * therefore adds no polling delay. Poll every 10 ms; all waits are bounded.
 * CENTER >=2 s, release >=50 ms, LEFT >=200 ms, release >=50 ms.
 * RIGHT is reserved for the existing bootloader gesture and always cancels.
 * Deliberately fail closed on bounce during a required hold; never recognize
 * a partial, reversed or simultaneous-key sequence as a recovery request. */
enum { BOOT_RECOVERY_LEFT = 1, BOOT_RECOVERY_CENTER = 2, BOOT_RECOVERY_RIGHT = 4 };
enum { BOOT_RECOVERY_PENDING, BOOT_RECOVERY_SELECTED, BOOT_RECOVERY_CANCELLED };
typedef struct {
    uint16_t ticks;
    uint8_t phase;
    uint8_t released;
} boot_recovery_gesture_t;

static inline unsigned boot_recovery_gesture_step(boot_recovery_gesture_t *state, unsigned keys) {
    ++state->ticks;
    switch (state->phase) {
    case 0: /* center hold */
        if (keys != BOOT_RECOVERY_CENTER) return BOOT_RECOVERY_CANCELLED;
        if (state->ticks < 200) break;
        state->phase = 1;
        state->ticks = 0;
        break;
    case 1: /* release center */
    case 4: /* final release left: never hand a held confirmation to the UI */
        if (keys && keys != (state->phase == 1 ? BOOT_RECOVERY_CENTER : BOOT_RECOVERY_LEFT))
            return BOOT_RECOVERY_CANCELLED;
        if (state->ticks > 300) return BOOT_RECOVERY_CANCELLED;
        state->released = keys ? 0 : (uint8_t)(state->released + 1);
        if (state->released < 5) break;
        if (state->phase == 4) return BOOT_RECOVERY_SELECTED;
        state->phase = 2;
        state->ticks = 0;
        state->released = 0;
        break;
    case 2: /* left must be a separate deliberate press, within two seconds */
        if (state->ticks > 200) return BOOT_RECOVERY_CANCELLED;
        if (!keys) break;
        if (keys != BOOT_RECOVERY_LEFT) return BOOT_RECOVERY_CANCELLED;
        state->phase = 3;
        state->ticks = 1;
        break;
    case 3:
        if (keys != BOOT_RECOVERY_LEFT) return BOOT_RECOVERY_CANCELLED;
        if (state->ticks < 20) break;
        state->phase = 4;
        state->ticks = 0;
        break;
    default:
        return BOOT_RECOVERY_CANCELLED;
    }
    return BOOT_RECOVERY_PENDING;
}

/* Display emergency reset (App726): call only when the initial sample is
 * LEFT+CENTER together. Both must stay held >= 3 s, then be released within
 * 3 s (partial release allowed). Any other key, RIGHT included (bootloader),
 * cancels. Never hands a held key to the UI. Same 10-ms polling as above. */
#define BOOT_DISPLAY_RESET_KEYS (BOOT_RECOVERY_LEFT | BOOT_RECOVERY_CENTER)
typedef struct {
    uint16_t ticks;
    uint8_t phase;
    uint8_t released;
} boot_display_reset_t;

static inline unsigned boot_display_reset_step(boot_display_reset_t *state, unsigned keys) {
    ++state->ticks;
    if (state->phase == 0) {
        if (keys != BOOT_DISPLAY_RESET_KEYS) return BOOT_RECOVERY_CANCELLED;
        if (state->ticks >= 300) {
            state->phase = 1;
            state->ticks = 0;
        }
        return BOOT_RECOVERY_PENDING;
    }
    if ((keys & ~(unsigned)BOOT_DISPLAY_RESET_KEYS) || state->ticks > 300) return BOOT_RECOVERY_CANCELLED;
    state->released = keys ? 0 : (uint8_t)(state->released + 1);
    return state->released >= 5 ? BOOT_RECOVERY_SELECTED : BOOT_RECOVERY_PENDING;
}

#endif
