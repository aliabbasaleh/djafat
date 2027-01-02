// FEAT-048 (SPEC-048-01, SPEC-048-02, SPEC-048-04-SC03, SPEC-048-06-SC03): a restaurant signs up in
// its own console, on the production build behind Caddy. The way there and back (SC01, SC08), a new
// account from « Vous » to its five steps with every refusal on the way, then two accounts that exist
// and register a restaurant instead of being refused: a customer with an address (its session never
// in the browser before, « Annuler », the server cut), and one made by an SMS code, without a name or
// an address. The screens of these ways are measured at the seven widths. Numbers and addresses are
// new at each run (`newIdentity`), the codes are read in Redis (the mock providers).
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
  redisGet,
  registerAccount,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const APP = ORIGIN(PORTS.restaurant);
const API_ORIGIN = ORIGIN(PORTS.api);
const PHONE = { width: 390, height: 844 };
const PASSWORD = 'Baobab-Moursal-77';
const REGISTER = 'POST /v1/auth/register';
const BECOME = 'POST /v1/me/roles/restaurant';
const RAW = /Failed to fetch|Request failed with|NetworkError|Load failed/;
const STORAGE = [
  'djafat.restaurant.access',
  'djafat.restaurant.refresh',
  'djafat.restaurant.user',
  'djafat.restaurant.device',
];
const NOTHING = Object.fromEntries(STORAGE.map((key) => [key, null]));
const TEXT = {
  register: 'Inscrire mon restaurant',
  become: 'Inscrire mon restaurant avec ce compte',
  notYet: 'Ce compte n’a pas encore de restaurant.',
  denied: 'Ce compte n’est rattaché à aucun restaurant DJAFAT.',
  phoneTaken:
    "Ce numéro a déjà un compte. Connectez-vous avec ce numéro ou avec l'e-mail de ce compte.",
  network: 'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.',
  codeTitle: 'Vérifiez votre e-mail',
  codeRefused: 'Code invalide ou expiré.',
  changeEmail: 'Modifier l’adresse e-mail',
  created: 'Compte restaurant créé',
  complete: 'Compléter mon dossier',
  terms: 'J’accepte les conditions d’utilisation',
  emailStep: 'Votre adresse e-mail',
};
const PASSWORD_LABEL = 'Mot de passe';
/** SPEC-048-01 R9: what an invitation to another portal would say. */
const OTHER_PORTAL = /Devenir livreur|application livreur|administration DJAFAT|Mon profil/i;

/** The console with no session, at a phone's size, the API's requests written down. */
async function openPage(browser) {
  const context = await browser.newContext({ baseURL: APP, viewport: PHONE });
  const page = await context.newPage();
  const sent = [];
  page.on('request', (request) => {
    if (request.url().startsWith(`${API_ORIGIN}/`) && request.method() !== 'OPTIONS') {
      sent.push(`${request.method()} ${new URL(request.url()).pathname}`);
    }
  });
  return { context, page, sent };
}

/** What the console keeps in the browser: the session and the remembered device. */
const stored = (page) =>
  page.evaluate(
    (keys) => Object.fromEntries(keys.map((key) => [key, window.localStorage.getItem(key)])),
    STORAGE,
  );
const count = (sent, what, from) => sent.slice(from).filter((line) => line === what).length;

/** From now on, the browser's requests to the API fail like a refused connection. */
const cutServer = (page) =>
  page.route(`${API_ORIGIN}/**`, (route) => route.abort('connectionrefused'));
const restoreServer = (page) => page.unroute(`${API_ORIGIN}/**`);

/** A field by its whole label (the password's « Afficher : … » button shares its words). */
const field = (page, label) => page.getByLabel(label, { exact: true });
/** The number's label is read with the « +235 » in front (« , indicatif +235 »). */
const phoneField = (page) => page.getByLabel('Numéro de téléphone');
const emailField = (page) => field(page, 'E-mail');
const nameField = (page) => field(page, 'Nom du restaurant');
const districtField = (page) => field(page, "Quartier (N'Djamena)");
const termsBox = (page) => page.getByRole('checkbox', { name: TEXT.terms, exact: true });
const codeBoxes = (page) => page.getByLabel('Code à 6 chiffres');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
/** « Étape 1 sur 2 » and its title, both on show. */
async function expectStep(page, step, title) {
  await expect(page.getByText(`Étape ${step} sur 2`, { exact: true })).toBeVisible();
  await expect(heading(page, title)).toBeVisible();
}

/** `text` under `input`: the message the field names (`aria-describedby`), just below it. */
async function expectUnder(input, text) {
  await expect(input, `« ${text} » : le champ marqué faux`).toHaveAttribute('aria-invalid', 'true');
  const under = () =>
    input.evaluate((el, wanted) => {
      const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      for (const id of ids) {
        const message = document.getElementById(id);
        if (message && message.textContent.trim() === wanted) {
          return Math.round(
            message.getBoundingClientRect().top - el.getBoundingClientRect().bottom,
          );
        }
      }
      return null;
    }, text);
  await expect.poll(under, { message: `« ${text} » relié à son champ` }).not.toBeNull();
  expect(await under(), `« ${text} » sous son champ`).toBeGreaterThanOrEqual(-1);
}

/** The network's sentence at the top of the form, above `below`; no banner (SPEC-048-04-SC03). */
async function expectNetworkOnTop(page, below) {
  const top = page.getByRole('alert').filter({ hasText: TEXT.network });
  await expect(top).toBeVisible();
  const [alert, under] = await Promise.all([top.boundingBox(), below.boundingBox()]);
  expect(alert.y, 'la phrase du réseau en haut').toBeLessThan(under.y);
  await expect(page.getByText(/Hors connexion/), 'aucune bannière').toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(RAW);
}

/** SPEC-048-01-SC08: the links on show that leave the console (the help line's WhatsApp aside). */
async function expectLinksOut(page, where, wanted) {
  const links = await page
    .locator('a[href]')
    .evaluateAll((all) =>
      all
        .filter((a) => a.checkVisibility())
        .map((a) => ({ text: a.innerText.trim(), href: a.href })),
    );
  const out = links
    .filter(({ href }) => !href.startsWith(`${APP}/`) && !href.startsWith('https://wa.me/'))
    .map(({ text, href }) => ({ text, path: new URL(href).pathname }));
  expect(out, `${where} : les liens hors de la console`).toEqual(wanted);
  await expect(page.locator('body'), `${where} : aucun autre portail`).not.toContainText(
    OTHER_PORTAL,
  );
}

/** SPEC-053-02-SC03: the restaurants' own texts, each in another tab at the console's address. */
async function readTheTexts(page) {
  for (const [link, path, title, article] of [
    ['Lire les conditions d’utilisation', '/terms', 'Conditions d’utilisation', /Votre menu$/],
    ['Confidentialité', '/privacy', 'Confidentialité', /Ce que tout le monde voit$/],
  ]) {
    const opening = page.waitForEvent('popup');
    await page.getByRole('link', { name: link, exact: true }).click();
    const tab = await opening;
    await expect(tab).toHaveURL(`${APP}${path}`);
    await expect(tab.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    await expect(tab.getByRole('heading', { level: 2, name: article })).toBeVisible();
    const found = [];
    for (const size of SEVEN_WIDTHS) {
      await tab.setViewportSize(size);
      for (const line of await overflowing(tab)) found.push(`${path} à ${size.width} px : ${line}`);
    }
    expect(found).toEqual([]);
    await tab.close();
  }
}

async function fillAccount(page, { fullName, typedPhone, email }) {
  await field(page, 'Nom complet').fill(fullName);
  await phoneField(page).fill(typedPhone);
  await emailField(page).fill(email);
  await field(page, PASSWORD_LABEL).fill(PASSWORD);
  await field(page, 'Confirmer le mot de passe').fill(PASSWORD);
}
async function expectAccountKept(page, { fullName, typedPhone, email }) {
  await expect(field(page, 'Nom complet')).toHaveValue(fullName);
  await expect(phoneField(page)).toHaveValue(typedPhone);
  await expect(emailField(page)).toHaveValue(email);
  await expect(field(page, PASSWORD_LABEL)).toHaveValue(PASSWORD);
  await expect(field(page, 'Confirmer le mot de passe')).toHaveValue(PASSWORD);
}
/** « Votre restaurant »: its name, « Autre » and the neighbourhood's name, the terms. */
async function fillRestaurant(page, name, other) {
  // The list of `GET /neighbourhoods` is read: « — Choisir — », its names, then « Autre ».
  await expect(districtField(page).locator('option').first()).toHaveText('— Choisir —');
  expect(await districtField(page).locator('option').count()).toBeGreaterThan(2);
  await nameField(page).fill(name);
  await districtField(page).selectOption({ label: 'Autre' });
  await field(page, 'Nom du quartier').fill(other);
  await termsBox(page).check();
}
async function expectRestaurantKept(page, name, other) {
  await expect(nameField(page)).toHaveValue(name);
  await expect(field(page, 'Nom du quartier')).toHaveValue(other);
  await expect(termsBox(page)).toBeChecked();
}

/**
 * SPEC-048-01 R8: « Compte restaurant créé », the restaurant named, the session of a restaurant in
 * the browser; then « Compléter mon dossier » and the five steps, measured (SPEC-048-06-SC03).
 */
async function expectCreated(page, name, found, where) {
  await expect(page.getByText(TEXT.created, { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(
    page.getByText(`« ${name} » n’est pas encore visible des clients.`, { exact: false }),
  ).toBeVisible();
  // SPEC-052-02-SC02: a welcome, and the three steps to come.
  await expect(page.getByText(/^Bienvenue chez DJAFAT/)).toBeVisible();
  await expect(page.getByRole('list', { name: 'Et maintenant' }).getByRole('listitem')).toHaveCount(
    3,
  );
  const kept = await stored(page);
  for (const key of STORAGE) expect(kept[key], key).toBeTruthy();
  expect(JSON.parse(kept['djafat.restaurant.user']).roles).toContain('restaurant_owner');
  found.push(
    ...(await measureInPlace(
      page,
      `« ${TEXT.created} » (${where})`,
      () => expect(button(page, TEXT.complete)).toBeVisible(),
      PHONE,
    )),
  );
  await button(page, TEXT.complete).click();
  await expect(page).toHaveURL(`${APP}/restaurant`);
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole('list', { name: 'Les 5 étapes' }).getByRole('listitem')).toHaveCount(
    5,
  );
  await expect(button(page, 'Envoyer pour validation')).toBeDisabled();
}

/**
 * The console's sign-in by e-mail and password, the code of a new device typed. Returns the session
 * the server opened: the console keeps it in memory only.
 */
async function passwordSignIn(page, email) {
  const opened = page.waitForResponse(
    (r) =>
      r.url() === `${API_ORIGIN}/v1/auth/password/challenge/verify` &&
      r.request().method() === 'POST',
  );
  await page.goto('/login');
  await field(page, 'E-mail').fill(email);
  await field(page, 'Mot de passe').fill(PASSWORD);
  await button(page, 'Se connecter').click();
  await expect(codeBoxes(page)).toBeVisible({ timeout: 30_000 });
  await codeBoxes(page).fill(await emailCode(email));
  await expect(heading(page, TEXT.become)).toBeVisible();
  return (await opened).json();
}

test('SPEC-048-01-SC01, SPEC-048-01-SC08 (FEAT-048-AC01) — de la connexion à l’inscription dans la console, et retour ; rien n’en sort (SPEC-053-02-SC03)', async ({
  browser,
}) => {
  const { context, page } = await openPage(browser);
  try {
    await page.goto('/login');
    const choice = (name) => page.getByRole('link', { name, exact: true });
    await expect(choice('Se connecter')).toHaveAttribute('aria-current', 'page');
    await expectLinksOut(page, 'la connexion', []);
    await choice('Créer un compte').click();
    await expect(page).toHaveURL(`${APP}/signup`);
    await expectStep(page, 1, 'Vous');
    await expectLinksOut(page, '« Vous »', []);
    await page.getByRole('link', { name: 'Se connecter', exact: true }).click();
    await expect(page).toHaveURL(`${APP}/login`);
    await expect(button(page, 'Se connecter')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('SPEC-048-01-SC02, SPEC-048-01-SC03, SPEC-048-01-SC04, SPEC-048-01-SC05, SPEC-048-01-SC06, SPEC-029-04-SC02, SPEC-029-04-SC03, SPEC-048-04-SC03, SPEC-048-06-SC03 (FEAT-048-AC01, FEAT-048-AC02, FEAT-048-AC05, FEAT-048-AC07) — un nouveau restaurant s’inscrit dans la console : les refus à leur place, le code, « Compte restaurant créé », puis ses 5 étapes', async ({
  browser,
}) => {
  test.setTimeout(6 * 60_000);
  const me = newIdentity('resto');
  const restaurant = 'Chez Khadidja la Grande Cuisine';
  const district = 'Klémat Nord';
  const { context, page, sent } = await openPage(browser);
  const found = [];
  try {
    await page.goto('/signup');
    await expectStep(page, 1, 'Vous');

    // SC03: an empty « Vous » — each field's problem, the list at the top, the focus, nothing sent.
    let mark = sent.length;
    await button(page, 'Continuer').click();
    await expect(page.getByRole('region', { name: '4 points à corriger' })).toBeVisible();
    await expectUnder(field(page, 'Nom complet'), 'Indiquez votre nom complet.');
    await expectUnder(phoneField(page), 'Indiquez votre numéro de téléphone.');
    await expectUnder(emailField(page), 'Adresse e-mail invalide.');
    await expectUnder(field(page, PASSWORD_LABEL), 'Au moins 8 caractères.');
    await expect(field(page, 'Nom complet')).toBeFocused();
    found.push(
      ...(await measureInPlace(
        page,
        '« Vous » et ses messages',
        () => expect(page.getByText('4 points à corriger')).toBeVisible(),
        PHONE,
      )),
    );

    // The demo customer's number, which has an account: the first step does not know it yet.
    const typed = { fullName: 'Khadidja Oumar', typedPhone: '66 00 00 01', email: me.email };
    await fillAccount(page, typed);
    await button(page, 'Continuer').click();
    await expectStep(page, 2, 'Votre restaurant');
    await expect(page.locator(':focus')).toContainText('Votre restaurant');
    await expectLinksOut(page, '« Votre restaurant »', []);
    await readTheTexts(page);
    await expectStep(page, 2, 'Votre restaurant');

    // SC03: an empty « Votre restaurant ».
    await button(page, 'Créer mon compte').click();
    await expectUnder(nameField(page), 'Indiquez le nom du restaurant.');
    await expect(districtField(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(termsBox(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(nameField(page)).toBeFocused();
    await page.waitForTimeout(500);
    expect(count(sent, REGISTER, mark), 'aucune demande pour un champ manquant').toBe(0);

    // SPEC-048-06-SC03: the step at the seven widths, « Autre » open, what is typed kept.
    await fillRestaurant(page, restaurant, district);
    found.push(
      ...(await measureInPlace(
        page,
        '« Votre restaurant »',
        () => expectRestaurantKept(page, restaurant, district),
        PHONE,
      )),
    );

    // R3: « Retour » keeps everything, the passwords too.
    await button(page, 'Retour').click();
    await expectStep(page, 1, 'Vous');
    await expectAccountKept(page, typed);
    await button(page, 'Continuer').click();
    await expectRestaurantKept(page, restaurant, district);

    // SC04: the number has an account — back to « Vous », under the number, « Se connecter ».
    mark = sent.length;
    await button(page, 'Créer mon compte').click();
    await expectStep(page, 1, 'Vous');
    await expectUnder(phoneField(page), TEXT.phoneTaken);
    await expect(phoneField(page)).toBeFocused();
    await expect(page.getByRole('link', { name: 'Se connecter', exact: true })).toHaveCount(2);
    await expectAccountKept(page, typed);
    expect(count(sent, REGISTER, mark)).toBe(1);

    // SC04, SPEC-048-04-SC03: a number of its own, the server cut — at the top, nothing lost.
    await phoneField(page).fill(me.typedPhone);
    await button(page, 'Continuer').click();
    await expectRestaurantKept(page, restaurant, district);
    await cutServer(page);
    try {
      await button(page, 'Créer mon compte').click();
      await expectNetworkOnTop(page, nameField(page));
      await expectRestaurantKept(page, restaurant, district);
    } finally {
      await restoreServer(page);
    }

    // SC06: a double click, one request; then the code step, measured.
    mark = sent.length;
    await button(page, 'Créer mon compte').dblclick();
    await expect(heading(page, TEXT.codeTitle)).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1_000);
    expect(count(sent, REGISTER, mark), 'un double clic, une demande').toBe(1);
    await expect(codeBoxes(page)).toBeFocused();
    found.push(
      ...(await measureInPlace(
        page,
        'l’étape du code',
        () => expect(heading(page, TEXT.codeTitle)).toBeVisible(),
        PHONE,
      )),
    );

    // SC05: a wrong code under the boxes, emptied, no session; then the address to change.
    await codeBoxes(page).fill('000000');
    await expectUnder(codeBoxes(page), TEXT.codeRefused);
    await expect(codeBoxes(page)).toHaveValue('');
    expect(await stored(page)).toEqual(NOTHING);
    await button(page, TEXT.changeEmail).click();
    await expectStep(page, 1, 'Vous');
    await expectAccountKept(page, { ...typed, typedPhone: me.typedPhone });
    await expect(emailField(page)).toBeFocused();

    // SC02: the right code — « Compte restaurant créé », the session kept, the five steps.
    await button(page, 'Continuer').click();
    await expectRestaurantKept(page, restaurant, district);
    await button(page, 'Créer mon compte').click();
    await expect(heading(page, TEXT.codeTitle)).toBeVisible({ timeout: 30_000 });
    await codeBoxes(page).fill(await emailCode(me.email));
    await expectCreated(page, restaurant, found, 'nouveau compte');

    // SPEC-048-06 R4: a new restaurant's five steps, then the pages they open, at the seven widths.
    found.push(
      ...(await measureInPlace(
        page,
        'les 5 étapes',
        () => expect(page.getByRole('list', { name: 'Les 5 étapes' })).toBeVisible(),
        PHONE,
      )),
    );
    for (const [path, title] of [
      ['/restaurant/location?etape=1', '1. Emplacement'],
      ['/restaurant/hours?etape=2', 'Horaires'],
      ['/restaurant/menu?etape=3', 'Menu'],
      ['/restaurant/profile?etape=4', 'Profil'],
      ['/restaurant/papers?etape=5', '5. Papiers et paiement'],
    ]) {
      await page.goto(path);
      const ready = () =>
        expect(page.getByRole('heading', { level: 1, name: title, exact: true }), path).toBeVisible(
          { timeout: 30_000 },
        );
      await ready();
      found.push(...(await measureInPlace(page, `l’étape ${path}`, ready, PHONE)));
    }
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});

test('SPEC-048-02-SC03, SPEC-048-02-SC04, SPEC-048-02-SC07, SPEC-048-02-SC01, SPEC-048-06-SC03 (FEAT-048-AC02, FEAT-048-AC03, FEAT-048-AC07) — un client qui se connecte inscrit son restaurant au lieu d’être refusé : rien dans le navigateur avant, « Annuler » ferme sa session', async ({
  browser,
}) => {
  test.setTimeout(5 * 60_000);
  const me = newIdentity('client');
  await registerAccount({
    fullName: 'Ida Mahamat',
    phone: me.typedPhone,
    email: me.email,
    password: PASSWORD,
    accountType: 'customer',
  });
  const restaurant = 'La Table d’Ida';
  const { context, page, sent } = await openPage(browser);
  const found = [];
  try {
    // SC01, SC03: named, its restaurant asked at once; neither token, account nor device kept.
    const { access, refresh } = await passwordSignIn(page, me.email);
    await expect(page.getByText('Ida Mahamat', { exact: true })).toBeVisible();
    await expect(page.getByText(TEXT.notYet, { exact: true })).toBeVisible();
    await expect(page.getByText(TEXT.denied)).toHaveCount(0);
    await expect(heading(page, 'Votre restaurant')).toBeVisible();
    await expect(page.locator(':focus')).toContainText(TEXT.become);
    expect(await stored(page)).toEqual(NOTHING);
    await fillRestaurant(page, restaurant, 'Klémat Nord');
    found.push(
      ...(await measureInPlace(
        page,
        `« ${TEXT.become} »`,
        () => expectRestaurantKept(page, restaurant, 'Klémat Nord'),
        PHONE,
      )),
    );

    // SC07: the server cut — at the top, nothing typed lost, nothing kept.
    await cutServer(page);
    try {
      await button(page, TEXT.register).click();
      await expectNetworkOnTop(page, nameField(page));
      await expectRestaurantKept(page, restaurant, 'Klémat Nord');
    } finally {
      await restoreServer(page);
    }
    expect(await stored(page)).toEqual(NOTHING);

    // SC04: « Annuler » — the held session closed on the server, the empty form without a message.
    const closing = page.waitForRequest(
      (r) => r.url() === `${API_ORIGIN}/v1/auth/logout` && r.method() === 'POST',
    );
    await button(page, 'Annuler').click();
    const logout = await closing;
    expect((await logout.response())?.status(), 'la session fermée sur le serveur').toBe(204);
    expect((await logout.allHeaders())['authorization']).toBe(`Bearer ${access}`);
    await expect(
      call(null, 'POST', '/auth/refresh', { refresh }),
      'la session fermée ne se renouvelle plus',
    ).rejects.toThrow(/→ 401/);
    await expect(button(page, 'Se connecter')).toBeVisible();
    await expect(field(page, 'Mot de passe')).toHaveValue('');
    await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0);
    expect(await stored(page)).toEqual(NOTHING);

    // SC01: again, to the end — one request, the session kept with the role, the five steps.
    await passwordSignIn(page, me.email);
    await fillRestaurant(page, restaurant, 'Klémat Nord');
    const mark = sent.length;
    await button(page, TEXT.register).dblclick();
    await expectCreated(page, restaurant, found, 'compte existant');
    expect(count(sent, BECOME, mark), 'un double clic, une demande').toBe(1);
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});

test('SPEC-048-02-SC02, SPEC-048-06-SC03 (FEAT-048-AC03, FEAT-048-AC07) — un compte créé par un code SMS, sans nom ni adresse : l’adresse, son code, puis le restaurant', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  const me = newIdentity('sms');
  const { context, page } = await openPage(browser);
  const found = [];
  try {
    await page.goto('/login');
    await button(page, 'SMS').click();
    await phoneField(page).fill(me.typedPhone);
    await button(page, 'Envoyer le code').click();
    await expect(codeBoxes(page)).toBeVisible({ timeout: 30_000 });
    const raw = await redisGet(`otp:mock:${me.phone}`);
    await codeBoxes(page).fill(raw.startsWith('{') ? JSON.parse(raw).code : raw);

    // Named by its number; the name and the address asked, no password (it has none).
    await expect(heading(page, TEXT.become)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(me.typedPhone, { exact: true })).toBeVisible();
    await expect(heading(page, TEXT.emailStep)).toBeVisible();
    await expect(field(page, 'Mot de passe actuel')).toHaveCount(0);
    await field(page, 'Nom complet').fill('Halimé Abakar');
    await emailField(page).fill(me.email);
    found.push(
      ...(await measureInPlace(
        page,
        `« ${TEXT.emailStep} »`,
        () => expect(emailField(page)).toHaveValue(me.email),
        PHONE,
      )),
    );
    await button(page, 'Recevoir le code').click();
    await expect(heading(page, TEXT.codeTitle)).toBeVisible({ timeout: 30_000 });
    expect(await stored(page)).toEqual(NOTHING);
    await codeBoxes(page).fill(await emailCode(me.email));

    await expect(heading(page, 'Votre restaurant')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Halimé Abakar', { exact: true })).toBeVisible();
    await fillRestaurant(page, 'Chez Halimé', 'Klémat Nord');
    expect(await stored(page)).toEqual(NOTHING);
    await button(page, TEXT.register).click();
    await expect(page.getByText(TEXT.created, { exact: true })).toBeVisible({ timeout: 30_000 });
    // The SMS sign-in gives no device token: the session alone.
    const session = await stored(page);
    expect(JSON.parse(session['djafat.restaurant.user']).roles).toContain('restaurant_owner');
    await button(page, TEXT.complete).click();
    await expect(page.getByRole('list', { name: 'Les 5 étapes' })).toBeVisible({ timeout: 30_000 });
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});
