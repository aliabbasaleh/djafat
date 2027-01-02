// FEAT-041: a restaurant's page in a real browser, on the production build — the category row kept
// under the bar, the dish's panel over the menu, the cart column, the mini-cart, and no page wider
// than the screen at the seven test sizes. A visitor: the cart is the browser's, nothing on the server.
// The last test signs a new customer in: their cart is the real server's.
import { expect, test } from '@playwright/test';
import { API, ORIGIN, PORTS, call, newIdentity, signIn, signedInContext } from './support.mjs';

const SITE = ORIGIN(PORTS.web);
const PAGE = `${SITE}/restaurants/chez-fatime`;
const SIZES = [320, 360, 390, 768, 1024, 1366, 1920];

/** The seeded menu's dish id, by name. */
async function dishId(name) {
  const menu = await (await fetch(`${API}/restaurants/chez-fatime/menu`)).json();
  const dish = menu.flatMap((c) => c.products).find((p) => p.name === name);
  if (!dish) throw new Error(`no dish ${name} in the seed`);
  return dish.id;
}

/** A visitor's cart of 2 dishes (SPEC-041-04-SC02): 2 × Poisson braisé and 1 × Jus de bissap. */
async function twoDishCart() {
  const restaurant = await (await fetch(`${API}/restaurants/chez-fatime`)).json();
  const menu = await (await fetch(`${API}/restaurants/chez-fatime/menu`)).json();
  const line = (name, quantity) => {
    const dish = menu.flatMap((c) => c.products).find((p) => p.name === name);
    if (!dish) throw new Error(`no dish ${name} in the seed`);
    return {
      productId: dish.id,
      name: dish.name,
      optionIds: [],
      optionNames: [],
      quantity,
      unitPriceMinor: dish.price.minor,
    };
  };
  return {
    restaurant: { id: restaurant.id, slug: restaurant.slug, name: restaurant.name },
    items: [line('Poisson braisé', 2), line('Jus de bissap', 1)],
  };
}

async function visitor(browser, width, cart = null) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  if (cart) {
    await ctx.addInitScript((value) => {
      if (!window.localStorage.getItem('djafat.cart.guest'))
        window.localStorage.setItem('djafat.cart.guest', value);
    }, JSON.stringify(cart));
  }
  const page = await ctx.newPage();
  await page.goto(PAGE);
  await expect(page.getByRole('heading', { level: 1, name: 'Chez Fatimé' })).toBeVisible();
  return { ctx, page };
}

/** How far the document is wider than the window (0 or less: nothing wider than the screen). */
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/**
 * The page has stopped gliding (the same place for 200 ms). Chrome drops a wheel turned while a smooth
 * scroll still runs, wholly or in part: the page then stays where the glide ends.
 */
const atRest = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = window.scrollY;
        let still = 0;
        const timer = setInterval(() => {
          still = window.scrollY === last ? still + 1 : 0;
          last = window.scrollY;
          if (still < 4) return;
          clearInterval(timer);
          resolve();
        }, 50);
      }),
  );

/** A window drawn over the page (fixed, so it never widens the document) stays inside the screen. */
async function expectInsideScreen(page, locator, what) {
  const box = await locator.boundingBox();
  const width = page.viewportSize().width;
  expect(box, what).not.toBeNull();
  expect(box.x, what).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, what).toBeLessThanOrEqual(width);
}

test('SPEC-041-04-SC02, SPEC-041-01-SC09 (FEAT-041-AC12, AC01) — aux 7 tailles, un panier de 2 plats : le restaurant, le plat dans son panneau, /panier et le mini-panier jamais plus larges que l’écran ; la rangée collée, 16:9 puis bandeau, une ou deux colonnes', async ({
  browser,
}) => {
  const cart = await twoDishCart();
  for (const width of SIZES) {
    const { ctx, page } = await visitor(browser, width, cart);
    // The cart is read: « − 2 + » on Poisson braisé, the column filled from 1240 px.
    await expect(page.getByText('Poisson braisé, 2 dans le panier').first()).toBeAttached();
    const layout = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Catégories du menu"]');
      const cover = document.querySelector('main > div');
      const list = document.querySelector('main ul');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        sticky: nav ? getComputedStyle(nav).position : null,
        coverRatio: cover ? cover.clientWidth / cover.clientHeight : null,
        columns: list ? getComputedStyle(list).gridTemplateColumns.split(' ').length : null,
      };
    });
    expect(layout.overflow, `${width} px`).toBeLessThanOrEqual(0);
    expect(layout.sticky, `${width} px`).toBe('sticky');
    if (width < 905) {
      expect(layout.coverRatio, `${width} px`).toBeCloseTo(16 / 9, 1);
      expect(layout.columns, `${width} px`).toBe(1);
    } else {
      expect(layout.coverRatio, `${width} px`).toBeGreaterThan(3);
      expect(layout.columns, `${width} px`).toBe(2);
    }

    if (width >= 905) {
      await page.getByRole('button', { name: 'Panier, 3 plats' }).click();
      await expect(page.getByRole('dialog', { name: 'Votre panier' })).toBeVisible();
      expect(await overflow(page), `${width} px, mini-panier`).toBeLessThanOrEqual(0);
      await expectInsideScreen(
        page,
        page.getByRole('dialog', { name: 'Votre panier' }),
        `${width} px, mini-panier`,
      );
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Votre panier' })).toBeHidden();
    }

    await page.getByRole('link', { name: /Poulet braisé/ }).click();
    await expect(page.getByRole('dialog', { name: 'Poulet braisé' })).toBeVisible();
    expect(await overflow(page), `${width} px, panneau du plat`).toBeLessThanOrEqual(0);
    await expectInsideScreen(
      page,
      page.getByRole('dialog', { name: 'Poulet braisé' }),
      `${width} px, panneau du plat`,
    );
    await page.goBack();
    await expect(page.getByRole('dialog', { name: 'Poulet braisé' })).toBeHidden();

    await page.goto(`${SITE}/panier`);
    await expect(page.getByRole('heading', { level: 1, name: 'Mon panier' })).toBeVisible();
    await expect(page.getByText('Jus de bissap')).toBeVisible();
    expect(await overflow(page), `${width} px, /panier`).toBeLessThanOrEqual(0);
    await ctx.close();
  }
});

test('SPEC-041-01-SC01, SPEC-041-01-SC02 (FEAT-041-AC01) — l’onglet mène à sa section sous la rangée collée, et suit la lecture', async ({
  browser,
}) => {
  const { ctx, page } = await visitor(browser, 390);
  const nav = page.getByRole('navigation', { name: 'Catégories du menu' });
  await expect(nav.getByRole('link', { name: 'Plats' })).toHaveAttribute('aria-current', 'true');

  await nav.getByRole('link', { name: 'Boissons' }).click();
  const heading = page.getByRole('heading', { level: 2, name: 'Boissons' });
  await expect(heading).toBeFocused();
  await expect(nav.getByRole('link', { name: 'Boissons' })).toHaveAttribute('aria-current', 'true');
  // The page goes down (smoothly): the row sticks under the site's bar…
  await expect.poll(async () => (await nav.boundingBox()).y).toBeLessThan(80);
  expect((await nav.boundingBox()).y).toBeGreaterThan(40);
  // …and the section's title is visible under it.
  await expect
    .poll(async () => {
      const [navBox, headBox] = await Promise.all([nav.boundingBox(), heading.boundingBox()]);
      const viewport = page.viewportSize();
      return (
        headBox.y >= navBox.y + navBox.height - 1 && headBox.y + headBox.height <= viewport.height
      );
    })
    .toBe(true);
  await expect(nav.getByRole('link', { name: 'Boissons' })).toHaveAttribute('aria-current', 'true');

  // The person scrolls back up themselves: the row follows the reading again.
  await atRest(page);
  await page.mouse.move(195, 500);
  await page.mouse.wheel(0, -3000);
  await expect(nav.getByRole('link', { name: 'Plats' })).toHaveAttribute('aria-current', 'true');
  await ctx.close();
});

test('SPEC-041-02-SC05, SPEC-041-02-SC07 (FEAT-041-AC04, AC05) — le plat s’ouvre par-dessus le menu, le retour le ferme à la même place ; « Ajouter » reste sur le menu', async ({
  browser,
}) => {
  const id = await dishId('Poisson braisé');
  const { ctx, page } = await visitor(browser, 390);
  await page.evaluate(() => window.scrollTo(0, 200));
  const before = await page.evaluate(() => window.scrollY);

  await page.getByRole('link', { name: /Poisson braisé/ }).click();
  const panel = page.getByRole('dialog', { name: 'Poisson braisé' });
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(`${PAGE}/products/${id}`);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);

  await page.goBack();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(PAGE);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);

  // « Ajouter au panier » in the panel: it closes, the menu stays, « Ajouté au panier · Annuler ».
  await page.getByRole('link', { name: /Poisson braisé/ }).click();
  await panel.getByRole('button', { name: 'Ajouter au panier' }).click();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(PAGE);
  const toast = page.getByRole('status').filter({ hasText: 'Ajouté au panier' });
  await expect(toast).toBeVisible();
  await expect(toast.getByRole('button', { name: 'Annuler' })).toBeVisible();
  await expect(page.getByText('Poisson braisé, 1 dans le panier')).toBeAttached();
  await ctx.close();
});

test('SPEC-041-02-SC06 (FEAT-041-AC04) — l’adresse d’un plat ouverte directement montre sa page entière', async ({
  browser,
}) => {
  const id = await dishId('Poisson braisé');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${PAGE}/products/${id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Poisson braisé' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Chez Fatimé' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await ctx.close();
});

test('SPEC-041-03-SC11, SPEC-041-03-SC10 (FEAT-041-AC09) — 1366 px : la colonne reste visible et suit « + », le mini-panier s’ouvre au clic ; 1024 px : pas de colonne', async ({
  browser,
}) => {
  const { ctx, page } = await visitor(browser, 1366);
  const column = page.getByRole('complementary', { name: 'Votre panier' });
  await expect(column).toBeVisible();
  await page.getByRole('button', { name: 'Ajouter Poisson braisé' }).click();
  await expect(column.getByText('Poisson braisé, 1 dans le panier')).toBeAttached();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(column).toBeInViewport();

  const cartButton = page.getByRole('button', { name: 'Panier, 1 plat' });
  await cartButton.click();
  const mini = page.getByRole('dialog', { name: 'Votre panier' });
  await expect(mini.getByText('Poisson braisé', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mini).toBeHidden();
  await expect(cartButton).toBeFocused();
  await ctx.close();

  const narrow = await visitor(browser, 1024);
  await expect(narrow.page.getByRole('complementary', { name: 'Votre panier' })).toHaveCount(0);
  await narrow.ctx.close();
});

// The server makes a new line at each add, even for a dish already in the cart. The unit tests' pretend
// server used to add to the line instead, so only the real one can tell.
test('SPEC-041-02-SC11, SPEC-041-02-SC02, SPEC-041-02-SC08 (FEAT-041-AC03) — client connecté, vrai serveur : « + » trois fois, une seule ligne et le compteur à 3 ; « Annuler » revient à 2 ; un plat à options, les mêmes choix sur une ligne, d’autres choix sur une autre', async ({
  browser,
}) => {
  const customer = await signIn(newIdentity('panier').phone);
  const ctx = await signedInContext(browser, 'web', customer, {
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  const inCart = (quantity) =>
    expect(page.getByText(`Poisson braisé, ${quantity} dans le panier`).first()).toBeAttached();
  /** The cart as the server keeps it: each line, its choices and its quantity. */
  const kept = async () =>
    ((await call(customer.access, 'GET', '/carts')).cart?.items ?? [])
      .map((line) => [line.name, ...line.options.map((o) => o.name), line.quantity].join(' · '))
      .sort();

  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Ajouter Poisson braisé' }).click();
  await inCart(1);
  const plus = page.getByRole('button', { name: 'Ajouter un Poisson braisé' });
  await plus.click();
  await inCart(2);
  await plus.click();
  await inCart(3);
  expect(await kept()).toEqual(['Poisson braisé · 3']);

  await page.getByRole('button', { name: 'Annuler' }).click();
  await inCart(2);
  expect(await kept()).toEqual(['Poisson braisé · 2']);

  // From the dish's own page: twice without sauce, then once with one.
  await page.goto(`${PAGE}/products/${await dishId('Frites')}`);
  const add = page.getByRole('button', { name: 'Ajouter au panier' }).first();
  for (const expected of [
    ['Frites · 1', 'Poisson braisé · 2'],
    ['Frites · 2', 'Poisson braisé · 2'],
  ]) {
    await add.click();
    await expect.poll(kept).toEqual(expected);
  }
  await page.getByLabel(/^Mayonnaise/).check();
  await add.click();
  await expect.poll(kept).toEqual(['Frites · 2', 'Frites · Mayonnaise · 1', 'Poisson braisé · 2']);
  await ctx.close();
});
