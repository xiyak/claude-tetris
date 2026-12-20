import { test, expect } from './fixtures.js';

test('la skin por defecto es retro y usa la paleta COLORS', async ({ page }) => {
  const r = await page.evaluate(() => ({
    skin,
    attr: document.documentElement.dataset.skin ?? null,
    same: SKINS.retro.colors === COLORS,
    text: document.getElementById('skin-toggle').textContent,
  }));
  expect(r).toEqual({ skin: 'retro', attr: null, same: true, text: '◆ Skin: Retro' });
});

test('todas las skins tienen una paleta de 14 entradas con el índice 0 vacío', async ({ page }) => {
  const r = await page.evaluate(() => SKIN_KEYS.map(k => ({
    k,
    len: SKINS[k].colors.length,
    first: SKINS[k].colors[0],
    allSet: SKINS[k].colors.slice(1).every(Boolean),
  })));
  expect(r.map(x => x.k)).toEqual(['retro', 'neon', 'pastel', 'pixel']);
  for (const x of r) expect(x).toEqual({ k: x.k, len: 14, first: null, allSet: true });
});

test('el botón de skin rota entre skins, persiste tras recargar y Espacio no lo reactiva', async ({ page }) => {
  await page.keyboard.press('Digit1');
  const btn = page.locator('#skin-toggle');
  await btn.click();
  await expect(btn).toHaveText('◆ Skin: Neon');
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'neon');
  await page.keyboard.press('Space');
  expect(await page.evaluate(() => skin)).toBe('neon');
  await btn.click();
  await btn.click();
  expect(await page.evaluate(() => [skin, localStorage.getItem('tetris-skin')])).toEqual(['pixel', 'pixel']);

  await page.reload();
  expect(await page.evaluate(() => [skin, document.documentElement.dataset.skin])).toEqual(['pixel', 'pixel']);
  await expect(btn).toHaveText('◆ Skin: Pixel art');

  await btn.click();
  expect(await page.evaluate(() => [skin, document.documentElement.dataset.skin ?? null])).toEqual(['retro', null]);
});

test('un valor inválido en localStorage cae a retro', async ({ page }) => {
  for (const bad of ['plasma', '__proto__', 'constructor']) {
    await page.evaluate(v => localStorage.setItem('tetris-skin', v), bad);
    await page.reload();
    expect(await page.evaluate(() => [skin, document.documentElement.dataset.skin ?? null])).toEqual(['retro', null]);
  }
});

test('cada skin dibuja todos los tipos 1–13 y power-ups sin errores y sin dejar glow', async ({ page }) => {
  const r = await page.evaluate(() => {
    const out = {};
    for (const k of SKIN_KEYS) {
      applySkin(k);
      T.fresh();
      for (let t = 1; t <= 13; t++) board[ROWS - 1 - Math.floor((t - 1) / COLS)][(t - 1) % COLS] = t;
      current = makePiece(3);
      current.power = 'bomb';
      next = makePiece(12);
      next.power = 'freeze';
      hold = 11;
      holdPower = 'ray';
      upcoming = [1, 8, 9, 10].map(makePiece);
      previewLeft = 30000;
      addPopup('TETRIS', SKINS[skin].colors[1]);
      draw(); drawNext(); drawHold(); drawQueue();
      out[k] = [ctx, nextCtx, holdCtx, queueCtx].map(c => [c.shadowBlur, c.globalAlpha]);
    }
    return out;
  });
  for (const k of Object.keys(r)) for (const v of r[k]) expect(v).toEqual([0, 1]);
});

test('los píxeles de una celda ocupada difieren entre skins', async ({ page }) => {
  const r = await page.evaluate(() => {
    const out = {};
    for (const k of SKIN_KEYS) {
      applySkin(k);
      T.fresh();
      board[ROWS - 1][0] = 3;
      draw();
      out[k] = Array.from(ctx.getImageData(0, (ROWS - 1) * BLOCK, BLOCK, BLOCK).data).join(',');
    }
    return out;
  });
  const vals = Object.values(r);
  expect(new Set(vals).size).toBe(vals.length);
});

test('Neon pinta el tablero negro también en tema claro', async ({ page }) => {
  const bg = await page.evaluate(() => {
    applyTheme('light');
    applySkin('neon');
    return [getComputedStyle(canvas).backgroundColor, getComputedStyle(nextCanvas).backgroundColor];
  });
  expect(bg).toEqual(['rgb(0, 0, 0)', 'rgb(0, 0, 0)']);
});
