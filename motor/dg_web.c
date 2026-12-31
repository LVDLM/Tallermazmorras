/* Capa de navegador para doomgeneric (GPL-2.0) */
#include <emscripten.h>
#include <string.h>
#include "doomgeneric.h"
#include "doomstat.h"
#include "d_event.h"
#include "m_menu.h"
#include "m_controls.h"
static int mouse_dx;
EMSCRIPTEN_KEEPALIVE void web_mouse(int dx){ mouse_dx+=dx; }
/* se entrega una vez por lectura de entrada: Doom no acumula eventos de ratón */
void web_flush_mouse(void){ if(!mouse_dx) return; event_t ev={0}; ev.type=ev_mouse; ev.data2=mouse_dx; mouse_dx=0; D_PostEvent(&ev); }
static int q[64], qr, qw;
EMSCRIPTEN_KEEPALIVE void web_key(int key,int down){ q[qw++&63]=(down<<8)|key; }
int DG_GetKey(int* pressed,unsigned char* key){ if(qr==qw) return 0; int v=q[qr++&63]; *pressed=v>>8; *key=v&255; return 1; }
void DG_Init(){}
void DG_DrawFrame(){ EM_ASM({ Module.frame($0,$1,$2); }, DG_ScreenBuffer, DOOMGENERIC_RESX, DOOMGENERIC_RESY); }
void DG_SleepMs(uint32_t ms){ emscripten_sleep(ms); }
uint32_t DG_GetTicksMs(){ return (uint32_t)emscripten_get_now(); }
void DG_SetWindowTitle(const char* t){}
void M_StartMessage(char *string, void *routine, boolean input);
static void web_answer(int key){ EM_ASM({ Module.answer($0); }, key==key_menu_confirm); }
EMSCRIPTEN_KEEPALIVE int web_start(const char* line){
  static char text[512], *argv[32]; int argc=1; argv[0]="doom";
  strncpy(text,line,511); for(char* t=strtok(text," ");t&&argc<31;t=strtok(NULL," ")) argv[argc++]=t;
  doomgeneric_Create(argc,argv);
  int told=0, dead=0, died_at=0, level=0;
  while(!EM_ASM_INT({ return Module.quit?1:0; })){
    doomgeneric_Tick();
    if(gamestate==GS_LEVEL && gamemap!=level){ level=gamemap; told=0; EM_ASM({ if(Module.level) Module.level($0); }, level); }
    if(gamestate==GS_INTERMISSION && !told){ told=1; EM_ASM({ Module.won($0); }, level); }
    if(gamestate==GS_LEVEL && players[consoleplayer].playerstate==PST_DEAD){
      if(!dead){ dead=1; died_at=gametic; EM_ASM({ Module.died(); }); }
      /* tras ver la caída, el juego pregunta con su propia letra */
      else if(dead==1 && gametic-died_at>60){ dead=2; M_StartMessage("GAME OVER\n\nREINTENTAR?\n\nS: SI     N: NO",(void*)web_answer,true); }
    }
    emscripten_sleep(5);
  }
  return 0;
}
int main(){ return 0; }

/* ---------- Efectos de sonido: el motor decide cuál suena y la página lo reproduce ---------- */
#include <stdio.h>
#include <emscripten.h>
#include "i_sound.h"
#include "w_wad.h"
#include "i_timer.h"
#include "z_zone.h"

static int web_busy[32];
static snddevice_t web_devices[] = { SNDDEVICE_SB };

static boolean web_snd_init(boolean prefix) { return true; }
static void web_snd_shutdown(void) {}
static void web_snd_update(void) {}

static int web_snd_lump(sfxinfo_t *sfx)
{
    char name[16];
    if (sfx->link != NULL) sfx = sfx->link;
    snprintf(name, sizeof name, "ds%s", sfx->name);
    return W_CheckNumForName(name);
}

static void web_snd_params(int channel, int vol, int sep)
{
    EM_ASM({ if (Module['sfxParams']) Module['sfxParams']($0, $1, $2); }, channel, vol, sep);
}

static int web_snd_start(sfxinfo_t *sfx, int channel, int vol, int sep)
{
    int lump = sfx->lumpnum, len, rate, count;
    unsigned char *data;
    if (lump < 0 || channel < 0 || channel >= 32) return -1;
    len = W_LumpLength(lump);
    if (len < 48) return -1;
    data = W_CacheLumpNum(lump, PU_STATIC);
    /* formato DMX: 3, 0, frecuencia, número de muestras y 16 de relleno a cada lado */
    rate = data[2] | data[3] << 8;
    count = data[4] | data[5] << 8 | data[6] << 16 | data[7] << 24;
    if (data[0] != 3 || data[1] != 0 || rate <= 0 || count > len - 8 || count <= 32) { W_ReleaseLumpNum(lump); return -1; }
    count -= 32;
    EM_ASM({ if (Module['sfx']) Module['sfx']($0, $1, HEAPU8.slice($2, $2 + $3), $4, $5, $6); },
           channel, lump, data + 24, count, rate, vol, sep);
    web_busy[channel] = I_GetTimeMS() + count * 1000 / rate;
    W_ReleaseLumpNum(lump);
    return channel;
}

static void web_snd_stop(int channel)
{
    if (channel < 0 || channel >= 32) return;
    web_busy[channel] = 0;
    EM_ASM({ if (Module['sfxStop']) Module['sfxStop']($0); }, channel);
}

static boolean web_snd_playing(int channel)
{
    return channel >= 0 && channel < 32 && I_GetTimeMS() < web_busy[channel];
}

static void web_snd_cache(sfxinfo_t *sounds, int num) {}

sound_module_t web_sound_module = {
    web_devices, 1, web_snd_init, web_snd_shutdown, web_snd_lump, web_snd_update,
    web_snd_params, web_snd_start, web_snd_stop, web_snd_playing, web_snd_cache,
};

/* ---------- Rejas: líneas caladas (etiqueta 2) que el interruptor levanta ---------- */
#include "p_local.h"
#include "r_state.h"
#include "s_sound.h"
#include "sounds.h"

static int web_grate_step = -1;

int web_open_grates(void)
{
    int i;
    if (web_grate_step >= 0) return 0;
    for (i = 0; i < numlines; i++)
        if (lines[i].tag == 2) {
            web_grate_step = 0;
            S_StartSound(&lines[i].frontsector->soundorg, sfx_doropn);
            return 1;
        }
    return 0;
}

void web_grate_tick(void)
{
    int i, s;
    if (leveltime < 2) web_grate_step = -1;
    if (web_grate_step < 0 || web_grate_step >= 64) return;
    web_grate_step++;
    for (i = 0; i < numlines; i++) {
        if (lines[i].tag != 2) continue;
        for (s = 0; s < 2; s++) {
            sides[lines[i].sidenum[s]].rowoffset += 2 * FRACUNIT;
            if (web_grate_step == 64) sides[lines[i].sidenum[s]].midtexture = 0;
        }
        if (web_grate_step == 64) lines[i].flags &= ~ML_BLOCKING;
    }
}
