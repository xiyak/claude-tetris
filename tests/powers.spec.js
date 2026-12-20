import { test, expect } from './fixtures.js';

test('cada 5 líneas la siguiente pieza trae un power-up', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    lines = 4;
    board[19] = T.row([3, 4, 5, 6]);
    board[18][0] = 2;
    current = makePiece(1);
    hardDrop();
    return { lines, power: next.power, nextPowerAt, valid: POWER_KEYS.includes(next.power), hud: powerEl.textContent };
  });
  expect(r.lines).toBe(5);
  expect(r.valid).toBe(true);
  expect(r.nextPowerAt).toBe(10);
  expect(r.hud).not.toBe('—');
});

test('bomba: destruye el área 3×3 alrededor del centro de la pieza', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    for (let y = 14; y < ROWS; y++) board[y] = T.row([4, 5], 6);
    current = makePiece(2); current.x = 4; current.power = 'bomb';
    hardDrop();
    // La O aterriza en las filas 18-19 y la bomba vacía sus cols 4-6 antes de limpiar líneas
    return { lines, rows: [board[18].join(''), board[19].join('')], total: T.count() };
  });
  expect(r).toEqual({ lines: 0, rows: ['6666000666', '6666000666'], total: 4 * 8 + 2 * 7 });
});

test('rayo: limpia la fila y la columna del centro', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    for (let y = 15; y < ROWS; y++) board[y] = T.row([9], 6);
    current = makePiece(11); current.x = 9; current.power = 'ray';
    hardDrop();
    return { col9: board.map(row => row[9]).every(v => !v), row19: board[19].every(v => !v), total: T.count() };
  });
  expect(r).toEqual({ col9: true, row19: true, total: 36 });
});

test('tinte: elimina un color entero y compacta las columnas', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    board[19][0] = 4; board[18][0] = 5; board[17][0] = 4;
    board[19][2] = 5;
    current = makePiece(11); current.x = 9; current.power = 'tint';
    const before = [4, 5, 11];
    hardDrop();
    const present = [...new Set(board.flat().filter(Boolean))];
    const compact = board[0].every((_, c) => {
      let seen = false;
      for (let y = 0; y < ROWS; y++) { if (board[y][c]) seen = true; else if (seen) return false; }
      return true;
    });
    return { removed: before.filter(c => !present.includes(c)).length, compact };
  });
  expect(r).toEqual({ removed: 1, compact: true });
});

test('gravedad: compacta los huecos de cada columna', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    board[19][0] = 1; board[15][1] = 2; board[10][2] = 3;
    current = makePiece(11); current.x = 9; current.power = 'gravity';
    hardDrop();
    return { row19: board[19], above: board.slice(0, 19).flat().filter(Boolean).length };
  });
  expect(r).toEqual({ row19: [1, 2, 3, 0, 0, 0, 0, 0, 0, 11], above: 0 });
});

test('congelar: detiene la caída 5 s y la pausa conserva el tiempo', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    current = makePiece(11); current.x = 0; current.power = 'freeze';
    hardDrop();
    dropInterval = 100;
    const y0 = current.y;
    T.tick(1000);
    const frozen = { y: current.y, left: freezeLeft };
    togglePause();
    const pausedLeft = freezeLeft;
    togglePause();
    cancelAnimationFrame(animId);
    T.tick(4000);
    const done = { left: freezeLeft, y: current.y };
    T.tick(100);
    return { y0, frozen, pausedLeft, done, after: current.y };
  });
  expect(r.frozen).toEqual({ y: r.y0, left: 4000 });
  expect(r.pausedLeft).toBe(4000);
  expect(r.done).toEqual({ left: 0, y: r.y0 });
  expect(r.after).toBe(r.y0 + 1);
});

test('el hold conserva el power-up de la pieza', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    current.power = 'ray';
    holdPiece();
    const first = holdPower;
    current = makePiece(2);
    holdUsed = false;
    holdPiece();
    return { first, currentPower: current.power, holdPower: holdPower ?? null };
  });
  expect(r).toEqual({ first: 'ray', currentPower: 'ray', holdPower: null });
});
