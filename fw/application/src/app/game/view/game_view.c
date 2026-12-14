#include "game_view.h"
#include "game_session.h"
#include "nrf_log.h"
#include "nrf_pwr_mgmt.h"

#include "mui_core.h"

static uint8_t key_state[3] = {0};
static enum { GAME_STOPPED, GAME_RUNNING, GAME_PAUSED, GAME_EXITING } game_phase;
static uint8_t game_epoch, remote_keys;
static uint32_t remote_center_tick;
#define REMOTE_CENTER_ARMED 8u

bool game_session_running(void) { return game_phase != GAME_STOPPED; }
bool game_session_paused(void) { return game_phase == GAME_PAUSED; }
void game_session_toggle_pause(void) {
    if (game_phase == GAME_PAUSED) game_phase = GAME_RUNNING;
    else if (game_phase == GAME_RUNNING) game_phase = GAME_PAUSED;
}
bool game_session_request_exit(void) {
    if (!game_session_running()) return false;
    game_phase = GAME_EXITING;
    return true;
}
uint8_t game_session_token(void) {
    /* Saturate rather than reuse a token within a live remote session. */
    return (game_phase == GAME_RUNNING || game_phase == GAME_PAUSED) && game_epoch != UINT8_MAX ? game_epoch : 0;
}
void game_session_remote_disconnect(bool new_link) {
    remote_keys = 0;
    if (new_link) game_epoch = game_session_running() ? 1 : 0;
    else if (game_session_running() && game_epoch < UINT8_MAX) ++game_epoch;
}
static uint8_t key_repeat_cnt = 0;
/* A held center exits the title. Only a complete new short gesture starts
 * play, including when PRESS/RELEASE/SHORT all arrive in one scheduler tick. */
static enum { START_IDLE, START_WAIT, START_PRESSED, START_TAPPED } start_state;

void game_view_wait_for_start(void) {
    remote_keys &= ~REMOTE_CENTER_ARMED;
    start_state = START_WAIT;
}
void game_session_remote_key(uint8_t key, bool pressed) {
    uint8_t bit = 1u << key;
    if (pressed) {
        if (!(remote_keys & bit) && key == INPUT_KEY_CENTER && start_state == START_WAIT) {
            remote_keys |= REMOTE_CENTER_ARMED;
            remote_center_tick = app_timer_cnt_get();
        }
        remote_keys |= bit;
    } else {
        remote_keys &= ~bit;
        if (key == INPUT_KEY_CENTER) {
            if ((remote_keys & REMOTE_CENTER_ARMED) && start_state == START_WAIT &&
                app_timer_cnt_diff_compute(app_timer_cnt_get(), remote_center_tick) < APP_TIMER_TICKS(1000))
                start_state = START_TAPPED;
            remote_keys &= ~REMOTE_CENTER_ARMED;
        }
    }
}

bool game_view_take_start(void) {
    if (start_state != START_TAPPED) return false;
    start_state = START_IDLE;
    return true;
}

uint8_t game_view_key_pressed(input_key_t key) {
    return (unsigned int)key < sizeof(key_state) / sizeof(key_state[0]) ? (key_state[key] || (remote_keys & (1u << key))) : 0;
}

static void game_view_reset_keys(void) {
    memset(key_state, 0, sizeof(key_state));
    key_repeat_cnt = 0;
    start_state = START_IDLE;
}

uint8_t game_view_center_key_repeat_cnt(){
    return game_phase == GAME_EXITING ? UINT8_MAX : key_repeat_cnt;
}

static void game_view_on_draw(mui_view_t *p_view, mui_canvas_t *p_canvas) {
    game_view_t *p_game_view = p_view->user_data;
    if (!game_session_running()) {
        game_phase = GAME_RUNNING;
        if (game_epoch < UINT8_MAX) game_epoch++;
        remote_keys = 0;
        mui_set_auto_update(mui(), 0);
        p_game_view->game_run();
        game_phase = GAME_STOPPED;
        remote_keys = 0;
        game_view_reset_keys();
        mui_set_auto_update(mui(), 1);
        
         if (p_game_view->event_cb) {
            p_game_view->event_cb(GAME_VIEW_EVENT_PLAY_STOPPED, p_game_view);
        }
    }
}

static void game_view_on_input(mui_view_t *p_view, mui_input_event_t *event) {
    if ((unsigned int)event->key >= sizeof(key_state) / sizeof(key_state[0])) {
        return;
    }

    if (event->type == INPUT_TYPE_PRESS) {
        key_state[event->key] = 1;
        if (event->key == INPUT_KEY_CENTER && start_state == START_WAIT) start_state = START_PRESSED;
    } else if (event->type == INPUT_TYPE_RELEASE) {
        key_state[event->key] = 0;
        if (event->key == INPUT_KEY_CENTER) {
            key_repeat_cnt = 0;
        }
    } else if (event->key == INPUT_KEY_CENTER && start_state == START_PRESSED &&
               event->type == INPUT_TYPE_SHORT && !key_state[INPUT_KEY_CENTER]) {
        start_state = START_TAPPED;
    } else if (event->key == INPUT_KEY_CENTER && start_state == START_PRESSED && event->type == INPUT_TYPE_LONG) {
        start_state = START_WAIT;
    } else if (event->key == INPUT_KEY_CENTER && start_state == START_IDLE && event->type == INPUT_TYPE_LONG) {
        /* One rocker is sufficient: hold to pause/resume, keep holding for the existing exit. */
        game_session_toggle_pause();
    } else if (event->type == INPUT_TYPE_REPEAT) {
        if (event->key == INPUT_KEY_CENTER && key_repeat_cnt < UINT8_MAX) {
            key_repeat_cnt++;
        }
    }
}

static void game_view_on_enter(mui_view_t *p_view) { game_view_reset_keys(); }

static void game_view_on_exit(mui_view_t *p_view) { game_view_reset_keys(); }

game_view_t *game_view_create() {
    game_view_t *p_game_view = mui_mem_malloc(sizeof(game_view_t));
    if (!p_game_view) return NULL;
    memset(p_game_view, 0, sizeof(game_view_t));

    mui_view_t *p_view = mui_view_create();
    if (!p_view) { mui_mem_free(p_game_view); return NULL; }
    p_view->user_data = p_game_view;
    p_view->draw_cb = game_view_on_draw;
    p_view->input_cb = game_view_on_input;
    p_view->enter_cb = game_view_on_enter;
    p_view->exit_cb = game_view_on_exit;

    p_game_view->p_view = p_view;

    return p_game_view;
}
void game_view_free(game_view_t *p_view) {
    if (!p_view) return;
    mui_view_free(p_view->p_view);
    mui_mem_free(p_view);
}
mui_view_t *game_view_get_view(game_view_t *p_view) { return p_view->p_view; }
