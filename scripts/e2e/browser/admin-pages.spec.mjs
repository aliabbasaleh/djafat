// FEAT-047 (SPEC-047-02, SPEC-047-04 to SPEC-047-07): the admin console on the production build
// behind Caddy, the demo super admin signed in once for the file (FEAT-047-Q27), its session given
// to each browser. In order: the measure itself (SPEC-047-07-SC04), the sign-in and the sign-up at
// the seven widths, Ctrl K and its window (SPEC-047-05), a number typed with spaces in
// « Utilisateurs » (SPEC-047-02-SC03), the six figures of the home page (SPEC-047-04-SC04), the
// offline banner (SPEC-047-06), every page at the seven widths (SPEC-047-07-SC02) and, last, a role
// given to an account made as the console's sign-up makes one (SPEC-047-02-SC04) — the super
// admin's second factor enrolled through the API for that test only, then taken off again.
import { expect, test } from '@playwright/test';
import {
  ORIGIN,
  PORTS,
  SEVEN_WIDTHS,
  call,
  emailCode,
  measureInPlace,
  newIdentity,
  overflowing,
  registerAccount,
  signIn,
  signedInContext,
  totp,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const APP = ORIGIN(PORTS.admin);
const API_ORIGIN = ORIGIN(PORTS.api);
const SUPER_ADMIN = '+23566000008';
const CUSTOMER = '+23566000001';
const PASSWORD = 'Baobab-Moursal-77';
/** SPEC-047-05 R1: Ctrl K, ⌘ K on a Mac — Playwright presses the one of the machine it runs on. */
const SHORTCUT = 'ControlOrMeta+k';
const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1366, height: 900 };
const NARROWEST = SEVEN_WIDTHS[0];
const OFFLINE = 'Vous êtes hors connexion. Vérifiez votre réseau.';
const DENIED =
  'Ce compte n’a pas accès à l’administration DJAFAT. Pour l’obtenir, un administrateur doit lui donner un rôle.';
const TILES = [
  'Commandes passées',
  'Livrées',
  'Annulées ou refusées',
  'Montant livré',
  'Panier moyen',
  'Livreurs en ligne',
];
/** What still loads: the kit's skeleton, on show in the page. */
const SKELETON = 'main [class*="_skeleton__"]:visible';

/** The demo super admin's session, opened once for the file. */
let admin;

test.beforeAll(async () => {
  admin = await signIn(SUPER_ADMIN);
});

/** The super admin's console at `viewport`, the API's requests written down (« POST /v1/… »). */
async function openConsole(browser, viewport) {
  const context = await signedInContext(browser, 'admin', admin, { viewport });
  const page = await context.newPage();
  const sent = [];
  page.on('request', (request) => {
    if (request.url().startsWith(`${API_ORIGIN}/`) && request.method() !== 'OPTIONS') {
      sent.push(`${request.method()} ${new URL(request.url()).pathname}`);
    }
  });
  return { context, page, sent };
}

/** The page's title (its `h1`) on show, and nothing of its content still loading. */
async function expectReady(page, title, where = `« ${title} »`) {
  await expect(
    page.getByRole('heading', { level: 1, name: title, exact: true }),
    where,
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(SKELETON), `${where} : chargée`).toHaveCount(0, { timeout: 30_000 });
}

/** From now on, the browser's requests to the API fail like a refused connection. */
const cutServer = (page) =>
  page.route(`${API_ORIGIN}/**`, (route) => route.abort('connectionrefused'));
const restoreServer = (page) => page.unroute(`${API_ORIGIN}/**`);

const searchWindow = (page) => page.getByRole('dialog', { name: 'Rechercher' });
const searchField = (page) =>
  searchWindow(page).getByRole('combobox', { name: 'Nom ou téléphone' });
/** SPEC-047-05 R5: the window's sentence, read out without the focus moving (`aria-live`). */
const searchStatus = (page) => searchWindow(page).locator('[aria-live="polite"]');
const results = (page) => searchWindow(page).getByRole('option');

/** SPEC-047-05 R7: the restaurants page, filtered on `name` by its address. */
async function expectFiltered(page, name) {
  await expect(page).toHaveURL(
    (url) => url.pathname === '/admin/restaurants' && url.searchParams.get('recherche') === name,
  );
  await expectReady(page, 'Restaurants');
  const main = page.getByRole('main');
  await expect(main.getByRole('textbox', { name: 'Rechercher' })).toHaveValue(name);
  await expect(main.locator('tbody tr')).toHaveCount(1);
  await expect(main.locator('tbody tr')).toContainText(name);
}

/** How many tiles each row has, from the top. */
async function rowsOf(tiles) {
  const tops = await tiles.evaluateAll((all) =>
    all.map((tile) => Math.round(tile.getBoundingClientRect().top)),
  );
  const rows = [];
  for (const top of tops) {
    const last = rows.at(-1);
    if (last && Math.abs(last.top - top) <= 2) last.count += 1;
    else rows.push({ top, count: 1 });
  }
  return rows.map((row) => row.count);
}

/** SPEC-047-06 R3: under the top bar under 905 px; from 905 px, at the top of the content column. */
async function expectBannerInPlace(page, band, width, at) {
  const [box, edge] = await Promise.all([
    band.boundingBox(),
    page.evaluate(() => document.documentElement.clientWidth),
  ]);
  if (width < 905) {
    const bar = await page.locator('header').first().boundingBox();
    expect(
      Math.abs(box.y - (bar.y + bar.height)),
      `sous la barre du haut ${at}`,
    ).toBeLessThanOrEqual(1);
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

/** The team's sign-in by e-mail and password; the code of a new device if the server asks one. */
async function teamSignIn(page, email) {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const code = page.getByLabel('Code à 6 chiffres');
  const refused = page.getByRole('alert').filter({ hasText: DENIED });
  await expect
    .poll(
      async () =>
        (await code.isVisible()) ||
        (await refused.isVisible()) ||
        new URL(page.url()).pathname.startsWith('/admin'),
      { timeout: 30_000 },
    )
    .toBe(true);
  if (await code.isVisible()) await code.fill(await emailCode(email));
}

test('SPEC-047-07-SC04 (FEAT-047-AC09) — la mesure n’est pas aveugle : avec l’option, la boîte qui sort, le bouton et le texte trop larges sont signalés, pas le tableau qui défile dans sa boîte ; sans elle, le tableau aussi', async ({
  page,
}) => {
  await page.setViewportSize(NARROWEST);
  await page.setContent(`<!doctype html>
    <html lang="fr">
      <head>
        <style>
          body { margin: 0; font: 16px/1.4 sans-serif; }
          .frame { width: 300px; overflow-x: auto; }
          .frame table { width: 900px; border-collapse: collapse; }
          .out { width: 400px; overflow-x: auto; }
          .wide { display: block; width: 400px; }
          .nowrap { white-space: nowrap; }
          .downwards { max-height: 80px; overflow-y: auto; }
        </style>
      </head>
      <body>
        <div class="frame">
          <table><tr><td>Une cellule du tableau</td><td><button type="button">Action du tableau</button></td></tr></table>
        </div>
        <div class="out"><p>Dans la boîte qui sort</p></div>
        <button type="button" class="wide">Un bouton de 400 px</button>
        <p class="nowrap">Un texte de 900 px sans retour à la ligne, qui continue bien plus loin que le bord droit du téléphone</p>
        <div class="downwards"><button type="button" class="wide">Un bouton dans une boîte qui défile vers le bas</button></div>
        <p>Un champ <span style="position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap">, lu par le lecteur d’écran seulement</span></p>
      </body>
    </html>`);
  const flagged = (lines, start) => lines.some((line) => line.startsWith(start));

  // With the option: what scrolls in its box passes, the box itself is measured.
  const withFrames = await overflowing(page, { scrollingFrames: true });
  const all = withFrames.join('\n');
  expect(
    flagged(withFrames, 'la boîte qui défile « Dans la boîte qui sort » sort de la fenêtre'),
    all,
  ).toBe(true);
  expect(flagged(withFrames, '« Un bouton de 400 px » sort de la fenêtre'), all).toBe(true);
  expect(flagged(withFrames, '« Un texte de 900 px'), all).toBe(true);
  // A box that only scrolls downwards (the kit's Modal) computes `overflow-x: auto` too: still measured.
  expect(
    flagged(withFrames, '« Un bouton dans une boîte qui défile vers le bas » sort de la fenêtre'),
    all,
  ).toBe(true);
  expect(withFrames.filter((line) => line.includes('tableau'))).toEqual([]);
  // The words only a screen reader reads (the kit's `visuallyHiddenStyle`) are not on show.
  expect(withFrames.filter((line) => line.includes('lecteur d’écran'))).toEqual([]);
  expect(flagged(withFrames, '« Dans la boîte qui sort »'), all).toBe(false);

  // Without it (the site, the courier app): the table's cells count as out of the window.
  const without = await overflowing(page);
  const allWithout = without.join('\n');
  expect(flagged(without, '« Une cellule du tableau » sort de la fenêtre'), allWithout).toBe(true);
  expect(flagged(without, '« Action du tableau » sort de la fenêtre'), allWithout).toBe(true);
  expect(flagged(without, '« Dans la boîte qui sort » sort de la fenêtre'), allWithout).toBe(true);
  expect(flagged(without, 'la boîte qui défile'), allWithout).toBe(false);
  expect(without.filter((line) => line.includes('lecteur d’écran'))).toEqual([]);
});

test('SPEC-047-07-SC01 (FEAT-047-AC09) — la connexion et l’inscription, rouvertes à chacune des 7 tailles : rien ne sort de l’écran', async ({
  browser,
}) => {
  test.setTimeout(3 * 60_000);
  const context = await browser.newContext({ baseURL: APP });
  const page = await context.newPage();
  // Ready: the sign-in once its methods are read (the SMS button is active only then).
  const screens = [
    { path: '/login', ready: () => page.getByRole('button', { name: 'SMS', exact: true }) },
    { path: '/signup', ready: () => page.getByRole('button', { name: 'Créer mon compte' }) },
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

test('SPEC-047-05-SC01, SPEC-047-05-SC02, SPEC-047-05-SC03, SPEC-047-05-SC04, SPEC-047-07-SC03 (FEAT-047-AC07, FEAT-047-AC09) — Ctrl K ouvre la recherche d’où que l’on soit ; un numéro tapé avec des espaces, un restaurant par son nom, les états ; la fenêtre aux 7 tailles', async ({
  browser,
}) => {
  test.setTimeout(5 * 60_000);
  const { context, page } = await openConsole(browser, COMPUTER);
  let found = [];
  try {
    await page.goto('/admin/users');
    await expectReady(page, 'Utilisateurs');
    const mac = await page.evaluate(() =>
      /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent),
    );
    const main = page.getByRole('main');
    const pageField = main.getByRole('textbox', { name: 'Rechercher' });

    // SPEC-047-05-SC01: the cursor in a field of the page — the shortcut opens the window, the
    // cursor in « Nom ou téléphone » …
    await pageField.click();
    await page.keyboard.press(SHORTCUT);
    await expect(searchField(page)).toBeFocused();
    // … and closes it again, the focus back where it was.
    await page.keyboard.press(SHORTCUT);
    await expect(searchWindow(page)).toHaveCount(0);
    await expect(pageField).toBeFocused();
    // The cursor in no field: the same; Échap closes it.
    await main.getByRole('heading', { level: 1, name: 'Utilisateurs' }).click();
    await page.keyboard.press(SHORTCUT);
    await expect(searchField(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(searchWindow(page)).toHaveCount(0);

    // From 905 px, the row under the logo: « Rechercher » and the shortcut of this computer.
    const side = page.locator('aside').getByRole('button', { name: 'Rechercher' });
    await expect(side).toBeVisible();
    await expect(side).toHaveAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');
    await expect(side.locator('kbd')).toHaveText(mac ? '⌘ K' : 'Ctrl K');
    await side.click();
    await expect(searchField(page)).toBeFocused();

    // SPEC-047-05-SC04: « a », then a text that finds nothing.
    await searchField(page).fill('a');
    await expect(searchStatus(page)).toHaveText('Tapez au moins 2 caractères.');
    await searchField(page).fill('zzqx');
    await expect(searchStatus(page)).toHaveText('Aucun résultat pour « zzqx ».');

    // SPEC-047-05-SC02: the demo customer's number typed with spaces — found, active; Entrée opens
    // its page and closes the window.
    await searchField(page).fill('66 00 00 01');
    const customer = searchWindow(page)
      .getByRole('group', { name: 'Utilisateurs' })
      .getByRole('option')
      .filter({ hasText: 'Client Test' });
    await expect(customer).toHaveAttribute('aria-selected', 'true');
    await expect(customer).toContainText(CUSTOMER);
    await expect(searchField(page)).toHaveAttribute(
      'aria-activedescendant',
      (await customer.getAttribute('id')) ?? 'un identifiant',
    );
    await page.keyboard.press('Enter');
    await expect(searchWindow(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/users\/[^/?#]+$/);
    await expectReady(page, 'Client Test');

    // SPEC-047-05 R3, R6, R8: opened again, empty; « Test » — the five latest users and the line
    // that says there are more; ↑ on the first goes to the last, ↓ on the last back to the first.
    await page.keyboard.press(SHORTCUT);
    await expect(searchField(page)).toHaveValue('');
    await searchField(page).fill('Test');
    const users = searchWindow(page)
      .getByRole('group', { name: 'Utilisateurs' })
      .getByRole('option');
    await expect(users).toHaveCount(5);
    const { total } = await call(admin.access, 'GET', '/admin/users?search=Test&limit=5');
    expect(total, 'plus de cinq comptes « Test » dans la base d’essai').toBeGreaterThan(5);
    await expect(
      searchWindow(page).getByText(`Les 5 plus récents sur ${total} : précisez la recherche.`),
    ).toBeVisible();
    await expect(results(page).first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(results(page).last()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(results(page).first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(results(page).nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(results(page).first()).toHaveAttribute('aria-selected', 'false');

    // SPEC-047-07-SC03 (R4): the window and its results at the seven widths, what is typed kept.
    found = await measureInPlace(
      page,
      'la recherche ouverte',
      async (size) => {
        await expect(searchField(page), `la recherche à ${size.width} px`).toHaveValue('Test');
        await expect(users).toHaveCount(5);
      },
      COMPUTER,
    );

    // SPEC-047-05-SC03: the first letters of a restaurant's name, ↓ down to it, Entrée — the
    // restaurants page filtered on its name.
    await searchField(page).fill('Le');
    const sahel = results(page).filter({ hasText: 'Le Sahel Grill' });
    await expect(sahel).toBeVisible();
    await expect(searchStatus(page)).toHaveText('');
    const names = await results(page).allInnerTexts();
    const at = names.findIndex((name) => name.includes('Le Sahel Grill'));
    for (let step = 0; step < at; step += 1) await page.keyboard.press('ArrowDown');
    await expect(sahel).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Enter');
    await expect(searchWindow(page)).toHaveCount(0);
    await expectFiltered(page, 'Le Sahel Grill');

    // « Erreurs et cas limites »: a name with an apostrophe goes in the address and comes back as is.
    await page.keyboard.press(SHORTCUT);
    await searchField(page).fill('Pizza');
    await expect(results(page).filter({ hasText: "Pizza N'Djam" })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('Enter');
    await expectFiltered(page, "Pizza N'Djam");

    // SPEC-047-05-SC04, then: nothing answers — the sentence and « Réessayer »; answered again, the
    // search runs again.
    await page.keyboard.press(SHORTCUT);
    await cutServer(page);
    try {
      await searchField(page).fill('zzqy');
      await expect(searchStatus(page)).toHaveText('Connexion au serveur impossible.');
    } finally {
      await restoreServer(page);
    }
    await searchWindow(page).getByRole('button', { name: 'Réessayer' }).click();
    await expect(searchStatus(page)).toHaveText('Aucun résultat pour « zzqy ».');
    await page.keyboard.press('Escape');
    await expect(searchWindow(page)).toHaveCount(0);

    // SPEC-047-05-SC01 (R1, « UI »): under 905 px, the magnifier at the right of the top bar, 44 px
    // at least both ways.
    await page.setViewportSize(PHONE);
    const top = page.locator('header').first().getByRole('button', { name: 'Rechercher' });
    await expect(top).toBeVisible();
    await expect(side).toBeHidden();
    await expect(top).toHaveAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');
    const [button, bar] = await Promise.all([
      top.boundingBox(),
      page.locator('header').first().boundingBox(),
    ]);
    expect(button.width, 'la loupe assez large pour un doigt').toBeGreaterThanOrEqual(44);
    expect(button.height, 'la loupe assez haute pour un doigt').toBeGreaterThanOrEqual(44);
    expect(bar.x + bar.width - (button.x + button.width), 'la loupe à droite').toBeLessThanOrEqual(
      24,
    );
    await top.click();
    await expect(searchField(page)).toBeFocused();
    await expect(searchField(page)).toHaveValue('');
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});

test('SPEC-047-02-SC03 (FEAT-047-AC03) — « Utilisateurs » : un numéro tapé avec des espaces trouve son compte, un nom part tel qu’il est tapé', async ({
  browser,
}) => {
  const { context, page } = await openConsole(browser, COMPUTER);
  try {
    await page.goto('/admin/users');
    await expectReady(page, 'Utilisateurs');
    const main = page.getByRole('main');
    const field = main.getByRole('textbox', { name: 'Rechercher' });
    const send = main.getByRole('button', { name: 'Rechercher', exact: true });
    for (const [typed, sentAs, found] of [
      ['66 00 00 01', '66000001', 'Client Test'],
      ['+235 66 00 00 01', '+23566000001', 'Client Test'],
      ['Ali Mahamat', 'Ali Mahamat', null],
    ]) {
      await field.fill(typed);
      const request = page.waitForRequest((r) =>
        r.url().startsWith(`${API_ORIGIN}/v1/admin/users?`),
      );
      await send.click();
      expect(new URL((await request).url()).searchParams.get('search'), `« ${typed} »`).toBe(
        sentAs,
      );
      if (found) await expect(main.getByRole('cell', { name: found, exact: true })).toBeVisible();
      else await expect(main.getByText('Aucun utilisateur trouvé')).toBeVisible();
    }
  } finally {
    await context.close();
  }
});

test('SPEC-047-04-SC04 (FEAT-047-AC06) — l’accueil : six chiffres dans l’ordre, trois par ligne à 1366 px, deux à 390 px ; six tuiles pendant le chargement', async ({
  browser,
}) => {
  const { context, page } = await openConsole(browser, COMPUTER);
  try {
    // R3: the loading skeleton has six tiles too — the day's orders held back until they are counted.
    let release = () => {};
    const held = new Promise((resolve) => {
      release = resolve;
    });
    const ordersOfTheDay = (url) => url.href.startsWith(`${API_ORIGIN}/v1/admin/orders`);
    await page.route(ordersOfTheDay, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/admin');
    const today = page.locator('section[aria-labelledby="today-title"]');
    await expect(today.locator('[class*="_skeleton__"]')).toHaveCount(6, { timeout: 30_000 });
    // The route stays in place: taken away while requests are held, it would leave them waiting.
    release();

    const tiles = today.locator('dl > div');
    await expect(tiles).toHaveCount(6, { timeout: 30_000 });
    expect(await today.locator('dt').allInnerTexts()).toEqual(TILES);
    expect(await rowsOf(tiles), 'trois par ligne à 1366 px').toEqual([3, 3]);
    await page.setViewportSize(PHONE);
    await page.waitForTimeout(400);
    expect(await rowsOf(tiles), 'deux par ligne à 390 px').toEqual([2, 2, 2]);
  } finally {
    await context.close();
  }
});

test('SPEC-047-06-SC01, SPEC-047-06-SC02 (FEAT-047-AC08) — le serveur sans réponse : la bannière en haut, sous la barre en 390 px, en haut de la colonne du contenu en 1366 px, en vue jusqu’en bas ; puis « De nouveau en ligne » et plus rien', async ({
  browser,
}) => {
  test.setTimeout(3 * 60_000);
  // A computer's window lower than the list: the page scrolls at both widths.
  for (const viewport of [PHONE, { width: 1366, height: 600 }]) {
    const at = `à ${viewport.width} px`;
    const { context, page } = await openConsole(browser, viewport);
    try {
      await page.goto('/admin/users');
      await expectReady(page, 'Utilisateurs');
      const band = page.locator('main > [class*="_banner__"]');
      const status = band.getByRole('status');
      await expect(status).toBeEmpty();
      // The page's own answers first: one arriving after the cut would say « De nouveau en ligne ».
      await page.waitForLoadState('networkidle');
      await cutServer(page);
      try {
        // The admin looks someone up while nothing answers: the window says it at its place …
        await page.keyboard.press(SHORTCUT);
        await searchField(page).fill('Test');
        await expect(searchStatus(page)).toHaveText('Connexion au serveur impossible.');
        await page.keyboard.press('Escape');
        // … and the banner, at the top of the page, pushing the page down.
        await expect(status).toHaveText(OFFLINE);
        await expectBannerInPlace(page, band, viewport.width, at);
        const [title, box] = await Promise.all([
          page.getByRole('heading', { level: 1, name: 'Utilisateurs' }).boundingBox(),
          band.boundingBox(),
        ]);
        expect(title.y, `la page sous la bannière ${at}`).toBeGreaterThanOrEqual(
          box.y + box.height - 1,
        );
        // Down to the bottom of the page: still in view, in the same place.
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        expect(await page.evaluate(() => window.scrollY), `la page défile ${at}`).toBeGreaterThan(
          0,
        );
        await expectBannerInPlace(page, band, viewport.width, at);
        expect(await overflowing(page, { scrollingFrames: true }), `la page ${at}`).toEqual([]);
      } finally {
        await restoreServer(page);
      }
      // SPEC-047-06-SC02: the check finds DJAFAT again within 15 s, then nothing 3 s later.
      await expect(status).toHaveText('De nouveau en ligne', { timeout: 20_000 });
      await expect(status).toBeEmpty({ timeout: 6_000 });
    } finally {
      await context.close();
    }
  }
});

/** SPEC-047-07 R3: the pages of the console, measured in this order. */
function pagesToMeasure(customerId) {
  return [
    { path: '/admin', name: 'l’accueil', title: null },
    {
      path: '/admin/phone-order',
      name: 'la commande par téléphone',
      title: 'Commande par téléphone',
    },
    { path: '/admin/orders', name: 'les commandes', title: 'Commandes' },
    {
      path: '/admin/applications',
      name: 'les demandes',
      title: 'Demandes à vérifier',
      tabs: ['Restaurants', 'Livreurs'],
    },
    { path: '/admin/couriers', name: 'les livreurs', title: 'Livreurs' },
    { path: '/admin/restaurants', name: 'les restaurants', title: 'Restaurants' },
    { path: '/admin/users', name: 'les utilisateurs', title: 'Utilisateurs' },
    { path: `/admin/users/${customerId}`, name: 'la fiche du client', title: 'Client Test' },
    {
      path: '/admin/finance',
      name: 'la finance',
      title: 'Finance',
      tabs: ['Soldes', 'Reçus mobile money', 'Téléphones SMS'],
    },
    { path: '/admin/refunds', name: 'les remboursements', title: 'Remboursements à faire' },
    { path: '/admin/payouts', name: 'les versements', title: 'Versements livreurs' },
    { path: '/admin/categories', name: 'les catégories', title: 'Catégories' },
    { path: '/admin/neighbourhoods', name: 'les quartiers', title: 'Quartiers' },
    { path: '/admin/security', name: 'la sécurité', title: 'Sécurité' },
    { path: '/admin/events', name: 'les événements bloqués', title: 'Événements bloqués' },
    { path: '/admin/settings', name: 'les paramètres', title: 'Paramètres' },
  ];
}

/** A page of R3 ready at `size`: its title (the home page: its six figures), nothing loading. */
async function screenReady(page, screen, size) {
  const where = `${screen.name} à ${size.width} px`;
  const shown = screen.title
    ? page.getByRole('heading', { level: 1, name: screen.title, exact: true })
    : page.locator('section[aria-labelledby="today-title"] dl');
  await expect(shown, where).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(SKELETON), `${where} : chargée`).toHaveCount(0, { timeout: 30_000 });
}

test('SPEC-047-07-SC02, SPEC-047-07-SC03 (FEAT-047-AC09) — chaque page de la console, ouverte à 320 px puis redimensionnée sur place aux 7 tailles ; la confirmation « Se déconnecter de tous les appareils »', async ({
  browser,
}) => {
  test.setTimeout(8 * 60_000);
  const { items } = await call(
    admin.access,
    'GET',
    `/admin/users?search=${encodeURIComponent(CUSTOMER)}&limit=1`,
  );
  const { context, page, sent } = await openConsole(browser, NARROWEST);
  const found = [];
  try {
    for (const screen of pagesToMeasure(items[0].id)) {
      await page.goto(screen.path);
      const ready = (size) => screenReady(page, screen, size);
      await ready(NARROWEST);
      if (!screen.tabs) {
        found.push(...(await measureInPlace(page, screen.name, ready, NARROWEST)));
        continue;
      }
      for (const tab of screen.tabs) {
        const control = page.getByRole('tab', { name: new RegExp(`^${tab}`) });
        await control.click();
        await expect(control).toHaveAttribute('aria-selected', 'true');
        await ready(NARROWEST);
        found.push(
          ...(await measureInPlace(page, `${screen.name}, onglet « ${tab} »`, ready, NARROWEST)),
        );
      }
    }

    // SPEC-047-07-SC03 (R4): the confirmation of « Se déconnecter de tous les appareils », then
    // « Annuler » — nothing sent.
    await page.goto('/admin/security');
    await expectReady(page, 'Sécurité');
    const mark = sent.length;
    await page
      .getByRole('main')
      .getByRole('button', { name: 'Se déconnecter de tous les appareils' })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Se déconnecter de tous les appareils ?' });
    found.push(
      ...(await measureInPlace(
        page,
        'la confirmation « Se déconnecter de tous les appareils »',
        async (size) => {
          await expect(
            dialog.getByRole('button', { name: 'Se déconnecter partout' }),
            `la confirmation à ${size.width} px`,
          ).toBeVisible();
        },
        NARROWEST,
      )),
    );
    await dialog.getByRole('button', { name: 'Annuler' }).click();
    await expect(dialog).toHaveCount(0);
    expect(sent.slice(mark)).not.toContain('POST /v1/auth/logout-all');
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});

test('SPEC-047-02-SC04 (FEAT-047-AC01, FEAT-047-AC03) — un compte créé comme le crée l’inscription de la console : refusé, puis retrouvé par son numéro tapé avec des espaces et le rôle « support » donné ; la console s’ouvre sur « Commande par téléphone »', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  const person = newIdentity('equipe');
  // SPEC-047-01 R4: the console's sign-up request — a customer's, four fields — then its e-mail code.
  const made = await registerAccount({
    fullName: 'Achta Hissein',
    phone: person.typedPhone,
    email: person.email,
    password: PASSWORD,
  });
  // The browser the account was made on keeps its device token (SPEC-047-01 R7): no code to sign in.
  const team = await browser.newContext({ baseURL: APP, viewport: PHONE });
  await team.addInitScript((token) => {
    if (!window.localStorage.getItem('djafat.admin.device')) {
      window.localStorage.setItem('djafat.admin.device', token);
    }
  }, made.deviceToken);
  const own = await team.newPage();
  const { context, page } = await openConsole(browser, COMPUTER);
  // The super admin's second factor, enrolled through the API with the browser's session: that
  // session's protected actions are open (`markStepUpVerified(sessionId)`), the role given at once.
  const { secretBase32 } = await call(admin.access, 'POST', '/auth/mfa/setup');
  await call(admin.access, 'POST', '/auth/mfa/verify', { code: totp(secretBase32) });
  try {
    // Refused while the account has no role of the team (SPEC-047-02 R1, R2).
    await teamSignIn(own, person.email);
    await expect(own.getByRole('alert').filter({ hasText: DENIED })).toBeVisible();
    await expect(own.getByLabel('E-mail', { exact: true })).toHaveValue(person.email);

    // The super admin finds it by its number typed with spaces, opens its page, gives it « Support ».
    await page.goto('/admin/users');
    await expectReady(page, 'Utilisateurs');
    const main = page.getByRole('main');
    await main.getByRole('textbox', { name: 'Rechercher' }).fill(person.typedPhone);
    await main.getByRole('button', { name: 'Rechercher', exact: true }).click();
    const row = main.locator('tbody tr').filter({ hasText: person.phone });
    await expect(row).toHaveCount(1);
    await row.getByRole('link', { name: 'Détail' }).click();
    await expectReady(page, 'Achta Hissein');
    await page.getByLabel('Rôle', { exact: true }).selectOption({ label: 'Support' });
    await page.getByRole('button', { name: 'Attribuer', exact: true }).click();
    await expect
      .poll(
        async () =>
          (await call(admin.access, 'GET', `/admin/users/${made.user.id}`)).roles.map(
            (grant) => grant.role,
          ),
        { timeout: 30_000 },
      )
      .toContain('support');

    // The person signs in again: the console opens, on the first page of its job.
    await teamSignIn(own, person.email);
    await expect(own).toHaveURL(`${APP}/admin/phone-order`, { timeout: 30_000 });
    await expect(
      own.getByRole('heading', { level: 1, name: 'Commande par téléphone' }),
    ).toBeVisible();
  } finally {
    await call(admin.access, 'POST', '/auth/mfa/disable').catch(() => {});
    await Promise.all([context.close(), team.close()]);
  }
});
