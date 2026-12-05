// Fixture común: carga index.html por file://, fija la semilla del azar y
// expone helpers en window.T. Falla el test si la página lanza errores.
import { test as base, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const GAME_URL = pathToFileURL(path.resolve(import.meta.dirname, '..', 'index.html')).href;

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      // Math.random determinista (mulberry32) para que los tests sean reproducibles
      let seed = 12345;
      Math.random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      // Los helpers resuelven las globales del juego al ejecutarse, no al definirse
      window.T = {
        // Partida nueva con el loop detenido: el test avanza el tiempo con tick()
        fresh(modeKey = 'classic') { init(modeKey); cancelAnimationFrame(animId); },
        // Ejecuta un frame del loop como si hubieran pasado ms milisegundos
        tick(ms) { loop(lastTime + ms); cancelAnimationFrame(animId); },
        key(code) { document.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); },
        // Fila llena salvo las columnas de holes
        row(holes = [], v = 1) { return Array.from({ length: COLS }, (_, c) => (holes.includes(c) ? 0 : v)); },
        count() { return board.flat().filter(Boolean).length; },
        texts() { return popups.map(p => p.text); },
      };
    });
    await page.goto(GAME_URL);
    await use(page);
    expect(errors, 'errores de JavaScript en la página').toEqual([]);
  },
});

export { expect };
