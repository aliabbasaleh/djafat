// FEAT-037 (F-71, audit TEST-02): the pilot's core in real browsers — four production builds against
// a real API, worker, PostgreSQL and Redis (started by run.mjs). Sign-ins go through the API (the
// sign-in screens have their own tests, FEAT-029); everything else is clicked as a person would.
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { PHONES, call, measureInPlace, signIn, signedInContext, totp } from './support.mjs';

const RESTAURANT = { lat: 12.136, lng: 15.057 };

test.describe.configure({ mode: 'serial' });

/** A cash order placed through the API (the admin's cancel needs one of its own). */
async function placeCashOrder(customer) {
  const menu = await call(null, 'GET', '/restaurants/chez-fatime/menu');
  const fries = (menu.categories ?? menu)
    .flatMap((c) => c.products ?? [])
    .find((p) => p.name === 'Frites');
  await call(customer.access, 'POST', '/carts/items', {
    productId: fries.id,
    quantity: 1,
    selectedOptionIds: [],
    replaceCart: true,
  });
  const { order } = await call(customer.access, 'POST', '/orders', {}, randomUUID());
  const methods = await call(customer.access, 'GET', `/payments/methods-for-order/${order.id}`);
  const cash = methods.find((m) => m.providerCode === 'cash');
  await call(
    customer.access,
    'POST',
    '/payments',
    { orderId: order.id, providerCode: 'cash', methodCode: cash.methodCode },
    randomUUID(),
  );
  return order;
}

let customer, owner, courier, admin;

test.beforeAll(async () => {
  [customer, owner, courier, admin] = await Promise.all([
    signIn(PHONES.customer),
    signIn(PHONES.owner),
    signIn(PHONES.courier),
    signIn(PHONES.admin),
  ]);
  // FEAT-037-AC05: open all day (same open and close time), whatever the hour of the run.
  await call(owner.access, 'PUT', '/restaurants/me/hours', {
    hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opensMinutes: 0, closesMinutes: 0 })),
  });
  // The courier is available where the restaurant is.
  await call(courier.access, 'POST', '/couriers/me/status', { status: 'online' }).catch(() => {});
  await call(courier.access, 'POST', '/couriers/me/location', [
    {
      lat: RESTAURANT.lat,
      lng: RESTAURANT.lng,
      accuracyM: 10,
      timestamp: new Date().toISOString(),
    },
  ]);
});

test('SPEC-037-01-SC01 (FEAT-037-AC02), SPEC-041-04-SC04 (FEAT-041-AC12), SPEC-052-05-SC07 (FEAT-052-AC07) — commande en espèces, acceptée, prête, livrée avec le code, « Livrée » chez le client', async ({
  browser,
}) => {
  test.setTimeout(5 * 60_000);

  // ── The customer orders fries, paid in cash at the door (site, phone size) ──
  const site = await signedInContext(browser, 'web', customer, {
    viewport: { width: 390, height: 844 },
  });
  const shop = await site.newPage();
  await shop.goto('/restaurants/chez-fatime');
  await shop
    .getByRole('link', { name: /Frites/ })
    .first()
    .click();
  // Wait for the server to keep the dish before leaving the page (seen in a run: the cart was empty).
  const added = shop.waitForResponse(
    (r) => r.url().includes('/carts/items') && r.request().method() === 'POST' && r.ok(),
  );
  await shop.getByRole('button', { name: 'Ajouter au panier' }).first().click();
  await added;
  // FEAT-041 (FEAT-041-Q27): the dish opens over the menu and « Ajouter » stays there.
  await expect(shop.getByRole('status').filter({ hasText: 'Ajouté au panier' })).toBeVisible();
  await shop.goto('/panier');
  await shop.getByLabel('Espèces à la livraison').check();
  await shop.getByRole('button', { name: 'Commander', exact: true }).click();
  await shop.waitForURL(/\/commandes\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  const orderId = shop.url().split('/').pop();
  const order = await call(customer.access, 'GET', `/orders/${orderId}`);

  // ── The restaurant accepts it, then marks it ready (console, computer) ──
  const consoleCtx = await signedInContext(browser, 'restaurant', owner, {
    viewport: { width: 1366, height: 900 },
  });
  const board = await consoleCtx.newPage();
  await board.goto('/restaurant');
  // The order's own card (`OrderCard`, an <article>), not its column (a <section>): the board may hold
  // other orders — the integration tests', when `verify --full` runs both on one database.
  const card = board.locator('article').filter({ hasText: order.code }).first();
  await expect(card).toBeVisible({ timeout: 30_000 });
  await card.getByRole('button', { name: 'Accepter' }).click();
  const preparing = board
    .locator('article')
    .filter({ hasText: order.code })
    .filter({ has: board.getByRole('button', { name: 'Marquer prête' }) })
    .first();
  await expect(preparing).toBeVisible({ timeout: 30_000 });
  await preparing.getByRole('button', { name: 'Marquer prête' }).click();

  // ── The courier gets the offer, accepts, picks up and delivers with the code (app, phone) ──
  const app = await signedInContext(browser, 'courier', courier, {
    viewport: { width: 390, height: 844 },
    geolocation: { latitude: RESTAURANT.lat, longitude: RESTAURANT.lng },
    permissions: ['geolocation'],
  });
  const phone = await app.newPage();
  await phone.goto('/home');
  await call(courier.access, 'POST', '/couriers/me/location', [
    {
      lat: RESTAURANT.lat,
      lng: RESTAURANT.lng,
      accuracyM: 10,
      timestamp: new Date().toISOString(),
    },
  ]);
  // FEAT-052: the offer, the delivery and its problem sheet, on a phone, a tablet and a computer.
  const accept = phone.getByRole('button', { name: 'Accepter' });
  await expect(accept).toBeVisible({ timeout: 60_000 });
  const fits = (where, ready) =>
    measureInPlace(phone, where, () => expect(ready).toBeVisible(), { width: 390, height: 844 });
  const found = await fits('l’offre', accept);
  await accept.click();
  const arrived = phone.getByRole('button', { name: 'Je suis au restaurant' });
  await expect(arrived).toBeVisible({ timeout: 30_000 });
  found.push(...(await fits('la livraison', arrived)));
  await phone.getByRole('button', { name: 'Signaler un problème' }).click();
  const close = phone.getByRole('button', { name: 'Fermer' });
  await expect(close).toBeVisible();
  found.push(...(await fits('la fenêtre du problème', close)));
  await close.click();
  expect(found).toEqual([]);
  await arrived.click();
  await phone.getByRole('button', { name: 'Commande récupérée' }).click();
  await phone.getByRole('button', { name: 'Je suis arrivé' }).click({ timeout: 30_000 });

  // The customer reads the code on their order page and gives it to the courier.
  const codeBox = shop.getByLabel('Code de livraison');
  await expect(codeBox).toBeVisible({ timeout: 45_000 });
  const code = (await codeBox.locator('p').nth(1).innerText()).replace(/\D/g, '');
  expect(code).toMatch(/^\d{4,6}$/);
  await phone.locator('input').last().fill(code);
  await phone.getByRole('button', { name: 'Confirmer la livraison' }).click();

  // ── The customer's page says « Livrée » ──
  await expect(shop.getByText('Livrée').first()).toBeVisible({ timeout: 45_000 });
  await expect
    .poll(async () => (await call(customer.access, 'GET', `/orders/${orderId}`)).status, {
      timeout: 30_000,
    })
    .toBe('delivered');

  await Promise.all([site.close(), consoleCtx.close(), app.close()]);
});

test('SPEC-037-01-SC02 (FEAT-037-AC03), SPEC-047-07-SC05, SPEC-047-07-SC03 (FEAT-047-AC09) — un admin annule une commande avec une raison et son code à six chiffres ; la liste, le panneau de la commande et la fenêtre du code tiennent aux 7 tailles', async ({
  browser,
}) => {
  test.setTimeout(3 * 60_000);
  const order = await placeCashOrder(customer);

  // The admin's second factor, enrolled through the API; the test computes the codes.
  const { secretBase32 } = await call(admin.access, 'POST', '/auth/mfa/setup');
  const enrolledAt = Date.now();
  await call(admin.access, 'POST', '/auth/mfa/verify', { code: totp(secretBase32, enrolledAt) });

  // The step-up window is per session (`markStepUpVerified(sessionId)`): enrolling through the API
  // opened it for that session only. The browser gets a fresh session, which must ask for the code.
  const browserSession = await signIn(PHONES.admin);
  const computer = { width: 1366, height: 900 };
  const ctx = await signedInContext(browser, 'admin', browserSession, { viewport: computer });
  const page = await ctx.newPage();
  await page.goto('/admin/orders');
  // FEAT-047 (SPEC-047-07-SC05): the list with the journey's order, then its panel, measured at the
  // seven widths (the window resized in place), then back to 1366 px — the cancel goes on as before.
  const row = () => page.getByText(order.code).filter({ visible: true }).first();
  await expect(row()).toBeVisible({ timeout: 30_000 });
  const found = await measureInPlace(
    page,
    'la liste des commandes',
    () => expect(row()).toBeVisible(),
    computer,
  );
  await row().click();
  const cancel = page.getByRole('button', { name: 'Annuler la commande' });
  await expect(cancel).toBeVisible();
  found.push(
    ...(await measureInPlace(
      page,
      'le panneau de la commande',
      () => expect(cancel).toBeVisible(),
      computer,
    )),
  );
  await cancel.click();
  await page.getByLabel('Raison').fill('Le client a appelé pour annuler (test du parcours).');
  await page.getByRole('button', { name: 'Confirmer l’annulation' }).click();
  const dialog = page.getByRole('dialog', { name: 'Confirmez avec votre code' });
  await expect(dialog).toBeVisible();
  // SPEC-047-07-SC03: the code's window, measured here — where the step-up is not open yet.
  found.push(
    ...(await measureInPlace(
      page,
      'la fenêtre « Confirmez avec votre code »',
      () => expect(dialog).toBeVisible(),
      computer,
    )),
  );

  // A code from a new 30-second window: one already used is refused.
  const nextWindow = (Math.floor(enrolledAt / 30_000) + 1) * 30_000;
  if (Date.now() < nextWindow) await page.waitForTimeout(nextWindow - Date.now() + 500);
  await expect(dialog).toBeVisible();
  // The field sends the code on its sixth digit (`onComplete`, as on the sign-in screens).
  await dialog.getByLabel('Code à 6 chiffres').fill(totp(secretBase32));
  await expect(dialog).toBeHidden();

  await expect
    .poll(async () => (await call(customer.access, 'GET', `/orders/${order.id}`)).status, {
      timeout: 30_000,
    })
    .toBe('cancelled');
  await ctx.close();
  expect(found, 'la liste, le panneau et la fenêtre du code tiennent aux 7 tailles').toEqual([]);
});
