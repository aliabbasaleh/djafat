// FEAT-046 (SPEC-046-04, SPEC-046-05, SPEC-046-07): the courier app as the demo courier uses it, on
// the production build behind Caddy — the screen kept on while working (Chrome's Wake Lock replaced
// before the app loads by a fake that counts), the network gone (the switch and its note, the
// banner), and every screen at the seven widths of R-25. The demo courier is the order journeys'
// courier too: it is signed in once for the whole file, in one browser context, so its phone gets
// no more codes in a full run than before (the network test moved here from `network-cut.spec.mjs`).
import { expect, test } from '@playwright/test';
import {
  ORIGIN,
  PHONES,
  PORTS,
  SEVEN_WIDTHS,
  call,
  overflowing,
  signIn,
  signedInContext,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const RAW = /Failed to fetch|Request failed with|NetworkError|Load failed/;
const OFFLINE_TEXT =
  'Hors connexion : aucune course ne peut vous arriver. Vérifiez votre connexion.';
const BACK_TEXT = 'De nouveau en ligne';
const SWITCH_NOTE = 'Connexion au serveur impossible : réessayez.';
// SPEC-046-04 R5, word for word (straight apostrophes, as every line of the home).
const AWAKE_TEXT =
  "L'écran reste allumé tant que vous êtes en ligne : l'application sonne quand une course arrive.";
const NDJAMENA = { latitude: 12.1348, longitude: 15.0557 };

/** Before any script of the app: Chrome's Wake Lock and the tab's visibility, both under test. */
function fakeWakeLock() {
  const log = { requests: 0, releases: 0, held: 0 };
  const sentinels = new Set();
  let hidden = false;
  window.__wake = { log, mode: 'grant' };
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => (hidden ? 'hidden' : 'visible'),
  });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  const end = (sentinel) => {
    if (sentinel.released) return;
    sentinel.released = true;
    sentinels.delete(sentinel);
    log.held = sentinels.size;
    sentinel.dispatchEvent(new Event('release'));
  };
  const wakeLock = {
    async request(type) {
      log.requests += 1;
      if (window.__wake.mode === 'refuse') {
        throw new DOMException('Wake Lock refused by the test', 'NotAllowedError');
      }
      const sentinel = new EventTarget();
      sentinel.type = type;
      sentinel.released = false;
      sentinel.release = async () => {
        if (sentinel.released) return;
        log.releases += 1;
        end(sentinel);
      };
      sentinels.add(sentinel);
      log.held = sentinels.size;
      return sentinel;
    },
  };
  Object.defineProperty(navigator, 'wakeLock', {
    configurable: true,
    get: () => (window.__wake.mode === 'missing' ? undefined : wakeLock),
  });
  // The tab hidden then shown again; a hidden tab loses its lock, as in a real browser.
  window.__setHidden = (value) => {
    hidden = value;
    if (value) for (const sentinel of [...sentinels]) end(sentinel);
    document.dispatchEvent(new Event('visibilitychange'));
  };
}

let courier;
let context;
let page;

const wake = () => page.evaluate(() => ({ ...window.__wake.log }));
const theSwitch = () => page.getByRole('switch', { name: /^(En ligne|Hors ligne)$/ });
const status = (value) =>
  call(courier.access, 'POST', '/couriers/me/status', { status: value }).catch(() => {});

/** From now on, the browser's requests to the API fail like a refused connection. */
const cutServer = (target = page) =>
  target.route(`${ORIGIN(PORTS.api)}/**`, (route) => route.abort('connectionrefused'));
const restoreServer = (target = page) => target.unroute(`${ORIGIN(PORTS.api)}/**`);

/** The home screen, loaded: the greeting and the switch, its state as the server has it. */
async function openHome() {
  await page.goto('/home');
  await expect(theSwitch()).toBeVisible({ timeout: 30_000 });
}

/** Through the switch, as a finger would, until it shows `target`. */
async function turn(target) {
  const name = target === 'online' ? 'En ligne' : 'Hors ligne';
  const toggle = theSwitch();
  if ((await toggle.getAttribute('aria-label')) !== name) await toggle.click();
  await expect(page.getByRole('switch', { name })).toBeVisible();
}

test.beforeAll(async ({ browser }) => {
  courier = await signIn(PHONES.courier);
  await status('offline');
  context = await signedInContext(browser, 'courier', courier, {
    viewport: { width: 390, height: 844 },
    geolocation: NDJAMENA,
    permissions: ['geolocation'],
  });
  await context.addInitScript(fakeWakeLock);
  page = await context.newPage();
});

test.afterAll(async () => {
  if (page) {
    await restoreServer().catch(() => {});
    await page.evaluate(() => (window.__wake.mode = 'grant')).catch(() => {});
  }
  await context?.close();
  // The journeys that follow put the demo courier online themselves.
  await status('offline');
});

// The tabs' folder lists `earnings` first: opened from `/` (where a signed-in courier arrives, as after
// signing in), the address said « /earnings » under the home screen, and a refresh opened « Gains ».
test('SPEC-026-04-SC01 — l’application ouverte montre l’Accueil à son adresse, et la page relue y reste', async () => {
  const tab = page.getByRole('tab', { name: 'Accueil' });
  await page.goto('/');
  await expect(theSwitch()).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/home$/);
  await expect(tab).toHaveAttribute('aria-selected', 'true');

  await page.reload();
  await expect(theSwitch()).toBeVisible({ timeout: 30_000 });
  await expect(tab).toHaveAttribute('aria-selected', 'true');
});

test('SPEC-046-04-SC01, SPEC-046-04-SC06 (FEAT-046-AC05) — en ligne, l’écran reste allumé ; hors ligne, il est rendu', async () => {
  await openHome();
  await turn('offline');
  const before = await wake();
  expect(before.held).toBe(0);

  await turn('online');
  await expect.poll(async () => (await wake()).held).toBe(1);
  expect((await wake()).requests).toBe(before.requests + 1);
  // SC06: the home's sentence while waiting, online with no offer.
  await expect(page.getByText('En attente de commandes')).toBeVisible();
  await expect(page.getByText(AWAKE_TEXT)).toBeVisible();

  await turn('offline');
  await expect.poll(async () => (await wake()).held).toBe(0);
  const after = await wake();
  expect(after.releases).toBe(before.releases + 1);
  expect(after.requests).toBe(before.requests + 1);
});

test('SPEC-046-04-SC04 (FEAT-046-AC05) — l’onglet caché puis revenu : le Wake Lock redemandé ; passé hors ligne entre-temps, pas de demande', async () => {
  await openHome();
  await turn('online');
  await expect.poll(async () => (await wake()).held).toBe(1);
  const online = await wake();

  await page.evaluate(() => window.__setHidden(true));
  expect((await wake()).held).toBe(0);
  await page.evaluate(() => window.__setHidden(false));
  await expect.poll(async () => (await wake()).held).toBe(1);
  expect((await wake()).requests).toBe(online.requests + 1);

  // Hidden again, the courier goes offline meanwhile: back on the tab, nothing is asked.
  await page.evaluate(() => window.__setHidden(true));
  await turn('offline');
  await page.evaluate(() => window.__setHidden(false));
  await page.waitForTimeout(1_000);
  const end = await wake();
  expect(end.requests).toBe(online.requests + 1);
  expect(end.held).toBe(0);
});

test('SPEC-046-04-SC05 (FEAT-046-AC05) — un navigateur sans Wake Lock, puis un qui refuse : l’accueil comme d’habitude, rien dans la console', async () => {
  await openHome();
  await turn('offline');
  const said = [];
  // Chrome's own line for each 404 of the demo courier's dossier is left out, and only it: a
  // courier the team created has none (`APPLICATION_NOT_FOUND`, read as « no dossier » by the
  // live data since FEAT-022, SPEC-022-06 R5), with or without a Wake Lock. Every line a script
  // writes still counts.
  const dossier = `${ORIGIN(PORTS.api)}/v1/couriers/me/application`;
  const listen = (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return;
    const noDossier =
      message.location().url === dossier &&
      message.text() === 'Failed to load resource: the server responded with a status of 404 ()';
    if (!noDossier) said.push(message.text());
  };
  const thrown = [];
  const onError = (error) => thrown.push(error.message);
  page.on('console', listen);
  page.on('pageerror', onError);
  try {
    for (const mode of ['missing', 'refuse']) {
      await page.evaluate((m) => (window.__wake.mode = m), mode);
      await turn('online');
      await expect(page.getByText('En attente de commandes')).toBeVisible();
      await expect(page.getByText(AWAKE_TEXT)).toBeVisible();
      await page.waitForTimeout(500);
      await turn('offline');
    }
  } finally {
    page.off('console', listen);
    page.off('pageerror', onError);
    await page.evaluate(() => (window.__wake.mode = 'grant'));
  }
  expect(said).toEqual([]);
  expect(thrown).toEqual([]);
});

test('SPEC-046-05-SC01, SPEC-045-05-SC07 (FEAT-046-AC06, FEAT-045-AC10) — « En ligne » sans serveur : la phrase sous l’interrupteur, l’accueil gardé', async () => {
  await openHome();
  await turn('offline');
  const greeting = page.getByRole('heading', { name: /Livreur Test/ });
  await expect(greeting).toBeVisible();
  await cutServer();
  try {
    await theSwitch().click();
    await expect(page.getByText(SWITCH_NOTE, { exact: true })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Hors ligne' })).toBeVisible();
    await expect(greeting).toBeVisible();
    // Never the screen with nothing on it, nor the browser's own words.
    await expect(page.getByText('Connexion au serveur impossible.', { exact: true })).toHaveCount(
      0,
    );
    await expect(page.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(RAW);
  } finally {
    await restoreServer();
  }
});

test('SPEC-046-05-SC03 (FEAT-046-AC07) — la bannière, puis « De nouveau en ligne » pendant 3 s', async () => {
  test.setTimeout(90_000);
  await openHome();
  await cutServer();
  await theSwitch().click();
  const banner = page.getByRole('status').filter({ hasText: OFFLINE_TEXT });
  await expect(banner).toBeVisible();
  // At the top of the screen, above the content.
  const top = await banner.boundingBox();
  expect(top?.y ?? 99).toBeLessThan(1);
  await restoreServer();
  // The next check, 15 s at most, then the line goes after 3 s.
  await expect(page.getByText(BACK_TEXT)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(OFFLINE_TEXT)).toHaveCount(0);
  await expect(page.getByText(BACK_TEXT)).toHaveCount(0, { timeout: 6_000 });
});

test('SPEC-046-05-SC04, SPEC-046-07-SC03 (FEAT-046-AC07, FEAT-046-AC09) — la bannière sur chaque écran connecté, aux 7 tailles sur l’accueil ; pas sur la connexion', async ({
  browser,
}) => {
  test.setTimeout(3 * 60_000);
  await openHome();
  // The day's two tiles, read before the cut (« Courses aujourd'hui, 0 »: never « — » here).
  const tiles = page.locator(
    `[aria-label^="Courses aujourd'hui, "], [aria-label^="Gains aujourd'hui, "]`,
  );
  await expect(tiles).toHaveCount(2);
  for (const tile of await tiles.all()) await expect(tile).not.toHaveAttribute('aria-label', /—$/);
  const figures = await tiles.evaluateAll((all) => all.map((el) => el.getAttribute('aria-label')));
  await cutServer();
  try {
    await theSwitch().click();
    await expect(page.getByText(OFFLINE_TEXT)).toBeVisible();
    // R3 of SPEC-046-07: the home with its banner, the window resized in place.
    const found = [];
    for (const size of SEVEN_WIDTHS) {
      await page.setViewportSize(size);
      await page.waitForTimeout(400);
      await expect(page.getByText(OFFLINE_TEXT)).toBeVisible();
      for (const line of await overflowing(page)) found.push(`${size.width} px : ${line}`);
    }
    expect(found).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const tab of ['Courses', 'Gains', 'Profil', 'Accueil']) {
      // Back on « Accueil », the day is read again: the request that gets no answer.
      const reread =
        tab === 'Accueil' &&
        page.waitForEvent(
          'requestfailed',
          (request) => new URL(request.url()).pathname === '/v1/couriers/me/earnings',
        );
      await page.getByRole('tab', { name: tab }).click();
      await expect(page.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByText(OFFLINE_TEXT), tab).toBeVisible();
      if (reread) await reread;
    }
    // SPEC-046-05 R1: that re-read without an answer keeps the tiles' last figures (SC01: the
    // home keeps its screen, its tiles with it).
    await page.waitForTimeout(500);
    expect(
      await tiles.evaluateAll((all) => all.map((el) => el.getAttribute('aria-label'))),
    ).toEqual(figures);
  } finally {
    await restoreServer();
  }

  // The sign-in, the server out of reach too: no banner there.
  const visitor = await browser.newContext({
    baseURL: ORIGIN(PORTS.courier),
    viewport: { width: 390, height: 844 },
  });
  const signin = await visitor.newPage();
  await cutServer(signin);
  await signin.goto('/login');
  await expect(signin.getByRole('button', { name: 'Se connecter' })).toBeVisible({
    timeout: 30_000,
  });
  await signin.waitForTimeout(1_000);
  await expect(signin.getByText(OFFLINE_TEXT)).toHaveCount(0);
  await visitor.close();
});

/** The signed-in screens of SPEC-046-07 R2, each with what shows it is ready. */
const SIGNED_IN_SCREENS = [
  { path: '/home', ready: (p) => p.getByRole('switch', { name: /^(En ligne|Hors ligne)$/ }) },
  { path: '/trips', ready: (p) => p.getByText('Mes courses', { exact: true }) },
  { path: '/earnings', ready: (p) => p.getByRole('heading', { name: 'Mon solde' }) },
  { path: '/profile', ready: (p) => p.getByText('Mes papiers', { exact: true }) },
  { path: '/papers', ready: (p) => p.getByRole('heading', { name: 'Mes papiers' }) },
  // SPEC-053-02-SC06: the couriers' two texts.
  { path: '/legal?doc=terms', ready: (p) => p.getByRole('heading', { name: /Les espèces$/ }) },
  { path: '/legal?doc=privacy', ready: (p) => p.getByRole('heading', { name: /Votre position$/ }) },
];

test('SPEC-053-02-SC02 (FEAT-053-AC03) — « Profil » ouvre les deux textes des livreurs ; « Retour » y revient', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/profile');
  for (const [title, article] of [
    ['Conditions d’utilisation', /Les espèces$/],
    ['Confidentialité', /Votre position$/],
  ]) {
    await page.getByRole('button', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: article })).toBeVisible();
    await page.getByRole('button', { name: 'Retour', exact: true }).click();
    await expect(page.getByText('Mes papiers', { exact: true })).toBeVisible();
  }
});

test('SPEC-046-07-SC02, SPEC-053-02-SC06 (FEAT-046-AC09) — les écrans du livreur aux 7 tailles : rien ne sort de la fenêtre ni de sa boîte', async () => {
  test.setTimeout(5 * 60_000);
  const found = [];
  for (const size of SEVEN_WIDTHS) {
    await page.setViewportSize(size);
    for (const screen of SIGNED_IN_SCREENS) {
      await page.goto(screen.path);
      await expect(screen.ready(page), `${screen.path} at ${size.width} px`).toBeVisible({
        timeout: 30_000,
      });
      await page.waitForTimeout(400);
      for (const line of await overflowing(page)) {
        found.push(`${screen.path} à ${size.width} px : ${line}`);
      }
    }
  }
  expect(found).toEqual([]);
});

test('SPEC-052-05-SC01, SPEC-052-05-SC03, SPEC-052-05-SC05 — les onglets en bas d’un téléphone et d’une tablette, à gauche d’un ordinateur ; l’écran remplit la fenêtre, et le changement de taille garde l’onglet ouvert', async () => {
  test.setTimeout(2 * 60_000);
  await openHome();
  const bar = page.getByRole('tablist');
  const box = (locator) => locator.boundingBox();
  for (const size of SEVEN_WIDTHS) {
    await page.setViewportSize(size);
    await page.waitForTimeout(300);
    const tabs = await box(bar);
    const where = `à ${size.width} px`;
    await expect(page.getByRole('tab'), where).toHaveCount(4);
    if (size.width < 905) {
      expect(tabs.width, `les onglets sur toute la largeur ${where}`).toBeCloseTo(size.width, -1);
      expect(tabs.y + tabs.height, `en bas ${where}`).toBeGreaterThan(size.height - 2);
    } else {
      expect(tabs.x + tabs.width, `le menu à gauche ${where}`).toBeLessThan(
        size.width < 1240 ? 97 : 257,
      );
    }
    // No more 480 px column: the cards reach both margins, up to the page's 1 200 px.
    const first = await box(theSwitch());
    const last = await box(page.getByLabel(/^Gains aujourd'hui, /));
    const menu = size.width < 905 ? 0 : size.width < 1240 ? 96 : 256;
    const filled = Math.max(last.x + last.width, first.x + first.width) - first.x;
    const room = Math.min(1200, size.width - menu - 64);
    expect(filled, `la page remplie ${where}`).toBeGreaterThanOrEqual(room - 1);
    // Two columns where they fit: the day's figures beside the switch, under it otherwise.
    if (size.width >= 768) expect(last.y, where).toBeLessThan(first.y + first.height);
    else expect(last.y, where).toBeGreaterThan(first.y + first.height);
  }
  await page.getByRole('tab', { name: 'Gains' }).click();
  await expect(page.getByRole('heading', { name: 'Mon solde' })).toBeVisible();
  for (const width of [390, 1024, 1366, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('tab', { name: 'Gains' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: 'Mon solde' })).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
});

/** « Vous » filled as a courier would, without sending anything (« Continuer » checks only). */
async function fillAccountStep(p) {
  await p.getByLabel('Nom complet').fill('Moussa Abdelkerim');
  await p.getByLabel('Numéro de téléphone').fill('66 91 23 45');
  await p.getByLabel('E-mail (votre identifiant)').fill('moussa.mesure@example.com');
  await p.getByLabel('Mot de passe (8 caractères minimum)').fill('Baobab-Moursal-77');
  await p.getByLabel('Confirmer le mot de passe').fill('Baobab-Moursal-77');
}

/**
 * SPEC-046-01-SC12 (R7, FEAT-046-Q32): from 905 px the photo fills the left half of the window
 * beside the form (the band of its sentence, as wide as the photo, measured), not a 480 px
 * column; narrower, the form alone.
 */
async function expectPhotoBeside(p, form, size) {
  const caption = p.getByText('Vos courses et vos gains, au même endroit', { exact: true });
  if (size.width < 905) {
    await expect(caption, `no photo at ${size.width} px`).toHaveCount(0);
    return;
  }
  await expect(caption, `the photo at ${size.width} px`).toBeVisible();
  // The sentence's band runs from edge to edge of the photo: its box is the photo's width.
  const photo = await caption.locator('..').boundingBox();
  const beside = await form.boundingBox();
  expect(photo.x, `the photo from the window's left edge at ${size.width} px`).toBeLessThan(1);
  expect(photo.width, `the photo's half of the window at ${size.width} px`).toBeGreaterThan(
    size.width * 0.45,
  );
  expect(
    photo.x + photo.width,
    `the form beside the photo at ${size.width} px`,
  ).toBeLessThanOrEqual(beside.x);
}

test('SPEC-046-07-SC01, SPEC-046-01-SC12 (FEAT-046-AC09, FEAT-046-AC01) — sans session aux 7 tailles : la connexion et sa rangée de codes, les deux étapes de l’inscription, la photo à côté dès 905 px', async ({
  browser,
}) => {
  test.setTimeout(5 * 60_000);
  const visitor = await browser.newContext({ baseURL: ORIGIN(PORTS.courier) });
  const p = await visitor.newPage();
  const found = [];
  const measure = async (where, size) => {
    await p.waitForTimeout(400);
    for (const line of await overflowing(p)) found.push(`${where} à ${size.width} px : ${line}`);
  };
  for (const size of SEVEN_WIDTHS) {
    await p.setViewportSize(size);
    await p.goto('/login');
    // The row of codes by phone, SMS and WhatsApp, is part of the screen measured.
    await expect(p.getByRole('button', { name: 'SMS', exact: true })).toBeVisible({
      timeout: 30_000,
    });
    await measure('la connexion', size);
    await expectPhotoBeside(p, p.getByRole('button', { name: 'Se connecter' }), size);
    await p.goto('/signup');
    const stepOne = p.getByRole('heading', { name: 'Étape 1 sur 2, Vous' });
    await expect(stepOne).toBeVisible({ timeout: 30_000 });
    await measure('« Vous »', size);
    await expectPhotoBeside(p, stepOne, size);
    await fillAccountStep(p);
    await p.getByRole('button', { name: 'Continuer' }).click();
    await expect(p.getByRole('heading', { name: 'Étape 2 sur 2, Votre activité' })).toBeVisible();
    await expect(p.getByText('Chargement des quartiers…')).toHaveCount(0, { timeout: 30_000 });
    await measure('« Votre activité »', size);
  }
  await visitor.close();
  expect(found).toEqual([]);
});

test('SPEC-046-07-SC04 (FEAT-046-AC09) — la mesure n’est pas aveugle : un texte de 2 000 px ajouté à la connexion est trouvé', async ({
  browser,
}) => {
  const visitor = await browser.newContext({
    baseURL: ORIGIN(PORTS.courier),
    viewport: { width: 390, height: 844 },
  });
  const p = await visitor.newPage();
  await p.goto('/login');
  const button = p.getByRole('button', { name: 'Se connecter' });
  await expect(button).toBeVisible({ timeout: 30_000 });
  expect(await overflowing(p)).toEqual([]);
  await button.evaluate((el) => {
    const wide = document.createElement('div');
    wide.textContent = 'Texte témoin trop large pour l’écran';
    wide.style.cssText = 'width: 2000px; white-space: nowrap;';
    el.parentElement?.appendChild(wide);
  });
  const found = await overflowing(p);
  expect(found.some((line) => line.includes('Texte témoin trop large'))).toBe(true);
  await visitor.close();
});
