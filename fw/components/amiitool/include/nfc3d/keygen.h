/*
 * (c) 2015-2017 Marcos Del Sol Vives
 *
 * SPDX-License-Identifier: MIT
 */

#ifndef HAVE_NFC3D_KEYGEN_H
#define HAVE_NFC3D_KEYGEN_H

#include <stdbool.h>
#include <stdint.h>

#define NFC3D_KEYGEN_SEED_SIZE 64

#pragma pack(1)
typedef struct
{
	uint8_t hmacKey[16];
	char typeString[14];
	uint8_t rfu;
	uint8_t magicBytesSize;
	uint8_t magicBytes[16];
	uint8_t xorPad[32];
} nfc3d_keygen_masterkeys;

typedef struct
{
#if defined(BOARD_LCD)
	uint8_t aesKey[16];
	uint8_t aesIV[16];
	uint8_t hmacKey[16];
#else
	const uint8_t aesKey[16];
	const uint8_t aesIV[16];
	const uint8_t hmacKey[16];
#endif
} nfc3d_keygen_derivedkeys;
#pragma pack()

void nfc3d_keygen(const nfc3d_keygen_masterkeys* baseKeys, const uint8_t* baseSeed, nfc3d_keygen_derivedkeys* derivedKeys);

#if defined(BOARD_LCD)
/* Return false on invalid key metadata or any HMAC failure. */
bool nfc3d_keygen_checked(const nfc3d_keygen_masterkeys* baseKeys, const uint8_t* baseSeed,
                          nfc3d_keygen_derivedkeys* derivedKeys);
#endif

#endif
