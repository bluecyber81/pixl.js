/* SPDX-License-Identifier: GPL-2.0-only
 * Isolated numerical oracle. No storage, BLE or hardware dependency. */
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include "packed_fs.c"

static uint32_t reference(uint32_t state, const uint8_t *p, size_t n) {
  while (n--) {
    state ^= *p++;
    for (unsigned i = 0; i < 8; ++i)
      state = (state >> 1) ^ ((state & 1u) ? 0xedb88320u : 0u);
  }
  return state;
}

static void check(const uint8_t *data, size_t n, uint32_t a, uint32_t b) {
  uint32_t ref_a = reference(a, data, n);
  uint32_t ref_b = reference(b, data, n);
  assert(crc(a, data, n) == ref_a);
  assert(lfs_crc(b, data, n) == ref_b);
  uint32_t second = b;
  assert(crc_pair(a, &second, data, n) == ref_a);
  assert(second == ref_b);
  if (n) {
    size_t split = n / 3;
    second = b;
    uint32_t first = crc_pair(a, &second, data, split);
    first = crc_pair(first, &second, data + split, n - split);
    assert(first == ref_a && second == ref_b);
  }
}

int main(void) {
  check(NULL, 0, 0, 0xffffffffu);
  assert(~lfs_crc(0xffffffffu, "123456789", 9) == 0xcbf43926u);
  /* Exhaustively compare the generated slices with the bitwise oracle. */
  uint8_t zeros[256] = {0};
  for (unsigned byte = 0; byte < 256; ++byte) {
    assert(table[byte] == reference(byte, zeros, 1));
    for (unsigned i = 0; i < 3; ++i)
      assert(slices[i][byte] == reference(byte, zeros, i + 2));
    for (unsigned pos = 0; pos < 4; ++pos) {
      uint32_t value = (uint32_t)byte << (pos * 8);
      assert(crc_four(value) == reference(value, zeros, 4));
    }
  }
  for (unsigned i = 0; i < 2; ++i)
    for (unsigned k = 0; k < 8; ++k)
      for (unsigned v = 0; v < 16; ++v) {
        uint32_t value = (uint32_t)v << (k * 4);
        assert(zero_blocks[i][k][v] == reference(value, zeros, (i + 1) * 128));
      }
  uint32_t seed = 0xb5b72a9bu;
  for (size_t n = 1; n <= 1024; ++n) {
    for (unsigned offset = 0; offset < 8; ++offset) {
      /* An ASan redzone starts immediately behind the valid input. */
      uint8_t *p = malloc(n + offset);
      assert(p);
      for (size_t i = 0; i < n; ++i) {
        seed = 1664525u * seed + 1013904223u;
        p[offset + i] = (uint8_t)(seed >> 24);
      }
      check(p + offset, n, seed, seed * 31u);
      free(p);
    }
  }
  puts("PASS CRC slices, zero-block transforms, split calls, 8192 aligned and unaligned buffers");
  return 0;
}
