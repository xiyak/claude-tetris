import { test, expect } from './fixtures.js';

test('combo: limpiezas seguidas multiplican la puntuación', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    board[19] = T.row([3, 4, 5, 6]);
    board[18] = T.row([3, 4, 5, 6]);
    board[17][0] = 2;
    current = makePiece(1);
    let d = (ghostY() - current.y) * 2;
    score = 0; hardDrop();
    const c1 = { combo, lineScore: score - d };
    current = makePiece(1);
    d = (ghostY() - current.y) * 2;
    score = 0; hardDrop();
    return { c1, c2: { combo, lineScore: score - d, popups: T.texts(), hud: comboEl.textContent } };
  });
  expect(r.c1).toEqual({ combo: 1, lineScore: 100 });
  expect(r.c2.combo).toBe(2);
  expect(r.c2.lineScore).toBe(200);
  expect(r.c2.popups).toContain('COMBO x2');
  expect(r.c2.hud).toContain('2');
});

test('una pieza que no limpia reinicia el combo', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    combo = 3;
    current = makePiece(2);
    hardDrop();
    return combo;
  });
  expect(r).toBe(0);
});

test('Back-to-Back: dos Tetris seguidos valen ×1.5', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    for (let y = 12; y < ROWS; y++) board[y] = T.row([9]);
    board[11][0] = 2;
    const dropI = () => {
      current = makePiece(1);
      current.shape = rotateCW(current.shape);
      current.x = 7;
      const d = (ghostY() - current.y) * 2;
      score = 0;
      hardDrop();
      return score - d;
    };
    const first = dropI();
    const firstB2b = b2b;
    popups = [];
    const second = dropI();
    return { first, firstB2b, second, b2b, popups: T.texts(), badge: b2bEl.classList.contains('active') };
  });
  expect(r.first).toBe(800);
  expect(r.firstB2b).toBe(true);
  expect(r.second).toBe(800 * 1.5 * 2); // ×1.5 B2B × combo 2
  expect(r.popups).toEqual(expect.arrayContaining(['B2B', 'TETRIS']));
  expect(r.badge).toBe(true);
});

test('T-spin double', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    board[19] = T.row([4]);
    board[18] = T.row([3, 4, 5]);
    board[17][3] = 2;
    board[10][0] = 2;
    current = makePiece(3);
    current.shape = rotateCW(rotateCW(current.shape)); // T apuntando hacia abajo
    current.x = 3; current.y = 17;
    lastMoveRotate = true;
    score = 0;
    hardDrop();
    return { score, lines, popups: T.texts() };
  });
  expect(r).toEqual({ score: 1200, lines: 2, popups: ['T-SPIN DOUBLE'] });
});

test('una T sin rotación como última acción no es T-spin', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    board[19] = T.row([4]);
    board[18] = T.row([3, 4, 5]);
    board[17][3] = 2;
    board[10][0] = 2;
    current = makePiece(3);
    current.shape = rotateCW(rotateCW(current.shape));
    current.x = 3; current.y = 17;
    lastMoveRotate = false;
    score = 0;
    hardDrop();
    return { score, popups: T.texts() };
  });
  expect(r.score).toBe(300);
  expect(r.popups).not.toContain('T-SPIN DOUBLE');
});

test('Perfect Clear suma 3000 × nivel', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    board[19] = T.row([3, 4, 5, 6]);
    current = makePiece(1);
    const d = (ghostY() - current.y) * 2;
    score = 0;
    hardDrop();
    return { lineScore: score - d, empty: board.every(row => row.every(v => !v)), popups: T.texts() };
  });
  expect(r.lineScore).toBe(100 + 3000);
  expect(r.empty).toBe(true);
  expect(r.popups).toContain('PERFECT CLEAR');
});

test('M silencia el sonido y guarda la preferencia', async ({ page }) => {
  await page.evaluate(() => init('classic'));
  await page.keyboard.press('m');
  await expect(page.locator('#sound')).toHaveText('OFF');
  expect(await page.evaluate(() => [muted, localStorage.getItem('tetris-muted')])).toEqual([true, '1']);
  await page.reload();
  expect(await page.evaluate(() => muted)).toBe(true);
  await page.evaluate(() => init('classic'));
  await page.keyboard.press('m');
  await expect(page.locator('#sound')).toHaveText('ON');
});
