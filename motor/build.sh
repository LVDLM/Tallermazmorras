#!/bin/sh
# Vuelve a generar ../doom.js a partir de este código. Necesita Emscripten (probado con 3.1.6).
set -e
cd "$(dirname "$0")"
emcc -O2 -DDOOMGENERIC_RESX=640 -DDOOMGENERIC_RESY=400 dummy.c am_map.c doomdef.c doomstat.c dstrings.c d_event.c d_items.c d_iwad.c d_loop.c d_main.c d_mode.c d_net.c f_finale.c f_wipe.c g_game.c hu_lib.c hu_stuff.c info.c i_cdmus.c i_endoom.c i_joystick.c i_scale.c i_sound.c i_system.c i_timer.c memio.c m_argv.c m_bbox.c m_cheat.c m_config.c m_controls.c m_fixed.c m_menu.c m_misc.c m_random.c p_ceilng.c p_doors.c p_enemy.c p_floor.c p_inter.c p_lights.c p_map.c p_maputl.c p_mobj.c p_plats.c p_pspr.c p_saveg.c p_setup.c p_sight.c p_spec.c p_switch.c p_telept.c p_tick.c p_user.c r_bsp.c r_data.c r_draw.c r_main.c r_plane.c r_segs.c r_sky.c r_things.c sha1.c sounds.c statdump.c st_lib.c st_stuff.c s_sound.c tables.c v_video.c wi_stuff.c w_checksum.c w_file.c w_main.c w_wad.c z_zone.c w_file_stdc.c i_input.c i_video.c doomgeneric.c dg_web.c \
  -o ../doom.js -sASYNCIFY -sASYNCIFY_STACK_SIZE=65536 -sMODULARIZE -sEXPORT_NAME=createDoom -sSINGLE_FILE \
  -sALLOW_MEMORY_GROWTH -sINITIAL_MEMORY=67108864 -sINVOKE_RUN=0 "-sEXPORTED_RUNTIME_METHODS=ccall,FS" \
  "-sEXPORTED_FUNCTIONS=_web_key,_web_start,_web_mouse" -sENVIRONMENT=web
