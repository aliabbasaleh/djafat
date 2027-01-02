// FEAT-030 (SPEC-030-04-SC05): the contacts saved in the admin's « Paramètres », then read by a
// customer, a restaurant and a courier on the production build, with nothing rebuilt. Fictitious
// contacts, taken off again at the end: the other journeys read the build's. The demo super admin's shared
// session (no code of its own: three per number in 10 minutes), its second factor enrolled for this
// file only, which opens the session's step-up window.
import { expect, test } from '@playwright/test';
import {
  ORIGIN,
  PORTS,
  SEVEN_WIDTHS,
  call,
  overflowing,
  ownerSignIn,
  signedInContext,
  superAdminSignIn,
  totp,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const WHATSAPP = 'https://wa.me/23560000001';
const EMAIL = 'aide@djafat.test';
const PHONE = { width: 390, height: 844 };

let admin;

test.beforeAll(async () => {
  admin = await superAdminSignIn();
  const { secretBase32 } = await call(admin.access, 'POST', '/auth/mfa/setup');
  await call(admin.access, 'POST', '/auth/mfa/verify', { code: totp(secretBase32) });
});

test.afterAll(async () => {
  try {
    await call(admin.access, 'PUT', '/admin/settings/contacts', {
      whatsappOrderNumber: null,
      callNumber: null,
      supportEmail: null,
    });
  } finally {
    await call(admin.access, 'POST', '/auth/mfa/disable');
  }
});

test('SPEC-030-04-SC05 — l’admin enregistre les contacts dans « Paramètres »', async ({
  browser,
}) => {
  const context = await signedInContext(browser, 'admin', admin, { viewport: PHONE });
  const page = await context.newPage();
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: 'Modifier les contacts' }).click();
  const form = page.getByRole('form', { name: 'Modifier les contacts' });
  await form.getByLabel('WhatsApp — commandes et aide (facultatif)').fill('60 00 00 01');
  await form.getByLabel('Téléphone — appels (facultatif)').fill('30 00 00 02');
  await form.getByLabel('E-mail du support (facultatif)').fill(EMAIL);
  for (const width of SEVEN_WIDTHS) {
    await page.setViewportSize(width);
    expect(await overflowing(page, { scrollingFrames: true }), `${width.width} px`).toEqual([]);
  }
  await form.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText('Paramètres enregistrés.')).toBeVisible();
  await expect(form).toHaveCount(0);
  const section = page.getByRole('region', { name: 'Contacts montrés aux clients' });
  await expect(section).toContainText(EMAIL);
  await page.reload();
  await expect(section).toContainText(EMAIL);
  await context.close();
});

test('SPEC-030-04-SC05 — le site, la console restaurant et l’application livreur les montrent', async ({
  browser,
}) => {
  const visitor = await browser.newContext({ viewport: PHONE });
  const site = await visitor.newPage();
  await site.goto(`${ORIGIN(PORTS.web)}/contact`);
  await expect(site.locator(`main a[href="${WHATSAPP}"]`)).toBeVisible();
  await expect(site.locator('main a[href="tel:+23530000002"]')).toBeVisible();
  await expect(site.locator(`main a[href="mailto:${EMAIL}"]`)).toBeVisible();

  const owner = await signedInContext(browser, 'restaurant', await ownerSignIn(), {
    viewport: PHONE,
  });
  const support = await owner.newPage();
  await support.goto('/restaurant/support');
  await expect(support.locator(`main a[href^="${WHATSAPP}"]`)).toBeVisible();
  await expect(support.locator(`main a[href="mailto:${EMAIL}"]`)).toBeVisible();

  // The courier app's links are touches, not addresses: what one opens is written down.
  await visitor.addInitScript(() => {
    window.linksOut = [];
    window.open = (url) => {
      window.linksOut.push(String(url));
      return null;
    };
  });
  const courier = await visitor.newPage();
  await courier.goto(ORIGIN(PORTS.courier));
  const help = courier.getByRole('link', { name: 'Écrivez-nous sur WhatsApp' });
  await expect(help).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(async () => {
      await help.click();
      return courier.evaluate(() => window.linksOut.at(-1));
    })
    .toBe(WHATSAPP);

  await visitor.close();
  await owner.close();
});
