import { test, expect } from './fixtures.js';

test('el sorteo respeta las probabilidades y nunca da la 1×1', async ({ page }) => {
  const counts = await page.evaluate(() => {
    const c = {};
    for (let i = 0; i < 20000; i++) { const t = randomPiece().type; c[t] = (c[t] || 0) + 1; }
    return c;
  });
  const pct = t => ((counts[t] || 0) / 20000) * 100;
  expect(pct(11)).toBe(0);
  expect(pct(12)).toBeGreaterThan(1.3);
  expect(pct(12)).toBeLessThan(2.7);
  const pentos = pct(8) + pct(9) + pct(10);
  expect(pentos).toBeGreaterThan(9);
  expect(pentos).toBeLessThan(11);
  for (let t = 1; t <= 7; t++) {
    expect(pct(t)).toBeGreaterThan(11.5);
    expect(pct(t)).toBeLessThan(13.7);
  }
});

test('las piezas especiales tienen la forma esperada y aparecen sin colisionar', async ({ page }) => {
  const shapes = await page.evaluate(() => {
    T.fresh();
    const out = {};
    for (const t of [8, 9, 10, 11, 12]) {
      const p = makePiece(t);
      const r4 = rotateCW(rotateCW(rotateCW(rotateCW(p.shape))));
      out[t] = {
        cells: p.shape.flat().filter(Boolean).length,
        collides: collide(p.shape, p.x, p.y),
        rot4Same: JSON.stringify(r4) === JSON.stringify(p.shape),
        hasColor: !!COLORS[t],
      };
    }
    return out;
  });
  const cells = { 8: 5, 9: 5, 10: 5, 11: 1, 12: 8 };
  for (const [t, n] of Object.entries(cells)) {
    expect(shapes[t]).toEqual({ cells: n, collides: false, rot4Same: true, hasColor: true });
  }
});

test('tras un Tetris la 1×1 llega como recompensa después de la NEXT actual', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    for (let y = 16; y < ROWS; y++) board[y] = T.row([9]);
    board[15][0] = 2;
    const prevNext = next.type;
    current = makePiece(1);
    current.shape = rotateCW(current.shape);
    current.x = 7;
    hardDrop();
    const step1 = { currentIsPrevNext: current.type === prevNext, nextIsSingle: next.type === SINGLE, popups: T.texts() };
    current.y = 0;
    hardDrop();
    return { ...step1, currentIsSingle: current.type === SINGLE, nextNotSingle: next.type !== SINGLE };
  });
  expect(r).toEqual({ currentIsPrevNext: true, nextIsSingle: true, popups: ['TETRIS'], currentIsSingle: true, nextNotSingle: true });
});

test('spawn saca la siguiente pieza de la cola upcoming', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    const nx = next.type, q = upcoming.map(p => p.type);
    hardDrop();
    return { currentWasNext: current.type === nx, nextWasQ0: next.type === q[0], rest: upcoming.slice(0, 3).map(p => p.type), q, len: upcoming.length };
  });
  expect(r.currentWasNext).toBe(true);
  expect(r.nextWasQ0).toBe(true);
  expect(r.rest).toEqual(r.q.slice(1));
  expect(r.len).toBe(4);
});

test.describe('hold', () => {
  test('reserva, bloquea un segundo hold e intercambia tras asentar', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      const t0 = current.type, n0 = next.type;
      T.key('KeyC');
      const first = { holdIsT0: hold === t0, currentIsN0: current.type === n0, holdUsed };
      const t1 = current.type;
      T.key('KeyC');
      const blocked = { holdStill: hold === t0, currentSame: current.type === t1 };
      T.key('Space');
      const afterLock = holdUsed;
      const t2 = current.type;
      T.key('ShiftLeft');
      const swap = { currentIsT0: current.type === t0, holdIsT2: hold === t2, holdUsed, y: current.y };
      return { first, blocked, afterLock, swap };
    });
    expect(r).toEqual({
      first: { holdIsT0: true, currentIsN0: true, holdUsed: true },
      blocked: { holdStill: true, currentSame: true },
      afterLock: false,
      swap: { currentIsT0: true, holdIsT2: true, holdUsed: true, y: 0 },
    });
  });

  test('reiniciar vacía el hold', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      T.key('KeyC');
      init();
      cancelAnimationFrame(animId);
      return { hold, holdUsed };
    });
    expect(r).toEqual({ hold: null, holdUsed: false });
  });
});
