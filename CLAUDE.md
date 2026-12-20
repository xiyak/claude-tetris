# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JS Tetris on HTML5 Canvas. The game has no dependencies, no build and no linter; `package.json` exists only for the Playwright test suite. UI text, README and test names are in Spanish.

## Run

```bash
xdg-open index.html            # works from file:// (no modules, no fetch)
python3 -m http.server 8000    # optional, then open http://localhost:8000
```

Merging to `main` deploys to GitHub Pages (https://xiyak.github.io/claude-tetris/), where the user tests the game. Do not leave a local server running.

## Tests

```bash
npm install && npx playwright install chromium   # first time (Node version in .nvmrc)
npm test                                         # all specs
npx playwright test tests/modes.spec.js -g sprint  # one file / one test
```

Specs in `tests/*.spec.js` load `index.html` via `file://` and drive the game through `page.evaluate()`, which can read and assign the game's global `let` variables and call its functions directly. `tests/fixtures.js` (import `test`/`expect` from it, not from `@playwright/test`) seeds `Math.random`, fails the test on any page error, and adds `window.T` helpers: `T.fresh(mode)` = `init()` with the loop stopped, `T.tick(ms)` = run one `loop()` frame as if `ms` passed (then cancel the next frame), `T.key(code)`, `T.row(holes, v)`, `T.count()`, `T.texts()` (popup texts). Prefer `T.tick()` over real sleeps. Note that `clearLines()` recomputes `level` from `lines`, so set `lines` when a test needs a given level. Add or update specs with every gameplay change; CI (`tests.yml`) runs them on each PR.

## Architecture

Three files:

- `index.html`: header with the title, `#skin-toggle` (absolute, top-left), `#theme-toggle` (absolute, top-right) and `#mode-bar`; left panel (`#hold-canvas`, `#combo`/`#b2b`, `#power`/`#power-info`, `#energy-fill`/`#energy-info`, `#queue-section` with `#queue-canvas`, hidden unless the preview ability is active, `#sound`); `#board` canvas; right panel (`#score`, a `.stats-row` with `#lines` and `#level`, `#next-canvas`, controls list); `#overlay`, which also holds `#ability-menu`, `#pause-menu` (buttons `.pause-btn`, `#pause-controls` key list, `#start-level` selector), `#mode-menu` and `#records` (top-5 table, `#record-form` name input, `#records-reset`). An inline `<head>` script applies the saved theme and skin (`data-skin`) before first paint.
- `style.css`: retro look driven by CSS variables; dark theme in `:root`, light theme under `[data-theme="light"]` (saved in `localStorage` as `tetris-theme`). Skins override board/preview background and `--grid` under `html[data-skin="…"]` (retro = no attribute).
- `game.js`: all logic, global script, `'use strict'`, no modules.

Key points in `game.js`:

- **Cell values double as piece type and color index.** `board` is a `ROWS × COLS` matrix of `0` (empty) or `1–13`. `PIECES[type]` shapes store the type number in filled cells, and `COLORS[type]` gives the color. Index `0` of both arrays is `null`. Types 1–7 are the standard tetrominoes (T is 3, used by `isTSpin()`); 8–10 are pentominoes (`PENTOMINOS`), 11 is the `SINGLE` 1×1 and 12 the `HOLLOW` 3×3. `STONE` (13) is a board-only cell (stones and garbage of challenge modes): it has a `COLORS` entry but no `PIECES` entry, so loops over `PIECES` never produce it. `COLORS` is the retro palette; every skin in `SKINS` has its own 14-entry `colors` array with the same indexing, and drawing code must read `SKINS[skin].colors`, not `COLORS`. Adding a piece means updating `PIECES`, `COLORS`, every `SKINS[*].colors`, and the weighted draw in `randomPiece()` (hollow `HOLLOW_CHANCE`, pentominoes `PENTOMINO_CHANCE`, else `* 7` standard). `SINGLE` is never random: a Tetris sets `rewardPending` and `spawn()` makes it the next piece. `makePiece(type)` builds a fresh piece at the spawn position; use it whenever a piece is created from a type.
- **All game state is module-level `let` globals** (`board`, `current`, `next`, `hold`, `holdUsed`, `combo`, `b2b`, `lastMoveRotate`, `popups`, `rewardPending`, `holdPower`, `powerPending`, `nextPowerAt`, `freezeLeft`, `energy`, `upcoming`, `previewLeft`, `slowLeft`, `snapshot`, `menuOpen`, `mode`, `modeTime`, `garbageAccum`, `modeMenuOpen`, `maxCombo`, `pendingRecord`, `recordIdx`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropInterval`, `dropAccum`, `lastTime`, `animId`, plus `gridColor`, `skin`, `muted`, `audioCtx`, `startLevel`, `gameStartLevel`). `init(modeKey)` resets them all for the given mode (defaults to the current `mode`) and is also the restart handler. The page starts with `init('classic')` followed by `showModeMenu()`, so gameplay keys are ignored until a mode is chosen.
- **Game loop:** `loop(ts)` runs on `requestAnimationFrame`, accumulates `dropAccum`, and moves the piece down or calls `lockPiece()` once it exceeds `dropInterval`. Then it redraws the whole board every frame. After `lockPiece()` it returns without requesting another frame if `gameOver` is set (otherwise pieces keep spawning after game over); keep that check.
- **Lock flow:** `lockPiece(dropScore)` runs, in order: `snapshot = takeSnapshot()`, `score += dropScore`, `isTSpin()` (before merging), `merge()`, `applyPower()` if the piece has one, `scoreClear(clearLines(), tspin)`, set `powerPending` when `lines` reaches `nextPowerAt`, `updateHUD()`, `spawn()`. `clearLines()` only updates lines, level and `dropInterval` and returns the count; all line scoring lives in `scoreClear()`. `spawn()` promotes `next` to `current` and calls `endGame()` if the new piece collides immediately.
- **Power-ups:** a piece may carry `power` (key of `POWERS`: `bomb`, `ray`, `tint`, `gravity`, `freeze`). Every `POWER_EVERY` lines `lockPiece()` sets `powerPending`, and `spawn()` gives the new `next` a random power. `lockPiece()` calls `applyPower()` after `merge()` and before `clearLines()`. Board cells never store powers; only the falling piece does. `drawPowerMarks()` paints the letter and glow on the piece and previews. `freeze` sets `freezeLeft`, which `loop` counts down instead of advancing `dropAccum` (pause keeps it, since the loop stops). Any code that rebuilds a piece with `makePiece()` must copy `power` (see `holdPiece`/`holdPower`).
- **Abilities:** `energy` (0–`ENERGY_MAX`) grows in `scoreClear()`. `E` calls `openAbilityMenu()` (stops the loop, sets `menuOpen`, shows `#ability-menu` in the overlay); keys `1`–`5` call `chooseAbility()` → `useAbility(name)`, which returns `false` when not applicable (energy is kept). `spawn()` pulls `next` from the `upcoming` queue (`QUEUE_SIZE` pieces) and refills it; the `SINGLE` reward jumps the queue. `lockPiece(dropScore)` saves `snapshot = takeSnapshot()` before anything else (hard drop points are added after it), and undo restores it once. `slowLeft`/`previewLeft` count down in `loop`. New state that undo should revert must be added to `takeSnapshot()` and the `undo` case.
- **Challenge modes:** `MODES` entries declare goals via optional fields (`goalLines`, `timeLimit`, `survive`, `garbageEvery`, `stones`, `invisible`, `reverseFromLevel`). `loop` calls `modeTick(dt)` then `checkModeEnd()`, which calls `endGame(win, reason)`. `endGame` always opens the mode selector (`showModeMenu`, `modeMenuOpen`); digits pick a mode, `Enter`/restart replays `mode`. `draw()` hides board cells in `invisible` mode until game over; `tryRotate()` turns counter-clockwise when `reverseFromLevel` is reached. The tint power-up ignores `STONE`.
- **Records:** `tetris-records` (top `RECORDS_MAX` = 5 of `{name, score, lines, combo, mode, date}`, desc by score) and `tetris-bests` (`{bestCombo, maxLines}`) in `localStorage`; `loadRecords()`/`loadBests()` swallow storage errors and drop invalid entries. `scoreClear()` updates `maxCombo`. `endGame()` calls `registerGame()` (updates bests; if `score > 0` enters the top, sets `pendingRecord`, shows `#record-form` and focuses `#record-name`). `saveRecord()` commits `pendingRecord` once (empty name → `Anónimo`, max `NAME_MAX` chars), sets `recordIdx` for the highlighted row and blurs the input. `showModeMenu()` renders and shows `#records`; `init()` saves any pending record with the typed name, then hides the records UI and resets `maxCombo`. The global keydown handler ignores events whose target is an `INPUT`/`TEXTAREA`, so typing a name never picks a mode or restarts.
- **Skins:** `SKINS` (`retro`, `neon`, `pastel`, `pixel`) each give `name`, `colors` and `drawCell(context, px, py, size, color, alpha)`; `drawBlock()` (board, ghost, NEXT/HOLD previews, queue) delegates to `SKINS[skin]` and then resets `globalAlpha`, `shadowBlur` and `shadowColor`, so a skin may leave them dirty. Optional `markText` sets the power-up letter color in `drawPowerMarks()`. `applySkin(name)` validates against `SKIN_KEYS` (falls back to `retro`), sets `data-skin`, rereads `--grid` into `gridColor` and redraws by hand like `applyTheme()`; `#skin-toggle` cycles skins and saves to `localStorage` as `tetris-skin`. Skin and theme are independent. Retro must stay pixel-identical to the original look.
- **Hold:** `holdPiece()` (keys `C`/`Shift`) stores `current.type` in `hold` or swaps with it. `holdUsed` blocks a second hold until `spawn()` resets it; `drawHold()` dims the preview while blocked.
- **`collide(shape, x, y)`** is the single bounds/overlap check used by movement, rotation, gravity, and `ghostY()`. Cells with `y < 0` are allowed (above the board).
- **Rotation:** `rotateCW()` returns a new matrix. `tryRotate()` rotates clockwise, or counter-clockwise (three `rotateCW()` calls) when `reverseRotation()` is true (reverse mode), and tries horizontal kicks `[0, -1, 1, -2, 2]`.
- **Pause/game over/ability menu/mode selector** stop the loop via `cancelAnimationFrame(animId)` and reuse the same `#overlay` (title text swapped). `resume()` hides the overlay and restarts the loop.
- **Pause menu:** `P`/`Escape` call `togglePause()` (not with `gameOver`, `menuOpen` or `modeMenuOpen`; `Escape` closes the ability menu when `menuOpen`). It shows `#pause-menu` and hides `#restart-btn`; `init()`, `showModeMenu()` and `openAbilityMenu()` hide `#pause-menu`. While `paused`, keydown only goes to `pauseKey()`: `P`/`Escape`/`Enter` resume, `R` restarts (`init(mode)`), `H` toggles the controls list, `←`/`↓`/`-` and `→`/`↑`/`+` change the start level, `M` mutes; every other key is ignored. Unpausing resets `dropAccum` (and `resume()` resets `lastTime`). `setStartLevel()` clamps to 1–`MAX_START_LEVEL` and saves `tetris-start-level` in `localStorage`; it applies from the next `init()`, which copies it to `gameStartLevel` (ignored, i.e. 1, in modes with `reverseFromLevel`). Pause buttons call `blur()` after click.
- **Scoring:** `LINE_SCORES[cleared]` (or `TSPIN_SCORES[cleared]`) × 1.5 if B2B × `level` × `max(1, combo)`; Perfect Clear adds `3000 * level`. `lastMoveRotate` must be reset by every successful move/drop so T-spins need a rotation as the last action. `addPopup()` shows floating text (aged in `loop`), `sfx()` plays WebAudio beeps, `M` toggles `muted` (saved in `localStorage`). soft drop +1 per row; hard drop +2 per row. `init()` sets `level = gameStartLevel`; `clearLines()` sets level = `max(gameStartLevel, floor(lines / 10) + 1)`. `dropInterval = levelInterval(level)` = `max(100, 1000 - (level - 1) * 90)`.

## Constraints

- If you change `COLS`, `ROWS`, or `BLOCK`, also update the `#board` canvas `width`/`height` in `index.html` (`COLS*BLOCK` × `ROWS*BLOCK`).
- `drawPreview()` (used by `drawNext()` and `drawHold()`) assumes a 4×4 preview grid of 30 px cells, which matches the 120×120 `.preview-canvas` elements.
- `drawQueue()` draws `QUEUE_SIZE` pieces in 4-column slots of 10 px cells, which matches the 160×40 `#queue-canvas`. If you change `QUEUE_SIZE`, update its width.

## Workflow

Each change goes on a `feature_<nombre>` branch from an up-to-date `main` → commit, push, `gh pr create` → wait for `claude-code-review.yml` and `tests.yml` to pass → `gh pr merge --merge` (GitHub does not allow approving your own PR) → wait for the `pages build and deployment` run on `main` → `git checkout main && git pull`, `git branch -d <branch>`, `git fetch --prune` (the remote branch is deleted automatically by `deleteBranchOnMerge`).
