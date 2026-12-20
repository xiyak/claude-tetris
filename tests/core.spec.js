import { test, expect } from './fixtures.js';

test.describe('arranque y bucle', () => {
  test('la página arranca con el selector de modo y el juego quieto', async ({ page }) => {
    const r = await page.evaluate(async () => {
      const y0 = current.y;
      T.key('Space');
      T.key('KeyP');
      await new Promise(res => setTimeout(res, 200));
      return {
        menu: modeMenuOpen,
        buttons: modeMenu.children.length,
        title: overlayTitle.textContent,
        restartHidden: restartBtn.classList.contains('hidden'),
        sameY: current.y === y0,
        paused,
      };
    });
    expect(r).toEqual({ menu: true, buttons: 6, title: 'ELIGE MODO', restartHidden: true, sameY: true, paused: false });
    await expect(page.locator('#overlay')).toBeVisible();
  });

  test('la pieza cae una fila al superar dropInterval', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      const y0 = current.y;
      T.tick(dropInterval - 1);
      const y1 = current.y;
      T.tick(2);
      return { y0, y1, y2: current.y };
    });
    expect(r.y1).toBe(r.y0);
    expect(r.y2).toBe(r.y0 + 1);
  });

  test('tras game over el loop se detiene y no aparecen más piezas', async ({ page }) => {
    const r = await page.evaluate(async () => {
      T.fresh();
      // Tablero casi lleno sin líneas completas: la siguiente pieza no cabe
      for (let y = 2; y < ROWS; y++) board[y] = T.row([0]);
      current.y = 0;
      dropInterval = 16;
      // loop() directo, sin T.tick(): si pidiera otro frame tras el game over, no se cancelaría
      loop(lastTime + dropInterval);
      const snap = JSON.stringify(board);
      await new Promise(res => setTimeout(res, 300));
      return { gameOver, title: overlayTitle.textContent, unchanged: JSON.stringify(board) === snap, menu: modeMenuOpen };
    });
    expect(r).toEqual({ gameOver: true, title: 'GAME OVER', unchanged: true, menu: true });
  });

  test('pausa muestra el overlay y reanudar lo oculta', async ({ page }) => {
    await page.evaluate(() => { init('classic'); T.key('KeyP'); });
    await expect(page.locator('#overlay')).toBeVisible();
    await expect(page.locator('#overlay-title')).toHaveText('PAUSA');
    await page.evaluate(() => T.key('KeyP'));
    await expect(page.locator('#overlay')).toBeHidden();
  });
});

test.describe('movimiento y rotación', () => {
  test('mover respeta las paredes', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      current = makePiece(2); // O
      for (let i = 0; i < 20; i++) T.key('ArrowLeft');
      const left = current.x;
      for (let i = 0; i < 20; i++) T.key('ArrowRight');
      return { left, right: current.x };
    });
    expect(r).toEqual({ left: 0, right: 8 });
  });

  test('rotar gira en sentido horario y cuatro giros vuelven a la forma inicial', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      current = makePiece(3);
      current.y = 5;
      const s0 = JSON.stringify(current.shape);
      T.key('ArrowUp');
      const once = JSON.stringify(current.shape);
      T.key('KeyX'); T.key('ArrowUp'); T.key('ArrowUp');
      return { once, expected: JSON.stringify(rotateCW(JSON.parse(s0))), back: JSON.stringify(current.shape) === s0 };
    });
    expect(r.once).toBe(r.expected);
    expect(r.back).toBe(true);
  });

  test('wall kick: la I vertical pegada a la pared puede rotar', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      current = makePiece(1);
      current.shape = rotateCW(current.shape); // vertical, ocupa la columna 2 de su matriz
      current.x = -2; current.y = 5;           // pegada a la pared izquierda
      T.key('ArrowUp');
      const horizontal = current.shape[2].every(Boolean) || current.shape[1].every(Boolean);
      return { horizontal, x: current.x, inside: !collide(current.shape, current.x, current.y) };
    });
    expect(r.horizontal).toBe(true);
    expect(r.inside).toBe(true);
    expect(r.x).toBeGreaterThanOrEqual(0);
  });

  test('la pieza fantasma marca la fila donde aterriza', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      board[19] = T.row([]);
      current = makePiece(2);
      return ghostY();
    });
    expect(r).toBe(17);
  });
});

test.describe('líneas, puntuación y nivel', () => {
  test('soft drop suma 1 punto por fila y hard drop 2', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      current = makePiece(2);
      T.key('ArrowDown'); T.key('ArrowDown');
      const soft = score;
      score = 0;
      const rows = ghostY() - current.y;
      T.key('Space');
      return { soft, hard: score, rows };
    });
    expect(r.soft).toBe(2);
    expect(r.hard).toBe(r.rows * 2);
  });

  test('limpiar líneas suma la tabla clásica por nivel y baja el tablero', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      lines = 10; level = 2; // clearLines() recalcula el nivel a partir de lines
      board[19] = T.row([4, 5]);
      board[18] = T.row([4, 5]);
      board[17][0] = 7;
      current = makePiece(2); current.x = 4; current.y = 16;
      score = 0;
      hardDrop();
      return { score, lines, bottom: board[19].join('') };
    });
    expect(r.score).toBe(300 * 2 + 2 * 2); // doble × nivel 2 + hard drop de 2 filas
    expect(r.lines).toBe(12);
    expect(r.bottom).toBe('7000000000');
  });

  test('el nivel sube cada 10 líneas y acelera la caída', async ({ page }) => {
    const r = await page.evaluate(() => {
      T.fresh();
      lines = 9;
      board[19] = T.row([0]);
      board[18][5] = 7;
      current = makePiece(11); current.x = 0;
      hardDrop();
      return { lines, level, dropInterval, hud: [linesEl.textContent, levelEl.textContent] };
    });
    expect(r).toEqual({ lines: 10, level: 2, dropInterval: 910, hud: ['10', '2'] });
  });
});
