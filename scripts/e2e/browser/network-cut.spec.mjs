// FEAT-045 (SPEC-045-05-SC03 to SC07, F-04): the server out of reach, in each app, on the production
// build. Once a screen is loaded, every browser request to the API fails like a refused connection (the
// site's own server rendering is not concerned); each screen says so in French — never « Failed to
// fetch » nor « Request failed with ». The sign-in screens spend no code (the request never leaves);
// the signed-in actions use accounts no other journey takes (SPEC-045-05 R6), except the courier (a
// third code in a full suite: the limit reached, not passed).
import { expect, test } from '@playwright/test';
import { ORIGIN, PHONES, PORTS, call, signIn, signedInContext } from './support.mjs';

const SIGN_IN_TEXT =
  'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.';
const NETWORK_TEXT = 'Connexion au serveur impossible : vérifiez votre connexion, puis réessayez.';
const RAW = /Failed to fetch|Request failed with|NetworkError|Load failed/;
const CUSTOMER = '+23566000047';
const SUPPORT = '+23566000005';
const STAFF = '+23566000004';

/** From now on, the browser's requests to the API (those `only` keeps) fail like a refused connection. */
async function cutServer(page, only = () => true) {
  await page.route(`${ORIGIN(PORTS.api)}/**`, (route) =>
    only(route.request()) ? route.abort('connectionrefused') : route.continue(),
  );
}

const SIGN_IN_SCREENS = [
  { app: 'web', path: '/compte', name: 'le site' },
  { app: 'admin', path: '/login', name: 'la console admin' },
  { app: 'restaurant', path: '/login', name: 'la console restaurant' },
  { app: 'courier', path: '/login', name: 'l’application livreur' },
];

for (const screen of SIGN_IN_SCREENS) {
  test(`SPEC-045-05-SC03 (FEAT-045-AC10) — ${screen.name} : la connexion par code, le serveur injoignable`, async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      baseURL: ORIGIN(PORTS[screen.app]),
      viewport: { width: 390, height: 844 },
    });
    const page = await ctx.newPage();
    await page.goto(screen.path);
    // Loaded: the sign-in methods read (the SMS button is active only then).
    const sms = page.getByRole('button', { name: 'SMS', exact: true });
    await expect(sms).toBeEnabled({ timeout: 30_000 });
    await cutServer(page);
    await sms.click();
    await page.getByLabel('Numéro de téléphone').fill('66 00 00 48');
    await page.getByRole('button', { name: 'Envoyer le code' }).click();
    await expect(page.getByText(SIGN_IN_TEXT)).toBeVisible();
    await expect(page.locator('body')).not.toContainText(RAW);
    await ctx.close();
  });
}

test('SPEC-045-05-SC04 (FEAT-045-AC10) — le panier du site, la demande du total injoignable', async ({
  browser,
}) => {
  const customer = await signIn(CUSTOMER);
  const menu = await call(null, 'GET', '/restaurants/chez-fatime/menu');
  const dish = (menu.categories ?? menu)
    .flatMap((c) => c.products ?? [])
    .find((p) => p.name === 'Frites');
  await call(customer.access, 'POST', '/carts/items', {
    productId: dish.id,
    quantity: 1,
    selectedOptionIds: [],
    replaceCart: true,
  });
  try {
    const ctx = await signedInContext(browser, 'web', customer, {
      viewport: { width: 390, height: 844 },
    });
    const page = await ctx.newPage();
    await cutServer(page, (request) => new URL(request.url()).pathname === '/v1/carts/quote');
    await page.goto('/panier');
    await expect(page.getByRole('heading', { name: 'Mon panier' })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(NETWORK_TEXT)).toBeVisible();
    await expect(page.locator('body')).not.toContainText(RAW);
    await ctx.close();
  } finally {
    await call(customer.access, 'DELETE', '/carts').catch(() => {});
  }
});

test('SPEC-045-05-SC05 (FEAT-045-AC10) — la console admin, « Commandes » le serveur injoignable', async ({
  browser,
}) => {
  const support = await signIn(SUPPORT);
  const ctx = await signedInContext(browser, 'admin', support, {
    viewport: { width: 1366, height: 900 },
  });
  const page = await ctx.newPage();
  await page.goto('/admin/orders');
  await expect(page.getByRole('heading', { name: 'Commandes', level: 1 })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByLabel('Chargement des commandes')).toHaveCount(0, { timeout: 30_000 });
  await cutServer(page);
  // Another tab: its orders are read again, and the server is out of reach.
  await page.getByRole('tab').nth(1).click();
  await expect(page.getByText('Impossible de charger les commandes')).toBeVisible();
  await expect(page.getByText(NETWORK_TEXT)).toBeVisible();
  await expect(page.locator('body')).not.toContainText(RAW);
  await ctx.close();
});

test('SPEC-045-05-SC06 (FEAT-045-AC10) — la console restaurant, un plat changé sans serveur : la phrase, l’interrupteur remis', async ({
  browser,
}) => {
  const staff = await signIn(STAFF);
  const ctx = await signedInContext(browser, 'restaurant', staff, {
    viewport: { width: 1366, height: 900 },
  });
  const page = await ctx.newPage();
  await page.goto('/restaurant/menu');
  const toggle = page.getByRole('switch', { name: 'Disponible — Frites' });
  await expect(toggle).toBeVisible({ timeout: 30_000 });
  const before = await toggle.isChecked();
  await cutServer(page);
  // The kit's switch is a checkbox under its label: the label is what a finger touches.
  await page.locator('label').filter({ has: toggle }).click();
  await expect(page.getByText(`Frites : ${NETWORK_TEXT}`)).toBeVisible();
  await expect(toggle).toBeChecked({ checked: before });
  await expect(page.locator('body')).not.toContainText(RAW);
  await ctx.close();
});

test('SPEC-045-05-SC07 (FEAT-045-AC10) — l’application livreur, « En ligne » sans serveur : son écran « Connexion au serveur impossible. »', async ({
  browser,
}) => {
  const courier = await signIn(PHONES.courier);
  const ctx = await signedInContext(browser, 'courier', courier, {
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  await page.goto('/home');
  // Found by its name (review FEAT-045, note 13): « En ligne » or « Hors ligne », as it stands.
  const online = page.getByRole('switch', { name: /^(En ligne|Hors ligne)$/ });
  await expect(online).toBeVisible({ timeout: 30_000 });
  await cutServer(page);
  await online.click();
  // The refusal, then the state read again — impossible too: the home screen's own error state
  // (FEAT-045-Q21; keeping the switch with its note is on the courier portal's list).
  await expect(page.getByText('Connexion au serveur impossible.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText(RAW);
  await ctx.close();
});
