import { test, expect } from './fixtures.js';

// Termina la partida actual con la puntuación, líneas y combo dados
async function finish(page, s, l = 0, c = 0) {
  await page.evaluate(([s, l, c]) => {
    cancelAnimationFrame(animId);
    score = s; lines = l; maxCombo = c;
    endGame();
  }, [s, l, c]);
}

// Juega una partida con la puntuación dada y guarda el récord con ese nombre
async function play(page, s, name) {
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, s);
  await page.locator('#record-name').fill(name);
  await page.locator('#record-name').press('Enter');
}

const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('tetris-records')));

test('récords: top 5 ordenado desc y truncado a 5', async ({ page }) => {
  for (const [s, n] of [[300, 'C'], [100, 'A'], [500, 'E'], [200, 'B'], [400, 'D'], [600, 'F']]) await play(page, s, n);
  const list = await stored(page);
  expect(list.map(r => r.score)).toEqual([600, 500, 400, 300, 200]);
  expect(list.map(r => r.name)).toEqual(['F', 'E', 'D', 'C', 'B']);
  expect(Object.keys(list[0]).sort()).toEqual(['combo', 'date', 'lines', 'mode', 'name', 'score']);
  await expect(page.locator('#records-body tr')).toHaveCount(5);
  await expect(page.locator('#records-body tr').first()).toContainText('600');

  // Con el top lleno, una puntuación menor que la 5.ª no muestra el campo
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 150);
  await expect(page.locator('#records')).toBeVisible();
  await expect(page.locator('#record-form')).toBeHidden();
  await expect(page.locator('#record-msg')).toBeHidden();
});

test('récords: el campo de nombre solo aparece si la puntuación entra; 0 no entra', async ({ page }) => {
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 0);
  await expect(page.locator('#record-form')).toBeHidden();
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 50);
  await expect(page.locator('#record-form')).toBeVisible();
  await expect(page.locator('#record-name')).toBeFocused();
  await expect(page.locator('#record-msg')).toContainText('¡NUEVO RÉCORD!');
});

test('récords: escribir dígitos en el campo no cambia de modo y Enter guarda y resalta', async ({ page }) => {
  await page.keyboard.press('Digit2'); // sprint
  await finish(page, 1234, 12, 3);
  await page.locator('#record-name').pressSequentially('Ana 2024 <b>');
  expect(await page.evaluate(() => ({ mode, gameOver, modeMenuOpen }))).toEqual({ mode: 'sprint', gameOver: true, modeMenuOpen: true });
  await expect(page.locator('#record-name')).toHaveValue('Ana 2024 <b>');

  await page.locator('#record-name').press('Enter');
  expect(await page.evaluate(() => gameOver)).toBe(true); // Enter en el campo no reinicia
  await expect(page.locator('#record-form')).toBeHidden();
  await expect(page.locator('#record-name')).not.toBeFocused();
  await expect(page.locator('#record-msg')).toContainText('Puesto 1');
  const row = page.locator('#records-body tr.highlight');
  await expect(row).toHaveCount(1);
  await expect(row.locator('td').nth(1)).toHaveText('Ana 2024 <b>'); // texto, no HTML
  await expect(row).toContainText('SPRINT 40');
  await expect(row).toContainText('x3');

  // Un segundo Enter repite la partida sin duplicar el récord
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => ({ mode, gameOver }))).toEqual({ mode: 'sprint', gameOver: false });
  const list = await stored(page);
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ name: 'Ana 2024 <b>', score: 1234, lines: 12, combo: 3, mode: 'sprint' });
});

test('récords: nombre vacío pasa a Anónimo y se limita a 12 caracteres', async ({ page }) => {
  await play(page, 100, '   ');
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 200);
  await page.evaluate(() => { recordName.value = 'ABCDEFGHIJKLMNOP'; });
  await page.locator('#record-save').click();
  expect((await stored(page)).map(r => r.name)).toEqual(['ABCDEFGHIJKL', 'Anónimo']);
});

test('récords: persisten tras recargar y se ven en la pantalla inicial', async ({ page }) => {
  await play(page, 900, 'Zoe');
  await page.reload();
  await expect(page.locator('#overlay-title')).toHaveText('ELIGE MODO');
  await expect(page.locator('#records')).toBeVisible();
  await expect(page.locator('#record-form')).toBeHidden();
  await expect(page.locator('#records-body tr').first()).toContainText('Zoe');
  await expect(page.locator('#records-body tr.highlight')).toHaveCount(0);

  // Al empezar a jugar la tabla se oculta; tampoco aparece en pausa
  await page.keyboard.press('Digit1');
  await expect(page.locator('#records')).toBeHidden();
  await page.keyboard.press('KeyP');
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#records')).toBeHidden();
});

test('récords: el botón de borrar vacía la tabla tras confirmar', async ({ page }) => {
  await play(page, 700, 'Leo');
  page.once('dialog', d => d.dismiss());
  await page.locator('#records-reset').click();
  expect(await stored(page)).toHaveLength(1);
  page.once('dialog', d => d.accept());
  await page.locator('#records-reset').click();
  expect(await stored(page)).toBeNull();
  await expect(page.locator('#records-body tr').first()).not.toContainText('Leo');
  await expect(page.locator('#records-bests')).toContainText('Líneas máx.: 0');
});

test('récords: mejor combo y líneas máximas son históricos aunque no entre en el top', async ({ page }) => {
  // maxCombo se actualiza en scoreClear() y se reinicia en init()
  const c = await page.evaluate(() => {
    T.fresh('classic');
    scoreClear(1, false); scoreClear(1, false); scoreClear(1, false); scoreClear(0, false);
    const during = maxCombo;
    T.fresh('classic');
    return { during, after: maxCombo };
  });
  expect(c).toEqual({ during: 3, after: 0 });

  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 0, 37, 5); // score 0: no entra en el top
  await expect(page.locator('#record-form')).toBeHidden();
  await expect(page.locator('#records-bests')).toHaveText('Mejor combo: x5 · Líneas máx.: 37');
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 0, 10, 2); // peor partida: no baja los históricos
  await expect(page.locator('#records-bests')).toHaveText('Mejor combo: x5 · Líneas máx.: 37');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tetris-bests')))).toEqual({ bestCombo: 5, maxLines: 37 });
});

test('récords: JSON corrupto en localStorage no rompe el juego', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('tetris-records', '{no es json');
    localStorage.setItem('tetris-bests', '[1,2');
  });
  await page.reload();
  await expect(page.locator('#records')).toBeVisible();
  await expect(page.locator('#records-body tr').first()).toContainText('—');

  // Entradas inválidas mezcladas con válidas se descartan
  await page.evaluate(() => localStorage.setItem('tetris-records', JSON.stringify([
    null, 'x', { name: 'Ok', score: 50, lines: 1, combo: 0, mode: 'classic', date: '' }, { name: 3, score: 10 }, { name: 'NaN', score: 'mucho' },
  ])));
  await page.reload();
  await expect(page.locator('#records-body tr').first()).toContainText('Ok');
  await page.keyboard.press('Digit1');
  await finish(page, 80);
  await page.locator('#record-name').press('Enter');
  expect((await stored(page)).map(r => r.score)).toEqual([80, 50]);
});

test('récords: empezar otra partida sin confirmar guarda el récord con el nombre escrito', async ({ page }) => {
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 400);
  await page.locator('#record-name').fill('Eva');
  await page.locator('.mode-btn').first().click();
  expect(await page.evaluate(() => gameOver)).toBe(false);
  expect((await stored(page)).map(r => r.name)).toEqual(['Eva']);
});

test('récords: la tabla con el top lleno y el campo cabe en el overlay sin desbordar', async ({ page }) => {
  for (const s of [100, 200, 300, 400, 500]) await play(page, s, 'NOMBRELARGO1');
  await page.evaluate(() => T.fresh('reverse'));
  await finish(page, 999999, 120, 12);
  await expect(page.locator('#record-form')).toBeVisible();
  const r = await page.evaluate(() => {
    const box = document.querySelector('.overlay-box').getBoundingClientRect();
    const ov = overlay.getBoundingClientRect();
    return { inside: box.top >= ov.top && box.bottom <= ov.bottom && box.left >= ov.left && box.right <= ov.right };
  });
  expect(r.inside).toBe(true);
});

test('récords: la tecla que termina la partida no se escribe en el campo de nombre', async ({ page }) => {
  await page.keyboard.press('Digit1');
  await page.evaluate(() => {
    cancelAnimationFrame(animId);
    score = 500;
    hold = 1;
    // Rellena el tablero para que el intercambio de hold colisione al instante
    for (let r = 0; r < ROWS; r++) board[r] = T.row([r % 2 ? 0 : 9]);
  });
  await page.keyboard.press('KeyC');
  await expect(page.locator('#record-name')).toBeFocused();
  expect(await page.evaluate(() => gameOver)).toBe(true);
  await expect(page.locator('#record-name')).toHaveValue('');
});

test('récords: si guardar falla no se resalta ninguna fila', async ({ page }) => {
  await play(page, 100, 'Uno');
  await page.evaluate(() => T.fresh('classic'));
  await finish(page, 900);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('cuota'); }; });
  await page.locator('#record-name').press('Enter');
  await expect(page.locator('#record-msg')).toHaveText('No se pudo guardar el récord');
  await expect(page.locator('#records-body tr.highlight')).toHaveCount(0);
});
