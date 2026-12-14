#ifndef MUI_CONF_H
#define MUI_CONF_H


#define MUI_MEM_USE_TLSF
#define MUI_MEM_BUFF_SIZE 18*1024

//#define MUI_MEM_DRAW_USAGE 

#define MUI_FONT_SMALL u8g2_font_likeminecraft_te
#ifdef BOARD_LCD
#include <stdint.h>
extern const uint8_t allmiibo_song12_de_en[];
#define MUI_FONT_NORMAL allmiibo_song12_de_en
#else
#define MUI_FONT_NORMAL u8g2_font_profont12_tf
#endif
#define MUI_FONT_ICON u8g2_font_siji_t_6x10

#endif 