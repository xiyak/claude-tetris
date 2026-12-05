import { test, expect } from './fixtures.js';

test('sprint: gana a 40 líneas, Enter repite y el tiempo agotado pierde', async ({ page }) => {
  await page.keyboard.press('Digit2');
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#mode-bar')).toContainText('SPRINT 40 · 0/40 líneas');
  const win = await page.evaluate(() => {
    cancelAnimationFrame(animId);
    lines = 40;
    T.tick(16);
    return { mode, gameOver, title: overlayTitle.textContent, win: overlayTitle.classList.contains('win'), menu: modeMenuOpen };
  });
  expect(win).toEqual({ mode: 'sprint', gameOver: true, title: '¡OBJETIVO CUMPLIDO!', win: true, menu: true });
  await expect(page.locator('#restart-btn')).toBeVisible();

  await page.keyboard.press('Enter');
  const lose = await page.evaluate(() => {
    cancelAnimationFrame(animId);
    const restarted = { mode, gameOver };
    modeTime = 119990;
    T.tick(20);
    return { restarted, title: overlayTitle.textContent };
  });
  expect(lose).toEqual({ restarted: { mode: 'sprint', gameOver: false }, title: 'TIEMPO AGOTADO' });
});

test('basura: sube una fila con un hueco cada 10 s y se gana a los 2 min', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh('garbage');
    board[19] = T.row([0]);
    const before = JSON.stringify(board[19]);
    garbageAccum = 9990;
    T.tick(20);
    const garbage = {
      shifted: JSON.stringify(board[18]) === before,
      holes: board[19].filter(v => !v).length,
      stone: board[19].find(Boolean),
    };
    modeTime = 120000;
    T.tick(16);
    return { garbage, title: overlayTitle.textContent };
  });
  expect(r).toEqual({ garbage: { shifted: true, holes: 1, stone: 13 }, title: '¡OBJETIVO CUMPLIDO!' });
});

test('basura: si el tablero desborda, se pierde', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh('garbage');
    board[0][0] = 1;
    addGarbageRow();
    return { gameOver, title: overlayTitle.textContent };
  });
  expect(r).toEqual({ gameOver: true, title: 'DESBORDADO' });
});

test('bloques fijos: piedras abajo, el tinte las respeta y se gana al quitarlas', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh('stones');
    const stones = countStones();
    const placed = {
      some: stones > 0,
      rowsOk: board.slice(ROWS - 8).every(row => row.some(Boolean) && row.some(v => !v)),
      upperEmpty: board.slice(0, ROWS - 8).flat().every(v => !v),
    };
    board[0][0] = 4;
    applyPower({ ...makePiece(11), power: 'tint' });
    const tint = { stonesKept: countStones() === stones, colorGone: !board.flat().includes(4) };
    board = board.map(row => row.map(v => (v === STONE ? 0 : v)));
    T.tick(16);
    return { placed, tint, title: overlayTitle.textContent };
  });
  expect(r).toEqual({
    placed: { some: true, rowsOk: true, upperEmpty: true },
    tint: { stonesKept: true, colorGone: true },
    title: '¡OBJETIVO CUMPLIDO!',
  });
});

test('invisible: oculta los bloques asentados hasta el final de la partida', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh('invisible');
    board[19] = T.row([0]);
    draw();
    const px = () => Array.from(ctx.getImageData(5 * BLOCK + 15, 19 * BLOCK + 15, 1, 1).data).join(',');
    const hidden = px();
    endGame();
    return { hidden, shown: px() };
  });
  expect(r.hidden).not.toBe(r.shown);
});

test('rotación inversa: antihoraria desde el nivel 3', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh('reverse');
    current = makePiece(3); current.y = 5;
    const s0 = current.shape;
    tryRotate();
    const cw = JSON.stringify(current.shape) === JSON.stringify(rotateCW(s0));
    level = 3;
    current = makePiece(3); current.y = 5;
    tryRotate();
    const ccw = JSON.stringify(current.shape) === JSON.stringify(rotateCW(rotateCW(rotateCW(s0))));
    updateModeHUD();
    return { cw, ccw, bar: modeBar.textContent };
  });
  expect(r).toEqual({ cw: true, ccw: true, bar: expect.stringContaining('antihoraria') });
});

test('se puede elegir el modo con clic', async ({ page }) => {
  await page.locator('.mode-btn').nth(3).click();
  await expect(page.locator('#overlay')).toBeHidden();
  expect(await page.evaluate(() => mode)).toBe('stones');
});
