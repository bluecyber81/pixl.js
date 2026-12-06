#ifndef CU_PROTO_H
#define CU_PROTO_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

/* ChameleonUltra NUS frame: 11 EF CMD(u16BE) STATUS(u16BE) LEN(u16BE) LRC2 DATA[LEN] LRC3.
 * LRC2 sits at index 8 and covers bytes 0..7; LRC3 covers DATA.
 * All multi-byte fields are big endian; LRC is the two's complement of the sum. */
#define CU_PROTO_PREAMBLE0 0x11
#define CU_PROTO_PREAMBLE1 0xEF
#define CU_PROTO_HEADER_LEN 9
#define CU_PROTO_FOOTER_LEN 1
#define CU_PROTO_MAX_DATA_LEN 256
#define CU_PROTO_MAX_FRAME_LEN (CU_PROTO_HEADER_LEN + CU_PROTO_MAX_DATA_LEN + CU_PROTO_FOOTER_LEN)

#define CU_CMD_VERSION 1000
#define CU_CMD_SET_MODE 1001
#define CU_CMD_SET_SLOT 1003
#define CU_CMD_SET_SLOT_TYPE 1004
#define CU_CMD_SET_DEFAULT_DATA 1005
#define CU_CMD_SET_SLOT_ENABLE 1006
#define CU_CMD_SET_NICKNAME 1007
#define CU_CMD_SAVE_SLOT 1009
#define CU_CMD_SAVE_SETTINGS 1013
#define CU_CMD_SET_ANIMATION 1015
#define CU_CMD_GET_ANIMATION 1016
#define CU_CMD_GET_SLOT_INFO 1019
#define CU_CMD_GET_CAPABILITIES 1035
#define CU_CMD_GET_SLEEP 1039
#define CU_CMD_SET_SLEEP 1040

#define CU_CMD_HF_SCAN 2000
#define CU_CMD_MF1_AUTH 2007
#define CU_CMD_MF1_BLOCK_READ 2008
#define CU_CMD_HF_RAW 2010
#define CU_CMD_LF_SCAN 3000
#define CU_CMD_LF_EM4100_READ 3002
#define CU_CMD_LF_T5577_READ 3004
#define CU_CMD_LF_DATA_READ 3010
#define CU_CMD_LF_SAMPLE 3014

#define CU_CMD_MF1_BLOCK_WRITE 4000
#define CU_CMD_HF_ANTICOLL 4001
#define CU_CMD_NTAG_READ 4021
#define CU_CMD_NTAG_WRITE 4022
#define CU_CMD_NTAG_VERSION 4024
#define CU_CMD_NTAG_SIGNATURE 4026
#define CU_CMD_SET_WRITE_MODE 4032
#define CU_CMD_SET_MAGIC_MODE 4020

#define CU_SLOT_TYPE_NTAG215 1101
#define CU_SENSE_LF 1
#define CU_SENSE_HF 2

/* 0x00/0x40/0x68 are the success statuses; 0x69 means the command is not
 * implemented by the connected CU firmware. CU_STATUS_TIMEOUT is raised
 * locally when no reply arrives in time. */
#define CU_STATUS_TIMEOUT 0xFFFF
#define CU_STATUS_IS_OK(s) ((s) == 0x00 || (s) == 0x40 || (s) == 0x68)

uint8_t cu_proto_lrc(const uint8_t *p_data, size_t len);
void cu_proto_put_u16(uint8_t *p_buf, uint16_t v);
uint16_t cu_proto_get_u16(const uint8_t *p_buf);

/* Returns the number of bytes written into p_buf, or 0 if it does not fit. */
size_t cu_proto_build(uint8_t *p_buf, size_t buf_size, uint16_t cmd, const uint8_t *p_data, size_t data_len);

/* Returns true when p_frame is a complete, intact reply frame. */
bool cu_proto_parse(const uint8_t *p_frame, size_t frame_len, uint16_t *p_cmd, uint16_t *p_status,
                    const uint8_t **p_data, size_t *p_data_len);

#endif
