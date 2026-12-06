#include "cu_proto.h"
#include <string.h>

uint8_t cu_proto_lrc(const uint8_t *p_data, size_t len) {
    uint8_t sum = 0;
    for (size_t i = 0; i < len; i++) {
        sum += p_data[i];
    }
    return (uint8_t)((0x100 - sum) & 0xff);
}

void cu_proto_put_u16(uint8_t *p_buf, uint16_t v) {
    p_buf[0] = (uint8_t)(v >> 8);
    p_buf[1] = (uint8_t)v;
}

uint16_t cu_proto_get_u16(const uint8_t *p_buf) {
    return (uint16_t)(((uint16_t)p_buf[0] << 8) | p_buf[1]);
}

size_t cu_proto_build(uint8_t *p_buf, size_t buf_size, uint16_t cmd, const uint8_t *p_data, size_t data_len) {
    if (data_len > CU_PROTO_MAX_DATA_LEN) {
        return 0;
    }
    size_t frame_len = CU_PROTO_HEADER_LEN + data_len + CU_PROTO_FOOTER_LEN;
    if (frame_len > buf_size) {
        return 0;
    }

    p_buf[0] = CU_PROTO_PREAMBLE0;
    p_buf[1] = CU_PROTO_PREAMBLE1;
    cu_proto_put_u16(&p_buf[2], cmd);
    cu_proto_put_u16(&p_buf[4], 0); /* host to CU */
    cu_proto_put_u16(&p_buf[6], (uint16_t)data_len);
    p_buf[8] = cu_proto_lrc(p_buf, 8); /* LRC2 over bytes 0..7 */
    if (data_len != 0) {
        memcpy(&p_buf[CU_PROTO_HEADER_LEN], p_data, data_len);
    }
    p_buf[CU_PROTO_HEADER_LEN + data_len] = cu_proto_lrc(&p_buf[CU_PROTO_HEADER_LEN], data_len);
    return frame_len;
}

bool cu_proto_parse(const uint8_t *p_frame, size_t frame_len, uint16_t *p_cmd, uint16_t *p_status,
                    const uint8_t **p_data, size_t *p_data_len) {
    if (frame_len < CU_PROTO_HEADER_LEN + CU_PROTO_FOOTER_LEN) {
        return false;
    }
    if (p_frame[0] != CU_PROTO_PREAMBLE0 || p_frame[1] != CU_PROTO_PREAMBLE1) {
        return false;
    }
    if (p_frame[8] != cu_proto_lrc(p_frame, 8)) {
        return false;
    }
    size_t data_len = cu_proto_get_u16(&p_frame[6]);
    if (data_len > CU_PROTO_MAX_DATA_LEN || frame_len != CU_PROTO_HEADER_LEN + data_len + CU_PROTO_FOOTER_LEN) {
        return false;
    }
    if (p_frame[CU_PROTO_HEADER_LEN + data_len] != cu_proto_lrc(&p_frame[CU_PROTO_HEADER_LEN], data_len)) {
        return false;
    }
    *p_cmd = cu_proto_get_u16(&p_frame[2]);
    *p_status = cu_proto_get_u16(&p_frame[4]);
    *p_data = &p_frame[CU_PROTO_HEADER_LEN];
    *p_data_len = data_len;
    return true;
}
