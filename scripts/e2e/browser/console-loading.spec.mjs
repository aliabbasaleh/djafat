// FEAT-039 (F-79): what the restaurant console's server sends before any code runs. With JavaScript
// off, the page is exactly that first answer: it must be the neutral loading screen, not a blank page.
import { expect, test } from '@playwright/test';
import { ORIGIN, PORTS } from './support.mjs';

test('SPEC-039-02-SC01 (FEAT-039-AC02) — la console envoie un écran d’attente neutre avant son code', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN(PORTS.restaurant)}/restaurant`);
  const status = page.getByRole('status');
  await expect(status).toContainText('Chargement de la console…');
  await expect(page.getByRole('img', { name: 'DJAFAT' })).toBeVisible();
  // Nothing the server could not know: no menu, no link, no button.
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await expect(page.getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(0);
  await ctx.close();
});
