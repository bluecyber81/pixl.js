#ifndef CU_OPS_H
#define CU_OPS_H

#include "app_cu.h"

#include <stddef.h>
#include <stdint.h>

/* Lifecycle, called from app_cu on_run/on_kill. */
void cu_ops_init(app_cu_t *p_app);
void cu_ops_deinit(void);

/* Progress text for the PROGRESS scene. */
const char *cu_ops_progress_msg(void);

/* Operations. Navigation back to the caller scene happens on completion. */
void cu_ops_connect(void);
void cu_ops_disconnect(void);
void cu_ops_cancel(void);

/* Push a 540B NTAG215 dump to a CU slot (amiibo retain data, .bin, or read result). */
void cu_ops_push(uint8_t slot, const uint8_t *p_data, size_t len);
/* Push the buffer previously loaded with cu_ops_load_bin(). */
void cu_ops_push_loaded(uint8_t slot);
/* Load a .bin from VFS as push source. Returns false if missing/not 540B. */
bool cu_ops_load_bin(const char *p_path);

void cu_ops_read_hf(void);
void cu_ops_read_lf(void);
const uint8_t *cu_ops_read_data(void);
size_t cu_ops_read_len(void);
uint8_t cu_ops_read_kind(void); /* 0 = HF, 1 = LF */
void cu_ops_read_save_pixl(void);

void cu_ops_anim_get(void);
void cu_ops_anim_set(uint8_t anim);
uint8_t cu_ops_anim_current(void);

void cu_ops_sleep_get(void);
void cu_ops_sleep_set(uint16_t sec);
uint16_t cu_ops_sleep_current(void);

#endif
