# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks y sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

**Jugar en línea:** https://xiyak.github.io/claude-tetris/

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: jugar en línea](#opción-1-jugar-en-línea)
    - [Opción 2: abrir el archivo directamente](#opción-2-abrir-el-archivo-directamente)
    - [Opción 3: servidor local](#opción-3-servidor-local)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tests](#tests)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris con las mecánicas clásicas y varios añadidos (piezas especiales, power-ups, habilidades y modos desafío):

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Piezas especiales**: pentominós `+`, `U` e `Y` (~10 %), una `3×3` hueca como reto (~2 %) y una `1×1` que llega como recompensa tras cada Tetris.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Pieza reservada** (_hold_): guarda la pieza actual para usarla más tarde, una vez por pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por el nivel).
- **Combos y bonus**: combo encadenado (x2, x3…), T-spin, Back-to-Back (B2B) y Perfect Clear, con textos flotantes y sonido sintetizado.
- **Power-ups**: cada 5 líneas la siguiente pieza trae un efecto especial, marcado con su letra y un borde brillante:
  - **B** Bomba: destruye un área 3×3 alrededor del centro de la pieza.
  - **R** Rayo: limpia la fila y la columna del centro de la pieza.
  - **T** Tinte: elimina todos los bloques de un color al azar y compacta el tablero.
  - **G** Gravedad: compacta los huecos de cada columna.
  - **C** Congelar: detiene la caída automática durante 5 s.
- **Habilidades cargables**: la barra de energía se llena limpiando líneas (+10 por línea y +5 extra por cada paso de combo). Cuando está llena, `E` abre un menú para elegir una habilidad (`1`–`5`; `Esc` cancela):
  1. Ver las siguientes 5 piezas durante 30 s.
  2. Intercambiar la pieza actual por otra.
  3. Ralentizar la caída durante 10 s.
  4. Deshacer la última colocación.
  5. Hold extra: permite reservar otra vez en el mismo turno.
- **Modos de juego**: al cargar la página y al terminar cada partida se elige el modo (`1`–`6` o clic; al terminar, `Enter` repite el mismo):
  1. **Clásico**: sin objetivo.
  2. **Sprint 40**: 40 líneas en 2 minutos.
  3. **Basura**: sobrevive 2 minutos mientras sube una fila de basura cada 10 s.
  4. **Bloques fijos**: elimina todas las piedras precolocadas.
  5. **Invisible**: las piezas se ocultan al asentarse; objetivo, 20 líneas.
  6. **Rotación inversa**: desde el nivel 3 la rotación es antihoraria; objetivo, 30 líneas.
- **Niveles** que suben cada 10 líneas y aceleran la caída.
- **Menú de pausa** (`P` o `Esc`): reanudar, reiniciar la partida en el mismo modo, ver los controles y elegir el **nivel inicial** (1–10) de la próxima partida, que se recuerda entre visitas (el modo Rotación inversa siempre empieza en el nivel 1). Mientras está abierto, las teclas de juego se ignoran.
- Al terminar la partida, selector de modo para reiniciar o cambiar de modo.
- **Tema claro / oscuro**, que se recuerda entre visitas.
- **Tabla de récords** local: las 5 mejores puntuaciones (nombre, puntos, líneas, mejor combo y modo) se guardan en el navegador y se muestran en la pantalla inicial y al terminar. Si la partida entra en el top, se pide el nombre (máx. 12 caracteres; `Enter` guarda) y la fila se resalta con «¡NUEVO RÉCORD!». También se recuerdan el mejor combo y las líneas máximas históricas, y un botón borra los récords.
- **Skins** de los bloques (botón arriba a la izquierda): **Retro** (por defecto), **Neon** (fondo negro y brillo), **Pastel** (colores suaves y esquinas redondeadas) y **Pixel art** (textura pixelada). Se combinan con cualquier tema y se recuerdan entre visitas.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes tres opciones:

### Opción 1: jugar en línea

La rama `main` se publica automáticamente en GitHub Pages: https://xiyak.github.io/claude-tetris/

### Opción 2: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 3: servidor local

Es opcional: el juego no usa módulos ni peticiones, así que funciona igual abriendo el archivo. Cualquier servidor estático sirve:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador (con `npx serve` el puerto por defecto es `3000`).

---

## Controles

| Tecla             | Acción                                          |
| ----------------- | ----------------------------------------------- |
| `←` / `→`         | Mover la pieza horizontalmente                  |
| `↑` o `X`         | Rotar la pieza (horaria; antihoraria en el modo Rotación inversa) |
| `↓`               | Soft drop (bajar más rápido)                    |
| `Espacio`         | Hard drop (caída instantánea)                   |
| `C` o `Shift`     | Reservar pieza (hold)                           |
| `E`               | Abrir el menú de habilidades (barra llena)      |
| `1`–`5` / `Esc`   | Elegir habilidad / cerrar el menú               |
| `1`–`6`           | Elegir modo (en el selector)                    |
| `Enter`           | Repetir el modo al terminar la partida          |
| `M`               | Activar / silenciar el sonido                   |
| `P` o `Esc`       | Pausar / reanudar                               |
| `R` / `H` / `←` `→` | En pausa: reiniciar / ver controles / nivel inicial |

---

## Cómo funciona

El juego se compone de tres archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un encabezado con el título, el botón de skin (arriba a la izquierda), el botón de tema claro/oscuro (arriba a la derecha) y la barra de modo, que muestra el progreso del modo actual.
- Un `<canvas id="board">` de **300 × 600** píxeles donde se dibuja el tablero.
- Un panel izquierdo con la pieza reservada (`HOLD`), `COMBO` y `B2B`, el `POWER-UP` de la siguiente pieza, la barra de `ENERGÍA`, la `COLA` de próximas piezas (solo visible con la habilidad) y el estado del `SONIDO`.
- Un panel derecho con `SCORE`, `LINES` y `LEVEL` (en la misma fila), la siguiente pieza (`NEXT`) y la lista de controles.
- Un overlay compartido por la pausa, el fin de partida, el menú de habilidades y el selector de modo; este último va acompañado de la tabla de récords (`#records`).

### 2. `style.css`

Aporta el aspecto visual con estética _retro arcade_: tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays. Los colores se definen con variables CSS: el tema oscuro es el de `:root` y el claro se activa con `[data-theme="light"]`. La preferencia se guarda en `localStorage`.

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–13) que identifica la pieza. El 13 (`STONE`) es la piedra de los modos desafío y no es una pieza.
- **Sorteo de piezas** (`randomPiece`): ponderado. Hueca ~2 %, pentominós ~10 % y estándar el resto. La `1×1` no sale al azar: tras un Tetris, `rewardPending` hace que `spawn()` la ponga como siguiente.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición más el reverso de filas (`rotateCW`); la rotación antihoraria equivale a tres giros horarios.
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía arriba.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual (y por los bonus de combo). El hard drop suma 2 puntos por celda recorrida y el soft drop, 1 punto por fila.
- **Combos y bonus** (`scoreClear`):
  - **Combo**: cada asentamiento seguido que limpia líneas suma 1 a `combo`, y la puntuación de líneas se multiplica por `combo` (x2, x3…). Si una pieza no limpia, vuelve a 0.
  - **T-spin** (`isTSpin`): pieza T cuya última acción fue una rotación y con 3 o más esquinas de su caja 3×3 ocupadas. Tabla `[400, 800, 1200, 1600]` × nivel.
  - **B2B**: encadenar Tetris o T-spins con líneas, sin limpiezas normales entre medias, multiplica la puntuación ×1.5.
  - **Perfect Clear**: dejar el tablero vacío suma `3000 × nivel`.
  - Efectos: textos flotantes en el tablero (`popups`) y pitidos con Web Audio (`sfx`), silenciables con `M` (preferencia guardada en `localStorage`).
- **Power-ups** (`applyPower`): `lockPiece()` activa `powerPending` cada `POWER_EVERY` líneas y `spawn()` asigna un power-up al azar a la nueva siguiente pieza (`piece.power`). Al asentarse, el efecto se aplica tras `merge()` y antes de `clearLines()`. Bomba y rayo usan `pieceCenter()`; tinte y gravedad usan `compactColumns()`; congelar descuenta `freezeLeft` en el loop en lugar de acumular `dropAccum`. El hold conserva el power-up (`holdPower`).
- **Habilidades** (`useAbility`): `energy` sube en `scoreClear()`. `E` abre el menú (detiene el loop y activa `menuOpen`). La cola `upcoming` guarda 4 piezas tras `next` y se muestra mientras dure `previewLeft`. `slowLeft` duplica el intervalo de caída sin tocar `dropInterval`. Antes de cada asentamiento, `lockPiece()` guarda un `snapshot` (un solo nivel de deshacer).
- **Modos** (`MODES`): cada modo declara su objetivo (`goalLines`, `timeLimit`, `survive`, `garbageEvery`, `stones`, `invisible`, `reverseFromLevel`). `modeTick()` cuenta el tiempo y sube la basura; `checkModeEnd()` decide la victoria o la derrota en cada frame. La barra bajo el título (`updateModeHUD`) muestra el progreso.
- **Récords** (`registerGame`, `saveRecord`, `renderRecords`): `endGame()` actualiza los históricos (`tetris-bests`: mejor combo y líneas máximas) y, si la puntuación entra en el top 5 (`tetris-records`), muestra el campo de nombre. La lectura valida el JSON y descarta entradas corruptas; el nombre se pinta con `textContent`. Mientras se escribe en el campo, el teclado del juego se ignora.
- **Nivel y velocidad**: el nivel sube cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Hold** (`holdPiece`): guarda el tipo de la pieza actual en `hold`; si ya había una, las intercambia. `holdUsed` lo bloquea hasta que la pieza se asienta (`spawn` lo libera) y atenúa la vista previa.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja semitransparente.

### Flujo del juego

```
carga de la página
  ├─ buildModeMenu()
  ├─ init('classic')
  └─ selector de modo  → 1–6 / clic → init(modo)

init(modo)
  ├─ createBoard()                  → matriz vacía (+ placeStones() en Bloques fijos)
  ├─ upcoming = cola de 4 piezas, next = randomPiece()
  ├─ spawn()                        → next pasa a current; la nueva next sale de upcoming
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ temporizadores: congelar, ralentizar, vista de la cola, popups
     ├─ modeTick() y checkModeEnd() → endGame(victoria) si se cumple el objetivo
     ├─ si dropAccum ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   lockPiece()
     snapshot → isTSpin() → merge() → applyPower() → clearLines() → scoreClear() → spawn()

   keydown → mover / rotar / soft drop / hard drop / hold / habilidades / sonido / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), o cuando `checkModeEnd()` detecta el fin del modo, se llama a `endGame()`. Esta función detiene el loop y muestra el resultado junto con el selector de modo.

---

## Tests

El juego no necesita Node, pero los tests automatizados sí: usan [Playwright](https://playwright.dev/) para abrir `index.html` en Chromium _headless_ y comprobar la lógica desde dentro de la página.

```bash
nvm use                         # Node 26 (LTS), definido en .nvmrc
npm install                     # instala @playwright/test
npx playwright install chromium # descarga el navegador (solo la primera vez)
npm test                        # ejecuta todos los tests
```

- Los tests están en `tests/`, uno por área: `core` (bucle, movimiento, rotación, puntuación, nivel y fin de partida), `pieces` (sorteo, piezas especiales, cola y hold), `scoring` (combo, B2B, T-spin, Perfect Clear y sonido), `powers`, `abilities`, `modes`, `records`, `layout` (paneles sin scroll y botón de tema) y `skins`.
- `tests/fixtures.js` carga la página por `file://`, sustituye `Math.random` por un generador con semilla fija para que los resultados sean reproducibles y expone helpers en `window.T`. Por ejemplo, `T.fresh()` inicia una partida con el loop detenido y `T.tick(ms)` avanza el tiempo un frame. Un test también falla si la página lanza cualquier error de JavaScript.
- El workflow `.github/workflows/tests.yml` ejecuta los tests en cada PR y en cada push a `main`. Si fallan, sube el reporte HTML como artefacto.

---

## Tecnologías

- **HTML5**: marcado y cuatro elementos `<canvas>` (tablero, pieza reservada, siguiente pieza y cola).
- **CSS3**: _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla**: `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API**: todo el renderizado del juego.
- **`requestAnimationFrame`**: bucle de juego sincronizado con el navegador.
- **Web Audio API**: efectos de sonido sintetizados, sin archivos de audio.
- **`localStorage`**: recuerda el tema, la skin, el silencio y los récords.

**Sin dependencias en el juego.** No hay bundler ni transpilador; `package.json` solo existe para los tests y GitHub Pages sirve los archivos tal cual.

---

## Estructura del proyecto

```
03-tetris/
├── .github/workflows/     # Tests y GitHub Actions con Claude (revisión de PRs, triage de issues)
├── tests/                 # Tests de Playwright (*.spec.js) y fixture común
├── index.html             # Estructura del DOM y canvas
├── style.css              # Estilos del juego (temas oscuro y claro)
├── game.js                # Toda la lógica del Tetris (~1000 líneas)
├── package.json           # Solo para los tests (@playwright/test)
├── playwright.config.js   # Configuración de los tests
├── .nvmrc                 # Versión de Node para los tests
├── CLAUDE.md              # Guía del código para Claude Code
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de ajustar en `game.js`:

| Constante                            | Significado                                   | Por defecto           |
| ------------------------------------ | --------------------------------------------- | --------------------- |
| `COLS`                               | Columnas del tablero                          | `10`                  |
| `ROWS`                               | Filas del tablero                             | `20`                  |
| `BLOCK`                              | Tamaño en píxeles de cada celda               | `30`                  |
| `COLORS`                             | Paleta de colores por tipo de celda           | 13 (12 piezas + piedra) |
| `SKINS`                              | Skins: paleta y forma de dibujar cada celda   | 4 (`COLORS` = Retro)  |
| `PENTOMINO_CHANCE` / `HOLLOW_CHANCE` | Probabilidad de pentominó / hueca             | `0.10` / `0.02`       |
| `LINE_SCORES`                        | Puntos por 1, 2, 3 o 4 líneas eliminadas      | `[0,100,300,500,800]` |
| `POWER_EVERY`                        | Líneas entre power-ups                        | `5`                   |
| `FREEZE_MS`                          | Duración del power-up Congelar (ms)           | `5000`                |
| `ENERGY_PER_LINE`                    | Energía por línea limpiada                    | `10`                  |
| `QUEUE_SIZE`                         | Piezas en la cola tras `NEXT`                 | `4`                   |
| `MODES`                              | Definición y objetivos de los modos de juego  | 6 modos               |

La velocidad inicial de caída (`1000` ms) se fija en `init()` como valor de `dropInterval`.

> Si cambias `COLS`, `ROWS` o `BLOCK`, ajusta también `width` y `height` del `<canvas id="board">` en `index.html` para que coincidan (`COLS × BLOCK` × `ROWS × BLOCK`). Si cambias `QUEUE_SIZE`, ajusta el ancho de `#queue-canvas` (40 px por pieza).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
