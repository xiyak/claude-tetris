import { test, expect } from './fixtures.js';

test.describe('menú de pausa', () => {
  test('P y Escape abren el menú y lo cierran', async ({ page }) => {
    await page.evaluate(() => { T.fresh(); T.key('KeyP'); });
    await expect(page.locator('#overlay-title')).toHaveText('PAUSA');
    await expect(page.locator('#pause-menu')).toBeVisible();
    await expect(page.locator('#restart-btn')).toBeHidden();
    await page.evaluate(() => { T.key('Escape'); cancelAnimationFrame(animId); });
    await expect(page.locator('#overlay')).toBeHidden();
    expect(await page.evaluate(() => paused)).toBe(false);

    await page.evaluate(() => T.key('Escape'));
    await expect(page.locator('#pause-menu')).toBeVisible();
    expect(await page.evaluate(() => paused)).toBe(true);
    await page.evaluate(() => { T.key('Enter'); cancelAnimationFrame(animId); });
    await expect(page.locator('#overlay')).toBeHidden();
  });

  test('con el menú abierto las teclas de juego no mueven la pieza', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      const before = { x: current.x, y: current.y, shape: JSON.stringify(current.shape), score };
      T.key('KeyP');
      ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', 'KeyX', 'KeyC', 'KeyE'].forEach(T.key);
      const after = { x: current.x, y: current.y, shape: JSON.stringify(current.shape), score };
      return { before, after, hold, paused, cells: T.count() };
    });
    expect(r.after).toEqual(r.before);
    expect(r).toMatchObject({ hold: null, paused: true, cells: 0 });
  });

  test('al reanudar la pieza no cae de golpe', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      const y0 = current.y;
      dropAccum = dropInterval - 1;
      T.key('KeyP');
      T.key('KeyP');
      cancelAnimationFrame(animId);
      const acc = dropAccum;
      T.tick(10);
      return { acc, moved: current.y - y0 };
    });
    expect(r).toEqual({ acc: 0, moved: 0 });
  });

  test('Escape sigue cerrando el menú de habilidades sin pausar', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      energy = ENERGY_MAX;
      T.key('KeyE');
      T.key('Escape');
      cancelAnimationFrame(animId);
      return { menuOpen, paused };
    });
    expect(r).toEqual({ menuOpen: false, paused: false });
    await expect(page.locator('#pause-menu')).toBeHidden();
  });

  test('Reanudar y Reiniciar con clic', async ({ page }) => {
    await page.evaluate(() => { T.fresh(); score = 500; T.key('KeyP'); });
    await page.click('#pause-resume');
    await expect(page.locator('#overlay')).toBeHidden();
    expect(await page.evaluate(() => ({ paused, score }))).toEqual({ paused: false, score: 500 });

    await page.evaluate(() => { T.fresh('sprint'); score = 500; lines = 7; T.key('KeyP'); });
    await page.click('#pause-restart');
    await expect(page.locator('#overlay')).toBeHidden();
    const r = await page.evaluate(() => ({ paused, score, lines, mode, focused: document.activeElement === document.body }));
    expect(r).toEqual({ paused: false, score: 0, lines: 0, mode: 'sprint', focused: true });
  });

  test('R reinicia la partida en el mismo modo', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh('garbage');
      score = 300;
      T.key('KeyP');
      T.key('KeyR');
      cancelAnimationFrame(animId);
      return { paused, score, mode };
    });
    expect(r).toEqual({ paused: false, score: 0, mode: 'garbage' });
    await expect(page.locator('#pause-menu')).toBeHidden();
  });

  test('Ver controles muestra y oculta la lista de teclas', async ({ page }) => {
    await page.evaluate(() => { T.fresh(); T.key('KeyP'); });
    await expect(page.locator('#pause-controls')).toBeHidden();
    await page.click('#pause-controls-btn');
    await expect(page.locator('#pause-controls')).toBeVisible();
    await expect(page.locator('#pause-controls-btn')).toHaveAttribute('aria-expanded', 'true');
    await page.evaluate(() => T.key('KeyH'));
    await expect(page.locator('#pause-controls')).toBeHidden();
  });

  test('el nivel inicial persiste y se aplica a la siguiente partida', async ({ page }) => {
    await page.evaluate(() => { T.fresh(); T.key('KeyP'); });
    await page.click('#start-level-up');
    await page.evaluate(() => { T.key('ArrowRight'); T.key('ArrowRight'); T.key('ArrowLeft'); T.key('ArrowRight'); });
    await expect(page.locator('#start-level')).toHaveText('4');
    // Solo afecta a la próxima partida
    expect(await page.evaluate(() => level)).toBe(1);

    await page.reload();
    const r = await page.evaluate(() => {
      T.fresh();
      return { startLevel, level, dropInterval, shown: startLevelEl.textContent, saved: localStorage.getItem('tetris-start-level') };
    });
    expect(r).toEqual({ startLevel: 4, level: 4, dropInterval: 1000 - 3 * 90, shown: '4', saved: '4' });

    // Limpiar líneas no baja el nivel por debajo del inicial
    const after = await page.evaluate(() => {
      board[ROWS - 1] = T.row([0]);
      current = makePiece(11);
      current.x = 0;
      hardDrop();
      return { lines, level, dropInterval };
    });
    expect(after).toEqual({ lines: 1, level: 4, dropInterval: 730 });

    // Con suficientes líneas el nivel sigue subiendo
    const higher = await page.evaluate(() => {
      lines = 59;
      board[ROWS - 1] = T.row([0]);
      current = makePiece(11);
      current.x = 0;
      hardDrop();
      return { lines, level };
    });
    expect(higher).toEqual({ lines: 60, level: 7 });
  });

  test('cambiar el nivel inicial no altera la partida en curso', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      T.key('KeyP');
      for (let i = 0; i < 9; i++) T.key('ArrowRight');
      T.key('KeyP');
      cancelAnimationFrame(animId);
      board[ROWS - 1] = T.row([0]);
      current = makePiece(11);
      current.x = 0;
      hardDrop();
      return { startLevel, level, lines };
    });
    expect(r).toEqual({ startLevel: 10, level: 1, lines: 1 });
  });

  test('rotación inversa ignora el nivel inicial', async ({ page }) => {
    const r = await page.evaluate(() => {
      setStartLevel(5);
      T.fresh('reverse');
      const rev = { level, reverse: reverseRotation() };
      T.fresh('sprint');
      return { rev, sprint: level };
    });
    expect(r).toEqual({ rev: { level: 1, reverse: false }, sprint: 5 });
  });

  test('el nivel inicial se limita a 1–10', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      T.key('KeyP');
      for (let i = 0; i < 15; i++) T.key('ArrowUp');
      const max = startLevel;
      for (let i = 0; i < 15; i++) T.key('ArrowDown');
      return { max, min: startLevel };
    });
    expect(r).toEqual({ max: 10, min: 1 });
  });

  test('el selector de modo y el menú de habilidades ocultan el menú de pausa', async ({ page }) => {
    await page.evaluate(() => { T.fresh(); T.key('KeyP'); T.key('KeyP'); cancelAnimationFrame(animId); endGame(); });
    await expect(page.locator('#mode-menu')).toBeVisible();
    await expect(page.locator('#pause-menu')).toBeHidden();
    await page.evaluate(() => { T.fresh(); energy = ENERGY_MAX; T.key('KeyE'); });
    await expect(page.locator('#ability-menu')).toBeVisible();
    await expect(page.locator('#pause-menu')).toBeHidden();
  });
});
