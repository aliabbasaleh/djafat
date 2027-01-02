// FEAT-049 (SPEC-049-01 to SPEC-049-03): the delivery alerts of the admin console, on the production
// build behind Caddy. Two real orders taken by phone, made ready by the restaurant: one waits for a
// courier (the browser's clock seven minutes ahead), the other's delivery is declared failed and
// by the courier who accepted it, and comes back through the worker and the real time. Then the bar and its list with the longest
// contents at the seven widths, the sound's switch, and the finance, which has none of it. One code
// for the demo admin, the owner's and the courier's sessions shared with other files, none for
// finance and support (the console goes by the roles it stored; the server's own rules are the
// API's tests).
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import {
  ORIGIN,
  PHONES,
  PORTS,
  call,
  courierSignIn,
  measureInPlace,
  ownerSignIn,
  signIn,
  signedInContext,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const API_ORIGIN = ORIGIN(PORTS.api);
const COMPUTER = { width: 1366, height: 900 };
const PHONE = { width: 390, height: 844 };
const MINUTE = 60_000;

let admin;
let owner;
let courier;
/** The deliveries made here, cancelled at the end: no order of these tests waits for a courier. */
const open = new Set();

const bar = (page) => page.getByRole('region', { name: 'Livraisons à traiter' });
const list = (page) => page.getByRole('dialog', { name: 'Livraisons à traiter' });
const itemOf = (page, code) => list(page).getByRole('listitem').filter({ hasText: code });

/** An order taken by phone, accepted and made ready; its delivery's id with it. */
async function readyOrder() {
  const menu = await call(null, 'GET', '/restaurants/chez-fatime/menu');
  const fries = (menu.categories ?? menu)
    .flatMap((category) => category.products ?? [])
    .find((product) => product.name === 'Frites');
  const { order } = await call(
    admin.access,
    'POST',
    '/admin/phone-orders',
    {
      // Not a new number: with no payment given the order is paid at the door, and the cash
      // rule (FEAT-015) refuses that to an account of the day between 22:00 and 06:00 in
      // N'Djamena — which made this whole journey fail at night. `run.mjs` prepares this
      // number as an account aged 30 days, accepted at any hour; the reasons are written
      // next to `PHONES.alerts`. The account is fresh at every run, so it has no name yet
      // and the one below is the one the console shows.
      customerPhone: PHONES.alerts,
      customerName: 'Cliente des alertes',
      items: [{ productId: fries.id, quantity: 1 }],
      address: {
        quartier: 'Moursal',
        landmark: 'Près du marché',
        coordinates: { lat: 12.13, lng: 15.06 },
      },
    },
    randomUUID(),
  );
  await call(owner.access, 'POST', `/orders/${order.id}/confirm`);
  await call(owner.access, 'POST', `/orders/${order.id}/ready`);
  // « Prête » makes the delivery on its own; this route gives it back. Asked in the same instant, it
  // makes it a second time and answers 500 (B-100 of the plan, not what is tested here): asked again.
  let delivery;
  await expect(async () => {
    delivery = await call(admin.access, 'POST', '/deliveries', { orderId: order.id });
  }, 'la livraison de la commande prête').toPass({ timeout: 10_000 });
  open.add(delivery.id);
  return { order, delivery };
}

const cancelDelivery = (id) =>
  call(
    admin.access,
    'POST',
    `/deliveries/${id}/cancel`,
    { reason: 'Fin de l’essai des alertes' },
    randomUUID(),
  ).then(() => open.delete(id));

/** The courier is at the restaurant once online: the next ready order is offered to them. */
async function setCourier(status) {
  await call(courier.access, 'POST', '/couriers/me/status', { status }).catch(() => {});
  if (status !== 'online') return;
  await call(courier.access, 'POST', '/couriers/me/location', [
    { lat: 12.136, lng: 15.057, accuracyM: 10, timestamp: new Date().toISOString() },
  ]);
}

test.beforeAll(async () => {
  [admin, owner, courier] = await Promise.all([
    signIn(PHONES.admin),
    ownerSignIn(),
    courierSignIn(),
  ]);
  await setCourier('offline');
  // Open all day, whatever the hour of the run (as in order-journey).
  await call(owner.access, 'PUT', '/restaurants/me/hours', {
    hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opensMinutes: 0, closesMinutes: 0 })),
  });
});

test.afterAll(async () => {
  for (const id of open) await cancelDelivery(id).catch(() => {});
  if (courier) await setCourier('offline');
});

test('SPEC-049-01-SC03, SPEC-049-01-SC04, SPEC-049-03-SC02 (FEAT-049-AC01, FEAT-049-AC03) — une commande prête depuis 7 minutes sans livreur : la barre, la liste, le panneau de la commande ; une lecture qui échoue ne change rien ; la livraison annulée, l’alerte part d’elle-même', async ({
  browser,
}) => {
  const { order, delivery } = await readyOrder();
  const context = await signedInContext(browser, 'admin', admin, { viewport: COMPUTER });
  try {
    const page = await context.newPage();
    // 7 minutes and a half later on this computer: « depuis 7 min » however long the page takes.
    await page.clock.install({ time: Date.now() + 7.5 * MINUTE });
    await page.goto('/admin/restaurants');
    await expect(bar(page)).toContainText(/pas de livreur depuis \d+ (min|h|j)/, {
      timeout: 30_000,
    });
    await bar(page).getByRole('button', { name: 'Voir' }).click();
    const item = itemOf(page, order.code);
    await expect(item).toContainText('Pas de livreur');
    await expect(item).toContainText('Chez Fatimé · depuis 7 min');
    await expect(item.getByRole('button', { name: /^Vu/ })).toHaveCount(0); // R4: it goes by itself

    // SPEC-049-03 R4: the order's own panel, on the same page, then the list again.
    await item.getByRole('button', { name: `Voir la commande ${order.code}` }).click();
    const panel = page.getByRole('dialog', { name: `Commande ${order.code}` });
    await expect(panel.getByText('Frites')).toBeVisible();
    await expect(panel.getByText('Cliente des alertes')).toBeVisible();
    await panel.getByRole('button', { name: 'Fermer' }).click();
    await expect(item).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/restaurants$/);

    // SPEC-049-01-SC04: a minute later, the reading gets no answer: the alert stays.
    await page.route(`${API_ORIGIN}/**`, (route) => route.abort('connectionrefused'));
    const failedReading = page.waitForEvent('requestfailed', (request) =>
      request.url().includes('/admin/orders?status=ready'),
    );
    await page.clock.fastForward(MINUTE);
    await failedReading;
    await expect(item).toContainText('depuis 8 min');
    await page.unroute(`${API_ORIGIN}/**`);

    // R4: the delivery cancelled, the next reading takes the alert away, without a gesture.
    await cancelDelivery(delivery.id);
    await expect
      .poll(async () => (await call(admin.access, 'GET', `/orders/${order.id}`)).status)
      .toBe('cancelled');
    await page.clock.fastForward(MINUTE);
    await expect(item).toHaveCount(0);
    // The list closed, the focus on the page again.
    await list(page).getByRole('button', { name: 'Fermer' }).click();
    await expect(list(page)).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('SPEC-049-02-SC04, SPEC-049-03-SC03 (FEAT-049-AC02, FEAT-049-AC04) — une livraison déclarée échouée paraît sans recharger, avec son motif et un seul son ; encore là après un rechargement ; « Vu » l’enlève pour de bon', async ({
  browser,
}) => {
  await setCourier('online');
  const { order, delivery } = await readyOrder();
  await expect(async () => {
    await call(
      courier.access,
      'POST',
      `/deliveries/${delivery.id}/accept`,
      undefined,
      randomUUID(),
    );
  }, 'la course proposée au livreur, puis acceptée').toPass({ timeout: 40_000 });
  // A delivery fails only once the food is picked up.
  await call(courier.access, 'POST', `/deliveries/${delivery.id}/pickup`, undefined, randomUUID());
  const context = await signedInContext(browser, 'admin', admin, { viewport: COMPUTER });
  // Each tone the page plays, counted: an alert has two.
  await context.addInitScript(() => {
    window.tones = 0;
    const create = window.AudioContext.prototype.createOscillator;
    window.AudioContext.prototype.createOscillator = function counted() {
      window.tones += 1;
      return create.call(this);
    };
  });
  try {
    const page = await context.newPage();
    const joined = page
      .waitForEvent('websocket', (socket) => socket.url().startsWith('wss://localhost:3311/'))
      .then((socket) =>
        socket.waitForEvent('framesent', (frame) => String(frame.payload).includes('admin:ops')),
      );
    const firstReading = page.waitForResponse((r) =>
      r.url().includes('/admin/orders?status=ready'),
    );
    await page.goto('/admin/security');
    await Promise.all([joined, firstReading]);
    await page.getByRole('heading', { level: 1 }).click(); // the gesture that lets a sound play
    await page.waitForTimeout(1_000); // the server puts the socket in the room after its request

    await call(
      courier.access,
      'POST',
      `/deliveries/${delivery.id}/fail`,
      { reason: 'Client absent' },
      randomUUID(),
    );
    open.delete(delivery.id);
    await expect(bar(page)).toContainText(`Commande ${order.code} : livraison échouée`, {
      timeout: 30_000,
    });
    await expect.poll(() => page.evaluate(() => window.tones)).toBe(2);

    await page.reload();
    await bar(page).getByRole('button', { name: 'Voir' }).click();
    const item = itemOf(page, order.code);
    await expect(item).toContainText('Livraison échouée');
    await expect(item).toContainText('Chez Fatimé · à ');
    await expect(item).toContainText('Motif du livreur : Client absent');
    // What the browser keeps: ids and a time (SPEC-049-02 R4).
    const kept = await page.evaluate(
      (id) => window.localStorage.getItem(`djafat.admin.failed-deliveries.${id}`),
      admin.user.id,
    );
    expect(kept).toContain(delivery.id);
    expect(kept).not.toContain('Client absent');
    // Already there when the page opened: no sound.
    expect(await page.evaluate(() => window.tones)).toBe(0);

    await item.getByRole('button', { name: /^Vu/ }).click();
    await expect(item).toHaveCount(0);
    // The button is gone with its alert: the focus stays in the list.
    await expect(page.getByRole('dialog', { name: 'Livraisons à traiter' })).toBeFocused();
    const reading = page.waitForResponse((r) => r.url().includes('/admin/orders?status=ready'));
    await page.reload();
    await reading;
    await page.waitForTimeout(500);
    await expect(page.getByText(order.code)).toHaveCount(0);
  } finally {
    await context.close();
  }
});

/** The longest contents: three alerts, a long restaurant's name, a reason of 500 characters. */
async function longContents(page) {
  const now = Date.now();
  const ago = (minutes) => new Date(now - minutes * MINUTE).toISOString();
  const orders = [1, 2].map((n) => ({
    id: `00000000-0000-4000-8000-00000000000${n}`,
    code: `DJF-WWWWWWWWW${n}`,
    status: 'ready',
    restaurantId: '00000000-0000-4000-8000-0000000000aa',
    customerId: '00000000-0000-4000-8000-0000000000cc',
    total: { minor: '123456', currency: 'XAF' },
    createdAt: ago(3 * 24 * 60),
  }));
  const failed = {
    ...orders[0],
    id: '00000000-0000-4000-8000-000000000003',
    code: 'DJF-WWWWWWWWW3',
  };
  const reason = `Injoignable${'x'.repeat(80)} `.repeat(6).slice(0, 500);
  const ok = (body) => (route) => route.fulfill({ json: body });
  await page.route(
    (url) => url.pathname === '/v1/admin/orders' && url.searchParams.get('status') === 'ready',
    ok({ items: orders, page: 1, limit: 50, total: 2 }),
  );
  for (const order of [...orders, failed]) {
    await page.route(
      (url) => url.pathname === `/v1/orders/${order.id}`,
      ok({ ...order, items: [], updatedAt: ago(2 * 24 * 60) }),
    );
  }
  await page.route(
    (url) => url.pathname === '/v1/deliveries/essai-long',
    ok({ failedReason: reason }),
  );
  await page.route(
    (url) => url.pathname === '/v1/admin/restaurants' || url.pathname === '/v1/restaurants',
    ok({
      items: [
        {
          id: orders[0].restaurantId,
          name: 'Restaurant familial Chez Grand-mère Achta et ses filles',
        },
      ],
      page: 1,
      limit: 50,
      total: 1,
    }),
  );
  return { failed: { deliveryId: 'essai-long', orderId: failed.id, at: ago(26 * 60) }, reason };
}

/** The console with `roles` stored, and these long contents. */
async function openWith(browser, roles, viewport) {
  const session = { ...admin, user: { ...admin.user, roles } };
  const context = await signedInContext(browser, 'admin', session, { viewport });
  const page = await context.newPage();
  const { failed } = await longContents(page);
  await context.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
    },
    [
      `djafat.admin.failed-deliveries.${admin.user.id}`,
      JSON.stringify({ waiting: [failed], seen: [] }),
    ],
  );
  return { context, page };
}

test('SPEC-049-03-SC05, SPEC-049-03-SC04 (FEAT-049-AC04, FEAT-049-AC06) — trois alertes aux textes les plus longs : la barre et la liste aux 7 tailles, la barre en vue page défilée ; le son coupé le reste après un rechargement', async ({
  browser,
}) => {
  test.setTimeout(3 * 60_000);
  const { context, page } = await openWith(browser, ['admin'], COMPUTER);
  try {
    await page.goto('/admin/security');
    await expect(bar(page)).toContainText('3 livraisons à traiter', { timeout: 30_000 });
    const found = await measureInPlace(
      page,
      'la barre',
      () => expect(bar(page)).toBeVisible(),
      COMPUTER,
    );
    const place = page.locator('main > [class*="_banner__"]');
    for (const viewport of [
      { width: 390, height: 500 },
      { width: 1366, height: 400 },
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(400);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      const top = viewport.width < 905 ? 56 : 0;
      await expect
        .poll(async () => Math.round((await place.boundingBox()).y), `à ${viewport.width} px`)
        .toBe(top);
    }
    await page.setViewportSize(COMPUTER);

    await bar(page).getByRole('button', { name: 'Voir' }).click();
    await expect(list(page).getByRole('listitem')).toHaveCount(3);
    await expect(list(page).getByText(/Motif du livreur : Injoignable/)).toBeVisible();
    await expect(
      list(page)
        .getByText(/Grand-mère Achta/)
        .first(),
    ).toBeVisible();
    found.push(
      ...(await measureInPlace(
        page,
        'la liste',
        () => expect(list(page).getByRole('listitem')).toHaveCount(3),
        COMPUTER,
      )),
    );
    expect(found).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(bar(page).getByRole('button', { name: 'Voir' })).toBeFocused();

    // SPEC-049-03-SC04: on after the first click; off, it stays off once reloaded; then on again.
    const sound = (name) => bar(page).getByRole('button', { name });
    await expect(sound('Son activé')).toHaveAttribute('aria-pressed', 'true');
    await sound('Son activé').click();
    await expect(sound('Son coupé')).toHaveAttribute('aria-pressed', 'false');
    await page.reload();
    await expect(bar(page)).toBeVisible({ timeout: 30_000 });
    await page.getByRole('heading', { level: 1 }).click();
    await expect(sound('Son coupé')).toBeVisible();
    await sound('Son coupé').click();
    await expect(sound('Son activé')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('SPEC-049-01-SC05 (FEAT-049-AC05) — le support a les alertes ; la finance n’a ni barre, ni lecture des commandes, ni temps réel', async ({
  browser,
}) => {
  for (const [role, path, sees] of [
    ['support', '/admin/orders', true],
    ['finance', '/admin/security', false],
  ]) {
    const { context, page } = await openWith(browser, [role], PHONE);
    const asked = [];
    page.on('request', (r) => {
      if (r.url().includes('status=ready&page=')) asked.push(r.url());
    });
    page.on('websocket', (socket) => asked.push(socket.url()));
    try {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 30_000 });
      if (sees) {
        await expect(bar(page)).toContainText('3 livraisons à traiter');
        expect(asked.length).toBeGreaterThanOrEqual(2);
      } else {
        await page.waitForTimeout(3_000);
        await expect(bar(page)).toHaveCount(0);
        expect(asked).toEqual([]);
      }
    } finally {
      await context.close();
    }
  }
});

// Last: it spends the admin session's refresh token.
test('SPEC-049-02 R1 (FEAT-049-AC02) — la connexion refusée (la session expirée pendant la veille) : la console renouvelle la session, se reconnecte et s’abonne', async ({
  browser,
}) => {
  const context = await signedInContext(
    browser,
    'admin',
    { ...admin, access: 'un-jeton-expire' },
    { viewport: COMPUTER },
  );
  try {
    const page = await context.newPage();
    const frames = [];
    page.on('websocket', (socket) => {
      socket.on('framesent', (frame) => frames.push(String(frame.payload)));
      socket.on('framereceived', (frame) => frames.push(String(frame.payload)));
    });
    await page.goto('/admin/security');
    // Socket.IO's own words: `44/rt` refuses the namespace, `42/rt` sends an event.
    await expect.poll(() => frames.some((frame) => frame.startsWith('44/rt'))).toBe(true);
    await expect
      .poll(
        () => frames.some((frame) => frame.startsWith('42/rt') && frame.includes('admin:ops')),
        {
          timeout: 20_000,
        },
      )
      .toBe(true);
  } finally {
    await context.close();
  }
});
