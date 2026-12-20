import { test, expect } from './fixtures.js';

test('la energía sube al limpiar líneas y E no abre el menú sin la barra llena', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    board[19] = T.row([3, 4, 5, 6]);
    board[18] = T.row([3, 4, 5, 6]);
    board[17][0] = 2;
    current = makePiece(2); current.x = 3; hardDrop();
    current = makePiece(2); current.x = 5; hardDrop();
    T.key('KeyE');
    return { energy, fill: energyFillEl.style.width, open: menuOpen };
  });
  expect(r).toEqual({ energy: 20, fill: '20%', open: false });
});

test('el menú se abre con la barra llena, ignora P y Esc cancela sin gastar energía', async ({ page }) => {
  await page.evaluate(() => { T.fresh(); energy = 100; T.key('KeyE'); });
  await expect(page.locator('#overlay-title')).toHaveText('HABILIDAD');
  await expect(page.locator('#ability-menu')).toBeVisible();
  const r = await page.evaluate(() => {
    T.key('KeyP');
    const pIgnored = menuOpen && !paused;
    T.key('Escape');
    cancelAnimationFrame(animId);
    return { pIgnored, open: menuOpen, energy };
  });
  expect(r).toEqual({ pIgnored: true, open: false, energy: 100 });
  await expect(page.locator('#overlay')).toBeHidden();
});

test('1: ver las siguientes 5 piezas', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    energy = 100; T.key('KeyE'); T.key('Digit1'); cancelAnimationFrame(animId);
    const on = { previewLeft, energy, queueVisible: !queueSection.classList.contains('hidden') };
    T.tick(PREVIEW_MS);
    return { on, offVisible: !queueSection.classList.contains('hidden'), left: previewLeft };
  });
  expect(r).toEqual({ on: { previewLeft: 30000, energy: 0, queueVisible: true }, offVisible: false, left: 0 });
});

test('2: intercambia la pieza actual por otra distinta', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    const t0 = current.type;
    energy = 100; T.key('KeyE'); T.key('Digit2'); cancelAnimationFrame(animId);
    return { changed: current.type !== t0, notSingle: current.type !== SINGLE, energy };
  });
  expect(r).toEqual({ changed: true, notSingle: true, energy: 0 });
});

test('3: ralentizar duplica el intervalo de caída', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    energy = 100; T.key('KeyE'); T.key('Digit3'); cancelAnimationFrame(animId);
    const left = slowLeft;
    dropInterval = 200;
    const y0 = current.y;
    T.tick(200);
    const y1 = current.y;
    T.tick(200);
    return { left, y0, y1, y2: current.y, interval: dropInterval };
  });
  expect(r.left).toBe(10000);
  expect(r.y1).toBe(r.y0);
  expect(r.y2).toBe(r.y0 + 1);
  expect(r.interval).toBe(200);
});

test('4: deshacer revierte la última colocación una sola vez', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    const cur = current.type, nxt = next.type;
    hardDrop();
    const scored = score;
    energy = 100; T.key('KeyE'); T.key('Digit4'); cancelAnimationFrame(animId);
    const undo = { empty: T.count() === 0, currentBack: current.type === cur, nextBack: next.type === nxt, score, y: current.y };
    energy = 100; T.key('KeyE'); T.key('Digit4'); cancelAnimationFrame(animId);
    return { scored, undo, second: { energy, popup: popups.at(-1).text } };
  });
  expect(r.scored).toBeGreaterThan(0);
  expect(r.undo).toEqual({ empty: true, currentBack: true, nextBack: true, score: 0, y: 0 });
  expect(r.second).toEqual({ energy: 100, popup: 'NO DISPONIBLE' });
});

test('5: hold extra solo se aplica si ya se usó el hold', async ({ page }) => {
  const r = await page.evaluate(() => {
    T.fresh();
    energy = 100; T.key('KeyE'); T.key('Digit5'); cancelAnimationFrame(animId);
    const notNeeded = energy;
    T.key('KeyC');
    energy = 100; T.key('KeyE'); T.key('Digit5'); cancelAnimationFrame(animId);
    const extra = { holdUsed, energy };
    T.key('KeyC');
    return { notNeeded, extra, second: holdUsed };
  });
  expect(r).toEqual({ notNeeded: 100, extra: { holdUsed: false, energy: 0 }, second: true });
});
