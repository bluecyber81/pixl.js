/*
 * ntag_emu.h
 *
 *  Created on: 2021年9月1日
 *      Author: solos
 */

#ifndef NTAG_EMU_H_
#define NTAG_EMU_H_

#include "ntag_def.h"
#include "nrfx.h"

typedef enum {
    NTAG_EVENT_TYPE_WRITTEN,
    NTAG_EVENT_TYPE_READ
} ntag_event_type_t;

typedef void (*ntag_update_cb_t)(ntag_event_type_t type, void* context, ntag_t* ntag);
ret_code_t ntag_emu_init(const ntag_t* tag);
#if defined(BOARD_LCD)
/* Install the default only after the previous owner has committed safely. */
ret_code_t ntag_emu_init_default(void);
#else
extern const ntag_t default_ntag215;
#define ntag_emu_init_default() ntag_emu_init(&default_ntag215)
#endif
void ntag_emu_uninit(void);
/* Main context only. Complete old writes before changing an app's tag buffer or
 * persistence target. Reception stays paused until set_tag/set_update_cb. */
bool ntag_emu_prepare_change(void);
/* Cancel a successfully prepared transition without discarding dirty data. */
void ntag_emu_cancel_change(void);
/* A persistence callback (or the foreground BLE importer owning the current
 * tag) reports failure before returning. Dirty data then
 * survives; only another explicit transition retries, never the main loop. */
void ntag_emu_save_failed(void);
bool ntag_emu_save_pending(void);
/* LCD RAM-only status: field has ended after a completed READ/FAST_READ data
 * response or an accepted data write. This is not a reader/game ACK or a
 * persistence claim. False for other boards, save failure, a new field and
 * prepare/tag/owner/discard transitions. No action is queued by this getter. */
bool ntag_emu_session_used(void);
/* Foreground status snapshot only; never flushes, pauses or changes a tag.
 * A true result is not a reservation against a later RF interrupt. Normal
 * tag/owner changes must still use the existing prepare_change safeguards. */
bool ntag_emu_remote_input_safe(void);
#ifdef BOARD_LCD
/* Main context: atomically pause only a clean idle tag, without flushing it. */
bool ntag_emu_prepare_idle_change(void);
#endif
bool ntag_emu_retry_save(void);
/* Explicit UI confirmation only. Leaves persisted bytes untouched. */
bool ntag_emu_discard_changes(void);
void ntag_emu_process_pending(void);
/* IRQ-safe timer handoff. The action is cancelled on tag/owner change. */
uint32_t ntag_emu_get_generation(void);
void ntag_emu_request_action(void (*action)(void *), void *context, uint32_t generation);
bool ntag_emu_set_tag(const ntag_t* tag);
#ifdef BOARD_LCD
/* Main context. The source must be independent of the current/dirty tag. */
bool ntag_emu_import_215(const uint8_t *bytes, size_t length);
#endif
void ntag_emu_set_uuid_only(const ntag_t* ntag);
bool ntag_emu_set_update_cb(ntag_update_cb_t cb, void* context);
ntag_t* ntag_emu_get_current_tag();




#endif /* NTAG_EMU_H_ */
