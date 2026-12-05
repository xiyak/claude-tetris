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

Three files: `index.html` (DOM: left panel with `#hold-canvas`, `#board` canvas, side panel, `#next-canvas`, `#overlay`), `style.css` (dark retro theme), `game.js` (all logic, global script, `'use strict'`, no modules).

Key points in `game.js`:

- **Cell values double as piece type and color index.** `board` is a `ROWS × COLS` matrix of `0` (empty) or `1–12`. `PIECES[type]` shapes store the type number in filled cells, and `COLORS[type]` gives the color. Index `0` of both arrays is `null`. Types 1–7 are the standard tetrominoes (T is 3, used by `isTSpin()`); 8–10 are pentominoes (`PENTOMINOS`), 11 is the `SINGLE` 1×1 and 12 the `HOLLOW` 3×3. Adding a piece means updating `PIECES`, `COLORS`, and the weighted draw in `randomPiece()` (hollow `HOLLOW_CHANCE`, pentominoes `PENTOMINO_CHANCE`, else `* 7` standard). `SINGLE` is never random: a Tetris sets `rewardPending` and `spawn()` makes it the next piece. `makePiece(type)` builds a fresh piece at the spawn position; use it whenever a piece is created from a type.
- **All game state is module-level `let` globals** (`board`, `current`, `next`, `hold`, `holdUsed`, `combo`, `b2b`, `lastMoveRotate`, `popups`, `rewardPending`, `holdPower`, `powerPending`, `nextPowerAt`, `freezeLeft`, `energy`, `upcoming`, `previewLeft`, `slowLeft`, `snapshot`, `menuOpen`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropInterval`, `dropAccum`, `lastTime`, `animId`). `init()` resets them all and is also the restart handler.
- **Game loop:** `loop(ts)` runs on `requestAnimationFrame`, accumulates `dropAccum`, and moves the piece down or calls `lockPiece()` once it exceeds `dropInterval`. Then it redraws the whole board every frame.
- **Lock flow:** `lockPiece()` checks `isTSpin()` (before merging), calls `merge()`, then `scoreClear(clearLines(), tspin)`, then `spawn()`. `clearLines()` only updates lines, level and `dropInterval` and returns the count; all line scoring lives in `scoreClear()`. `spawn()` promotes `next` to `current` and calls `endGame()` if the new piece collides immediately.
- **Power-ups:** a piece may carry `power` (key of `POWERS`: `bomb`, `ray`, `tint`, `gravity`, `freeze`). Every `POWER_EVERY` lines `lockPiece()` sets `powerPending`, and `spawn()` gives the new `next` a random power. `lockPiece()` calls `applyPower()` after `merge()` and before `clearLines()`. Board cells never store powers; only the falling piece does. `drawPowerMarks()` paints the letter and glow on the piece and previews. `freeze` sets `freezeLeft`, which `loop` counts down instead of advancing `dropAccum` (pause keeps it, since the loop stops). Any code that rebuilds a piece with `makePiece()` must copy `power` (see `holdPiece`/`holdPower`).
- **Abilities:** `energy` (0–`ENERGY_MAX`) grows in `scoreClear()`. `E` calls `openAbilityMenu()` (stops the loop, sets `menuOpen`, shows `#ability-menu` in the overlay); keys `1`–`5` call `chooseAbility()` → `useAbility(name)`, which returns `false` when not applicable (energy is kept). `spawn()` pulls `next` from the `upcoming` queue (`QUEUE_SIZE` pieces) and refills it; the `SINGLE` reward jumps the queue. `lockPiece(dropScore)` saves `snapshot = takeSnapshot()` before anything else (hard drop points are added after it), and undo restores it once. `slowLeft`/`previewLeft` count down in `loop`. New state that undo should revert must be added to `takeSnapshot()` and the `undo` case.
- **Hold:** `holdPiece()` (keys `C`/`Shift`) stores `current.type` in `hold` or swaps with it. `holdUsed` blocks a second hold until `spawn()` resets it; `drawHold()` dims the preview while blocked.
- **`collide(shape, x, y)`** is the single bounds/overlap check used by movement, rotation, gravity, and `ghostY()`. Cells with `y < 0` are allowed (above the board).
- **Rotation:** `rotateCW()` returns a new matrix. `tryRotate()` tries horizontal kicks `[0, -1, 1, -2, 2]`. Only clockwise rotation exists.
- **Pause/game over/ability menu** stop the loop via `cancelAnimationFrame(animId)` and reuse the same `#overlay` (title text swapped). `resume()` hides the overlay and restarts the loop.
- **Scoring:** `LINE_SCORES[cleared]` (or `TSPIN_SCORES[cleared]`) × 1.5 if B2B × `level` × `max(1, combo)`; Perfect Clear adds `3000 * level`. `lastMoveRotate` must be reset by every successful move/drop so T-spins need a rotation as the last action. `addPopup()` shows floating text (aged in `loop`), `sfx()` plays WebAudio beeps, `M` toggles `muted` (saved in `localStorage`). soft drop +1 per row; hard drop +2 per row. Level = `floor(lines / 10) + 1`. `dropInterval = max(100, 1000 - (level - 1) * 90)`.

## Constraints

- If you change `COLS`, `ROWS`, or `BLOCK`, also update the `#board` canvas `width`/`height` in `index.html` (`COLS*BLOCK` × `ROWS*BLOCK`).
- `drawPreview()` (used by `drawNext()` and `drawHold()`) assumes a 4×4 preview grid of 30 px cells, which matches the 120×120 `.preview-canvas` elements.
