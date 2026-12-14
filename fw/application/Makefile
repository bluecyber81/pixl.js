# This DE source tree is built with scripts/build_de3.sh. Historical full-flash
# recipes below contain old SoftDevice/settings assumptions and must never be
# used for the custom application. Fail before prerequisites or parallel jobs.
# Those recipes still name the SDK's S112 7.2.0 hex (and OTA FWIDs 0x0103,0x0126).
# The LCD runs S112 7.3.0 (FWID 0x0126): keep these targets disabled.
ifneq ($(strip $(filter full settingsgen flash_softdevice flash_all_ocd,$(MAKECMDGOALS))),)
$(error Legacy full-flash/SoftDevice/settings targets are disabled in this DE tree; use fw/scripts/build_de3.sh for application-only compilation and the separately verified signed update packages)
endif

PROJECT_NAME     := ble_app_blinky_pca10040_s132
TARGETS          := pixljs
OUTPUT_DIRECTORY := ../_build

SDK_ROOT := $(NRF52_SDK_ROOT)
PROJ_DIR := ./src
COMP_DIR := ../components
U8G2_ROOT := ../components/u8g2/csrc
CHAMELEON_ROOT :=$(COMP_DIR)/chameleon-ultra/firmware

# Single source of truth for the firmware version string (passed to version_gen.py).
# CI tag build (release): tag name, e.g. v1.0.0
# CI branch build / workflow_dispatch: b<run number>, e.g. b8
# Local build: $FW_VERSION env, else <branch>_<commit>
GIT_DESCRIBE := $(shell git -C .. describe --tags --exact-match 2>/dev/null)
ifeq ($(origin APP_VERSION),undefined)
ifneq ($(strip $(GITHUB_REF_TYPE)),)
ifeq ($(GITHUB_REF_TYPE),tag)
APP_VERSION := $(GITHUB_REF_NAME)
else
APP_VERSION := b$(GITHUB_RUN_NUMBER)
endif
else
ifneq ($(strip $(FW_VERSION)),)
APP_VERSION := $(FW_VERSION)
else
ifneq ($(strip $(GIT_DESCRIBE)),)
APP_VERSION := $(GIT_DESCRIBE)
else
APP_VERSION := $(shell git -C .. rev-parse --abbrev-ref HEAD)_$(shell git -C .. rev-parse --short HEAD)
endif
endif
endif
endif
# Numeric version for DFU/bootloader validation (nrfutil requires an integer).
APP_VERSION_NUM := $(if $(GITHUB_RUN_NUMBER),$(GITHUB_RUN_NUMBER),1)
RELEASE ?= 1
BOARD ?= OLED
ifneq ($(strip $(filter LCD,$(BOARD)) $(filter 720 721 722,$(APP_VERSION_NUM)) $(filter 2.22.0-DE4.6-t3 2.22.0-DE4.6-t4 2.22.0-DE4.6-t5,$(APP_VERSION))),)
ifneq ($(filter ota flash flash_ocd flash_bmp erase,$(MAKECMDGOALS)),)
$(error Legacy direct LCD packaging/flashing is disabled; build via tools/build_lcd.py and use the qualified LCD application-only or two-phase Z21 package)
endif
endif
FW_TOP_SYMBOLS ?= 20
FW_TOP_OBJECTS ?= 20
DFU_PRIVATE_KEY ?= ../bootloader/priv.pem

$(OUTPUT_DIRECTORY)/pixljs.out: \
  LINKER_SCRIPT  := ../ld/application.ld

# Source files common to all targets
SRC_FILES += \
  $(SDK_ROOT)/modules/nrfx/mdk/gcc_startup_nrf52.S \
  $(SDK_ROOT)/components/libraries/log/src/nrf_log_backend_rtt.c \
  $(SDK_ROOT)/components/libraries/log/src/nrf_log_backend_serial.c \
  $(SDK_ROOT)/components/libraries/log/src/nrf_log_default_backends.c \
  $(SDK_ROOT)/components/libraries/log/src/nrf_log_frontend.c \
  $(SDK_ROOT)/components/libraries/log/src/nrf_log_str_formatter.c \
  $(PROJ_DIR)/mod/app_button_de343.c \
  $(SDK_ROOT)/components/libraries/util/app_error.c \
  $(SDK_ROOT)/components/libraries/util/app_error_handler_gcc.c \
  $(SDK_ROOT)/components/libraries/util/app_error_weak.c \
  $(SDK_ROOT)/components/libraries/scheduler/app_scheduler.c \
  $(SDK_ROOT)/components/libraries/timer/app_timer2.c \
  $(SDK_ROOT)/components/libraries/util/app_util_platform.c \
  $(SDK_ROOT)/components/libraries/timer/drv_rtc.c \
  $(SDK_ROOT)/components/libraries/hardfault/hardfault_implementation.c \
  $(SDK_ROOT)/components/libraries/util/nrf_assert.c \
  $(SDK_ROOT)/components/libraries/atomic_fifo/nrf_atfifo.c \
  $(SDK_ROOT)/components/libraries/atomic_flags/nrf_atflags.c \
  $(SDK_ROOT)/components/libraries/atomic/nrf_atomic.c \
  $(SDK_ROOT)/components/libraries/balloc/nrf_balloc.c \
  $(SDK_ROOT)/external/fprintf/nrf_fprintf.c \
  $(SDK_ROOT)/external/fprintf/nrf_fprintf_format.c \
  $(SDK_ROOT)/components/libraries/crc32/crc32.c \
  $(SDK_ROOT)/components/libraries/memobj/nrf_memobj.c \
  $(SDK_ROOT)/components/libraries/ringbuf/nrf_ringbuf.c \
  $(SDK_ROOT)/components/libraries/experimental_section_vars/nrf_section_iter.c \
  $(SDK_ROOT)/components/libraries/pwm/app_pwm.c \
  $(SDK_ROOT)/components/libraries/sortlist/nrf_sortlist.c \
  $(SDK_ROOT)/components/libraries/strerror/nrf_strerror.c \
  $(SDK_ROOT)/modules/nrfx/mdk/system_nrf52.c \
  $(SDK_ROOT)/components/boards/boards.c \
  $(SDK_ROOT)/integration/nrfx/legacy/nrf_drv_clock.c \
  $(SDK_ROOT)/modules/nrfx/soc/nrfx_atomic.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_timer.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_nfct.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/prs/nrfx_prs.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_clock.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_gpiote.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/prs/nrfx_prs.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_spi.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_spim.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_wdt.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_ppi.c \
  $(SDK_ROOT)/integration/nrfx/legacy/nrf_drv_ppi.c \
  $(SDK_ROOT)/integration/nrfx/legacy/nrf_drv_spi.c \
  $(PROJ_DIR)/mod/app_button_de343.c \
  $(SDK_ROOT)/components/libraries/bsp/bsp.c \
  $(SDK_ROOT)/components/libraries/bsp/bsp_nfc.c \
  $(SDK_ROOT)/components/libraries/mem_manager/mem_manager.c \
  $(SDK_ROOT)/external/segger_rtt/SEGGER_RTT.c \
  $(SDK_ROOT)/external/segger_rtt/SEGGER_RTT_Syscalls_GCC.c \
  $(SDK_ROOT)/external/segger_rtt/SEGGER_RTT_printf.c \
  $(SDK_ROOT)/components/ble/common/ble_advdata.c \
  $(SDK_ROOT)/components/ble/ble_advertising/ble_advertising.c \
  $(SDK_ROOT)/components/ble/common/ble_conn_params.c \
  $(SDK_ROOT)/components/ble/common/ble_conn_state.c \
  $(SDK_ROOT)/components/ble/common/ble_srv_common.c \
  $(SDK_ROOT)/components/ble/nrf_ble_gatt/nrf_ble_gatt.c \
  $(SDK_ROOT)/components/ble/nrf_ble_qwr/nrf_ble_qwr.c \
  $(SDK_ROOT)/components/ble/ble_link_ctx_manager/ble_link_ctx_manager.c \
  $(SDK_ROOT)/components/ble/ble_services/ble_nus/ble_nus.c \
  $(SDK_ROOT)/external/utf_converter/utf.c \
  $(SDK_ROOT)/components/softdevice/common/nrf_sdh.c \
  $(SDK_ROOT)/components/softdevice/common/nrf_sdh_ble.c \
  $(SDK_ROOT)/components/softdevice/common/nrf_sdh_soc.c \
  $(SDK_ROOT)/modules/nrfx/drivers/src/nrfx_saadc.c \
  $(SDK_ROOT)/components/libraries/crypto/nrf_crypto_hmac.c \
  $(SDK_ROOT)/components/libraries/crypto/nrf_crypto_aes.c \
  $(SDK_ROOT)/components/libraries/crypto/nrf_crypto_error.c \
  $(SDK_ROOT)/components/libraries/crypto/nrf_crypto_init.c \
  $(SDK_ROOT)/components/libraries/crypto/backend/mbedtls/mbedtls_backend_hmac.c \
  $(SDK_ROOT)/components/libraries/crypto/backend/mbedtls/mbedtls_backend_aes.c \
  $(SDK_ROOT)/external/mbedtls/library/aes.c \
  $(SDK_ROOT)/external/mbedtls/library/aesni.c \
  $(SDK_ROOT)/external/mbedtls/library/arc4.c \
  $(SDK_ROOT)/external/mbedtls/library/aria.c \
  $(SDK_ROOT)/external/mbedtls/library/asn1parse.c \
  $(SDK_ROOT)/external/mbedtls/library/asn1write.c \
  $(SDK_ROOT)/external/mbedtls/library/base64.c \
  $(SDK_ROOT)/external/mbedtls/library/bignum.c \
  $(SDK_ROOT)/external/mbedtls/library/blowfish.c \
  $(SDK_ROOT)/external/mbedtls/library/camellia.c \
  $(SDK_ROOT)/external/mbedtls/library/ccm.c \
  $(SDK_ROOT)/external/mbedtls/library/certs.c \
  $(SDK_ROOT)/external/mbedtls/library/chacha20.c \
  $(SDK_ROOT)/external/mbedtls/library/chachapoly.c \
  $(SDK_ROOT)/external/mbedtls/library/cipher.c \
  $(SDK_ROOT)/external/mbedtls/library/cipher_wrap.c \
  $(SDK_ROOT)/external/mbedtls/library/cmac.c \
  $(SDK_ROOT)/external/mbedtls/library/ctr_drbg.c \
  $(SDK_ROOT)/external/mbedtls/library/debug.c \
  $(SDK_ROOT)/external/mbedtls/library/des.c \
  $(SDK_ROOT)/external/mbedtls/library/dhm.c \
  $(SDK_ROOT)/external/mbedtls/library/ecdh.c \
  $(SDK_ROOT)/external/mbedtls/library/ecdsa.c \
  $(SDK_ROOT)/external/mbedtls/library/ecjpake.c \
  $(SDK_ROOT)/external/mbedtls/library/ecp.c \
  $(SDK_ROOT)/external/mbedtls/library/ecp_curves.c \
  $(SDK_ROOT)/external/mbedtls/library/entropy.c \
  $(SDK_ROOT)/external/mbedtls/library/entropy_poll.c \
  $(SDK_ROOT)/external/mbedtls/library/error.c \
  $(SDK_ROOT)/external/mbedtls/library/gcm.c \
  $(SDK_ROOT)/external/mbedtls/library/havege.c \
  $(SDK_ROOT)/external/mbedtls/library/hmac_drbg.c \
  $(SDK_ROOT)/external/mbedtls/library/md.c \
  $(SDK_ROOT)/external/mbedtls/library/md2.c \
  $(SDK_ROOT)/external/mbedtls/library/md4.c \
  $(SDK_ROOT)/external/mbedtls/library/md5.c \
  $(SDK_ROOT)/external/mbedtls/library/md_wrap.c \
  $(SDK_ROOT)/external/mbedtls/library/memory_buffer_alloc.c \
  $(SDK_ROOT)/external/mbedtls/library/net_sockets.c \
  $(SDK_ROOT)/external/mbedtls/library/nist_kw.c \
  $(SDK_ROOT)/external/mbedtls/library/oid.c \
  $(SDK_ROOT)/external/mbedtls/library/padlock.c \
  $(SDK_ROOT)/external/mbedtls/library/pem.c \
  $(SDK_ROOT)/external/mbedtls/library/pk.c \
  $(SDK_ROOT)/external/mbedtls/library/pk_wrap.c \
  $(SDK_ROOT)/external/mbedtls/library/pkcs11.c \
  $(SDK_ROOT)/external/mbedtls/library/pkcs12.c \
  $(SDK_ROOT)/external/mbedtls/library/pkcs5.c \
  $(SDK_ROOT)/external/mbedtls/library/pkparse.c \
  $(SDK_ROOT)/external/mbedtls/library/pkwrite.c \
  $(SDK_ROOT)/external/mbedtls/library/platform.c \
  $(SDK_ROOT)/external/mbedtls/library/platform_util.c \
  $(SDK_ROOT)/external/mbedtls/library/poly1305.c \
  $(SDK_ROOT)/external/mbedtls/library/ripemd160.c \
  $(SDK_ROOT)/external/mbedtls/library/rsa.c \
  $(SDK_ROOT)/external/mbedtls/library/rsa_internal.c \
  $(SDK_ROOT)/external/mbedtls/library/sha1.c \
  $(SDK_ROOT)/external/mbedtls/library/sha256.c \
  $(SDK_ROOT)/external/mbedtls/library/sha512.c \
  $(SDK_ROOT)/external/mbedtls/library/ssl_cache.c \
  $(SDK_ROOT)/external/mbedtls/library/ssl_ciphersuites.c \
  $(SDK_ROOT)/external/mbedtls/library/ssl_cli.c \
  $(SDK_ROOT)/external/mbedtls/library/ssl_cookie.c \
  $(SDK_ROOT)/external/mbedtls/library/ssl_srv.c \
  $(SDK_ROOT)/external/mbedtls/library/ssl_ticket.c \
  $(SDK_ROOT)/external/mbedtls/library/ssl_tls.c \
  $(SDK_ROOT)/external/mbedtls/library/threading.c \
  $(SDK_ROOT)/external/mbedtls/library/version.c \
  $(SDK_ROOT)/external/mbedtls/library/version_features.c \
  $(SDK_ROOT)/external/mbedtls/library/x509.c \
  $(SDK_ROOT)/external/mbedtls/library/x509_create.c \
  $(SDK_ROOT)/external/mbedtls/library/x509_crl.c \
  $(SDK_ROOT)/external/mbedtls/library/x509_crt.c \
  $(SDK_ROOT)/external/mbedtls/library/x509_csr.c \
  $(SDK_ROOT)/external/mbedtls/library/x509write_crt.c \
  $(SDK_ROOT)/external/mbedtls/library/x509write_csr.c \
  $(SDK_ROOT)/external/mbedtls/library/xtea.c \
  $(PROJ_DIR)/main.c \
  $(PROJ_DIR)/ntag/ntag_emu_v2.c \
  $(PROJ_DIR)/ntag/ntag_store.c \
  $(PROJ_DIR)/bat.c \
  $(PROJ_DIR)/utils.c \
  $(PROJ_DIR)/version2.c \
  $(PROJ_DIR)/amiibo_helper.c \
  $(PROJ_DIR)/amiibo_info_draw.c \
  $(PROJ_DIR)/mui_qrcode_helper.c \
  $(PROJ_DIR)/app_error_handler.c \
  $(PROJ_DIR)/interrupt_handler.c \
  $(PROJ_DIR)/libc_nano_stubs.c \
  $(PROJ_DIR)/hal/hal_spi_bus.c \
  $(PROJ_DIR)/hal/hal_spi_flash.c \
  $(PROJ_DIR)/mod/bsp_btn.c \
  $(PROJ_DIR)/mod/settings.c \
  $(PROJ_DIR)/mod/cache.c \
  $(PROJ_DIR)/mod/runtime_diag.c \
  $(PROJ_DIR)/mod/boot_diag.c \
  $(PROJ_DIR)/mod/ble/ble_main.c \
  $(PROJ_DIR)/mod/ble/ble_remote.c \
  $(PROJ_DIR)/mod/ble/ble_remote_protocol.c \
  $(PROJ_DIR)/mod/ble/ble_remote.c \
  $(PROJ_DIR)/mod/ble/ble_remote_protocol.c \
  $(PROJ_DIR)/mod/ble/ble_work.c \
  $(PROJ_DIR)/mod/ble/ble_df_driver.c \
  $(PROJ_DIR)/mod/ble/ble_amiibolink.c \
  $(PROJ_DIR)/mod/cwalk2.c \
  $(PROJ_DIR)/mod/vfs/vfs.c \
  $(PROJ_DIR)/mod/vfs/vfs_persist.c \
  $(PROJ_DIR)/mod/vfs/vfs_set_readonly.c \
  $(PROJ_DIR)/mod/vfs/vfs_meta.c \
  $(PROJ_DIR)/mod/vfs/vfs_driver_spiffs.c \
  $(PROJ_DIR)/mod/vfs/vfs_spiffs_diag.c \
  $(PROJ_DIR)/mod/vfs/vfs_driver_lfs.c \
  $(PROJ_DIR)/mod/vfs/packed_fs.c \
  $(PROJ_DIR)/mod/vfs/vfs_driver_packed.c \
  $(PROJ_DIR)/mod/vfs/vfs_packed_runtime.c \
  $(PROJ_DIR)/mod/df/df_core.c \
  $(PROJ_DIR)/mod/df/df_proto_info.c \
  $(PROJ_DIR)/mod/df/df_proto_vfs.c \
  $(PROJ_DIR)/mod/df/df_small_create.c \
  $(PROJ_DIR)/mod/df/df_core.c \
  $(PROJ_DIR)/mui/mui_view.c \
  $(PROJ_DIR)/mui/mui_view_port.c \
  $(PROJ_DIR)/mui/mui_view_dispatcher.c \
  $(PROJ_DIR)/mui/mui_scene_dispatcher.c \
  $(PROJ_DIR)/mui/mui_u8g2.c \
  $(PROJ_DIR)/mui/u8g2_font_likeminecraft_te.c \
  $(PROJ_DIR)/mui/u8g2_font_siji_t_6x10.c \
  $(PROJ_DIR)/mui/$(if $(filter LCD,$(BOARD)),allmiibo_song12_de_en.c,u8g2_font_profont12_tf.c) \
  $(PROJ_DIR)/mui/mui_core.c \
  $(PROJ_DIR)/mui/mui_canvas.c \
  $(PROJ_DIR)/mui/mui_event.c \
  $(PROJ_DIR)/mui/mui_input.c \
  $(PROJ_DIR)/mui/mui_nav_diag.c \
  $(PROJ_DIR)/mui/mui_element.c \
  $(PROJ_DIR)/mui/mui_mem.c \
  $(PROJ_DIR)/mui/mui_anim.c \
  $(PROJ_DIR)/mui/mui_math.c \
  $(PROJ_DIR)/mui/mui_resource.c \
  $(PROJ_DIR)/mui/view/mui_list_view.c \
  $(PROJ_DIR)/mui/view/mui_text_input.c \
  $(PROJ_DIR)/mui/view/mui_msg_box.c \
  $(PROJ_DIR)/mui/view/mui_progress_bar.c \
  $(PROJ_DIR)/mui/view/mui_toast_view.c \
  $(PROJ_DIR)/core/mini_app_launcher.c \
  $(PROJ_DIR)/core/mini_app_registry.c \
  $(PROJ_DIR)/core/mini_app_data.c \
  $(PROJ_DIR)/app/status_bar/app_status_bar.c \
  $(PROJ_DIR)/app/status_bar/view/status_bar_view.c \
  $(PROJ_DIR)/app/ble/app_ble.c \
  $(PROJ_DIR)/app/ble/view/ble_status_view.c \
  $(PROJ_DIR)/app/ble/scene/ble_scene.c \
  $(PROJ_DIR)/app/ble/scene/ble_scene_connect_start.c \
  $(PROJ_DIR)/app/player/app_player.c \
  $(PROJ_DIR)/app/player/view/player_view.c \
  $(PROJ_DIR)/app/player/scene/player_scene.c \
  $(PROJ_DIR)/app/player/scene/player_scene_file_browser.c \
  $(PROJ_DIR)/app/player/scene/player_scene_play.c \
  $(PROJ_DIR)/app/game/app_game.c \
  $(PROJ_DIR)/app/game/view/game_view.c \
  $(PROJ_DIR)/app/game/scene/game_scene.c \
  $(PROJ_DIR)/app/game/scene/game_scene_game_list.c \
  $(PROJ_DIR)/app/game/scene/game_scene_play.c \
  $(PROJ_DIR)/app/game/port/common/driver.c \
  $(PROJ_DIR)/app/game/port/tiny_lander/tiny_lander.c \
  $(PROJ_DIR)/app/game/port/tiny_invaders/tiny_invaders.c \
  $(PROJ_DIR)/app/game/port/tiny_arkanoid/tiny_arkanoid.c \
  $(PROJ_DIR)/app/game/port/tiny_tris/tiny_tris.c \
  $(PROJ_DIR)/app/amiibolink/app_amiibolink.c \
  $(PROJ_DIR)/app/amiibolink/view/amiibolink_view.c \
  $(PROJ_DIR)/app/amiibolink/scene/amiibolink_scene.c \
  $(PROJ_DIR)/app/amiibolink/scene/amiibolink_scene_main.c \
  $(PROJ_DIR)/app/amiibolink/scene/amiibolink_scene_menu.c \
  $(PROJ_DIR)/app/amiibolink/scene/amiibolink_scene_menu_mode.c \
  $(PROJ_DIR)/app/amiibolink/scene/amiibolink_scene_menu_ver.c \
  $(PROJ_DIR)/app/amiidb/app_amiidb.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_main.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_game_list.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_amiibo_detail.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_amiibo_detail_menu.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_amiibo_search.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_fav_list.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_fav_select.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_fav_list_menu.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_data_list.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_data_select.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_data_list_menu.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_settings.c \
  $(PROJ_DIR)/app/amiidb/scene/amiidb_scene_settings_slot_num.c \
  $(PROJ_DIR)/app/amiidb/api/amiidb_api_slot.c \
  $(PROJ_DIR)/app/amiidb/api/amiidb_api_fav.c \
  $(PROJ_DIR)/app/amiidb/api/amiidb_api_db.c \
  $(PROJ_DIR)/app/amiidb/view/amiibo_view.c \
  $(PROJ_DIR)/app/chameleon/app_chameleon.c \
  $(PROJ_DIR)/app/chameleon/view/chameleon_view.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_factory.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_main.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_advanced.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_advanced_id_size.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_advanced_id_edit.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_slot.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_slot_select.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_data.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_type.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_slot_num_select.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_write_mode_select.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_data_file_load.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_data_file_save.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene_menu_card_set_name.c \
  $(PROJ_DIR)/app/chameleon/scene/chameleon_scene.c \
  $(PROJ_DIR)/app/chameleon/port/fds_utils.c \
  $(PROJ_DIR)/app/chameleon/port/tag_helper.c \
  $(PROJ_DIR)/app/desktop/app_desktop.c \
  $(PROJ_DIR)/app/desktop/view/app_list_view.c \
  $(PROJ_DIR)/app/amiibo/app_amiibo.c \
  $(PROJ_DIR)/app/amiibo/view/amiibo_detail_view.c \
  $(PROJ_DIR)/app/amiibo/scene/amiibo_scene.c \
  $(PROJ_DIR)/app/amiibo/scene/amiibo_scene_amiibo_detail.c \
  $(PROJ_DIR)/app/amiibo/scene/amiibo_scene_amiibo_detail_menu.c \
  $(PROJ_DIR)/app/amiibo/scene/amiibo_scene_file_browser.c \
  $(PROJ_DIR)/app/amiibo/scene/amiibo_scene_file_browser_menu.c \
  $(PROJ_DIR)/app/settings/app_settings.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_main.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_version.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_sleep_timeout.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_lcd_backlight.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_oled_contrast.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_language.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_storage.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_about.c \
  $(PROJ_DIR)/app/settings/scene/settings_scene_app_management.c \
  $(wildcard $(PROJ_DIR)/i18n/*.c) \
  $(PROJ_DIR)/hal/hal_nfc_t2t.c \
  $(PROJ_DIR)/amiidb/db_amiibo.c \
  $(PROJ_DIR)/amiidb/db_game.c \
  $(PROJ_DIR)/amiidb/db_link.c \
  $(PROJ_DIR)/amiidb/db_search.c \
  $(PROJ_DIR)/sdk/nrfx/nrfx_nfct.c \
  $(PROJ_DIR)/sdk/pwr_mgmt/nrf_pwr_mgmt.c \
  $(SDK_ROOT)/external/segger_rtt/SEGGER_RTT.c \
  $(SDK_ROOT)/external/segger_rtt/SEGGER_RTT_Syscalls_GCC.c \
  $(SDK_ROOT)/external/segger_rtt/SEGGER_RTT_printf.c \
  $(SDK_ROOT)/modules/nrfx/mdk/system_nrf52.c \
  $(SDK_ROOT)/components/nfc/platform/nfc_platform.c \
  $(COMP_DIR)/amiitool/src/amiibo.c \
  $(COMP_DIR)/amiitool/src/drbg.c \
  $(COMP_DIR)/amiitool/src/keygen.c \
  $(COMP_DIR)/amiitool/src/version.c \
  $(COMP_DIR)/tlsf/tlsf.c \
  $(COMP_DIR)/spiffs/src/spiffs_cache.c \
  $(COMP_DIR)/spiffs/src/spiffs_check.c \
  $(COMP_DIR)/spiffs/src/spiffs_gc.c \
  $(COMP_DIR)/spiffs/src/spiffs_hydrogen.c \
  $(COMP_DIR)/spiffs/src/spiffs_nucleus.c \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag/hf/crypto1_helper.c \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag/hf/nfc_14a.c \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag/hf/nfc_mf1.c \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag/hf/nfc_mf0_ntag.c \
  $(CHAMELEON_ROOT)/application/src/rfid/crc_utils.c \
  $(CHAMELEON_ROOT)/application/src/rfid/hex_utils.c \
  $(CHAMELEON_ROOT)/application/src/rfid/mf1_crapto1.c \
  $(CHAMELEON_ROOT)/application/src/rfid/mf1_crypto1.c \
  $(CHAMELEON_ROOT)/application/src/rfid/parity.c \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag/tag_emulation.c \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag/tag_persistence.c \
  $(COMP_DIR)/littlefs/lfs.c \
  $(COMP_DIR)/littlefs/lfs_util.c \
  $(COMP_DIR)/cwalk/src/cwalk.c \
  $(COMP_DIR)/qrcode/c/qrcodegen.c \
  $(U8G2_ROOT)/u8g2_bitmap.c \
  $(U8G2_ROOT)/u8g2_box.c \
  $(U8G2_ROOT)/u8g2_buffer.c \
  $(U8G2_ROOT)/u8g2_circle.c \
  $(U8G2_ROOT)/u8g2_cleardisplay.c \
  $(U8G2_ROOT)/u8g2_d_memory.c \
  $(U8G2_ROOT)/u8g2_d_setup.c \
  $(U8G2_ROOT)/u8g2_font.c \
  $(U8G2_ROOT)/u8g2_hvline.c \
  $(U8G2_ROOT)/u8g2_input_value.c \
  $(U8G2_ROOT)/u8g2_intersection.c \
  $(U8G2_ROOT)/u8g2_kerning.c \
  $(U8G2_ROOT)/u8g2_line.c \
  $(U8G2_ROOT)/u8g2_ll_hvline.c \
  $(U8G2_ROOT)/u8g2_message.c \
  $(U8G2_ROOT)/u8g2_polygon.c \
  $(U8G2_ROOT)/u8g2_selection_list.c \
  $(U8G2_ROOT)/u8g2_setup.c \
  $(U8G2_ROOT)/u8log.c \
  $(U8G2_ROOT)/u8log_u8g2.c \
  $(U8G2_ROOT)/u8log_u8x8.c \
  $(U8G2_ROOT)/u8x8_8x8.c \
  $(U8G2_ROOT)/u8x8_byte.c \
  $(U8G2_ROOT)/u8x8_cad.c \
  $(U8G2_ROOT)/u8x8_capture.c \
  $(U8G2_ROOT)/u8x8_d_st7567.c \
  $(U8G2_ROOT)/u8x8_debounce.c \
  $(U8G2_ROOT)/u8x8_display.c \
  $(U8G2_ROOT)/u8x8_fonts.c \
  $(U8G2_ROOT)/u8x8_gpio.c \
  $(U8G2_ROOT)/u8x8_input_value.c \
  $(U8G2_ROOT)/u8x8_message.c \
  $(U8G2_ROOT)/u8x8_selection_list.c \
  $(U8G2_ROOT)/u8x8_setup.c \
  $(U8G2_ROOT)/u8x8_string.c \
  $(U8G2_ROOT)/u8x8_u16toa.c \
  $(U8G2_ROOT)/u8x8_u8toa.c \
  $(U8G2_ROOT)/u8x8_d_ssd1306_128x64_noname.c

# Include folders common to all targets
# These miniapps share the custom LCD/S112 lifecycle. Keep their timeslot
# observer and app sources out of independent OLED builds.
ifeq ($(BOARD),LCD)
SRC_FILES += \
  $(PROJ_DIR)/mod/ble/ble_switch2_scan.c \
  $(PROJ_DIR)/app/switch2_wake/app_switch2_wake.c \
  $(PROJ_DIR)/app/switch2_wake/switch2_protocol.c \
  $(PROJ_DIR)/app/ble_stream/app_ble_stream.c \
  $(PROJ_DIR)/app/ble_stream/stream_codec.c
endif

INC_FOLDERS += \
  $(SDK_ROOT)/components/nfc/ndef/generic/message \
  $(SDK_ROOT)/components/nfc/t2t_lib \
  $(SDK_ROOT)/components/nfc/t4t_parser/hl_detection_procedure \
  $(SDK_ROOT)/components/ble/ble_services/ble_ancs_c \
  $(SDK_ROOT)/components/ble/ble_services/ble_ias_c \
  $(SDK_ROOT)/components/libraries/pwm \
  $(SDK_ROOT)/components/softdevice/s112/headers/nrf52 \
  $(SDK_ROOT)/components/libraries/usbd/class/cdc/acm \
  $(SDK_ROOT)/components/libraries/usbd/class/hid/generic \
  $(SDK_ROOT)/components/libraries/usbd/class/msc \
  $(SDK_ROOT)/components/libraries/usbd/class/hid \
  $(SDK_ROOT)/modules/nrfx/hal \
  $(SDK_ROOT)/components/nfc/ndef/conn_hand_parser/le_oob_rec_parser \
  $(SDK_ROOT)/components/libraries/log \
  $(SDK_ROOT)/components/libraries/fstorage \
  $(SDK_ROOT)/components/ble/ble_link_ctx_manager \
  $(SDK_ROOT)/components/ble/ble_services/ble_nus \
  $(SDK_ROOT)/components/nfc/ndef/text \
  $(SDK_ROOT)/components/libraries/mutex \
  $(SDK_ROOT)/components/libraries/crc32 \
  $(SDK_ROOT)/components/libraries/gpiote \
  $(SDK_ROOT)/components/libraries/bootloader/ble_dfu \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/common \
  $(SDK_ROOT)/components/boards \
  $(SDK_ROOT)/components/nfc/ndef/generic/record \
  $(SDK_ROOT)/components/nfc/t4t_parser/cc_file \
  $(SDK_ROOT)/components/ble/ble_advertising \
  $(SDK_ROOT)/external/utf_converter \
  $(SDK_ROOT)/components/ble/ble_services/ble_bas_c \
  $(SDK_ROOT)/modules/nrfx/drivers/include \
  $(SDK_ROOT)/components/libraries/experimental_task_manager \
  $(SDK_ROOT)/components/ble/ble_services/ble_hrs_c \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/le_oob_rec \
  $(SDK_ROOT)/components/libraries/queue \
  $(SDK_ROOT)/components/ble/ble_dtm \
  $(SDK_ROOT)/components/toolchain/cmsis/include \
  $(SDK_ROOT)/components/ble/ble_services/ble_rscs_c \
  $(SDK_ROOT)/components/ble/common \
  $(SDK_ROOT)/components/ble/ble_services/ble_lls \
  $(SDK_ROOT)/components/nfc/platform \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/ac_rec \
  $(SDK_ROOT)/components/ble/ble_services/ble_bas \
  $(SDK_ROOT)/components/libraries/mpu \
  $(SDK_ROOT)/components/libraries/experimental_section_vars \
  $(SDK_ROOT)/components/softdevice/s112/headers \
  $(SDK_ROOT)/components/ble/ble_services/ble_ans_c \
  $(SDK_ROOT)/components/libraries/slip \
  $(SDK_ROOT)/components/libraries/delay \
  $(SDK_ROOT)/components/libraries/csense_drv \
  $(SDK_ROOT)/components/libraries/memobj \
  $(SDK_ROOT)/components/ble/ble_services/ble_nus_c \
  $(SDK_ROOT)/components/softdevice/common \
  $(SDK_ROOT)/components/ble/ble_services/ble_ias \
  $(SDK_ROOT)/components/libraries/usbd/class/hid/mouse \
  $(SDK_ROOT)/components/libraries/low_power_pwm \
  $(SDK_ROOT)/components/libraries/bootloader \
  $(SDK_ROOT)/components/libraries/bootloader/dfu \
  $(SDK_ROOT)/components/nfc/ndef/conn_hand_parser/ble_oob_advdata_parser \
  $(SDK_ROOT)/components/ble/ble_services/ble_dfu \
  $(SDK_ROOT)/external/fprintf \
  $(SDK_ROOT)/components/libraries/svc \
  $(SDK_ROOT)/components/libraries/atomic \
  $(SDK_ROOT)/components \
  $(SDK_ROOT)/components/libraries/scheduler \
  $(SDK_ROOT)/components/libraries/cli \
  $(SDK_ROOT)/components/libraries/uart \
  $(SDK_ROOT)/components/ble/ble_services/ble_lbs \
  $(SDK_ROOT)/components/ble/ble_services/ble_hts \
  $(SDK_ROOT)/components/libraries/crc16 \
  $(SDK_ROOT)/components/nfc/t4t_parser/apdu \
  $(SDK_ROOT)/components/libraries/util \
  ./config \
  $(SDK_ROOT)/components/libraries/usbd/class/cdc \
  $(SDK_ROOT)/components/libraries/csense \
  $(SDK_ROOT)/components/libraries/balloc \
  $(SDK_ROOT)/components/libraries/ecc \
  $(SDK_ROOT)/components/libraries/hardfault \
  $(SDK_ROOT)/components/ble/ble_services/ble_cscs \
  $(SDK_ROOT)/components/libraries/hci \
  $(SDK_ROOT)/components/libraries/timer \
  $(SDK_ROOT)/integration/nrfx \
  $(SDK_ROOT)/components/nfc/t4t_parser/tlv \
  $(SDK_ROOT)/components/libraries/sortlist \
  $(SDK_ROOT)/components/libraries/spi_mngr \
  $(SDK_ROOT)/components/libraries/led_softblink \
  $(SDK_ROOT)/components/nfc/ndef/conn_hand_parser \
  $(SDK_ROOT)/components/libraries/sdcard \
  $(SDK_ROOT)/components/nfc/ndef/parser/record \
  $(SDK_ROOT)/modules/nrfx/mdk \
  $(SDK_ROOT)/components/ble/ble_services/ble_cts_c \
  $(SDK_ROOT)/components/ble/ble_services/ble_nus \
  $(SDK_ROOT)/components/libraries/twi_mngr \
  $(SDK_ROOT)/components/ble/ble_services/ble_hids \
  $(SDK_ROOT)/components/libraries/strerror \
  $(SDK_ROOT)/components/libraries/crc32 \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/ble_oob_advdata \
  $(SDK_ROOT)/components/nfc/t2t_parser \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/ble_pair_msg \
  $(SDK_ROOT)/components/libraries/usbd/class/audio \
  $(SDK_ROOT)/components/nfc/t4t_lib \
  $(SDK_ROOT)/components/ble/peer_manager \
  $(SDK_ROOT)/components/libraries/mem_manager \
  $(SDK_ROOT)/components/libraries/ringbuf \
  $(SDK_ROOT)/components/ble/ble_services/ble_tps \
  $(SDK_ROOT)/components/nfc/ndef/parser/message \
  $(SDK_ROOT)/components/ble/ble_services/ble_dis \
  $(SDK_ROOT)/components/nfc/ndef/uri \
  $(SDK_ROOT)/components/ble/nrf_ble_gatt \
  $(SDK_ROOT)/components/ble/nrf_ble_qwr \
  $(SDK_ROOT)/components/libraries/gfx \
  $(SDK_ROOT)/components/libraries/button \
  $(SDK_ROOT)/modules/nrfx \
  $(SDK_ROOT)/components/libraries/twi_sensor \
  $(SDK_ROOT)/integration/nrfx/legacy \
  $(SDK_ROOT)/components/libraries/usbd/class/hid/kbd \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/ep_oob_rec \
  $(SDK_ROOT)/external/segger_rtt \
  $(SDK_ROOT)/components/libraries/atomic_fifo \
  $(SDK_ROOT)/components/ble/ble_services/ble_lbs_c \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/ble_pair_lib \
  $(SDK_ROOT)/components/libraries/crypto \
  $(SDK_ROOT)/components/libraries/crypto/backend/cc310 \
  $(SDK_ROOT)/components/libraries/crypto/backend/cc310_bl \
  $(SDK_ROOT)/components/libraries/crypto/backend/mbedtls \
  $(SDK_ROOT)/components/libraries/crypto/backend/micro_ecc \
  $(SDK_ROOT)/components/libraries/crypto/backend/nrf_hw \
  $(SDK_ROOT)/components/libraries/crypto/backend/nrf_sw \
  $(SDK_ROOT)/components/libraries/crypto/backend/oberon \
  $(SDK_ROOT)/components/libraries/crypto/backend/optiga \
  $(SDK_ROOT)/components/libraries/crypto/backend/cifra \
  $(SDK_ROOT)/components/ble/ble_racp \
  $(SDK_ROOT)/components/nfc/ndef/launchapp \
  $(SDK_ROOT)/components/libraries/atomic_flags \
  $(SDK_ROOT)/components/ble/ble_services/ble_hrs \
  $(SDK_ROOT)/components/ble/ble_services/ble_rscs \
  $(SDK_ROOT)/components/nfc/ndef/connection_handover/hs_rec \
  $(SDK_ROOT)/components/libraries/usbd \
  $(SDK_ROOT)/components/nfc/ndef/conn_hand_parser/ac_rec_parser \
  $(SDK_ROOT)/components/libraries/stack_guard \
  $(SDK_ROOT)/components/libraries/log/src \
  $(SDK_ROOT)/components/libraries/crypto/backend/mbedtls \
  $(SDK_ROOT)/components/libraries/fds \
  $(SDK_ROOT)/external/mbedtls/include \
  $(PROJ_DIR) \
  $(PROJ_DIR)/hal \
  $(PROJ_DIR)/mui \
  $(PROJ_DIR)/mui/view \
  $(PROJ_DIR)/core \
  $(PROJ_DIR)/ntag \
  $(PROJ_DIR)/mod \
  $(PROJ_DIR)/mod/vfs \
  $(PROJ_DIR)/mod/ble \
  $(PROJ_DIR)/mod/df \
  $(PROJ_DIR)/amiidb \
  $(PROJ_DIR)/app/status_bar \
  $(PROJ_DIR)/app/status_bar/view \
  $(PROJ_DIR)/app/ble \
  $(PROJ_DIR)/app/ble/scene \
  $(PROJ_DIR)/app/ble/view \
  $(PROJ_DIR)/app/switch2_wake \
  $(PROJ_DIR)/app/ble_stream \
  $(PROJ_DIR)/app/desktop \
  $(PROJ_DIR)/app/desktop/view \
  $(PROJ_DIR)/app/settings \
  $(PROJ_DIR)/app/settings/scene \
  $(PROJ_DIR)/app/amiibo \
  $(PROJ_DIR)/app/amiibo/view \
  $(PROJ_DIR)/app/amiibo/scene \
  $(PROJ_DIR)/app/player \
  $(PROJ_DIR)/app/player/view \
  $(PROJ_DIR)/app/player/scene \
  $(PROJ_DIR)/app/game \
  $(PROJ_DIR)/app/game/view \
  $(PROJ_DIR)/app/game/scene \
  $(PROJ_DIR)/app/game/port/tiny_lander \
  $(PROJ_DIR)/app/game/port/tiny_invaders \
  $(PROJ_DIR)/app/game/port/tiny_arkanoid \
  $(PROJ_DIR)/app/game/port/tiny_tris \
  $(PROJ_DIR)/app/amiibolink \
  $(PROJ_DIR)/app/amiibolink/view \
  $(PROJ_DIR)/app/amiibolink/scene \
  $(PROJ_DIR)/app/amiidb \
  $(PROJ_DIR)/app/amiidb/scene \
  $(PROJ_DIR)/app/amiidb/view \
  $(PROJ_DIR)/app/amiidb/api \
  $(PROJ_DIR)/app/chameleon \
  $(PROJ_DIR)/app/chameleon/port \
  $(PROJ_DIR)/app/chameleon/view \
  $(PROJ_DIR)/app/chameleon/scene \
  $(PROJ_DIR)/sdk/pwr_mgmt \
  $(COMP_DIR)/amiitool/include \
  $(COMP_DIR)/mlib \
  $(COMP_DIR)/u8g2/csrc \
  $(COMP_DIR)/spiffs/src \
  $(COMP_DIR)/littlefs \
  $(COMP_DIR)/tlsf \
  $(COMP_DIR)/cwalk/include \
  $(COMP_DIR)/qrcode/c \
  $(SDK_ROOT)/components/libraries/bsp \
  $(CHAMELEON_ROOT)/application/src/rfid \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag \
  $(CHAMELEON_ROOT)/application/src/rfid/nfctag/hf \
  $(CHAMELEON_ROOT)/application/src/utils \
  $(CHAMELEON_ROOT)/application/src \
  $(CHAMELEON_ROOT)/application/src/bsp \
  $(COMP_DIR)/chameleon-ultra/firmware/common

# Libraries common to all targets
LIB_FILES += \
  $(SDK_ROOT)/components/nfc/t2t_lib/nfc_t2t_lib_gcc.a \
# Optimization flags
ifneq ($(RELEASE), 1)
OPT = -O2 -g3
else
OPT = -Os -ffunction-sections -fdata-sections
endif
# Uncomment the line below to enable link time optimization
# OPT += -flto

# C flags common to all targets
CFLAGS += $(OPT)
CFLAGS += -DAPP_TIMER_V2
CFLAGS += -DAPP_TIMER_V2_RTC1_ENABLED
#CFLAGS += -DBOARD_PCA10040
CFLAGS += -DBOARD_CUSTOM
#CFLAGS += -DCONFIG_GPIO_AS_PINRESET
CFLAGS += -DFLOAT_ABI_HARD
CFLAGS += -DNRF52
CFLAGS += -DNRF52832
CFLAGS += -DNRF52_PAN_74
CFLAGS += -DNRF_SD_BLE_API_VERSION=7
CFLAGS += -DS112
CFLAGS += -DSOFTDEVICE_PRESENT
CFLAGS += -DLV_LVGL_H_INCLUDE_SIMPLE 
CFLAGS += -DBOARD_$(BOARD)
ifeq ($(BOARD),LCD)
# The tracked profile header is hashed into APP_SOURCE_SHA256. Do not allow
# a make command-line flag to produce different code with the same identity.
override LCD_CATALOG_PROFILE := $(shell sed -n 's/^\#define PIXL_LCD_CATALOG_PROFILE //p' $(PROJ_DIR)/amiidb/db_lab_profile.h)
ifeq ($(LCD_CATALOG_PROFILE),1)
SRC_FILES := $(filter-out $(PROJ_DIR)/amiidb/db_amiibo.c $(PROJ_DIR)/amiidb/db_game.c,$(SRC_FILES))
ifeq ($(FILESYSTEM),SPIFFS_PREP)
SRC_FILES += $(PROJ_DIR)/amiidb/db_amiibo_compressed.c $(PROJ_DIR)/amiidb/db_game_compressed.c
else
SRC_FILES += $(PROJ_DIR)/amiidb/db_sidecar.c $(PROJ_DIR)/amiidb/db_amiibo_sidecar.c $(PROJ_DIR)/amiidb/db_game_sidecar.c
CFLAGS += -DPIXL_CATALOG_SIDECAR=1
endif
CFLAGS += -DPIXL_CATALOG_COMPRESSED=1
else ifneq ($(LCD_CATALOG_PROFILE),0)
$(error Invalid or missing LCD catalog profile header)
endif
# This separate ROM-link profile does not change catalog names or the OLED ABI.
override LCD_LINK_PROFILE := $(shell sed -n 's/^\#define PIXL_LCD_LINK_PROFILE //p' $(PROJ_DIR)/amiidb/db_link_profile.h)
ifeq ($(LCD_LINK_PROFILE),1)
SRC_FILES := $(filter-out $(PROJ_DIR)/amiidb/db_link.c,$(SRC_FILES))
SRC_FILES += $(PROJ_DIR)/amiidb/db_link_compact.c
CFLAGS += -DPIXL_CATALOG_PACKED_LINKS=1
else ifneq ($(LCD_LINK_PROFILE),0)
$(error Invalid or missing LCD ROM-link profile header)
endif
# The source-bound note profile removes columns only for the DE/EN LCD build.
override LCD_NOTE_PROFILE := $(shell sed -n 's/^\#define PIXL_LCD_NOTE_PROFILE //p' $(PROJ_DIR)/amiidb/db_note_profile.h)
ifeq ($(LCD_NOTE_PROFILE),1)
ifneq ($(LCD_LINK_PROFILE),1)
$(error EN-only LCD notes require compact-link generated initializers)
endif
CFLAGS += -DPIXL_CATALOG_EN_ONLY_NOTES=1
else ifneq ($(LCD_NOTE_PROFILE),0)
$(error Invalid or missing LCD note profile header)
endif
# Share PackedFS's byte-wise CRC with LittleFS on LCD only. The pinned vendor
# implementation remains untouched and stays selected for the OLED build.
SRC_FILES := $(filter-out $(COMP_DIR)/littlefs/lfs_util.c,$(SRC_FILES))
CFLAGS += -DPIXL_PACKED_LFS_CRC=1
# Mount and file buffers are explicitly owned by the bounded application pool.
CFLAGS += -DLFS_NO_MALLOC
CFLAGS += -DPIXL_SMALL_CREATE_ENABLE=1 -DPIXL_GROUP_CREATE_ENABLE=1 -DPIXL_GROUP_WINDOW_ENABLE=1
# Unsigned App691 laboratory branch only; not a normal release.
CFLAGS += -DPIXL_STAGE_WINDOW_ENABLE=1
CFLAGS += -DPIXL_LCD_PAGE_READ_DUPLEX=1
SRC_FILES += $(PROJ_DIR)/mod/df/bulk_wire.c $(PROJ_DIR)/mod/vfs/pfs_guard_new.c
CFLAGS += -DLFS_NO_ASSERT -DLFS_NO_DEBUG -DLFS_NO_WARN -DLFS_NO_ERROR
ifeq ($(FILESYSTEM),SPIFFS_PREP)
CFLAGS += -DPIXL_FS_SPIFFS_PREP
endif
endif
ifneq ($(RELEASE), 1)
CFLAGS += -DDEBUG
CFLAGS += -DEBUG_NRF
#CFLAGS += -DU8G2_USE_LARGE_FONTS
else
CFLAGS += -DNDEBUG
CFLAGS += -DU8G2_USE_LARGE_FONTS
endif
CFLAGS += -DMBEDTLS_CONFIG_FILE=\"nrf_crypto_mbedtls_config.h\"
CFLAGS += -DPIXL_BOOT_DIAGNOSTICS=1
CFLAGS += -DPIXL_FILE_DIGEST_ENABLE=1
CFLAGS += -DM_USE_THREAD_BACKEND=0
CFLAGS += -mcpu=cortex-m4
CFLAGS += -mthumb -mabi=aapcs
#CFLAGS += -Wall -Werror
CFLAGS += -Wno-incompatible-pointer-types -Wno-int-conversion -Wno-implicit-function-declaration
CFLAGS += -mfloat-abi=hard -mfpu=fpv4-sp-d16
# keep every function in a separate section, this allows linker to discard unused ones
CFLAGS += -ffunction-sections -fdata-sections -fno-strict-aliasing
CFLAGS += -fno-builtin -fshort-enums
# Emit per-function stack estimates for the local correctness review.
CFLAGS += -fstack-usage

# C++ flags common to all targets
CXXFLAGS += $(OPT)
# Assembler flags common to all targets
ASMFLAGS += -g3
ASMFLAGS += -mcpu=cortex-m4
ASMFLAGS += -mthumb -mabi=aapcs
ASMFLAGS += -mfloat-abi=hard -mfpu=fpv4-sp-d16
ASMFLAGS += -DAPP_TIMER_V2
ASMFLAGS += -DAPP_TIMER_V2_RTC1_ENABLED
# ASMFLAGS += -DBOARD_PCA10040
ASMFLAGS += -DBOARD_CUSTOM
# ASMFLAGS += -DCONFIG_GPIO_AS_PINRESET
ASMFLAGS += -DFLOAT_ABI_HARD
ASMFLAGS += -DNRF52
ASMFLAGS += -DNRF52832
ASMFLAGS += -DNRF52_PAN_74
ASMFLAGS += -DNRF_SD_BLE_API_VERSION=7
ASMFLAGS += -DS112
ASMFLAGS += -DSOFTDEVICE_PRESENT
ASMFLAGS += -DM_USE_THREAD_BACKEND=0

# Linker flags
LDFLAGS += $(OPT)
LDFLAGS += -mthumb -mabi=aapcs -L$(SDK_ROOT)/modules/nrfx/mdk -T$(LINKER_SCRIPT)
LDFLAGS += -mcpu=cortex-m4
LDFLAGS += -mfloat-abi=hard -mfpu=fpv4-sp-d16
# let linker dump unused sections
LDFLAGS += -Wl,--gc-sections
# use newlib in nano version
LDFLAGS += --specs=nano.specs
# Integer-only UI/log formats: do not force the floating printf implementation.

pixljs: CFLAGS += -D__HEAP_SIZE=512
pixljs: CFLAGS += -D__STACK_SIZE=8192
ifeq ($(BOARD),LCD)
pixljs: CFLAGS += -DPIXL_RUNTIME_DIAGNOSTICS=1 -DPIXL_SAVE_PHASES=1
# Only the existing EVT!/MTUDv3 radio test path; source-bound by production_id.
override LCD_BLE_EVENT_PROFILE := $(shell sed -n 's/^\#define PIXL_BLE_EVENT_PROFILE //p' $(PROJ_DIR)/mod/ble/ble_lab_profile.h)
ifeq ($(LCD_BLE_EVENT_PROFILE),1)
pixljs: CFLAGS += -DPIXL_BLE_EVENT_LAB=1
else ifneq ($(LCD_BLE_EVENT_PROFILE),0)
$(error Invalid LCD BLE event laboratory profile)
endif
# Optional laboratory instrumentation is excluded from normal LCD builds.
ifeq ($(PIXL_TEST_DIAGNOSTICS),1)
pixljs: CFLAGS += -DPIXL_TEST_DIAGNOSTICS=1
endif
ifeq ($(RELEASE),1)
# Production diagnostics keep warnings and errors. Debug builds keep verbose RTT.
# Bound the two debug FIFOs. Runtime counters, BLE lab, heap and stack stay intact.
pixljs: CFLAGS += -DNRF_LOG_DEFAULT_LEVEL=2 -DNRF_LOG_BUFSIZE=256
pixljs: CFLAGS += -DSEGGER_RTT_CONFIG_BUFFER_SIZE_UP=256
endif
endif
pixljs: ASMFLAGS += -D__HEAP_SIZE=512
pixljs: ASMFLAGS += -D__STACK_SIZE=8192

# Add standard libraries at the very end of the linker input, after all objects
# that may need symbols provided by these libraries.
LIB_FILES += -lc -lnosys -lm


.PHONY: default help

# Default target - first one defined
default: version pixljs
all: version pixljs

# Print all targets that can be built
help:
	@echo following targets are available:
	@echo		pixljs
	@echo		flash_softdevice
	@echo		sdk_config - starting external tool for editing sdk_config.h
	@echo		flash      - flashing binary

TEMPLATE_PATH := $(SDK_ROOT)/components/toolchain/gcc


include $(TEMPLATE_PATH)/Makefile.common

# Nordic uses a recursive make to print a response file. Keep its exact text
# without passing jobserver descriptors through an unmarked recipe on POSIX.
ifneq ($(OS),Windows_NT)
define dump
$(eval CONTENT_TO_DUMP := $(1)) printf '%s\n' "$$CONTENT_TO_DUMP"
endef
endif

.PHONY: check_source_id
ifeq ($(BOARD),LCD)
ifeq ($(LCD_LINK_PROFILE),1)
.PHONY: check_compact_links
check_source_id: check_compact_links
check_compact_links:
	@python3 ../scripts/catalog_link_pack.py --check
	@python3 ../scripts/catalog_growth_report.py --check
endif
endif
$(OUTPUT_DIRECTORY)/production_id.h: check_source_id | $(OUTPUT_DIRECTORY)
	@python3 ../scripts/production_id.py --header $@ --manifest $(OUTPUT_DIRECTORY)/production-inputs.json
$(OUTPUT_DIRECTORY)/pixljs/version2.c.o: $(OUTPUT_DIRECTORY)/production_id.h

$(foreach target, $(TARGETS), $(call define_target, $(target)))

# Project-owned C must not silently compile undeclared functions or mismatched
# pointer/integer interfaces. Keep vendor library warning policy separate.
OWN_C_SOURCES := $(sort $(filter $(PROJ_DIR)/%.c,$(SRC_FILES)))
OWN_C_OBJECTS := $(addprefix $(OUTPUT_DIRECTORY)/pixljs/,$(addsuffix .o,$(notdir $(OWN_C_SOURCES))))
$(OWN_C_OBJECTS): CFLAGS += -Werror=implicit-function-declaration -Werror=incompatible-pointer-types -Werror=int-conversion


ifeq ($(BOARD),LCD)
LCD_BULK_SIZE_OBJECTS := runtime_diag.c version2.c utils.c boot_diag.c app_settings.c pfs_guard_new.c lfs.c lfs_util.c packed_fs.c vfs_driver_packed.c vfs_packed_runtime.c vfs_persist.c vfs_meta.c vfs.c df_proto_info.c df_small_create.c bulk_wire.c df_core.c df_proto_vfs.c
$(addprefix $(OUTPUT_DIRECTORY)/pixljs/,$(addsuffix .o,$(LCD_BULK_SIZE_OBJECTS))): CFLAGS += -Os -flto -ffat-lto-objects
LCD_UI_SIZE_SOURCES := $(filter-out %/u8g2_d_memory.c %/u8g2_d_setup.c,$(filter $(PROJ_DIR)/app/amiibo/% $(PROJ_DIR)/app/amiidb/% $(PROJ_DIR)/app/chameleon/% $(PROJ_DIR)/app/amiibolink/% $(PROJ_DIR)/app/ble/% $(PROJ_DIR)/app/player/% $(PROJ_DIR)/mui/view/% $(U8G2_ROOT)/% $(PROJ_DIR)/amiidb/% $(COMP_DIR)/amiitool/src/% $(COMP_DIR)/qrcode/c/% $(PROJ_DIR)/i18n/% $(PROJ_DIR)/core/% $(PROJ_DIR)/mod/vfs/% $(PROJ_DIR)/mod/df/% $(CHAMELEON_ROOT)/application/src/rfid/% $(PROJ_DIR)/mui/mui_anim.c $(PROJ_DIR)/mui/mui_event.c $(PROJ_DIR)/mui/mui_element.c $(PROJ_DIR)/mui/mui_input.c $(PROJ_DIR)/mui/mui_math.c $(PROJ_DIR)/mui/mui_scene_dispatcher.c $(PROJ_DIR)/mui/mui_view.c $(PROJ_DIR)/mui/mui_view_port.c $(PROJ_DIR)/mui/mui_resource.c $(PROJ_DIR)/app/status_bar/% $(PROJ_DIR)/app/desktop/% $(PROJ_DIR)/app/settings/scene/% $(PROJ_DIR)/app/settings/scene/settings_scene_about.c $(PROJ_DIR)/app/settings/scene/settings_scene_app_management.c $(PROJ_DIR)/app/settings/scene/settings_scene_language.c $(PROJ_DIR)/app/settings/scene/settings_scene_lcd_backlight.c $(PROJ_DIR)/app/settings/scene/settings_scene_main.c $(PROJ_DIR)/app/settings/scene/settings_scene_sleep_timeout.c $(PROJ_DIR)/app/settings/scene/settings_scene_storage.c $(PROJ_DIR)/app/ble_stream/% $(PROJ_DIR)/app/switch2_wake/% $(PROJ_DIR)/mod/ble/ble_df_driver.c $(PROJ_DIR)/mod/ble/ble_remote_protocol.c $(SDK_ROOT)/external/mbedtls/library/sha256.c $(PROJ_DIR)/amiibo_info_draw.c $(PROJ_DIR)/mui_qrcode_helper.c $(CHAMELEON_ROOT)/application/src/rfid/nfctag/tag_persistence.c $(CHAMELEON_ROOT)/application/src/rfid/nfctag/tag_emulation.c $(CHAMELEON_ROOT)/application/src/rfid/hex_utils.c $(CHAMELEON_ROOT)/application/src/rfid/crc_utils.c $(CHAMELEON_ROOT)/application/src/rfid/parity.c,$(SRC_FILES)))
LCD_UI_SIZE_OBJECTS := $(addprefix $(OUTPUT_DIRECTORY)/pixljs/,$(addsuffix .o,$(notdir $(LCD_UI_SIZE_SOURCES))))
$(LCD_UI_SIZE_OBJECTS): CFLAGS += -Os -flto -ffat-lto-objects
# Apply the existing LCD size policy to the game UI shell as well. The game
# engines, frame-pacing driver and OLED build retain their previous options.
LCD_GAME_UI_SIZE_OBJECTS := app_game.c game_view.c game_scene.c game_scene_game_list.c game_scene_play.c
$(addprefix $(OUTPUT_DIRECTORY)/pixljs/,$(addsuffix .o,$(LCD_GAME_UI_SIZE_OBJECTS))): CFLAGS += -Os -flto -ffat-lto-objects
# Apply LCD size optimization to allocator, background helpers and the
# non-interrupt SDK data structures. Keep the assembler exception-entry
# unit, BLE dispatch boundary, scanner, and game engines separately compiled.
LCD_SERVICE_SIZE_SOURCES := $(filter $(PROJ_DIR)/mui/mui_view_dispatcher.c $(COMP_DIR)/cwalk/% $(PROJ_DIR)/mui/mui_canvas.c $(PROJ_DIR)/hal/% $(PROJ_DIR)/mod/settings.c $(PROJ_DIR)/mod/cwalk2.c $(PROJ_DIR)/mui/mui.c $(PROJ_DIR)/mui/mui_mem.c $(COMP_DIR)/tlsf/% $(SDK_ROOT)/components/libraries/atomic% $(SDK_ROOT)/components/libraries/balloc/% $(SDK_ROOT)/components/libraries/ringbuf/% $(SDK_ROOT)/components/libraries/memobj/% $(SDK_ROOT)/components/libraries/queue/% $(SDK_ROOT)/external/fprintf/% $(SDK_ROOT)/components/libraries/log/src/% $(SDK_ROOT)/components/libraries/sortlist/% $(SDK_ROOT)/components/libraries/strerror/% $(SDK_ROOT)/components/libraries/experimental_section_vars/% $(SDK_ROOT)/components/ble/common/ble_advdata.c,$(SRC_FILES))
LCD_SERVICE_SIZE_OBJECTS := $(addprefix $(OUTPUT_DIRECTORY)/pixljs/,$(addsuffix .o,$(notdir $(LCD_SERVICE_SIZE_SOURCES))))
$(LCD_SERVICE_SIZE_OBJECTS): CFLAGS += -Os -flto -ffat-lto-objects
# App698 measurement laboratory only. Bind these choices to the production
# source manifest (Makefile). Do not enable the global TEST_DIAGNOSTICS switch.
LCD_MOUNT_PROFILE_OBJECTS := runtime_diag.c hal_spi_flash.c vfs_driver_packed.c df_proto_info.c
$(addprefix $(OUTPUT_DIRECTORY)/pixljs/,$(addsuffix .o,$(LCD_MOUNT_PROFILE_OBJECTS))): CFLAGS += -DPIXL_MOUNT_PROFILE_DIAGNOSTICS=1
# PackedFS already has this exact instrumentation guarded by TEST_DIAGNOSTICS.
# Limit the legacy macro to this single object; keep canonical engine bytes.
$(OUTPUT_DIRECTORY)/pixljs/packed_fs.c.o: CFLAGS += -DPIXL_TEST_DIAGNOSTICS=1
# Keep the real CRC entry point callable by the existing linked ARM oracle.
# LTO may otherwise inline every call in this instrumented laboratory build.
LDFLAGS += -Wl,--undefined=lfs_crc
# Preserve the real font-width entry point for the linked LCD layout checks.
LDFLAGS += -Wl,--undefined=u8g2_GetUTF8Width
# Keep version and source identity readable by the linked build checker.
LDFLAGS += -Wl,--undefined=version_get_version,--undefined=version_get_source_id
endif

.PHONY: flash flash_softdevice erase
.PHONY: size_report size_report_files

# Flash the program
flash: default
	@echo Flashing: $(OUTPUT_DIRECTORY)/pixljs.hex
	nrfjprog -f nrf52 --program $(OUTPUT_DIRECTORY)/pixljs.hex --sectorerase --log
	nrfjprog -f nrf52 --reset --log

# Flash softdevice
flash_softdevice:
	@echo Flashing: s112_nrf52_7.2.0_softdevice.hex
	nrfjprog -f nrf52 --program $(SDK_ROOT)/components/softdevice/s112/hex/s112_nrf52_7.2.0_softdevice.hex --sectorerase --log
	nrfjprog -f nrf52 --reset --log

erase:
	nrfjprog -f nrf52 --eraseall

SDK_CONFIG_FILE := ./config/sdk_config.h
CMSIS_CONFIG_TOOL := $(SDK_ROOT)/external_tools/cmsisconfig/CMSIS_Configuration_Wizard.jar
sdk_config:
	java -jar $(CMSIS_CONFIG_TOOL) $(SDK_CONFIG_FILE)

version:
	@cd ../ && APP_VERSION=$(APP_VERSION) python3 scripts/version_gen.py
	@echo build: BOARD=$(BOARD) RELEASE=$(RELEASE) APP_VERSION=$(APP_VERSION)

settingsgen:
	nrfutil settings generate --family NRF52 --application $(OUTPUT_DIRECTORY)/pixljs.hex --application-version $(APP_VERSION_NUM) --bootloader-version 1 --bl-settings-version 1 $(OUTPUT_DIRECTORY)/settings.hex

ota:
	nrfutil pkg generate --application $(OUTPUT_DIRECTORY)/pixljs.hex --application-version $(APP_VERSION_NUM) --hw-version 52 --sd-req 0x0103,0x0126 --key-file $(DFU_PRIVATE_KEY) $(OUTPUT_DIRECTORY)/pixljs_ota_v$(APP_VERSION).zip

full: settingsgen
	mergehex --merge $(OUTPUT_DIRECTORY)/settings.hex $(OUTPUT_DIRECTORY)/bootloader.hex $(SDK_ROOT)/components/softdevice/s112/hex/s112_nrf52_7.2.0_softdevice.hex $(OUTPUT_DIRECTORY)/pixljs.hex --output $(OUTPUT_DIRECTORY)/pixljs_all.hex

gen:
	python3 ../scripts/amiibo_db_gen.py --offline
	python3 ../scripts/i18n_gen.py
	python3 ../scripts/font_data_gen.py
	python3 ../scripts/resource_gen.py

flash_ocd: default
	openocd -f interface/cmsis-dap.cfg -c "transport select swd" -f target/nrf52.cfg -d2 -c init -c "reset init" -c halt -c "program $(OUTPUT_DIRECTORY)/pixljs.hex verify" -c "reset" -c exit

flash_all_ocd: default
	openocd -f interface/cmsis-dap.cfg -c "transport select swd" -f target/nrf52.cfg -d2 -c init -c "reset init" -c halt -c "nrf51 mass_erase" -c "program $(SDK_ROOT)/components/softdevice/s112/hex/s112_nrf52_7.2.0_softdevice.hex verify" -c "program $(OUTPUT_DIRECTORY)/pixljs.hex verify" -c "reset" -c exit

reset_ocd:
	openocd -f interface/cmsis-dap.cfg -c "transport select swd" -f target/nrf52.cfg -c "init" -c "reset" -c "exit"

erase_ocd:
	openocd -f interface/cmsis-dap.cfg -c "transport select swd" -f target/nrf52.cfg -d2 -c init -c "reset init" -c halt -c "nrf51 mass_erase" -c "reset" -c exit

rtt_ocd:
	openocd -f openocd/rtt.cfg

flash_bmp:
	arm-none-eabi-gdb -nx --batch \
		-ex 'target extended-remote /dev/cu.usbmodem20240517021' \
		-ex 'monitor swdp_scan' \
		-ex 'attach 1' \
		-ex 'load' \
		-ex 'compare-sections' \
		-ex 'kill' \
		$(OUTPUT_DIRECTORY)/pixljs.out

size_report_files: $(OUTPUT_DIRECTORY)/pixljs.bin $(OUTPUT_DIRECTORY)/pixljs.out $(OUTPUT_DIRECTORY)/pixljs.map
	@python3 ../scripts/size_report.py summarize \
		--bin $(OUTPUT_DIRECTORY)/pixljs.bin \
		--elf $(OUTPUT_DIRECTORY)/pixljs.out \
		--map $(OUTPUT_DIRECTORY)/pixljs.map \
		--top-symbols $(FW_TOP_SYMBOLS) \
		--top-objects $(FW_TOP_OBJECTS) \
		--board $(BOARD) \
		--release $(RELEASE) \
		--out-prefix $(OUTPUT_DIRECTORY)/size_report_$(BOARD)

size_report: size_report_files
	@cat $(OUTPUT_DIRECTORY)/size_report_$(BOARD).txt
