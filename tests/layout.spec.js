import { test, expect } from './fixtures.js';

// Medidas con la cola de piezas visible (el caso más alto del panel izquierdo)
const measure = page => page.evaluate(() => {
  const bottom = sel => document.querySelector(sel).getBoundingClientRect().bottom;
  return {
    right: bottom('aside.panel:not(.panel-left)'),
    left: bottom('.panel-left'),
    board: bottom('#board'),
    scrollH: document.documentElement.scrollHeight,
    innerH: innerHeight,
  };
});

for (const theme of ['dark', 'light']) {
  test(`los paneles no desbordan el tablero ni hacen scroll (tema ${theme})`, async ({ page }) => {
    await page.evaluate(t => {
      applyTheme(t);
      T.fresh();
      previewLeft = 30000;
      updateHUD();
      drawQueue();
    }, theme);
    const m = await measure(page);
    expect(m.right).toBeLessThanOrEqual(m.board);
    expect(m.left).toBeLessThanOrEqual(m.board);
    expect(m.scrollH).toBeLessThanOrEqual(m.innerH);
  });
}

test('el botón de tema cambia y recuerda el tema; Espacio no lo vuelve a activar', async ({ page }) => {
  await page.keyboard.press('Digit1');
  const btn = page.locator('#theme-toggle');
  await expect(btn).toHaveText('☀ Tema claro');
  await btn.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(btn).toHaveText('☾ Tema oscuro');
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
