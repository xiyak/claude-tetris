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
  '#78909c', // piedra: bloques fijos y basura de los modos desafío (no es pieza)
];

// ---- Skins: paleta (mismo contrato que COLORS: índice = tipo 1–13, 0 = null) y forma de pintar cada celda ----
// drawCell(context, px, py, size, color, alpha) recibe la esquina en píxeles de la celda
function drawRetroCell(context, px, py, size, color, alpha) {
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = document.documentElement.dataset.theme === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)';
  context.fillRect(px + 1, py + 1, size - 2, 4);
}

function drawNeonCell(context, px, py, size, color, alpha) {
  const lw = Math.max(1, Math.round(size / 15));
  context.globalAlpha = alpha * 0.25;
  context.fillStyle = color;
  context.fillRect(px + 2, py + 2, size - 4, size - 4);
  context.globalAlpha = alpha;
  context.shadowColor = color;
  context.shadowBlur = Math.max(4, size / 3);
  context.strokeStyle = color;
  context.lineWidth = lw;
  context.strokeRect(px + 2 + lw / 2, py + 2 + lw / 2, size - 4 - lw, size - 4 - lw);
  context.shadowBlur = 0;
  context.fillRect(px + size / 2 - lw, py + size / 2 - lw, lw * 2, lw * 2);
}

// Rectángulo con esquinas redondeadas trazado a mano (sin depender de roundRect)
function roundedPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function drawPastelCell(context, px, py, size, color, alpha) {
  const r = Math.max(2, size / 5);
  context.globalAlpha = alpha;
  context.fillStyle = color;
  roundedPath(context, px + 1.5, py + 1.5, size - 3, size - 3, r);
  context.fill();
  context.lineWidth = Math.max(1, size / 20);
  // en tema claro un contorno oscuro suave separa los colores pálidos del fondo crema
  context.strokeStyle = document.documentElement.dataset.theme === 'light' ? 'rgba(60,50,70,0.28)' : 'rgba(255,255,255,0.7)';
  context.stroke();
  if (alpha < 0.3) {
    // ghost: el color pastel casi desaparece con alpha bajo, se añade un contorno visible
    context.globalAlpha = 0.8;
    context.strokeStyle = color;
    context.stroke();
    return;
  }
  context.fillStyle = 'rgba(255,255,255,0.45)';
  roundedPath(context, px + size * 0.22, py + size * 0.18, size * 0.32, size * 0.16, size * 0.08);
  context.fill();
}

function drawPixelCell(context, px, py, size, color, alpha) {
  const u = Math.max(1, Math.floor(size / 10)); // tamaño de un "píxel" de la textura
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.fillRect(px, py, size, size);
  // bisel: luz arriba/izquierda, sombra abajo/derecha
  context.fillStyle = 'rgba(255,255,255,0.45)';
  context.fillRect(px, py, size - u, u);
  context.fillRect(px, py, u, size - u);
  context.fillStyle = 'rgba(0,0,0,0.4)';
  context.fillRect(px + u, py + size - u, size - u, u);
  context.fillRect(px + size - u, py + u, u, size - u);
  // trama interior en damero cada 3 píxeles
  context.fillStyle = 'rgba(0,0,0,0.15)';
  for (let yy = 2 * u; yy < size - 2 * u; yy += 3 * u)
    for (let xx = 2 * u + ((yy / u) % 2 ? u : 0); xx < size - 2 * u; xx += 3 * u)
      context.fillRect(px + xx, py + yy, u, u);
  context.fillStyle = 'rgba(255,255,255,0.6)';
  context.fillRect(px + 2 * u, py + 2 * u, u, u);
}

const SKINS = {
  retro: { name: 'Retro', colors: COLORS, drawCell: drawRetroCell },
  neon: {
    name: 'Neon',
    colors: [null, '#00f0ff', '#fff200', '#d400ff', '#39ff14', '#ff0844', '#2979ff', '#ff8c00',
      '#ff2bd6', '#00ffc3', '#c6ff00', '#e0e0ff', '#ff6e40', '#5c6b80'],
    drawCell: drawNeonCell,
    markText: '#fff', // la celda es casi negra: la letra del power-up va en blanco
  },
  pastel: {
    name: 'Pastel',
    colors: [null, '#a8e6f0', '#fff1a8', '#d9c2f0', '#bfe8c4', '#f7b8b8', '#bcd4f6', '#ffd3a8',
      '#f9c4dc', '#b5e3dc', '#e6efb0', '#dde3e8', '#d8c7bd', '#b9c2cb'],
    drawCell: drawPastelCell,
  },
  pixel: {
    name: 'Pixel art',
    colors: [null, '#29b6f6', '#fdd835', '#8e24aa', '#43a047', '#e53935', '#1e88e5', '#fb8c00',
      '#d81b60', '#00897b', '#c0ca33', '#9e9e9e', '#8d6e63', '#607d8b'],
    drawCell: drawPixelCell,
  },
};
const SKIN_KEYS = Object.keys(SKINS);
let skin = 'retro';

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
const STONE = 13; // solo celda de tablero: no tiene entrada en PIECES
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

// Habilidades: se activan con la barra de energía llena (tecla E)
const ENERGY_MAX = 100;
const ENERGY_PER_LINE = 10;
const QUEUE_SIZE = 4;        // piezas tras NEXT: NEXT + 4 = 5 visibles con la habilidad
const PREVIEW_MS = 30000;
const SLOW_MS = 10000;
const ABILITIES = ['preview', 'swap', 'slow', 'undo', 'hold'];

// Modos de juego. goalLines: líneas para ganar; timeLimit: ms para lograrlo;
// survive: ms a aguantar; garbageEvery: ms entre filas de basura;
// stones: tablero con piedras a eliminar; invisible: bloques asentados ocultos;
// reverseFromLevel: nivel desde el que la rotación es antihoraria.
const MODES = {
  classic:   { name: 'CLÁSICO', desc: 'Sin objetivo, juega hasta el final' },
  sprint:    { name: 'SPRINT 40', desc: '40 líneas en 2 minutos', goalLines: 40, timeLimit: 120000 },
  garbage:   { name: 'BASURA', desc: 'Sobrevive 2 min; sube basura cada 10 s', survive: 120000, garbageEvery: 10000 },
  stones:    { name: 'BLOQUES FIJOS', desc: 'Elimina todas las piedras del tablero', stones: true },
  invisible: { name: 'INVISIBLE', desc: 'Piezas ocultas al asentarse · 20 líneas', goalLines: 20, invisible: true },
  reverse:   { name: 'ROTACIÓN INVERSA', desc: 'Antihoraria desde nivel 3 · 30 líneas', goalLines: 30, reverseFromLevel: 3 },
};
const MODE_KEYS = Object.keys(MODES);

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
const skinBtn = document.getElementById('skin-toggle');
const comboEl = document.getElementById('combo');
const b2bEl = document.getElementById('b2b');
const soundEl = document.getElementById('sound');
const powerEl = document.getElementById('power');
const powerInfoEl = document.getElementById('power-info');
const energyFillEl = document.getElementById('energy-fill');
const energyInfoEl = document.getElementById('energy-info');
const queueSection = document.getElementById('queue-section');
const queueCanvas = document.getElementById('queue-canvas');
const queueCtx = queueCanvas.getContext('2d');
const abilityMenu = document.getElementById('ability-menu');
const modeMenu = document.getElementById('mode-menu');
const modeBar = document.getElementById('mode-bar');
const pauseMenu = document.getElementById('pause-menu');
const pauseControls = document.getElementById('pause-controls');
const pauseControlsBtn = document.getElementById('pause-controls-btn');
const startLevelEl = document.getElementById('start-level');

const THEME_KEY = 'tetris-theme';
const SKIN_KEY = 'tetris-skin';
const MUTE_KEY = 'tetris-muted';
const START_LEVEL_KEY = 'tetris-start-level';
const MAX_START_LEVEL = 10;
let gridColor = '#22222e';

let board, current, next, hold, holdUsed, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
// combo: locks consecutivos que limpian líneas; b2b: el último clear fue Tetris o T-spin
let combo, b2b, lastMoveRotate, popups, rewardPending;
// holdPower: power-up de la pieza reservada; freezeLeft: ms de caída congelada restantes
let holdPower, powerPending, nextPowerAt, freezeLeft;
// upcoming: piezas tras next; snapshot: estado previo al último lock (para deshacer)
let energy, upcoming, previewLeft, slowLeft, snapshot, menuOpen;
// mode: clave de MODES; modeTime: ms jugados; modeMenuOpen: selector de modo visible
let mode = 'classic', modeTime, garbageAccum, modeMenuOpen = false;
let muted = false;
// startLevel: nivel inicial elegido (menú de pausa, guardado en localStorage), se aplica en init();
// gameStartLevel: el de la partida en curso (cambiar startLevel no la altera)
let startLevel = 1, gameStartLevel = 1;
let audioCtx = null;
// maxCombo: mejor combo de la partida; pendingRecord: récord a la espera de nombre;
// recordIdx: fila de la tabla a resaltar (récord guardado en esta partida), -1 si ninguna
let maxCombo = 0, pendingRecord = null, recordIdx = -1;

// ---- Récords (localStorage) ----
const RECORDS_KEY = 'tetris-records';
const BESTS_KEY = 'tetris-bests';
const RECORDS_MAX = 5;
const NAME_MAX = 12;
const recordsEl = document.getElementById('records');
const recordMsg = document.getElementById('record-msg');
const recordForm = document.getElementById('record-form');
const recordName = document.getElementById('record-name');
const recordsBody = document.getElementById('records-body');
const recordsBests = document.getElementById('records-bests');
const recordsResetBtn = document.getElementById('records-reset');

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

function reverseRotation() {
  const from = MODES[mode].reverseFromLevel;
  return !!from && level >= from;
}

function tryRotate() {
  const rotated = reverseRotation()
    ? rotateCW(rotateCW(rotateCW(current.shape))) // antihoraria = 3 giros horarios
    : rotateCW(current.shape);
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

function levelInterval(lv) {
  return Math.max(100, 1000 - (lv - 1) * 90);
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
    level = Math.max(gameStartLevel, Math.floor(lines / 10) + 1);
    dropInterval = levelInterval(level);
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
      addPopup('T-SPIN', SKINS[skin].colors[3]);
      sfx(330, 0.12);
    }
    return;
  }
  combo++;
  maxCombo = Math.max(maxCombo, combo);
  energy = Math.min(ENERGY_MAX, energy + cleared * ENERGY_PER_LINE + Math.max(0, combo - 1) * 5);
  let base = tspin ? TSPIN_SCORES[cleared] : LINE_SCORES[cleared];
  const difficult = cleared === 4 || tspin;
  if (difficult && b2b) {
    base *= 1.5;
    addPopup('B2B', '#ffd54f');
  }
  b2b = difficult;
  score += Math.round(base * level * Math.max(1, combo));

  if (tspin) addPopup(`T-SPIN ${['', 'SINGLE', 'DOUBLE', 'TRIPLE'][cleared]}`, SKINS[skin].colors[3]);
  else if (cleared === 4) {
    addPopup('TETRIS', SKINS[skin].colors[1]);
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
  const dropScore = (gy - current.y) * 2;
  current.y = gy;
  lockPiece(dropScore);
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

// dropScore: puntos del hard drop, sumados tras el snapshot para que deshacer los revierta
function lockPiece(dropScore = 0) {
  snapshot = takeSnapshot();
  score += dropScore;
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
      const present = [...new Set(board.flat().filter(v => v && v !== STONE))];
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
  if (rewardPending) {
    next = makePiece(SINGLE); // la recompensa se cuela delante de la cola
  } else {
    next = upcoming.shift();
    upcoming.push(randomPiece());
  }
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
  drawQueue();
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
  updateEnergyHUD();
}

function updateEnergyHUD() {
  energyFillEl.style.width = `${(energy / ENERGY_MAX) * 100}%`;
  energyFillEl.classList.toggle('full', energy >= ENERGY_MAX);
  const status = [];
  if (previewLeft > 0) status.push(`VER 5: ${Math.ceil(previewLeft / 1000)} s`);
  if (slowLeft > 0) status.push(`LENTO: ${Math.ceil(slowLeft / 1000)} s`);
  if (!status.length) status.push(energy >= ENERGY_MAX ? 'Pulsa E' : `${energy}%`);
  energyInfoEl.textContent = status.join(' · ');
  queueSection.classList.toggle('hidden', !(previewLeft > 0));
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

// Delega en la skin activa; la skin restaura el estado del contexto que toque
function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const s = SKINS[skin];
  s.drawCell(context, x * size, y * size, size, s.colors[colorIndex], alpha ?? 1);
  context.globalAlpha = 1;
  context.shadowBlur = 0;
  context.shadowColor = 'transparent';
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

  // board (oculto en modo invisible hasta el final de la partida)
  if (!MODES[mode].invisible || gameOver)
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
  context.fillStyle = SKINS[skin].markText || '#111';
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

// Las 4 piezas tras NEXT en una tira de minivistas 4×4 (celdas de 10 px)
function drawQueue() {
  const QB = 10;
  queueCtx.clearRect(0, 0, queueCanvas.width, queueCanvas.height);
  if (!(previewLeft > 0)) return;
  upcoming.forEach((piece, i) => {
    const qx = i * 4, qy = 0;
    const shape = piece.shape;
    const offX = qx + Math.floor((4 - shape[0].length) / 2);
    const offY = qy + Math.floor((4 - shape.length) / 2);
    for (let r = 0; r < shape.length; r++)
      for (let c = 0; c < shape[r].length; c++)
        drawBlock(queueCtx, offX + c, offY + r, shape[r][c], QB);
  });
}

// ---- Habilidades ----
function clonePiece(p) {
  return p && { ...p, shape: p.shape.map(row => [...row]) };
}

function takeSnapshot() {
  return {
    board: board.map(row => [...row]),
    current: makePiece(current.type), power: current.power,
    next: clonePiece(next), upcoming: upcoming.map(clonePiece),
    hold, holdPower, score, lines, level, dropInterval, combo, b2b,
    rewardPending, powerPending, nextPowerAt,
  };
}

function openAbilityMenu() {
  if (energy < ENERGY_MAX) return;
  menuOpen = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'HABILIDAD';
  overlayScore.textContent = 'Elige 1–5 · Esc para cancelar';
  abilityMenu.classList.remove('hidden');
  pauseMenu.classList.add('hidden');
  restartBtn.classList.add('hidden');
  overlay.classList.remove('hidden');
}

function closeAbilityMenu() {
  menuOpen = false;
  abilityMenu.classList.add('hidden');
  restartBtn.classList.remove('hidden');
  resume();
}

// Devuelve true si la habilidad se aplicó (y gasta la energía)
function useAbility(name) {
  switch (name) {
    case 'preview':
      previewLeft = PREVIEW_MS;
      drawQueue();
      break;
    case 'swap': {
      const options = [];
      for (let t = 1; t < PIECES.length; t++) if (t !== current.type && t !== SINGLE) options.push(t);
      options.sort(() => Math.random() - 0.5);
      const fit = options.map(t => ({ ...makePiece(t), x: current.x, y: current.y, power: current.power }))
        .find(p => !collide(p.shape, p.x, p.y));
      if (!fit) return false;
      current = fit;
      lastMoveRotate = false;
      break;
    }
    case 'slow':
      slowLeft = SLOW_MS;
      break;
    case 'undo': {
      if (!snapshot) return false;
      const s = snapshot;
      board = s.board; current = s.current; current.power = s.power;
      next = s.next; upcoming = s.upcoming; hold = s.hold; holdPower = s.holdPower;
      score = s.score; lines = s.lines; level = s.level; dropInterval = s.dropInterval;
      combo = s.combo; b2b = s.b2b; rewardPending = s.rewardPending;
      powerPending = s.powerPending; nextPowerAt = s.nextPowerAt;
      holdUsed = false;
      snapshot = null; // solo un nivel de deshacer
      drawNext(); drawQueue();
      break;
    }
    case 'hold':
      if (!holdUsed) return false;
      holdUsed = false;
      break;
  }
  drawHold();
  return true;
}

function chooseAbility(i) {
  const name = ABILITIES[i];
  if (!name) return;
  if (useAbility(name)) {
    energy = 0;
    addPopup(abilityMenu.children[i].dataset.name, '#90caf9');
    sfx(880, 0.1); sfx(1320, 0.12, 0.08);
  } else {
    addPopup('NO DISPONIBLE', '#e57373');
  }
  closeAbilityMenu();
  updateHUD();
}

// win: objetivo del modo cumplido; reason: título alternativo de derrota
function endGame(win = false, reason = 'GAME OVER') {
  gameOver = true;
  cancelAnimationFrame(animId);
  draw(); // revela el tablero en modo invisible
  overlayTitle.textContent = win ? '¡OBJETIVO CUMPLIDO!' : reason;
  overlayTitle.classList.toggle('win', win);
  const time = MODES[mode].timeLimit || MODES[mode].survive ? ` · Tiempo: ${formatTime(modeTime)}` : '';
  overlayScore.textContent = `${MODES[mode].name} · Puntuación: ${score.toLocaleString()}${time}`;
  registerGame();
  showModeMenu();
  // Enfoca fuera del keydown en curso: si no, la tecla que terminó la partida se escribiría en el campo
  if (pendingRecord) setTimeout(() => { if (pendingRecord && modeMenuOpen) recordName.focus(); });
}

// ---- Récords ----
function validRecord(r) {
  return r && typeof r === 'object' && typeof r.name === 'string' &&
    Number.isFinite(r.score) && r.score > 0;
}

// Top ordenado desc por puntuación; JSON corrupto o ilegible → lista vacía
function loadRecords() {
  try {
    const list = JSON.parse(localStorage.getItem(RECORDS_KEY));
    if (!Array.isArray(list)) return [];
    return list.filter(validRecord).sort((a, b) => b.score - a.score).slice(0, RECORDS_MAX);
  } catch (e) {
    return [];
  }
}

function saveRecords(list) {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

// Históricos que no dependen del top 5: mejor combo y máximo de líneas
function loadBests() {
  const bests = { bestCombo: 0, maxLines: 0 };
  try {
    const b = JSON.parse(localStorage.getItem(BESTS_KEY));
    if (b && typeof b === 'object') {
      if (Number.isFinite(b.bestCombo) && b.bestCombo > 0) bests.bestCombo = b.bestCombo;
      if (Number.isFinite(b.maxLines) && b.maxLines > 0) bests.maxLines = b.maxLines;
    }
  } catch (e) {}
  return bests;
}

function qualifies(points) {
  const list = loadRecords();
  return points > 0 && (list.length < RECORDS_MAX || points > list[list.length - 1].score);
}

// Al terminar la partida: actualiza históricos y, si entra en el top, pide el nombre
function registerGame() {
  const bests = loadBests();
  bests.bestCombo = Math.max(bests.bestCombo, maxCombo);
  bests.maxLines = Math.max(bests.maxLines, lines);
  try { localStorage.setItem(BESTS_KEY, JSON.stringify(bests)); } catch (e) {}
  recordIdx = -1;
  pendingRecord = qualifies(score)
    ? { name: '', score, lines, combo: maxCombo, mode, date: new Date().toISOString() }
    : null;
  recordName.value = '';
  recordForm.classList.toggle('hidden', !pendingRecord);
  recordMsg.textContent = '¡NUEVO RÉCORD! Tu nombre:';
  recordMsg.classList.toggle('hidden', !pendingRecord);
}

// Guarda el récord pendiente una sola vez por partida
function saveRecord() {
  if (!pendingRecord) return;
  const rec = pendingRecord;
  pendingRecord = null;
  rec.name = recordName.value.trim().slice(0, NAME_MAX) || 'Anónimo';
  const list = loadRecords();
  list.push(rec);
  list.sort((a, b) => b.score - a.score);
  recordIdx = list.indexOf(rec);
  // Otra pestaña pudo llenar el top mientras se escribía el nombre
  if (recordIdx >= RECORDS_MAX) recordIdx = -1;
  if (recordIdx >= 0 && !saveRecords(list.slice(0, RECORDS_MAX))) recordIdx = -2;
  recordForm.classList.add('hidden');
  recordMsg.textContent = recordIdx >= 0 ? `¡NUEVO RÉCORD! Puesto ${recordIdx + 1}`
    : recordIdx === -1 ? 'Ya no entra en el top 5' : 'No se pudo guardar el récord';
  recordIdx = Math.max(recordIdx, -1);
  recordName.blur(); // dígitos y Enter vuelven a elegir modo / repetir
  renderRecords();
}

function renderRecords() {
  const list = loadRecords();
  recordsBody.replaceChildren();
  for (let i = 0; i < RECORDS_MAX; i++) {
    const r = list[i];
    const tr = document.createElement('tr');
    if (r && i === recordIdx) tr.className = 'highlight';
    const cells = r
      ? [i + 1, r.name, r.score.toLocaleString(), r.lines, r.combo >= 2 ? `x${r.combo}` : '—', MODES[r.mode] ? MODES[r.mode].name : '—']
      : [i + 1, '—', '', '', '', ''];
    for (const text of cells) {
      const td = document.createElement('td');
      td.textContent = String(text); // textContent: el nombre nunca se interpreta como HTML
      tr.appendChild(td);
    }
    recordsBody.appendChild(tr);
  }
  const b = loadBests();
  recordsBests.textContent = `Mejor combo: ${b.bestCombo >= 2 ? `x${b.bestCombo}` : '—'} · Líneas máx.: ${b.maxLines}`;
}

function resetRecords() {
  if (!confirm('¿Borrar todos los récords?')) return;
  try {
    localStorage.removeItem(RECORDS_KEY);
    localStorage.removeItem(BESTS_KEY);
  } catch (e) {}
  recordIdx = -1;
  renderRecords();
}

// ---- Modos desafío ----
function formatTime(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

function countStones() {
  return board.flat().filter(v => v === STONE).length;
}

// Piedras en las 8 filas inferiores: cada fila con al menos una piedra y un hueco
function placeStones() {
  for (let r = ROWS - 8; r < ROWS; r++) {
    do {
      board[r] = Array.from({ length: COLS }, () => (Math.random() < 0.45 ? STONE : 0));
    } while (board[r].every(v => v) || board[r].every(v => !v));
  }
}

// Sube el tablero una fila y añade basura con un hueco abajo
function addGarbageRow() {
  if (board[0].some(v => v)) { endGame(false, 'DESBORDADO'); return; }
  const hole = Math.floor(Math.random() * COLS);
  board.shift();
  board.push(Array.from({ length: COLS }, (_, c) => (c === hole ? 0 : STONE)));
  if (collide(current.shape, current.x, current.y)) current.y--;
  if (collide(current.shape, current.x, current.y)) endGame(false, 'DESBORDADO');
  sfx(150, 0.15);
}

function modeTick(dt) {
  const m = MODES[mode];
  modeTime += dt;
  if (m.garbageEvery) {
    garbageAccum += dt;
    if (garbageAccum >= m.garbageEvery) {
      garbageAccum -= m.garbageEvery;
      addGarbageRow();
    }
  }
}

// Comprueba victoria o derrota por tiempo; devuelve true si la partida terminó
function checkModeEnd() {
  if (gameOver) return true;
  const m = MODES[mode];
  let win = false;
  if (m.goalLines && lines >= m.goalLines) win = true;
  if (m.survive && modeTime >= m.survive) win = true;
  if (m.stones && countStones() === 0) win = true;
  if (win) {
    sfx(523, 0.15); sfx(659, 0.15, 0.12); sfx(784, 0.3, 0.24);
    endGame(true);
    return true;
  }
  if (m.timeLimit && modeTime >= m.timeLimit) {
    endGame(false, 'TIEMPO AGOTADO');
    return true;
  }
  return false;
}

function updateModeHUD() {
  const m = MODES[mode];
  const parts = [m.name];
  if (m.goalLines) parts.push(`${Math.min(lines, m.goalLines)}/${m.goalLines} líneas`);
  if (m.timeLimit) parts.push(formatTime(m.timeLimit - modeTime));
  if (m.survive) parts.push(`aguanta ${formatTime(m.survive - modeTime)}`);
  if (m.garbageEvery) parts.push(`basura en ${Math.ceil((m.garbageEvery - garbageAccum) / 1000)} s`);
  if (m.stones) parts.push(`quedan ${countStones()} piedras`);
  if (m.reverseFromLevel) parts.push(reverseRotation() ? '↺ antihoraria' : `↻ horaria hasta nivel ${m.reverseFromLevel}`);
  const text = parts.join(' · ');
  if (modeBar.textContent !== text) modeBar.textContent = text;
}

function buildModeMenu() {
  MODE_KEYS.forEach((key, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mode-btn';
    btn.innerHTML = `<kbd>${i + 1}</kbd><span><strong>${MODES[key].name}</strong><small>${MODES[key].desc}</small></span>`;
    btn.addEventListener('click', () => { btn.blur(); init(key); });
    modeMenu.appendChild(btn);
  });
}

// Selector de modo: al cargar la página y al terminar una partida
function showModeMenu() {
  modeMenuOpen = true;
  cancelAnimationFrame(animId);
  modeMenu.classList.remove('hidden');
  pauseMenu.classList.add('hidden');
  renderRecords();
  recordsEl.classList.remove('hidden');
  restartBtn.classList.toggle('hidden', !gameOver);
  overlay.classList.remove('hidden');
}

// Reanuda el loop tras pausa o menú de habilidades
function resume() {
  overlay.classList.add('hidden');
  lastTime = performance.now();
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

function togglePause() {
  if (gameOver || menuOpen || modeMenuOpen) return;
  paused = !paused;
  if (!paused) {
    pauseMenu.classList.add('hidden');
    restartBtn.classList.remove('hidden');
    dropAccum = 0; // la pieza no cae de golpe al volver
    resume();
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    pauseMenu.classList.remove('hidden');
    restartBtn.classList.add('hidden');
    overlay.classList.remove('hidden');
  }
}

// Teclas aceptadas con el menú de pausa abierto; el resto se ignora
function pauseKey(code) {
  switch (code) {
    case 'KeyP':
    case 'Escape':
    case 'Enter':
      togglePause();
      break;
    case 'KeyR':
      init(mode);
      break;
    case 'KeyH':
      togglePauseControls();
      break;
    case 'ArrowLeft':
    case 'ArrowDown':
    case 'Minus':
    case 'NumpadSubtract':
      setStartLevel(startLevel - 1);
      break;
    case 'ArrowRight':
    case 'ArrowUp':
    case 'Equal':
    case 'NumpadAdd':
      setStartLevel(startLevel + 1);
      break;
    case 'KeyM':
      toggleMute();
      break;
  }
}

function togglePauseControls() {
  const show = pauseControls.classList.toggle('hidden') === false;
  pauseControlsBtn.setAttribute('aria-expanded', String(show));
}

// Nivel inicial de la próxima partida (1–MAX_START_LEVEL), persistido
function setStartLevel(lv) {
  startLevel = Math.min(MAX_START_LEVEL, Math.max(1, Math.floor(Number(lv)) || 1));
  startLevelEl.textContent = startLevel;
  try { localStorage.setItem(START_LEVEL_KEY, String(startLevel)); } catch (e) {}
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
  if (previewLeft > 0 || slowLeft > 0) {
    const hadPreview = previewLeft > 0;
    previewLeft = Math.max(0, previewLeft - dt);
    slowLeft = Math.max(0, slowLeft - dt);
    if (hadPreview && !previewLeft) drawQueue();
    updateEnergyHUD();
  }
  updatePopups(dt);
  modeTick(dt);
  if (checkModeEnd()) return;
  if (dropAccum >= (slowLeft > 0 ? dropInterval * 2 : dropInterval)) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      lastMoveRotate = false;
    } else {
      lockPiece();
      if (gameOver) return;
    }
  }
  updateModeHUD();
  draw();
  animId = requestAnimationFrame(loop);
}

function init(modeKey = mode) {
  mode = modeKey;
  modeTime = 0;
  garbageAccum = 0;
  modeMenuOpen = false;
  modeMenu.classList.add('hidden');
  saveRecord(); // récord sin confirmar: se guarda con el nombre escrito o «Anónimo»
  recordsEl.classList.add('hidden');
  recordForm.classList.add('hidden');
  recordMsg.classList.add('hidden');
  recordIdx = -1;
  maxCombo = 0;
  overlayTitle.classList.remove('win');
  board = createBoard();
  if (MODES[mode].stones) placeStones();
  score = 0;
  lines = 0;
  // Rotación inversa depende del nivel: siempre empieza en 1
  gameStartLevel = MODES[mode].reverseFromLevel ? 1 : startLevel;
  level = gameStartLevel;
  paused = false;
  gameOver = false;
  dropInterval = levelInterval(level);
  dropAccum = 0;
  lastTime = performance.now();
  hold = null;
  holdPower = undefined;
  holdUsed = false;
  powerPending = false;
  nextPowerAt = POWER_EVERY;
  freezeLeft = 0;
  energy = 0;
  previewLeft = 0;
  slowLeft = 0;
  snapshot = null;
  menuOpen = false;
  abilityMenu.classList.add('hidden');
  pauseMenu.classList.add('hidden');
  restartBtn.classList.remove('hidden');
  upcoming = Array.from({ length: QUEUE_SIZE }, randomPiece);
  combo = 0;
  b2b = false;
  rewardPending = false;
  lastMoveRotate = false;
  popups = [];
  next = randomPiece();
  spawn();
  updateHUD();
  updateModeHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  // Las teclas escritas en un campo de texto (nombre del récord) no son del juego
  if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (modeMenuOpen) {
    const i = /^Digit[1-9]$/.test(e.code) ? Number(e.code.slice(5)) - 1 : -1;
    if (MODE_KEYS[i]) init(MODE_KEYS[i]);
    else if (e.code === 'Enter' && gameOver) init(mode);
    return;
  }
  if (menuOpen) {
    if (e.code === 'Escape') closeAbilityMenu();
    else if (/^Digit[1-5]$/.test(e.code)) chooseAbility(Number(e.code.slice(5)) - 1);
    return;
  }
  if (paused) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.code)) e.preventDefault();
    pauseKey(e.code);
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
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
    case 'KeyE':
      openAbilityMenu();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      holdPiece();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', () => { restartBtn.blur(); init(mode); });

// Botones del menú de pausa: blur() para que Espacio/Enter no los reactiven
[
  ['pause-resume', () => togglePause()],
  ['pause-restart', () => init(mode)],
  ['pause-controls-btn', togglePauseControls],
  ['start-level-down', () => setStartLevel(startLevel - 1)],
  ['start-level-up', () => setStartLevel(startLevel + 1)],
].forEach(([id, fn]) => {
  const btn = document.getElementById(id);
  btn.addEventListener('click', () => { btn.blur(); fn(); });
});
recordName.addEventListener('keydown', e => {
  if (e.isComposing || e.keyCode === 229) return; // Enter que confirma una composición IME
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); saveRecord(); }
  else if (e.code === 'Escape') recordName.blur();
});
document.getElementById('record-save').addEventListener('click', e => { e.currentTarget.blur(); saveRecord(); });
recordsResetBtn.addEventListener('click', () => { recordsResetBtn.blur(); resetRecords(); });

function applyTheme(theme) {
  const light = theme === 'light';
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  themeBtn.setAttribute('aria-pressed', String(light));
  themeBtn.textContent = light ? '☾ Tema oscuro' : '☀ Tema claro';
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
  // El loop se detiene en pausa/game over: redibujar a mano
  if (current) { draw(); drawNext(); drawHold(); drawQueue(); }
}

themeBtn.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  applyTheme(theme);
  themeBtn.blur(); // evita que Espacio vuelva a activar el botón
});

// La skin cambia paleta y forma de las celdas; el fondo/rejilla salen de CSS vía data-skin
function applySkin(name) {
  skin = SKIN_KEYS.includes(name) ? name : 'retro';
  if (skin === 'retro') delete document.documentElement.dataset.skin;
  else document.documentElement.dataset.skin = skin;
  skinBtn.textContent = `◆ Skin: ${SKINS[skin].name}`;
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
  // El loop se detiene en pausa/game over: redibujar a mano
  if (current) { draw(); drawNext(); drawHold(); drawQueue(); }
}

skinBtn.addEventListener('click', () => {
  const name = SKIN_KEYS[(SKIN_KEYS.indexOf(skin) + 1) % SKIN_KEYS.length];
  try { localStorage.setItem(SKIN_KEY, name); } catch (e) {}
  applySkin(name);
  skinBtn.blur(); // evita que Espacio vuelva a activar el botón
});

let savedSkin = 'retro';
try { savedSkin = localStorage.getItem(SKIN_KEY) || 'retro'; } catch (e) {}
applySkin(savedSkin);

try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

let savedStartLevel = 1;
try { savedStartLevel = localStorage.getItem(START_LEVEL_KEY) || 1; } catch (e) {}
setStartLevel(savedStartLevel);

let savedTheme = 'dark';
try { savedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) {}
applyTheme(savedTheme);

buildModeMenu();
init('classic');
// Arranca con el selector de modo; la partida empieza al elegir uno
overlayTitle.textContent = 'ELIGE MODO';
overlayScore.textContent = 'Pulsa 1–6 o haz clic';
showModeMenu();
