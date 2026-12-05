# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Piezas especiales**: pentominós `+`, `U` e `Y` (~10 %), una `3×3` hueca como reto (~2 %) y una `1×1` que llega como recompensa tras cada Tetris.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Hold** (reservar pieza): guarda la pieza actual para usarla más tarde, una vez por pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Combos y bonus**: combo encadenado (x2, x3…), T-spin, Back-to-Back (B2B) y Perfect Clear, con textos flotantes y sonido sintetizado.
- **Power-ups**: cada 5 líneas la siguiente pieza trae un efecto especial, marcado con su letra y borde brillante:
  - **B** Bomba: destruye un área 3×3 alrededor del centro de la pieza.
  - **R** Rayo: limpia la fila y la columna del centro de la pieza.
  - **T** Tinte: elimina todos los bloques de un color al azar y compacta el tablero.
  - **G** Gravedad: compacta los huecos de cada columna.
  - **C** Congelar: detiene la caída automática durante 5 s.
- **Habilidades cargables**: la barra de energía se llena limpiando líneas (+10 por línea, más con combo). Llena, `E` abre un menú para elegir una habilidad (`1`–`5`, `Esc` cancela):
  1. Ver las siguientes 5 piezas durante 30 s.
  2. Intercambiar la pieza actual por otra.
  3. Ralentizar la caída durante 10 s.
  4. Deshacer la última colocación.
  5. Hold extra: permite reservar otra vez en el mismo turno.
- **Modos de juego**: al cargar y al terminar una partida se elige el modo (`1`–`6` o clic; `Enter` repite el mismo):
  1. **Clásico**: sin objetivo.
  2. **Sprint 40**: 40 líneas en 2 minutos.
  3. **Basura**: sobrevive 2 minutos mientras sube una fila de basura cada 10 s.
  4. **Bloques fijos**: elimina todas las piedras precolocadas.
  5. **Invisible**: las piezas se ocultan al asentarse; 20 líneas.
  6. **Rotación inversa**: desde el nivel 3 la rotación es antihoraria; 30 líneas.
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Pausa** y **Game Over** con opción de reinicio.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `C` o `Shift` | Reservar pieza (hold)         |
| `E`       | Menú de habilidad (barra llena)   |
| `1`–`6` / `Enter` | Elegir modo / repetir modo (en el selector) |
| `M`       | Activar / silenciar sonido        |
| `P`       | Pausar / reanudar                 |

---

## Cómo funciona

El juego se compone de tres archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel izquierdo con la pieza reservada (`HOLD`).
- Un botón de tema claro/oscuro en el encabezado, junto al título.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Un overlay para los estados **PAUSA** y **GAME OVER**.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–12) que identifica la pieza.
- **Sorteo de piezas** (`randomPiece`): ponderado. Hueca ~2 %, pentominós ~10 %, estándar el resto. La `1×1` no sale al azar: tras un Tetris, `rewardPending` hace que `spawn()` la ponga como siguiente.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual (y por los bonus de combo); el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Combos y bonus** (`scoreClear`):
  - **Combo**: cada asentamiento seguido que limpia líneas suma 1 a `combo`; la puntuación de líneas se multiplica por `combo` (x2, x3…). Si una pieza no limpia, vuelve a 0.
  - **T-spin** (`isTSpin`): pieza T cuya última acción fue una rotación y con 3 o más esquinas de su caja 3×3 ocupadas. Tabla `[400, 800, 1200, 1600]` × nivel.
  - **B2B**: un Tetris o T-spin con líneas tras otro igual vale ×1.5.
  - **Perfect Clear**: dejar el tablero vacío suma `3000 × nivel`.
  - Efectos: textos flotantes en el tablero (`popups`) y pitidos con WebAudio (`sfx`), silenciables con `M` (preferencia en `localStorage`).
- **Power-ups** (`applyPower`): `lockPiece()` activa `powerPending` cada `POWER_EVERY` líneas y `spawn()` asigna un power-up al azar a la nueva siguiente pieza (`piece.power`). Al asentarse, el efecto se aplica tras `merge()` y antes de `clearLines()`. Bomba y rayo usan `pieceCenter()`; tinte y gravedad usan `compactColumns()`; congelar descuenta `freezeLeft` en el loop en lugar de acumular `dropAccum`. El hold conserva el power-up (`holdPower`).
- **Habilidades** (`useAbility`): `energy` sube en `scoreClear()`. `E` abre el menú (detiene el loop, `menuOpen`). La cola `upcoming` guarda 4 piezas tras `next` y se muestra mientras dure `previewLeft`. `slowLeft` duplica el intervalo de caída sin tocar `dropInterval`. Antes de cada asentamiento `lockPiece()` guarda un `snapshot` (un solo nivel de deshacer).
- **Modos** (`MODES`): cada modo declara su objetivo (`goalLines`, `timeLimit`, `survive`, `garbageEvery`, `stones`, `invisible`, `reverseFromLevel`). `modeTick()` cuenta el tiempo y sube basura; `checkModeEnd()` decide victoria o derrota cada frame. Piedras y basura usan la celda `STONE` (13), que no es una pieza. La barra bajo el título (`updateModeHUD`) muestra el progreso.
- **Nivel y velocidad**: el nivel sube cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Hold** (`holdPiece`): guarda el tipo de la pieza actual en `hold`; si ya había una, las intercambia. `holdUsed` lo bloquea hasta que la pieza se asienta (`spawn` lo libera) y atenúa la vista previa.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja con `globalAlpha = 0.2`.

### Flujo del juego

```
init()
  ├─ createBoard()                  → matriz vacía
  ├─ next = randomPiece()
  ├─ spawn()                        → mueve next a current y genera nueva next
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── game.js         # Toda la lógica del Tetris (~300 líneas)
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js`:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta de colores por tipo de pieza      | 12 colores            |
| `PENTOMINO_CHANCE` / `HOLLOW_CHANCE` | Probabilidad de pentominó / hueca | `0.10` / `0.02` |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
