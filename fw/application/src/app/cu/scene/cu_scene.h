#ifndef CU_SCENE_H
#define CU_SCENE_H

#include "mui_scene_dispatcher.h"

// Generate scene id and total number
#define ADD_SCENE(prefix, name, id) CU_SCENE_##id,
typedef enum {
#include "cu_scene_config.h"
    CU_SCENE_MAX,
} cu_scene_id_t;
#undef ADD_SCENE

extern const mui_scene_t cu_scene_defines[];

#endif
