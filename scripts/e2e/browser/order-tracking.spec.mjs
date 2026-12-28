// FEAT-042: following an order in a real browser, on the production build — the tracking page with
// its delivery code at every size, the « Commande en cours » bar under « Voir le panier » above the
// tabs (phone) or under the site's row (computer), and the offline banner. The order goes through
// the API (placed in cash, accepted, ready, taken and picked up: on its way); it is delivered and
// the cart emptied at the end, so the next files find the customer as before.
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { PHONES, call, courierSignIn, signIn, signedInContext } from './support.mjs';

const RESTAURANT = { lat: 12.136, lng: 15.057 };
const SIZES = [320, 360, 390, 768, 1024, 1366, 1920];
const OFFLINE = 'Vous êtes hors connexion. Vérifiez votre réseau.';

test.describe.configure({ mode: 'serial' });

let customer, owner, courier, order, deliveryId;

const here = () =>
  call(courier.access, 'POST', '/couriers/me/location', [
    {
      lat: RESTAURANT.lat,
      lng: RESTAURANT.lng,
      accuracyM: 10,
      timestamp: new Date().toISOString(),
    },
  ]);

async function addDish(name, quantity, replaceCart) {
  const menu = await call(null, 'GET', '/restaurants/chez-fatime/menu');
  const dish = (menu.categories ?? menu)
    .flatMap((c) => c.products ?? [])
    .find((p) => p.name === name);
  await call(customer.access, 'POST', '/carts/items', {
    productId: dish.id,
    quantity,
    selectedOptionIds: [],
    replaceCart,
  });
}

test.beforeAll(async () => {
  [customer, owner, courier] = await Promise.all([
    signIn(PHONES.customer),
    signIn(PHONES.owner),
    courierSignIn(),
  ]);
  await call(owner.access, 'PUT', '/restaurants/me/hours', {
    hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opensMinutes: 0, closesMinutes: 0 })),
  });
  await call(courier.access, 'POST', '/couriers/me/status', { status: 'online' }).catch(() => {});
  await here();

  // A cash order, accepted, ready, taken and picked up: on its way, with its delivery code.
  await addDish('Frites', 2, true);
  ({ order } = await call(customer.access, 'POST', '/orders', {}, randomUUID()));
  const methods = await call(customer.access, 'GET', `/payments/methods-for-order/${order.id}`);
  const cash = methods.find((m) => m.providerCode === 'cash');
  await call(
    customer.access,
    'POST',
    '/payments',
    { orderId: order.id, providerCode: 'cash', methodCode: cash.methodCode },
    randomUUID(),
  );
  await call(owner.access, 'POST', `/orders/${order.id}/confirm`, {});
  await call(owner.access, 'POST', `/orders/${order.id}/ready`, {});
  let offer;
  for (let i = 0; i < 40 && !offer; i++) {
    await here();
    const offers = await call(courier.access, 'GET', '/couriers/me/offers');
    offer = offers.find((o) => o.context?.orderId === order.id);
    if (!offer) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!offer) throw new Error(`no offer for ${order.code} reached the courier`);
  deliveryId = offer.deliveryId ?? offer.id;
  await call(courier.access, 'POST', `/deliveries/${deliveryId}/accept`, undefined, randomUUID());
  await here();
  await call(courier.access, 'POST', `/deliveries/${deliveryId}/pickup`, undefined, randomUUID());
  // A dish in the cart again, for « Voir le panier » on the restaurant's page.
  await addDish('Frites', 1, true);
});

test.afterAll(async () => {
  if (deliveryId) {
    const { code } = await call(customer.access, 'GET', `/deliveries/${deliveryId}/code`);
    await call(
      courier.access,
      'POST',
      `/deliveries/${deliveryId}/deliver`,
      { proofCode: code },
      randomUUID(),
    );
  }
  if (customer) await call(customer.access, 'DELETE', '/carts');
});

/** How far the document is wider than the window (0 or less: nothing wider than the screen). */
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function customerPage(browser, width, route) {
  const ctx = await signedInContext(browser, 'web', customer, {
    viewport: { width, height: width < 905 ? 844 : 900 },
  });
  const page = await ctx.newPage();
  await page.goto(route);
  return { ctx, page };
}

test('SPEC-042-01-SC04, SPEC-042-04-SC05 (FEAT-042-AC04, AC09) — le suivi d’une commande en route aux 7 tailles : l’étape en titre, le code dans l’écran, rien de plus large que l’écran', async ({
  browser,
}) => {
  for (const width of SIZES) {
    const { ctx, page } = await customerPage(browser, width, `/commandes/${order.id}`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Le livreur est en route' }),
    ).toBeVisible({ timeout: 30_000 });
    const code = page.getByLabel('Code de livraison');
    await expect(code).toBeVisible({ timeout: 30_000 });
    // No « Commande en cours » on the order's own page.
    await expect(page.getByRole('link', { name: /Commande en cours/ })).toHaveCount(0);
    const box = await code.boundingBox();
    expect(box.x, `code at ${width} px`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `code at ${width} px`).toBeLessThanOrEqual(width);
    expect(await overflow(page), `tracking page at ${width} px`).toBeLessThanOrEqual(0);
    await ctx.close();
  }
});

test('SPEC-042-02-SC10, SPEC-042-04-SC05 (FEAT-042-AC05, AC09) — « Commande en cours » : au-dessus des onglets et sous « Voir le panier » à 390 px, sous la rangée du haut à 1366 px, aux 7 tailles dans l’écran', async ({
  browser,
}) => {
  for (const width of SIZES) {
    const { ctx, page } = await customerPage(browser, width, '/restaurants/chez-fatime');
    await expect(page.getByRole('heading', { level: 1, name: 'Chez Fatimé' })).toBeVisible();
    const bar = page.getByRole('link', { name: 'Commande en cours · En route' });
    await expect(bar).toBeVisible({ timeout: 30_000 });
    await expect(bar).toHaveAttribute('href', `/commandes/${order.id}`);
    const barBox = await bar.boundingBox();

    if (width < 905) {
      // Just above the tabs, « Voir le panier » just above it, without overlapping.
      const tabs = await page
        .getByRole('navigation', { name: 'Navigation', exact: true })
        .boundingBox();
      expect(
        Math.abs(barBox.y + barBox.height - tabs.y),
        `bar on the tabs at ${width}`,
      ).toBeLessThanOrEqual(2);
      const cart = page.getByRole('link', { name: /^Voir le panier/ });
      await expect(cart).toBeVisible();
      const cartBox = await cart.boundingBox();
      expect(cartBox.y + cartBox.height, `cart above the bar at ${width}`).toBeLessThanOrEqual(
        barBox.y,
      );
      expect(barBox.height, `touch target at ${width}`).toBeGreaterThanOrEqual(44);
    } else {
      // A strip of the sticky bar, under its row.
      const row = await page.locator('header > div').first().boundingBox();
      const header = await page.locator('header').boundingBox();
      expect(barBox.y, `strip under the row at ${width}`).toBeGreaterThanOrEqual(
        row.y + row.height - 1,
      );
      expect(barBox.y + barBox.height, `strip inside the bar at ${width}`).toBeLessThanOrEqual(
        header.y + header.height + 1,
      );
    }
    expect(await overflow(page), `restaurant page at ${width} px`).toBeLessThanOrEqual(0);
    await ctx.close();
  }
});

test('SPEC-042-03-SC08, SPEC-042-04-SC05 (FEAT-042-AC07, AC09) — hors connexion : le bandeau sous la rangée du haut, la page dessous, rien de plus large que l’écran, puis « De nouveau en ligne »', async ({
  browser,
}) => {
  for (const width of [390, 1366]) {
    const { ctx, page } = await customerPage(browser, width, '/restaurants');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    const status = page.locator('header [role="status"]');
    await expect(status).toBeEmpty();
    // The page's own requests must have their answers first: one arriving after the switch is an
    // answer, so « De nouveau en ligne » (SPEC-042-03 R3) — seen in CI, TEST-17. The live
    // connection is a websocket, which does not keep the network busy.
    await page.waitForLoadState('networkidle');

    await ctx.setOffline(true);
    await expect(status).toHaveText(OFFLINE);
    const banner = await status.boundingBox();
    const row = await page.locator('header > div').first().boundingBox();
    expect(banner.y, `banner under the row at ${width}`).toBeGreaterThanOrEqual(
      row.y + row.height - 1,
    );
    expect(banner.width, `banner full width at ${width}`).toBeGreaterThanOrEqual(width - 1);
    // The page starts under it: nothing hidden.
    const main = await page.locator('#contenu').boundingBox();
    expect(main.y, `page under the banner at ${width}`).toBeGreaterThanOrEqual(
      banner.y + banner.height - 1,
    );
    if (width === 390) {
      for (const size of SIZES) {
        await page.setViewportSize({ width: size, height: 844 });
        expect(await overflow(page), `offline page at ${size} px`).toBeLessThanOrEqual(0);
      }
      await page.setViewportSize({ width, height: 844 });
    }

    await ctx.setOffline(false);
    await expect(status).toHaveText('De nouveau en ligne', { timeout: 20_000 });
    await expect(status).toBeEmpty({ timeout: 10_000 });
    await ctx.close();
  }
});

// Last: it spends the customer session's refresh token (its access token stays good for `afterAll`).
test('FE-19 — le suivi coupé, la session expirée entre-temps (le téléphone en veille) : le serveur refuse la reconnexion, la page renouvelle la session, relit la commande et revient en direct sans recharger', async ({
  browser,
}) => {
  const ctx = await signedInContext(browser, 'web', customer, {
    viewport: { width: 390, height: 844 },
  });
  try {
    const page = await ctx.newPage();
    const sockets = [];
    const answers = [];
    await page.routeWebSocket(/\/socket\.io\//, (socket) => {
      sockets.push(socket);
      const server = socket.connectToServer();
      server.onMessage((message) => {
        answers.push(String(message));
        socket.send(message);
      });
    });
    await page.goto(`/commandes/${order.id}`);
    const live = page.getByText('Suivi en direct activé', { exact: true });
    await expect(live).toBeVisible({ timeout: 30_000 });

    await page.evaluate(() => {
      window.localStorage.setItem('djafat.auth.access', 'un-jeton-expire');
    });
    const readAgain = page.waitForResponse(
      (r) => r.url().endsWith(`/v1/orders/${order.id}`) && r.status() === 200,
      { timeout: 25_000 },
    );
    await sockets.at(-1).close({ code: 1012 });
    await expect(live).toHaveCount(0);
    // Socket.IO's own words: `44/rt` refuses the namespace. The real server's answer.
    await expect.poll(() => answers.some((answer) => answer.startsWith('44/rt'))).toBe(true);
    await expect(live).toBeVisible({ timeout: 20_000 });
    await readAgain;
  } finally {
    await ctx.close();
  }
});
