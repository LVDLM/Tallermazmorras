# Taller de Mazmorras

Taller para aprender diseño de niveles: dibuja una mazmorra en una cuadrícula, juégala en 2D o en primera persona con el motor de Doom y supera 16 retos.

**Jugar:** https://lvdlm.github.io/Tallermazmorras/ (cuando GitHub Pages esté activado)

## Qué necesitas

Para jugar en primera persona, un WAD de Doom, Doom II o [Freedoom](https://freedoom.github.io/download.html). No se incluye ninguno y el que cargues no sale de tu navegador. Sin WAD puedes probar los niveles en 2D.

Además puedes añadir imágenes de otro WAD o de un pack PK3: texturas, suelos y sprites en PNG. No se usan sus guiones ni definiciones de enemigos.

## Archivos

| Archivo | Contenido |
|---|---|
| `index.html` | Interfaz, editor, prueba en 2D, campañas y enlaces |
| `retos.js` | Retos, objetivos y pistas |
| `nivel.js` | Convierte la cuadrícula en un WAD |
| `piel.js` | Imágenes de otros juegos |
| `pk3.js` | Lectura de packs PK3 (usa `fflate.js`, licencia MIT) |
| `nombres.js` | Nombres de los sprites |
| `musica.js` | Música y efectos |
| `doom.js` | Motor compilado |
| `motor/` | Código fuente del motor (`motor/build.sh` lo compila) |

Para probarlo en tu ordenador: `python3 -m http.server` en esta carpeta y abre http://localhost:8000.

## Licencias

El motor es [doomgeneric](https://github.com/ozkl/doomgeneric), basado en el código de Doom, con los cambios descritos en `motor-fuente.txt`. Se distribuye bajo GPL-2.0 (`LICENSE`). Las fuentes Barlow y Jersey 15 usan la licencia OFL, y fflate la licencia MIT (`licencias/`).
