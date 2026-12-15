#pragma once
#include <stdbool.h>
#include <stdint.h>

/* Foreground only. Requests never retain an app or view pointer. */
bool game_session_running(void);
bool game_session_request_exit(void);
bool game_session_paused(void);
void game_session_toggle_pause(void);
uint8_t game_session_token(void);
void game_session_remote_disconnect(bool new_link);
void game_session_remote_key(uint8_t key, bool pressed);
