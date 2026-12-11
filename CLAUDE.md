# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JS Tetris on HTML5 Canvas. No dependencies, no `package.json`, no build, no linter, no test suite. UI text and README are in Spanish.

## Run

```bash
python3 -m http.server 8000   # then open http://localhost:8000
# or just: xdg-open index.html
```

Verify changes manually in the browser; there are no automated tests.

## Architecture

Three files: `index.html` (DOM: `#board` canvas, side panel, `#next-canvas`, `#overlay`), `style.css` (dark retro theme), `game.js` (all logic, global script, `'use strict'`, no modules).

Key points in `game.js`:

- **Cell values double as piece type and color index.** `board` is a `ROWS × COLS` matrix of `0` (empty) or `1–7`. `PIECES[type]` shapes store the type number in filled cells, and `COLORS[type]` gives the color. Index `0` of both arrays is `null`. Adding a piece means updating `PIECES`, `COLORS`, and the `* 7` in `randomPiece()`.
- **All game state is module-level `let` globals** (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropInterval`, `dropAccum`, `lastTime`, `animId`). `init()` resets them all and is also the restart handler.
- **Game loop:** `loop(ts)` runs on `requestAnimationFrame`, accumulates `dropAccum`, and moves the piece down or calls `lockPiece()` once it exceeds `dropInterval`. Then it redraws the whole board every frame.
- **Lock flow:** `lockPiece()` calls `merge()`, then `clearLines()` (updates score, lines, level, `dropInterval`), then `spawn()`. `spawn()` promotes `next` to `current` and calls `endGame()` if the new piece collides immediately.
- **`collide(shape, x, y)`** is the single bounds/overlap check used by movement, rotation, gravity, and `ghostY()`. Cells with `y < 0` are allowed (above the board).
- **Rotation:** `rotateCW()` returns a new matrix. `tryRotate()` tries horizontal kicks `[0, -1, 1, -2, 2]`. Only clockwise rotation exists.
- **Pause/game over** stop the loop via `cancelAnimationFrame(animId)` and reuse the same `#overlay` (title text swapped).
- **Scoring:** `LINE_SCORES[cleared] * level`; soft drop +1 per row; hard drop +2 per row. Level = `floor(lines / 10) + 1`. `dropInterval = max(100, 1000 - (level - 1) * 90)`.

## Constraints

- If you change `COLS`, `ROWS`, or `BLOCK`, also update the `#board` canvas `width`/`height` in `index.html` (`COLS*BLOCK` × `ROWS*BLOCK`).
- `drawNext()` assumes a 4×4 preview grid of 30 px cells, which matches the 120×120 `#next-canvas`.
