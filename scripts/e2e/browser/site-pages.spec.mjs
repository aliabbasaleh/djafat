// FEAT-045 (SPEC-045-05-SC01, SC02, R-25 for the site; SPEC-045-03-SC04): the site's pages not yet
// measured, on the production build — none wider than the window at the 7 sizes, each showing its title;
// and an address's instructions really cleared by the server. The customer is this journey's own number
// (SPEC-045-05 R6); its address, its cancelled order and its cart are made through the existing routes.
// FEAT-051: the long texts' table of contents and the links between the information pages (F-03); the line
// under « Commander » and « Créer mon compte » that leads to the two legal ones (F-89). FEAT-028: the total in
// the same bar, whatever the button says.
// The owner opens the demo restaurant all day first, as the order journeys do, so that the order can be
// placed at any hour (a session shared with `restaurant-pages`: three codes in a full suite, not four).
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { ORIGIN, PORTS, call, ownerSignIn, signIn, signedInContext } from './support.mjs';

test.describe.configure({ mode: 'serial' });

const SIZES = [320, 360, 390, 768, 1024, 1366, 1920];
const PHONE = '+23566000046';
const LABEL = 'Parcours FEAT-045';

/** How far the document is wider than the window (0 or less: nothing wider than the screen). */
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** Waits until the page's animations that end (a sheet sliding up, a fade) have ended. */
const settled = (page) =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  );

const viewport = (width) => ({ width, height: width < 905 ? 844 : 900 });
const EMPTY_STATES = {
  '/panier': 'Votre panier est vide',
  '/une-page-qui-n-existe-pas': 'Page introuvable',
};

let customer, address, cancelled;

async function addFrites() {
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
}

async function removeOurs() {
  const list = await call(customer.access, 'GET', '/users/me/addresses');
  for (const a of list.filter((x) => x.label === LABEL)) {
    await call(customer.access, 'DELETE', `/users/me/addresses/${a.id}`);
  }
}

test.beforeAll(async () => {
  const owner = await ownerSignIn();
  await call(owner.access, 'PUT', '/restaurants/me/hours', {
    hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opensMinutes: 0, closesMinutes: 0 })),
  });
  customer = await signIn(PHONE);
  await removeOurs();
  address = await call(customer.access, 'POST', '/users/me/addresses', {
    label: LABEL,
    quartier: 'Klemat',
    landmark: 'Marché central',
    recipientPhone: PHONE,
    instructions: 'Sonnez deux fois',
    coordinates: { lat: 12.13, lng: 15.06 },
    isDefault: true,
  });
  await addFrites();
  const { order } = await call(customer.access, 'POST', '/orders', {}, randomUUID());
  cancelled = await call(customer.access, 'POST', `/orders/${order.id}/cancel`, {});
  cancelled = cancelled.order ?? cancelled;
  await addFrites(); // « le panier avec un plat »
});

test.afterAll(async () => {
  if (!customer) return;
  await call(customer.access, 'DELETE', '/carts').catch(() => {});
  await removeOurs();
});

test('SPEC-045-05-SC01, SPEC-053-01-SC06 (FEAT-045-AC09, FEAT-053-AC06) — pages des visiteurs : rien de plus large que l’écran aux 7 tailles, chacune avec son titre', async ({
  browser,
}) => {
  const pages = [
    '/compte',
    '/panier',
    '/a-propos',
    '/accessibilite',
    '/conditions',
    '/confidentialite',
    '/contact',
    '/une-page-qui-n-existe-pas',
  ];
  const wider = [];
  for (const width of SIZES) {
    for (const route of pages) {
      const ctx = await browser.newContext({
        baseURL: ORIGIN(PORTS.web),
        viewport: viewport(width),
      });
      const page = await ctx.newPage();
      await page.goto(route);
      // The empty cart and the unknown page are an empty state: their title is its first line.
      const emptyState = EMPTY_STATES[route];
      const title = emptyState
        ? page.getByText(emptyState, { exact: true })
        : page.getByRole('heading', { level: 1 }).first();
      await expect(title, `${route} à ${width} px`).toBeVisible({ timeout: 30_000 });
      await page.waitForLoadState('networkidle');
      await settled(page);
      const extra = await overflow(page);
      if (extra > 0) wider.push(`${route} à ${width} px : +${extra} px`);
      await ctx.close();
    }
  }
  expect(wider).toEqual([]);
});

test('SPEC-055-02-SC01, SPEC-055-02-SC02, SPEC-055-02-SC03 — « Mon compte » sans session : la carte seule, son logo ramène à l’accueil et au menu', async ({
  browser,
}) => {
  for (const width of [390, 1366]) {
    const at = `à ${width} px`;
    const ctx = await browser.newContext({
      baseURL: ORIGIN(PORTS.web),
      viewport: viewport(width),
    });
    const page = await ctx.newPage();
    await page.goto('/compte');
    await expect(page.getByRole('heading', { level: 1, name: 'Mon compte' }), at).toBeVisible();
    await expect(page.getByRole('banner'), `l’en-tête ${at}`).toHaveCount(0);
    await expect(page.getByRole('contentinfo'), `le pied de page ${at}`).toHaveCount(0);
    await page.getByRole('link', { name: 'DJAFAT, accueil' }).click();
    await expect(page, at).toHaveURL(`${ORIGIN(PORTS.web)}/`);
    await expect(page.getByRole('banner'), `l’en-tête revenu ${at}`).toBeVisible();
    await ctx.close();
  }
});

test('SPEC-055-02-SC03 — « Mon compte » sur un réseau lent : la carte et le logo avant les scripts, jamais la barre du site', async ({
  browser,
}) => {
  const ctx = await browser.newContext({ baseURL: ORIGIN(PORTS.web), viewport: viewport(390) });
  const page = await ctx.newPage();
  await page.route('**/_next/static/**/*.js', (route) => route.abort());
  await page.goto('/compte');
  await expect(page.getByText('Mon compte', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: 'DJAFAT' })).toHaveCount(1);
  await expect(page.getByRole('banner')).toHaveCount(0);
  await ctx.close();
});

test('SPEC-031-03 R3, SPEC-053-01-SC04 (FEAT-053-AC02) — le sommaire des conditions et un lien d’une page à l’autre amènent le titre de l’article sous la barre du site', async ({
  browser,
}) => {
  for (const width of [390, 1366]) {
    const ctx = await browser.newContext({
      baseURL: ORIGIN(PORTS.web),
      viewport: viewport(width),
    });
    const page = await ctx.newPage();
    /** In the window, and not behind the sticky bar. */
    const shown = async (name) => {
      const title = page.getByRole('heading', { level: 2, name });
      await expect(title, `${name} à ${width} px`).toBeInViewport({ ratio: 1 });
      const onTop = () =>
        title.evaluate((node) => {
          const box = node.getBoundingClientRect();
          return node === document.elementFromPoint(box.left + 4, box.top + 2);
        });
      await expect.poll(onTop, `${name} à ${width} px`).toBe(true);
    };

    await page.goto('/conditions');
    // SPEC-053-01 R3: folded above the text.
    await page.locator('summary', { hasText: 'Sommaire' }).click();
    const contents = page.getByRole('navigation', { name: 'Sommaire' });
    await contents.getByRole('link', { name: 'Annuler, être remboursé' }).click();
    await shown(/Annuler, être remboursé$/);

    await page.getByRole('link', { name: 'comment ce choix est fait' }).click();
    await expect(page).toHaveURL(/\/confidentialite#especes$/);
    await shown(/Le paiement en espèces, décidé automatiquement$/);
    await ctx.close();
  }
});

test('SPEC-053-01-SC07 (FEAT-053-AC07) — les cinq pages d’information : d’une page à l’autre, le titre et les cartes gardent leur place', async ({
  browser,
}) => {
  for (const width of [390, 1366]) {
    const ctx = await browser.newContext({
      baseURL: ORIGIN(PORTS.web),
      viewport: viewport(width),
    });
    const page = await ctx.newPage();
    await page.goto('/contact');
    const footer = page.getByRole('navigation', { name: 'Informations' });
    const places = {};
    for (const name of [
      'Confidentialité',
      'Conditions d’utilisation',
      'Accessibilité',
      'À propos',
      'Contact',
    ]) {
      await footer.getByRole('link', { name, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
      await settled(page);
      // Measured from the top of the document: the click was at its bottom.
      places[name] = await page.evaluate(() => {
        const box = (node) => node.getBoundingClientRect();
        const column = box(document.querySelector('main > header + *'));
        const title = box(document.querySelector('main h1'));
        return [title.left, title.top + scrollY, column.left, column.width].map(Math.round);
      });
    }
    const [first] = Object.values(places);
    for (const [name, place] of Object.entries(places)) {
      expect(place, `${name} à ${width} px`).toEqual(first);
    }
    await ctx.close();
  }
});

test('SPEC-045-05-SC02 (FEAT-045-AC09) — pages d’un client : rien de plus large que l’écran aux 7 tailles, chacune avec son titre', async ({
  browser,
}) => {
  const pages = [
    ['/compte', 'Compte'],
    ['/profil', 'Mon profil'],
    ['/adresses', 'Mes adresses'],
    ['/adresses?ajout=1', 'Nouvelle adresse'],
    ['/commandes', 'Mes commandes'],
    [`/commandes/${cancelled.id}`, null],
    ['/panier', 'Mon panier'],
  ];
  const wider = [];
  for (const width of SIZES) {
    for (const [route, name] of pages) {
      const ctx = await signedInContext(browser, 'web', customer, { viewport: viewport(width) });
      const page = await ctx.newPage();
      await page.goto(route);
      const title = name
        ? page.getByRole('heading', { name, exact: true }).first()
        : page.getByRole('heading', { level: 1 }).first();
      await expect(title, `${route} à ${width} px`).toBeVisible({ timeout: 30_000 });
      await page.waitForLoadState('networkidle');
      await settled(page);
      const extra = await overflow(page);
      if (extra > 0) wider.push(`${route} à ${width} px : +${extra} px`);
      await ctx.close();
    }
  }
  expect(wider).toEqual([]);
});

test('SPEC-051-11-SC03 (FEAT-051-AC11) — sur un téléphone, la phrase se lit avec « Commander » sans défiler ; la barre ne cache ni la fin de la page, ni ce que le clavier atteint', async ({
  browser,
}) => {
  /** Under a finger, at the element's centre and at its lower edge, something else answers. */
  const covered = (locator) =>
    locator.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [box.top + box.height / 2, box.bottom - 2].some((y) => {
        const top = document.elementFromPoint(box.left + box.width / 2, y);
        return !top || !(node.contains(top) || top.contains(node));
      });
    });
  for (const size of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
  ]) {
    const at = `à ${size.width} px`;
    const ctx = await signedInContext(browser, 'web', customer, { viewport: size });
    const page = await ctx.newPage();
    await page.goto('/panier');
    await expect(page.getByRole('button', { name: 'Commander', exact: true })).toBeInViewport({
      ratio: 1,
      timeout: 30_000,
    });
    const line = page.getByText(/^En commandant, vous acceptez les/);
    await expect(line, at).toBeInViewport({ ratio: 1 });
    expect(await covered(line), `la phrase ${at}`).toBe(false);

    await page.getByRole('button', { name: 'Vider le panier' }).focus();
    for (const name of ['Changer l’adresse de livraison', 'Espèces à la livraison']) {
      await page.keyboard.press('Tab');
      const control = page.locator(':focus');
      await expect(control, at).toHaveAccessibleName(new RegExp(name));
      expect(await covered(control), `${name} ${at}`).toBe(false);
    }

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const last = page.getByRole('contentinfo').getByRole('link').last();
    await expect(last, at).toBeInViewport({ ratio: 1 });
    expect(await covered(last), `le dernier lien ${at}`).toBe(false);
    await ctx.close();
  }
});

test('SPEC-028-01-SC07 (FEAT-028-AC02) — réseau coupé sur un petit téléphone : le texte long du bouton ne cache rien du total', async ({
  browser,
}) => {
  const ctx = await signedInContext(browser, 'web', customer, {
    viewport: { width: 320, height: 568 },
  });
  const page = await ctx.newPage();
  // The order never leaves the phone: nothing is created.
  await page.route('**/v1/orders', (route) =>
    route.request().method() === 'POST' ? route.abort('connectionrefused') : route.continue(),
  );
  await page.goto('/panier');
  await page.getByRole('button', { name: 'Commander', exact: true }).click({ timeout: 30_000 });
  // The page first tries again by itself, a few times.
  const button = page.getByRole('button', { name: 'Réessayer l’envoi par Internet' });
  await expect(button).toBeVisible({ timeout: 40_000 });
  const amount = button.locator('xpath=../..').locator('strong');
  for (const size of [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
  ]) {
    const at = `à ${size.width} px`;
    await page.setViewportSize(size);
    await expect(button, at).toBeInViewport({ ratio: 1 });
    await expect(amount, at).toBeInViewport({ ratio: 1 });
    const text = await amount.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      const top = document.elementFromPoint(box.right - 2, box.top + box.height / 2);
      return { right: box.right, lines: range.getClientRects().length, readable: top === node };
    });
    expect(text, at).toMatchObject({ lines: 1, readable: true });
    expect(text.right, at).toBeLessThanOrEqual((await button.boundingBox()).x);
  }
  await ctx.close();
});

test('SPEC-051-11-SC04 (FEAT-051-AC11) — lire les conditions pendant l’inscription : un autre onglet, et ce qui est écrit reste', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    baseURL: ORIGIN(PORTS.web),
    viewport: viewport(390),
  });
  const page = await ctx.newPage();
  await page.goto('/compte');
  await page.getByRole('tab', { name: 'Créer un compte' }).click();
  const name = page.getByLabel('Nom complet');
  await name.fill('Hawa Brahim');
  for (const title of ['Conditions d’utilisation', 'Confidentialité']) {
    const opened = ctx.waitForEvent('page');
    await page.getByRole('link', { name: `${title} (nouvel onglet)` }).click();
    const text = await opened;
    await expect(text.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await text.close();
  }
  await expect(name).toHaveValue('Hawa Brahim');
  await ctx.close();
});

test('SPEC-045-03-SC04 (FEAT-045-AC07) — vider les instructions d’une adresse : le serveur les efface vraiment', async ({
  browser,
}) => {
  const ctx = await signedInContext(browser, 'web', customer, { viewport: viewport(390) });
  const page = await ctx.newPage();
  await page.goto('/adresses');
  const card = page.getByRole('listitem').filter({ hasText: LABEL });
  await expect(card).toBeVisible({ timeout: 30_000 });
  await card.getByRole('button', { name: /^Modifier/ }).click();
  const field = page.getByLabel('Instructions de livraison (facultatif)');
  await expect(field).toHaveValue('Sonnez deux fois');
  await field.fill('');
  const saved = page.waitForResponse(
    (r) =>
      r.request().method() === 'PATCH' &&
      new URL(r.url()).pathname === `/v1/users/me/addresses/${address.id}`,
  );
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  expect((await saved).ok()).toBe(true);

  const again = await call(customer.access, 'GET', `/users/me/addresses/${address.id}`);
  expect(again.instructions).toBeNull();
  await ctx.close();
});
