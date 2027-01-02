// FEAT-048 (SPEC-048-04, SPEC-048-05-SC05, SPEC-048-06): the restaurant console on the production
// build behind Caddy, the demo restaurant's owner signed in once for the file. The sign-in and the
// sign-up at the seven widths, the offline banner on a phone and on a computer, the history as cards
// then as a table, and every page of the console at the seven widths. The answers about
// the orders are built here (one per step of the board, 45 delivered): whatever the other files did,
// the screens are full, and nothing is written in the database.
import { expect, test } from '@playwright/test';
import {
  ORIGIN,
  PORTS,
  SEVEN_WIDTHS,
  call,
  measureInPlace,
  overflowing,
  ownerSignIn,
  signedInContext,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const APP = ORIGIN(PORTS.restaurant);
const API_ORIGIN = ORIGIN(PORTS.api);
const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1366, height: 900 };
const NARROWEST = SEVEN_WIDTHS[0];
const OFFLINE = 'Hors connexion : les nouvelles commandes n’arrivent pas. Vérifiez votre réseau.';
/** What still loads: the kit's skeleton, on show in the page. */
const SKELETON = 'main [class*="_skeleton__"]:visible';

/** The demo owner's session, opened once for the file. */
let owner;

test.beforeAll(async () => {
  owner = await ownerSignIn();
});

const order = (n, status) => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  code: `DJ-26-${String(100000 + n)}`,
  status,
  total: { minor: '1250000', currency: 'XAF' },
  items: [
    { name: 'Poulet braisé entier et ses accompagnements', quantity: 2, options: ['Très pimenté'] },
    { name: 'Jus de bissap', quantity: 3, options: [] },
  ],
  createdAt: new Date(Date.now() - n * 60_000).toISOString(),
  placedAt: new Date(Date.now() - n * 60_000).toISOString(),
});
const BOARD = ['placed', 'confirmed', 'ready', 'on_the_way'].map((s, i) => order(i + 1, s));

/**
 * The answers about the orders, built here in the API's shape: the board's four, or 45 of the
 * status asked. Not fetched again from the API: in CI that second request can be dropped (« socket
 * hang up », TEST-16; seen here on PR #87). Every other request is real.
 */
async function fillOrders(context) {
  await context.route(
    (url) => url.origin === API_ORIGIN && url.pathname === '/v1/orders',
    (route) => {
      if (route.request().method() !== 'GET') return route.fallback();
      const query = new URL(route.request().url()).searchParams;
      const status = query.get('status');
      const page = Number(query.get('page') ?? '1');
      const limit = Number(query.get('limit') ?? '20');
      const all = status ? Array.from({ length: 45 }, (_, i) => order(i + 10, status)) : BOARD;
      const items = all.slice((page - 1) * limit, page * limit);
      return route.fulfill({ json: { items, page, limit, total: all.length } });
    },
  );
}

/**
 * Every kind of day on « Horaires », whatever hours the other files left: open all day, a night
 * slot, two slots, closed. The profile is the server's, read once; only its hours are written here.
 */
async function fillHours(context) {
  const profile = await call(owner.access, 'GET', '/restaurants/me');
  const slot = (weekday, opens, closes) => ({
    weekday,
    opensMinutes: opens * 60,
    closesMinutes: closes * 60,
  });
  const hours = [
    slot(1, 0, 0),
    slot(2, 18, 2),
    ...[slot(3, 11, 15), slot(3, 18, 23)],
    ...[slot(4, 11, 15), slot(4, 22, 2)],
    slot(5, 11, 11),
    slot(6, 11, 23),
  ];
  await context.route(
    (url) => url.origin === API_ORIGIN && url.pathname === '/v1/restaurants/me',
    (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ json: { ...profile, hours } })
        : route.fallback(),
  );
}

/** The owner's console at `viewport`, its orders filled. */
async function openConsole(browser, viewport) {
  const context = await signedInContext(browser, 'restaurant', owner, { viewport });
  await fillOrders(context);
  return { context, page: await context.newPage() };
}

/** The page's title (its `h1`, or the sentence of a page that has nothing for this restaurant). */
async function expectReady(page, screen, where = screen.name) {
  const shown = screen.sentence
    ? page.getByRole('main').getByText(screen.sentence, { exact: true })
    : page.getByRole('heading', { level: 1, name: screen.title, exact: true });
  await expect(shown, where).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(SKELETON), `${where} : chargée`).toHaveCount(0, { timeout: 30_000 });
}

const cutServer = (page) =>
  page.route(`${API_ORIGIN}/**`, (route) => route.abort('connectionrefused'));
const restoreServer = (page) => page.unroute(`${API_ORIGIN}/**`);

/** SPEC-048-04 R3: under the top bar on a phone; at the top of the content, beside the menu. */
async function expectBannerInPlace(page, band, width, at) {
  const [box, edge] = await Promise.all([
    band.boundingBox(),
    page.evaluate(() => document.documentElement.clientWidth),
  ]);
  if (width < 905) {
    const bar = await page.locator('header').first().boundingBox();
    expect(Math.abs(box.y - (bar.y + bar.height)), `sous la barre ${at}`).toBeLessThanOrEqual(1);
    expect(box.x, `depuis le bord gauche ${at}`).toBeLessThanOrEqual(1);
  } else {
    const side = await page.locator('aside').boundingBox();
    expect(Math.abs(box.y), `en haut de la fenêtre ${at}`).toBeLessThanOrEqual(1);
    expect(Math.abs(box.x - (side.x + side.width)), `à droite du menu ${at}`).toBeLessThanOrEqual(
      1,
    );
  }
  expect(box.x + box.width, `jusqu’au bord droit ${at}`).toBeGreaterThanOrEqual(edge - 1);
}

test('SPEC-048-06-SC01 (FEAT-048-AC07) — la connexion et l’inscription, rouvertes à chacune des 7 tailles : rien ne sort de l’écran', async ({
  browser,
}) => {
  test.setTimeout(3 * 60_000);
  const context = await browser.newContext({ baseURL: APP });
  const page = await context.newPage();
  // Ready: the sign-in once its methods are read (the SMS button is active only then).
  const screens = [
    { path: '/login', ready: () => page.getByRole('button', { name: 'SMS', exact: true }) },
    { path: '/signup', ready: () => page.getByRole('button', { name: 'Continuer', exact: true }) },
  ];
  const found = [];
  try {
    for (const size of SEVEN_WIDTHS) {
      await page.setViewportSize(size);
      for (const screen of screens) {
        await page.goto(screen.path);
        await expect(screen.ready(), `${screen.path} à ${size.width} px`).toBeEnabled({
          timeout: 30_000,
        });
        // The form slides in (`StepIn`): measured once in place.
        await page.waitForTimeout(400);
        for (const line of await overflowing(page, { scrollingFrames: true })) {
          found.push(`${screen.path} à ${size.width} px : ${line}`);
        }
      }
    }
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});

test('SPEC-048-04-SC01, SPEC-048-04-SC02, SPEC-048-06-SC03 (FEAT-048-AC05, FEAT-048-AC07) — le serveur sans réponse : « Hors connexion : les nouvelles commandes n’arrivent pas », en vue jusqu’en bas de la page ; puis « De nouveau en ligne » et plus rien', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  const history = { name: 'l’historique', title: 'Historique' };
  // A computer's window lower than the list: the page scrolls at both widths.
  for (const viewport of [PHONE, { width: 1366, height: 600 }]) {
    const at = `à ${viewport.width} px`;
    const { context, page } = await openConsole(browser, viewport);
    let found = [];
    try {
      await page.goto('/restaurant/history');
      await expectReady(page, history);
      const band = page.locator('main > [class*="_banner__"]');
      const status = band.getByRole('status');
      await expect(status).toBeEmpty();
      // The page's own answers first: one arriving after the cut would say « De nouveau en ligne ».
      await page.waitForLoadState('networkidle');
      await cutServer(page);
      try {
        // Nobody touches anything: the console reads its orders again within 20 s, and says it.
        await expect(status).toHaveText(OFFLINE, { timeout: 30_000 });
        await expectBannerInPlace(page, band, viewport.width, at);
        const [title, box] = await Promise.all([
          page.getByRole('heading', { level: 1, name: 'Historique' }).boundingBox(),
          band.boundingBox(),
        ]);
        expect(title.y, `la page sous la bannière ${at}`).toBeGreaterThanOrEqual(
          box.y + box.height - 1,
        );
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        expect(await page.evaluate(() => window.scrollY), `la page défile ${at}`).toBeGreaterThan(
          0,
        );
        await expectBannerInPlace(page, band, viewport.width, at);
        found = await measureInPlace(
          page,
          'la page avec la bannière',
          () => expect(status).toHaveText(OFFLINE),
          viewport,
        );
      } finally {
        await restoreServer(page);
      }
      // SC02: the check finds DJAFAT again within 15 s, then nothing 3 s later.
      await expect(status).toHaveText('De nouveau en ligne', { timeout: 25_000 });
      await expect(status).toBeEmpty({ timeout: 6_000 });
    } finally {
      await context.close();
    }
    expect(found).toEqual([]);
  }
});

test('SPEC-048-04-SC05 (FEAT-048-AC05) — le tableau des commandes sans réponse du serveur : « Hors ligne », jamais « En direct » sous la bannière', async ({
  browser,
}) => {
  test.setTimeout(2 * 60_000);
  const { context, page } = await openConsole(browser, PHONE);
  try {
    await page.goto('/restaurant');
    await expectReady(page, { name: 'les commandes', title: 'Commandes' });
    const main = page.getByRole('main');
    const live = main.getByText('En direct', { exact: true });
    await expect(live).toBeVisible({ timeout: 30_000 });
    await page.waitForLoadState('networkidle');
    // Only the requests are cut: the live socket still believes it is connected, as in a real cut.
    await cutServer(page);
    try {
      await expect(main.getByText(OFFLINE, { exact: true })).toBeVisible({ timeout: 30_000 });
      await expect(main.getByText('Hors ligne', { exact: true })).toBeVisible();
      await expect(live).toHaveCount(0);
    } finally {
      await restoreServer(page);
    }
    await expect(live).toBeVisible({ timeout: 25_000 });
  } finally {
    await context.close();
  }
});

test('SPEC-048-05-SC05 (FEAT-048-AC06) — l’historique : une carte par commande à 390 px, le tableau à 1366 px, ses pages', async ({
  browser,
}) => {
  const { context, page } = await openConsole(browser, PHONE);
  try {
    await page.goto('/restaurant/history');
    await expectReady(page, { name: 'l’historique', title: 'Historique' });
    const main = page.getByRole('main');
    await expect(main.getByRole('table')).toHaveCount(0);
    const cards = main.locator('ul > li').filter({ has: page.locator('dl') });
    await expect(cards).toHaveCount(20);
    await expect(cards.first()).toContainText('DJ-26-100010');
    expect(await cards.first().locator('dt').allInnerTexts()).toEqual([
      'Statut',
      'Total',
      'Créée le',
    ]);
    await expect(main.getByText('Page 1 / 3 — 45 résultats')).toBeVisible();

    await page.setViewportSize(COMPUTER);
    const table = main.getByRole('table');
    await expect(table).toBeVisible();
    expect(await table.getByRole('columnheader').allInnerTexts()).toEqual([
      'Code',
      'Statut',
      'Total',
      'Créée le',
    ]);
    await expect(table.locator('tbody tr')).toHaveCount(20);
    await expect(main.locator('dl')).toHaveCount(0);
    for (const n of [2, 3]) {
      await main.getByRole('button', { name: 'Suivant', exact: true }).click();
      await expect(main.getByText(`Page ${n} / 3 — 45 résultats`)).toBeVisible();
    }
    await expect(table.locator('tbody tr')).toHaveCount(5);
    await expect(main.getByRole('button', { name: 'Suivant', exact: true })).toBeDisabled();
  } finally {
    await context.close();
  }
});

/** SPEC-048-06 R3: the pages of the console. The demo restaurant did not sign up by itself: two of
 * them only say so — their forms are measured in `restaurant-signup.spec.mjs`, a new restaurant's. */
const PAGES = [
  { path: '/restaurant', name: 'les commandes', title: 'Commandes' },
  { path: '/restaurant/history', name: 'l’historique', title: 'Historique' },
  { path: '/restaurant/menu', name: 'le menu', title: 'Menu' },
  { path: '/restaurant/hours', name: 'les horaires', title: 'Horaires' },
  { path: '/restaurant/profile', name: 'le profil', title: 'Profil' },
  {
    path: '/restaurant/location',
    name: 'l’emplacement',
    sentence: "Pas d'étapes pour ce restaurant",
  },
  {
    path: '/restaurant/papers',
    name: 'les papiers',
    sentence: "Réservé au responsable d'un restaurant inscrit",
  },
  { path: '/restaurant/wallet', name: 'le relevé', title: 'Relevé' },
  { path: '/restaurant/support', name: 'le support', title: 'Support' },
];

test('SPEC-048-06-SC02 (FEAT-048-AC07) — chaque page de la console, ouverte à 320 px puis redimensionnée sur place aux 7 tailles', async ({
  browser,
}) => {
  test.setTimeout(8 * 60_000);
  const { context, page } = await openConsole(browser, NARROWEST);
  await fillHours(context);
  const found = [];
  try {
    for (const screen of PAGES) {
      await page.goto(screen.path);
      const ready = (size) => expectReady(page, screen, `${screen.name} à ${size.width} px`);
      await ready(NARROWEST);
      if (screen.path === '/restaurant') {
        // The board is full: the new order's card is on show, and its two answers.
        await expect(page.getByRole('main').getByText('DJ-26-100001')).toBeVisible();
      }
      if (screen.path === '/restaurant/hours') {
        // The longest lines a day can have.
        const main = page.getByRole('main');
        await expect(main.getByText('toute la journée', { exact: true })).toHaveCount(2);
        await expect(main.getByText('(lendemain)', { exact: true })).toHaveCount(2);
      }
      if (screen.path === '/restaurant/support') {
        // SPEC-053-02-SC04: the e-mail needs no setting, the numbers do; the restaurants' own texts
        // open beside the console, which keeps ringing.
        const main = page.getByRole('main');
        await expect(main.locator('a[href^="mailto:"]')).toHaveAttribute('href', /^mailto:.+@.+/);
        const texts = main.getByRole('navigation', { name: 'Textes de DJAFAT' }).getByRole('link');
        expect(
          await texts.evaluateAll((links) =>
            links.map((a) => [new URL(a.href).pathname, a.origin === location.origin, a.target]),
          ),
        ).toEqual([
          ['/terms', true, '_blank'],
          ['/privacy', true, '_blank'],
        ]);
      }
      found.push(...(await measureInPlace(page, screen.name, ready, NARROWEST)));
    }
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});

// Last: it spends the shared session's refresh token (its access token stays good for the other files).
test('FE-19 — le direct coupé, la session expirée entre-temps (l’ordinateur en veille) : le serveur refuse la reconnexion, la console renouvelle la session et revient « En direct » sans recharger', async ({
  browser,
}) => {
  const context = await signedInContext(browser, 'restaurant', owner, { viewport: COMPUTER });
  try {
    const page = await context.newPage();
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
    await page.goto('/restaurant');
    const main = page.getByRole('main');
    await expect(main.getByText('En direct', { exact: true })).toBeVisible();

    await page.evaluate(() => {
      window.localStorage.setItem('djafat.restaurant.access', 'un-jeton-expire');
    });
    await sockets[0].close({ code: 1012 });
    await expect(main.getByText('En direct', { exact: true })).toHaveCount(0);
    // Socket.IO's own words: `44/rt` refuses the namespace. The real server's answer.
    await expect.poll(() => answers.some((answer) => answer.startsWith('44/rt'))).toBe(true);
    await expect(main.getByText('En direct', { exact: true })).toBeVisible({ timeout: 20_000 });
  } finally {
    await context.close();
  }
});
