// FEAT-043: the home page and the restaurant list in a real browser, on the production build — the
// three trust points (lines on a phone, columns on a computer), and since FEAT-045 (SPEC-045-01 R1)
// no sign-up of the other portals at the end of the home page; the list's row of filters stuck under the site's bar, sideways on a phone, and
// « Trier » opening its sheet or its menu; the greeting's line kept for a signed-in visit
// (SPEC-043-01 v2 point 6). Nothing is ordered or changed.
import { expect, test } from '@playwright/test';
import { ORIGIN, PORTS, call, signIn, signedInContext } from './support.mjs';

const SIZES = [320, 360, 390, 768, 1024, 1366, 1920];
const POINTS = [
  'Payez à la livraison ou par mobile money',
  'Des livreurs de votre quartier',
  'Suivez votre commande en direct',
];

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

async function visitorPage(browser, width, route) {
  const ctx = await browser.newContext({
    baseURL: ORIGIN(PORTS.web),
    ignoreHTTPSErrors: true,
    locale: 'fr-FR',
    viewport: { width, height: width < 905 ? 844 : 900 },
  });
  const page = await ctx.newPage();
  await page.goto(route);
  return { ctx, page };
}

test('SPEC-043-01-SC02, SPEC-043-01-SC05, SPEC-045-01-SC01 (FEAT-043-AC01, AC06, AC10; FEAT-045-AC01) — l’accueil : trois lignes à 390 px, trois colonnes à 1366 px, « Voir tous les restaurants » à la fin sans invitation à devenir livreur ni à inscrire un restaurant, rien de plus large que l’écran aux 7 tailles', async ({
  browser,
}) => {
  for (const width of SIZES) {
    const { ctx, page } = await visitorPage(browser, width, '/');
    const first = page.getByText(POINTS[0], { exact: true });
    await expect(first).toBeVisible({ timeout: 30_000 });
    const boxes = [];
    for (const text of POINTS) {
      boxes.push(
        await page.getByText(text, { exact: true }).locator('xpath=ancestor::li[1]').boundingBox(),
      );
    }
    if (width < 905) {
      // One under the other.
      expect(boxes[1].y, `points at ${width} px`).toBeGreaterThanOrEqual(
        boxes[0].y + boxes[0].height - 1,
      );
      expect(boxes[2].y, `points at ${width} px`).toBeGreaterThanOrEqual(
        boxes[1].y + boxes[1].height - 1,
      );
    } else {
      // Side by side, on one line.
      expect(Math.abs(boxes[1].y - boxes[0].y), `points at ${width} px`).toBeLessThanOrEqual(1);
      expect(Math.abs(boxes[2].y - boxes[0].y), `points at ${width} px`).toBeLessThanOrEqual(1);
      expect(boxes[1].x, `points at ${width} px`).toBeGreaterThan(boxes[0].x + boxes[0].width - 1);
      expect(boxes[2].x, `points at ${width} px`).toBeGreaterThan(boxes[1].x + boxes[1].width - 1);
    }
    for (const box of boxes) {
      expect(box.x, `point at ${width} px`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `point at ${width} px`).toBeLessThanOrEqual(width);
    }

    // FEAT-045 (SPEC-045-01 R1): the page ends with « Voir tous les restaurants »; nothing on it
    // invites to become a courier or to register a restaurant.
    const seeMore = page.getByRole('link', { name: 'Voir tous les restaurants' });
    await expect(seeMore).toBeVisible();
    expect(
      await seeMore.evaluate((link) =>
        Boolean(link.closest('main')?.lastElementChild?.contains(link)),
      ),
      `« Voir tous les restaurants » last at ${width} px`,
    ).toBe(true);
    await expect(page.getByRole('region', { name: 'Travailler avec DJAFAT' })).toHaveCount(0);
    await expect(page.getByText(/Devenir livreur|Inscrire mon restaurant/)).toHaveCount(0);
    await expect(
      page.locator('a[href*="inscription=livreur"], a[href*="inscription=restaurant"]'),
    ).toHaveCount(0);
    expect(await overflow(page), `home page at ${width} px`).toBeLessThanOrEqual(0);
    await ctx.close();
  }
});

/**
 * Its own number: a new customer (the API creates the account on the first code), so the demo
 * customer's sign-in codes (3 per 10 minutes) stay for the order journeys. No delivered order, so
 * no « Votre dernière commande » card: only the greeting arrives.
 */
const GREETING_PHONE = '+23566000043';
let greetingSession = null;
/** One code for this file's tests (the tests of a file run one after the other). */
const customerSession = () => (greetingSession ??= signIn(GREETING_PHONE));

/** The home page title's top, from the top of the document. */
const titleTop = (page) =>
  page
    .getByRole('heading', { level: 1 })
    .evaluate((h) => Math.round(h.getBoundingClientRect().top + window.scrollY));

test('SPEC-043-01-SC06 (FEAT-043-AC10) — le salut ne pousse plus la page : le titre au même endroit au premier affichage et après la lecture de la session ; aucune place pour un visiteur', async ({
  browser,
}) => {
  const session = await customerSession();
  for (const width of [360, 1366]) {
    const tops = {};
    for (const who of ['client', 'visiteur']) {
      const options = {
        ignoreHTTPSErrors: true,
        locale: 'fr-FR',
        viewport: { width, height: 844 },
      };
      const ctx =
        who === 'client'
          ? await signedInContext(browser, 'web', session, options)
          : await browser.newContext({ baseURL: ORIGIN(PORTS.web), ...options });
      const page = await ctx.newPage();
      // The first paint, as the server sends it: the site's scripts held back. The mark's own
      // script is written in the page, so it still runs.
      await page.route('**/_next/static/chunks/**', (route) => route.abort());
      await page.goto('/');
      const before = await titleTop(page);
      // Then the page with its scripts: the session read, the greeting in its place.
      await page.unroute('**/_next/static/chunks/**');
      await page.goto('/');
      if (who === 'client') {
        await expect(page.getByText(/^(Bonjour|Bonsoir|Bonne nuit)/)).toBeVisible({
          timeout: 30_000,
        });
      } else {
        await page.waitForLoadState('networkidle');
      }
      const after = await titleTop(page);
      expect(
        Math.abs(after - before),
        `${who} at ${width} px: title at ${before} px first, then ${after} px`,
      ).toBeLessThanOrEqual(1);
      tops[who] = after;
      await ctx.close();
    }
    // The place is a signed-in visit's only: the visitor's title stays at the top.
    expect(tops.visiteur, `visitor's title at ${width} px`).toBeLessThan(tops.client - 40);
  }
});

/** A delivered order with these dishes, as `GET /orders/mine` sends it. */
function deliveredOrder(restaurantId, items) {
  return {
    id: '00000000-0000-4000-8000-000000000043',
    code: 'DJF-0043',
    status: 'delivered',
    total: { minor: '9000', currency: 'XAF' },
    restaurantId,
    items,
    createdAt: '2026-12-18T11:00:00Z',
    placedAt: '2026-12-18T11:00:00Z',
    deliveredAt: '2026-12-18T11:40:00Z',
  };
}

test('SPEC-043-03-SC08 (FEAT-043-AC10) — une longue commande : la carte a la hauteur d’une courte, la ligne des plats sur une ligne, coupée par « … »', async ({
  browser,
}) => {
  const session = await customerSession();
  const restaurants = await call(null, 'GET', '/restaurants?limit=50');
  const fatime = restaurants.items.find((r) => r.slug === 'chez-fatime');
  const short = [{ name: 'Frites', quantity: 2, options: [] }];
  const long = [
    'Poulet braisé à la sauce gombo',
    'Brochettes de bœuf et frites maison',
    'Jus de bissap glacé au gingembre',
    'Salade de mangue et d’avocat',
    'Riz gras au mouton',
    'Beignets de haricots',
  ].map((name, i) => ({ name, quantity: i + 1, options: [] }));

  for (const width of [360, 1366]) {
    const heights = {};
    for (const [label, items] of [
      ['courte', short],
      ['longue', long],
    ]) {
      const ctx = await signedInContext(browser, 'web', session, {
        ignoreHTTPSErrors: true,
        locale: 'fr-FR',
        viewport: { width, height: 844 },
      });
      const page = await ctx.newPage();
      // This customer has no delivered order: the answer to that one question is built here, in
      // the API's shape (page 1, limit 1); every other request is real. Not fetched again from the
      // API: in CI that second request could be dropped (« socket hang up », TEST-16).
      await page.route(/\/orders\/mine\?.*status=delivered/, (route) =>
        route.fulfill({
          json: { items: [deliveredOrder(fatime.id, items)], page: 1, limit: 1, total: 1 },
        }),
      );
      await page.goto('/');
      const card = page.getByRole('region', { name: 'Votre dernière commande' });
      await expect(card).toBeVisible({ timeout: 30_000 });
      heights[label] = (await card.boundingBox()).height;
      if (label === 'longue') {
        const line = await card.getByText(/^1× Poulet braisé/).evaluate((p) => ({
          height: p.getBoundingClientRect().height,
          lineHeight: parseFloat(getComputedStyle(p).lineHeight),
          cut: p.scrollWidth > p.clientWidth,
        }));
        expect(line.height, `dishes line at ${width} px`).toBeLessThanOrEqual(line.lineHeight + 1);
        expect(line.cut, `dishes line cut at ${width} px`).toBe(true);
      }
      await ctx.close();
    }
    expect(
      Math.abs(heights.longue - heights.courte),
      `card at ${width} px: ${heights.courte} px short, ${heights.longue} px long`,
    ).toBeLessThanOrEqual(1);
  }
});

test('SPEC-043-04-SC11, SPEC-043-04-SC12 (FEAT-043-AC07, AC10) — la liste : la rangée collée sous la barre après 600 px de défilement, de côté à 390 px, sur une ligne à 1366 px même avec 20 catégories, rien de plus large que l’écran aux 7 tailles', async ({
  browser,
}) => {
  for (const width of SIZES) {
    const { ctx, page } = await visitorPage(browser, width, '/restaurants');
    const row = page.getByRole('navigation', { name: 'Filtres' });
    await expect(row).toBeVisible({ timeout: 30_000 });
    await expect(row.getByRole('button', { name: 'Trier : Recommandés' })).toBeVisible();
    expect(await overflow(page), `list at ${width} px`).toBeLessThanOrEqual(0);

    if (width === 390 || width === 1366) {
      // Room to scroll whatever the number of restaurants seeded: a spacer at the end of the
      // row's own block, standing for a longer list (a sticky row stays only within its block).
      await row.evaluate((nav) => {
        const spacer = document.createElement('div');
        spacer.style.height = '2000px';
        nav.parentElement?.append(spacer);
        window.scrollTo(0, 600);
      });
      await page.waitForFunction(() => window.scrollY >= 600);
      const header = await page.locator('header').first().boundingBox();
      const stuck = await row.boundingBox();
      expect(
        Math.abs(stuck.y - (header.y + header.height)),
        `row under the bar at ${width} px`,
      ).toBeLessThanOrEqual(1);
      if (width === 390) {
        // The whole row scrolls sideways.
        const sideways = await row.evaluate(
          (nav) => nav.firstElementChild.scrollWidth > nav.firstElementChild.clientWidth,
        );
        expect(sideways, 'the row scrolls sideways at 390 px').toBe(true);
      }
      if (width === 1366) {
        // FEAT-043-Q18 (v2): one line here too, even with 20 categories (a real catalogue) — the
        // categories scroll sideways, « Ouvert maintenant » and « Trier » stay where they are.
        const lines = await row.evaluate((nav) => {
          const list = nav.querySelector('li[data-category]').parentElement;
          const model = list.firstElementChild;
          for (let i = list.children.length; i < 20; i += 1) {
            const copy = model.cloneNode(true);
            copy.querySelector('a').textContent = `Catégorie ${i + 1}`;
            list.append(copy);
          }
          const tops = [...nav.querySelectorAll('a, button')].map((el) =>
            Math.round(el.getBoundingClientRect().top),
          );
          return {
            lines: new Set(tops).size,
            height: Math.round(nav.getBoundingClientRect().height),
            sideways: list.scrollWidth > list.clientWidth,
          };
        });
        expect(lines.lines, 'one line of chips at 1366 px').toBe(1);
        expect(
          lines.height,
          'the stuck row at 1366 px (one line, and a thin bar)',
        ).toBeLessThanOrEqual(80);
        expect(lines.sideways, 'the categories scroll sideways at 1366 px').toBe(true);
        await expect(row.getByRole('link', { name: 'Ouvert maintenant' })).toBeInViewport();
        await expect(row.getByRole('button', { name: /^Trier/ })).toBeInViewport();
      }
      expect(await overflow(page), `list scrolled at ${width} px`).toBeLessThanOrEqual(0);
    }
    await ctx.close();
  }
});

test('SPEC-043-04-SC05 (point 6, FEAT-043-AC09) — à 390 px, la catégorie choisie est dans l’écran, annoncée choisie', async ({
  browser,
}) => {
  const { ctx, page } = await visitorPage(browser, 390, '/restaurants?search=Sandwichs');
  const row = page.getByRole('navigation', { name: 'Filtres' });
  const chip = row.getByRole('link', { name: 'Sandwichs' });
  await expect(chip).toHaveAttribute('aria-current', 'true', { timeout: 30_000 });
  await expect
    .poll(async () => {
      const box = await chip.boundingBox();
      return box.x >= 0 && box.x + box.width <= 390;
    })
    .toBe(true);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await ctx.close();
});

test('SPEC-043-04-SC05, SPEC-043-04-SC06 (FEAT-043-AC09) — toucher « Pizzas » sur ?openNow=true&search=poulet : la catégorie remplace la recherche (SPEC-052-01-SC05), le champ se vide ; la retoucher l’enlève', async ({
  browser,
}) => {
  // SPEC-027-02 v3: the site's only search field is the bar's, shown from 905 px.
  const { ctx, page } = await visitorPage(browser, 1366, '/restaurants?openNow=true&search=poulet');
  const field = page.getByRole('searchbox', { name: 'Rechercher un restaurant ou un plat' });
  await expect(field).toHaveValue('poulet', { timeout: 30_000 });
  const pizzas = page.getByRole('navigation', { name: 'Filtres' }).getByRole('link', {
    name: 'Pizzas',
  });

  // The chip is a link within the site: the page changes without reloading.
  await pizzas.click();
  // FEAT-052 (SPEC-052-01 R4): a category is its own filter, no longer a search of its name.
  await page.waitForURL((url) => url.search === '?kind=pizzas&openNow=true');
  await expect(pizzas).toHaveAttribute('aria-current', 'true');
  await expect(field).toHaveValue('');

  await pizzas.click();
  await page.waitForURL((url) => url.search === '?openNow=true');
  await expect(pizzas).not.toHaveAttribute('aria-current', 'true');
  await expect(field).toHaveValue('');
  await ctx.close();
});

test('SPEC-043-04-SC03, SPEC-043-04-SC04 (FEAT-043-AC08) — « Trier » : la fenêtre par le bas à 390 px, choisir « Mieux notés » ; le menu sous la puce à 1366 px, Échap le ferme', async ({
  browser,
}) => {
  {
    const { ctx, page } = await visitorPage(browser, 390, '/restaurants');
    await page.getByRole('button', { name: 'Trier : Recommandés' }).click();
    const sheet = page.getByRole('dialog', { name: 'Trier les restaurants' });
    await expect(sheet).toBeVisible();
    await settled(page);
    const box = await sheet.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(845);
    await expect(sheet.getByRole('link', { name: 'Recommandés' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await sheet.getByRole('link', { name: 'Mieux notés' }).click();
    await page.waitForURL(/\/restaurants\?sort=rating$/);
    await expect(page.getByRole('button', { name: 'Trier : Mieux notés' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Trier les restaurants' })).toHaveCount(0);
    await ctx.close();
  }
  {
    const { ctx, page } = await visitorPage(browser, 1366, '/restaurants');
    const chip = page.getByRole('button', { name: 'Trier : Recommandés' });
    await chip.click();
    const menu = page.getByRole('dialog', { name: 'Trier les restaurants' });
    await expect(menu).toBeVisible();
    await settled(page);
    await expect(menu.getByRole('link')).toHaveCount(4);
    const chipBox = await chip.boundingBox();
    const menuBox = await menu.boundingBox();
    expect(menuBox.y, 'the menu opens under the chip').toBeGreaterThanOrEqual(
      chipBox.y + chipBox.height - 1,
    );
    expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(1366);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(chip).toBeFocused();
    await ctx.close();
  }
});

const SEARCH_FIELD = { name: 'Rechercher un restaurant ou un plat' };

/** A phone on a slow network: the page is there, the site's scripts wait for `arrive()`. */
async function phoneBeforeScripts(browser, route) {
  const ctx = await browser.newContext({
    baseURL: ORIGIN(PORTS.web),
    ignoreHTTPSErrors: true,
    locale: 'fr-FR',
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  let arrive;
  const arrived = new Promise((resolve) => (arrive = resolve));
  await page.route('**/_next/static/**/*.js', async (route_) => {
    await arrived;
    await route_.continue().catch(() => {}); // the page may have been left meanwhile
  });
  await page.goto(route, { waitUntil: 'commit' });
  const magnifier = page.getByRole('button', { name: 'Rechercher', exact: true });
  await expect(magnifier).toBeVisible({ timeout: 30_000 });
  return { ctx, page, magnifier, arrive };
}

test('SPEC-027-02-SC14 — à 390 px, avant les scripts du site : la loupe montre le champ, « pou » et Entrée ouvrent les résultats', async ({
  browser,
}) => {
  const { ctx, page, magnifier, arrive } = await phoneBeforeScripts(browser, '/');
  const field = page.getByRole('searchbox', SEARCH_FIELD);
  await expect(field).toBeHidden();
  await magnifier.click();
  await expect(field).toBeFocused();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await field.fill('pou');
  await field.press('Enter');
  await page.waitForURL((url) => url.search === '?search=pou', { waitUntil: 'commit' });
  await expect(page.getByText('Résultats pour « pou »')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('heading', { level: 2, name: 'Chez Fatimé' })).toBeVisible();
  arrive();
  await ctx.close();
});

// `/` is rendered on demand; `/conditions` is built ahead of time, its field replaced when React comes.
for (const route of ['/', '/conditions']) {
  test(`SPEC-027-02-SC14 — à 390 px, sur ${route}, les scripts arrivent pendant la frappe : la fenêtre « Rechercher » s’ouvre avec le texte`, async ({
    browser,
  }) => {
    const { ctx, page, magnifier, arrive } = await phoneBeforeScripts(browser, route);
    await magnifier.click();
    await page.getByRole('searchbox', SEARCH_FIELD).fill('pou');
    arrive();
    const sheet = page.getByRole('dialog', { name: 'Rechercher' });
    const field = sheet.getByRole('searchbox', SEARCH_FIELD);
    await expect(field).toHaveValue('pou', { timeout: 30_000 });
    await expect(field).toBeFocused();
    await page.keyboard.type('l');
    await expect(field).toHaveValue('poul');
    await ctx.close();
  });
}

test('SPEC-027-02-SC13 — à 1366 px, « pou » : « Au menu » propose Chez Fatimé, Entrée le liste', async ({
  browser,
}) => {
  const { ctx, page } = await visitorPage(browser, 1366, '/');
  const field = page.getByRole('searchbox', SEARCH_FIELD);
  await expect(async () => {
    await field.fill('');
    await field.pressSequentially('pou');
    await expect(
      page.getByRole('region', { name: 'Au menu' }).getByRole('link', { name: /Chez Fatimé/ }),
    ).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
  await field.press('Enter');
  await page.waitForURL((url) => url.search === '?search=pou');
  await expect(page.getByRole('heading', { level: 2, name: 'Chez Fatimé' })).toBeVisible();
  await ctx.close();
});
