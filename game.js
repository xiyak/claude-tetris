'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - pale blue
  '#ffb74d', // L - orange
  '#f06292', // + - pink
  '#4db6ac', // U - teal
  '#dce775', // Y - lime
  '#b0bec5', // 1×1 - silver (recompensa)
  '#a1887f', // 3×3 hueca - brown (reto)
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[0,8,0],[8,8,8],[0,8,0]],                  // + (pentominó)
  [[9,0,9],[9,9,9],[0,0,0]],                  // U (pentominó)
  [[0,0,0,0],[10,10,10,10],[0,10,0,0],[0,0,0,0]], // Y (pentominó)
  [[11]],                                     // 1×1 (solo como recompensa tras un Tetris)
  [[12,12,12],[12,0,12],[12,12,12]],          // 3×3 hueca (reto)
];

const PENTOMINOS = [8, 9, 10];
const SINGLE = 11;
const HOLLOW = 12;
const PENTOMINO_CHANCE = 0.10;
const HOLLOW_CHANCE = 0.02;

const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600];
const PERFECT_CLEAR_SCORE = 3000;
const POPUP_MS = 1200;

// Power-ups: cada POWER_EVERY líneas la siguiente pieza generada lleva uno
const POWER_EVERY = 5;
const FREEZE_MS = 5000;
const POWERS = {
  bomb:    { name: 'BOMBA',    letter: 'B', color: '#ff7043' },
  ray:     { name: 'RAYO',     letter: 'R', color: '#fff176' },
  tint:    { name: 'TINTE',    letter: 'T', color: '#ce93d8' },
  gravity: { name: 'GRAVEDAD', letter: 'G', color: '#80cbc4' },
  freeze:  { name: 'CONGELAR', letter: 'C', color: '#81d4fa' },
};
const POWER_KEYS = Object.keys(POWERS);

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeBtn = document.getElementById('theme-toggle');
const comboEl = document.getElementById('combo');
const b2bEl = document.getElementById('b2b');
const soundEl = document.getElementById('sound');
const powerEl = document.getElementById('power');
const powerInfoEl = document.getElementById('power-info');

const THEME_KEY = 'tetris-theme';
const MUTE_KEY = 'tetris-muted';
let gridColor = '#22222e';

let board, current, next, hold, holdUsed, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
// combo: locks consecutivos que limpian líneas; b2b: el último clear fue Tetris o T-spin
let combo, b2b, lastMoveRotate, popups, rewardPending;
// holdPower: power-up de la pieza reservada; freezeLeft: ms de caída congelada restantes
let holdPower, powerPending, nextPowerAt, freezeLeft;
let muted = false;
let audioCtx = null;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function makePiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

// Sorteo ponderado: hueca ~2 %, pentominós ~10 %, estándar el resto.
// La 1×1 nunca sale al azar: se entrega como recompensa (rewardPending).
function randomPiece() {
  const r = Math.random();
  if (r < HOLLOW_CHANCE) return makePiece(HOLLOW);
  if (r < HOLLOW_CHANCE + PENTOMINO_CHANCE)
    return makePiece(PENTOMINOS[Math.floor(Math.random() * PENTOMINOS.length)]);
  return makePiece(Math.floor(Math.random() * 7) + 1);
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      lastMoveRotate = true;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  }
  return cleared;
}

// T-spin: pieza T, última acción una rotación y 3+ esquinas de su caja 3×3 ocupadas
function isTSpin() {
  if (current.type !== 3 || !lastMoveRotate) return false;
  let corners = 0;
  for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) {
    const nx = current.x + dx, ny = current.y + dy;
    if (nx < 0 || nx >= COLS || ny >= ROWS || (ny >= 0 && board[ny][nx])) corners++;
  }
  return corners >= 3;
}

function scoreClear(cleared, tspin) {
  if (!cleared) {
    combo = 0;
    if (tspin) {
      score += TSPIN_SCORES[0] * level;
      addPopup('T-SPIN', COLORS[3]);
      sfx(330, 0.12);
    }
    return;
  }
  combo++;
  let base = tspin ? TSPIN_SCORES[cleared] : LINE_SCORES[cleared];
  const difficult = cleared === 4 || tspin;
  if (difficult && b2b) {
    base *= 1.5;
    addPopup('B2B', '#ffd54f');
  }
  b2b = difficult;
  score += Math.round(base * level * Math.max(1, combo));

  if (tspin) addPopup(`T-SPIN ${['', 'SINGLE', 'DOUBLE', 'TRIPLE'][cleared]}`, COLORS[3]);
  else if (cleared === 4) {
    addPopup('TETRIS', COLORS[1]);
    rewardPending = true;
  }
  if (combo >= 2) addPopup(`COMBO x${combo}`, '#ff8a65');

  // el tono sube con el combo
  const freq = 440 * Math.pow(2, (Math.min(combo, 12) - 1) * 2 / 12);
  sfx(freq, 0.1);
  if (difficult) sfx(freq * 1.5, 0.15, 0.08);

  if (board.every(row => row.every(v => v === 0))) {
    score += PERFECT_CLEAR_SCORE * level;
    addPopup('PERFECT CLEAR', '#81c784');
    [523, 659, 784, 1047].forEach((f, i) => sfx(f, 0.12, i * 0.09));
  }
}

function addPopup(text, color) {
  popups.push({ text, color, age: 0 });
}

function updatePopups(dt) {
  for (const p of popups) p.age += dt;
  popups = popups.filter(p => p.age < POPUP_MS);
}

// Pitido sintetizado con WebAudio (sin archivos de audio)
function sfx(freq, dur, delay = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch (e) {}
}

function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
  updateHUD();
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  if (gy > current.y) lastMoveRotate = false;
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    lastMoveRotate = false;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  const tspin = isTSpin();
  merge();
  if (current.power) applyPower(current);
  scoreClear(clearLines(), tspin);
  while (lines >= nextPowerAt) {
    powerPending = true;
    nextPowerAt += POWER_EVERY;
  }
  updateHUD();
  spawn();
}

// Celda central de la pieza: promedio redondeado de sus celdas ocupadas
function pieceCenter(piece) {
  let sx = 0, sy = 0, n = 0;
  for (let r = 0; r < piece.shape.length; r++)
    for (let c = 0; c < piece.shape[r].length; c++)
      if (piece.shape[r][c]) { sx += piece.x + c; sy += piece.y + r; n++; }
  return { cx: Math.round(sx / n), cy: Math.round(sy / n) };
}

function clearCell(x, y) {
  if (x >= 0 && x < COLS && y >= 0 && y < ROWS) board[y][x] = 0;
}

// Baja todos los bloques de cada columna, eliminando huecos
function compactColumns() {
  for (let c = 0; c < COLS; c++) {
    const blocks = [];
    for (let r = ROWS - 1; r >= 0; r--) if (board[r][c]) blocks.push(board[r][c]);
    for (let r = ROWS - 1, i = 0; r >= 0; r--, i++) board[r][c] = blocks[i] || 0;
  }
}

// Se aplica tras merge() y antes de clearLines()
function applyPower(piece) {
  const { cx, cy } = pieceCenter(piece);
  switch (piece.power) {
    case 'bomb':
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) clearCell(cx + dx, cy + dy);
      sfx(110, 0.3);
      break;
    case 'ray':
      for (let c = 0; c < COLS; c++) clearCell(c, cy);
      for (let r = 0; r < ROWS; r++) clearCell(cx, r);
      sfx(1200, 0.2);
      break;
    case 'tint': {
      const present = [...new Set(board.flat().filter(Boolean))];
      const color = present[Math.floor(Math.random() * present.length)];
      board = board.map(row => row.map(v => (v === color ? 0 : v)));
      compactColumns();
      sfx(600, 0.2);
      break;
    }
    case 'gravity':
      compactColumns();
      sfx(200, 0.25);
      break;
    case 'freeze':
      freezeLeft = FREEZE_MS;
      sfx(1500, 0.15);
      break;
  }
  addPopup(POWERS[piece.power].name, POWERS[piece.power].color);
}

function spawn() {
  current = next;
  next = rewardPending ? makePiece(SINGLE) : randomPiece();
  rewardPending = false;
  if (powerPending) {
    next.power = POWER_KEYS[Math.floor(Math.random() * POWER_KEYS.length)];
    powerPending = false;
  }
  holdUsed = false;
  lastMoveRotate = false;
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
  drawHold();
  updatePowerHUD();
}

// Guarda la pieza actual en el slot de reserva (una vez por pieza)
function holdPiece() {
  if (holdUsed) return;
  const type = current.type;
  const power = current.power;
  if (hold === null) {
    hold = type;
    holdPower = power;
    spawn();
  } else {
    current = makePiece(hold);
    current.power = holdPower;
    hold = type;
    holdPower = power;
    lastMoveRotate = false;
    if (collide(current.shape, current.x, current.y)) endGame();
  }
  holdUsed = true;
  drawHold();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  comboEl.textContent = combo >= 2 ? `x${combo}` : '—';
  b2bEl.classList.toggle('active', b2b);
  soundEl.textContent = muted ? 'OFF' : 'ON';
  updatePowerHUD();
}

function updatePowerHUD() {
  if (freezeLeft > 0) {
    powerEl.textContent = 'CONGELADO';
    powerInfoEl.textContent = `${Math.ceil(freezeLeft / 1000)} s`;
  } else if (current && current.power) {
    powerEl.textContent = POWERS[current.power].name;
    powerInfoEl.textContent = 'en juego';
  } else if (next && next.power) {
    powerEl.textContent = POWERS[next.power].name;
    powerInfoEl.textContent = 'siguiente pieza';
  } else {
    powerEl.textContent = '—';
    powerInfoEl.textContent = `en ${nextPowerAt - lines} líneas`;
  }
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = document.documentElement.dataset.theme === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
  drawPowerMarks(ctx, current, current.x, current.y, BLOCK);

  drawPopups();
}

// Borde brillante y letra del power-up sobre cada celda de la pieza
function drawPowerMarks(context, piece, ox, oy, size, alpha) {
  if (!piece || !piece.power) return;
  const pw = POWERS[piece.power];
  context.save();
  context.globalAlpha = alpha ?? 1;
  context.strokeStyle = pw.color;
  context.fillStyle = '#111';
  context.lineWidth = 2;
  context.shadowColor = pw.color;
  context.shadowBlur = 8;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `bold ${Math.round(size * 0.55)}px "Courier New", monospace`;
  for (let r = 0; r < piece.shape.length; r++)
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (!piece.shape[r][c]) continue;
      const x = (ox + c) * size, y = (oy + r) * size;
      context.strokeRect(x + 2, y + 2, size - 4, size - 4);
      context.fillText(pw.letter, x + size / 2, y + size / 2 + 1);
    }
  context.restore();
}

// Textos flotantes: suben y se desvanecen
function drawPopups() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  popups.forEach((p, i) => {
    const k = p.age / POPUP_MS;
    const y = canvas.height * 0.4 + i * 30 - k * 40;
    ctx.globalAlpha = 1 - k;
    ctx.strokeText(p.text, canvas.width / 2, y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, canvas.width / 2, y);
  });
  ctx.restore();
}

// Dibuja una pieza centrada en una vista previa 4×4 de 30 px
function drawPreview(context, piece, alpha) {
  const NB = 30;
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  if (!piece) return;
  const shape = piece.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(context, offX + c, offY + r, shape[r][c], NB, alpha);
  drawPowerMarks(context, piece, offX, offY, NB, alpha);
}

function drawNext() {
  drawPreview(nextCtx, next);
}

function drawHold() {
  const piece = hold === null ? null : makePiece(hold);
  if (piece) piece.power = holdPower;
  drawPreview(holdCtx, piece, holdUsed ? 0.3 : 1);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  if (freezeLeft > 0) {
    freezeLeft = Math.max(0, freezeLeft - dt);
    updatePowerHUD();
  } else {
    dropAccum += dt;
  }
  updatePopups(dt);
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      lastMoveRotate = false;
    } else {
      lockPiece();
      if (gameOver) return;
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  lastTime = performance.now();
  hold = null;
  holdPower = undefined;
  holdUsed = false;
  powerPending = false;
  nextPowerAt = POWER_EVERY;
  freezeLeft = 0;
  combo = 0;
  b2b = false;
  rewardPending = false;
  lastMoveRotate = false;
  popups = [];
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) { current.x--; lastMoveRotate = false; }
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) { current.x++; lastMoveRotate = false; }
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      holdPiece();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

function applyTheme(theme) {
  const light = theme === 'light';
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  themeBtn.setAttribute('aria-pressed', String(light));
  themeBtn.textContent = light ? '☾ Tema oscuro' : '☀ Tema claro';
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
  // El loop se detiene en pausa/game over: redibujar a mano
  if (current) { draw(); drawNext(); drawHold(); }
}

themeBtn.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  applyTheme(theme);
  themeBtn.blur(); // evita que Espacio vuelva a activar el botón
});

try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

let savedTheme = 'dark';
try { savedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) {}
applyTheme(savedTheme);

init();
