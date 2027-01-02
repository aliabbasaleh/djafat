// FEAT-046 (SPEC-046-01, SPEC-046-02, SPEC-046-07 SC03): becoming a courier in the courier app, on
// the production build behind Caddy. A new account through the app's own sign-up (journey A), then
// three existing accounts that become couriers there instead of being refused: one made by an SMS
// code in the app (B), a customer with a password (C), a courier whose role the team removed (D).
// Numbers and addresses are new at each run (`newIdentity`), the codes are read in Redis (the mock
// providers), and the cases that send nothing ride along the journeys (FEAT-046-Q26): about eight
// codes for the whole file.
import { expect, test } from '@playwright/test';
import {
  API,
  ORIGIN,
  PORTS,
  SEVEN_WIDTHS,
  call,
  emailCode,
  newIdentity,
  overflowing,
  redisGet,
  registerAccount,
  superAdminSignIn,
  totp,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const APP = ORIGIN(PORTS.courier);
const API_ORIGIN = ORIGIN(PORTS.api);
const RAW = /Failed to fetch|Request failed with|NetworkError|Load failed/;
const NETWORK = /^Connexion au serveur impossible/;
const PASSWORD = 'Baobab-Moursal-77';
const STORAGE = [
  'djafat_courier_access',
  'djafat_courier_refresh',
  'djafat_courier_user',
  'djafat_courier_device',
];
const TEXT = {
  phoneTaken:
    "Ce numéro a déjà un compte. Connectez-vous avec ce numéro ou avec l'e-mail de ce compte.",
  underage: 'Il faut avoir au moins 18 ans pour livrer avec DJAFAT.',
  codeRefused: 'Code invalide ou expiré.',
  emailTaken: 'Cette adresse est déjà utilisée par un autre compte.',
  revoked: 'Ce compte a déjà été livreur : contactez DJAFAT pour reprendre.',
  denied: 'Ce compte n’est pas enregistré comme livreur DJAFAT.',
  notYet: 'Ce compte n’est pas encore livreur.',
  become: 'Devenir livreur avec ce compte',
  created: 'Compte livreur créé',
  dossier: 'Avant votre première course',
};
const STEP_ONE = 'Étape 1 sur 2, Vous';
const STEP_TWO = 'Étape 2 sur 2, Votre activité';

/** Account C: a customer with an address and a password. Account D: a courier the team removed. */
let customer;
let former;

test.beforeAll(async () => {
  const c = newIdentity('client');
  const made = await registerAccount({
    fullName: 'Ida Mahamat',
    phone: c.typedPhone,
    email: c.email,
    password: PASSWORD,
    accountType: 'customer',
  });
  customer = { ...c, id: made.user.id, deviceToken: made.deviceToken };

  const d = newIdentity('ancien');
  const courier = await registerAccount({
    fullName: 'Brahim Saleh',
    phone: d.typedPhone,
    email: d.email,
    password: PASSWORD,
    accountType: 'courier',
    vehicle: 'moto',
    neighbourhoodOther: 'Klémat Nord',
    birthDate: '2001-04-12',
    acceptTerms: true,
  });
  former = { ...d, id: courier.user.id, deviceToken: courier.deviceToken };
  // The team removes the role: the demo super admin, its second factor enrolled for this session
  // (the step-up opened with it), then taken off again.
  const admin = await superAdminSignIn();
  const { secretBase32 } = await call(admin.access, 'POST', '/auth/mfa/setup');
  await call(admin.access, 'POST', '/auth/mfa/verify', { code: totp(secretBase32) });
  try {
    await call(admin.access, 'DELETE', `/admin/users/${former.id}/roles/courier`);
  } finally {
    await call(admin.access, 'POST', '/auth/mfa/disable');
  }
});

/**
 * The courier app with no session, at a phone's size, the API's requests written down. With a
 * device token: the device the account signed up on, whose password then opens without a code.
 * What a touch would open outside the app (`Linking.openURL`, which calls `window.open` in a
 * browser) is written down instead of opened (`linksOut`).
 */
async function openApp(browser, deviceToken = null) {
  const context = await browser.newContext({
    baseURL: APP,
    viewport: { width: 390, height: 844 },
  });
  await context.addInitScript(() => {
    window.__opened = [];
    window.open = (url) => {
      window.__opened.push(String(url));
      return null;
    };
  });
  if (deviceToken) {
    await context.addInitScript((token) => {
      if (!window.localStorage.getItem('djafat_courier_device')) {
        window.localStorage.setItem('djafat_courier_device', token);
      }
    }, deviceToken);
  }
  const page = await context.newPage();
  const sent = [];
  page.on('request', (request) => {
    if (request.url().startsWith(`${API_ORIGIN}/`) && request.method() !== 'OPTIONS') {
      sent.push(`${request.method()} ${new URL(request.url()).pathname}`);
    }
  });
  return { context, page, sent };
}

/** What the app keeps in the browser: the session and the remembered device. */
const stored = (page) =>
  page.evaluate(
    (keys) => Object.fromEntries(keys.map((key) => [key, window.localStorage.getItem(key)])),
    STORAGE,
  );

/** How many requests `what` (« POST /v1/auth/register ») went out since `from`. */
const count = (sent, what, from) => sent.slice(from).filter((line) => line === what).length;

/** From now on, the browser's requests to the API fail like a refused connection. */
const cutServer = (page) =>
  page.route(`${API_ORIGIN}/**`, (route) => route.abort('connectionrefused'));
const restoreServer = (page) => page.unroute(`${API_ORIGIN}/**`);

/** The last SMS code the mock provider "sent" to `phone`. */
async function smsCode(phone) {
  const raw = await redisGet(`otp:mock:${phone}`);
  if (!raw) throw new Error(`no mock SMS code for ${phone} — is SMS_PROVIDER=mock?`);
  return raw.startsWith('{') ? JSON.parse(raw).code : raw;
}

/** A code of six digits that is not `code`. */
const wrong = (code) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

/** A birth date `years` years ago today in N'Djamena, as it is typed (JJ/MM/AAAA). */
function bornYearsAgo(years) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Ndjamena' })
    .format(new Date())
    .split('-');
  return `${d}/${m}/${Number(y) - years}`;
}

/** `text` is shown under `field`: below it, before anything else of the form. */
async function expectUnder(page, field, text) {
  const message = page.getByText(text, { exact: true });
  await expect(message).toBeVisible();
  const [f, m] = await Promise.all([field.boundingBox(), message.boundingBox()]);
  const gap = m.y - (f.y + f.height);
  expect(gap, `« ${text} » sous son champ`).toBeGreaterThanOrEqual(-1);
  expect(gap, `« ${text} » juste sous son champ`).toBeLessThan(48);
}

/** SPEC-046-07 « UI »: the button named `name` is 44 px at least to touch, both ways. */
async function expectTouchSize(page, name) {
  const box = await page.getByRole('button', { name, exact: true }).boundingBox();
  expect(box?.width ?? 0, `« ${name} » assez large pour un doigt`).toBeGreaterThanOrEqual(44);
  expect(box?.height ?? 0, `« ${name} » assez haut pour un doigt`).toBeGreaterThanOrEqual(44);
}

/** The network's sentence in the box at the top of the screen, above `below`. */
async function expectNetworkOnTop(page, below) {
  const box = page.getByRole('alert').filter({ hasText: NETWORK });
  await expect(box).toBeVisible();
  const [top, under] = await Promise.all([box.boundingBox(), below.boundingBox()]);
  expect(top.y, 'la phrase du réseau en haut').toBeLessThan(under.y);
  await expect(page.locator('body')).not.toContainText(RAW);
}

/**
 * SPEC-046-01-SC02: the links of the screen that leave the app, by name and path (the help line's
 * WhatsApp aside). Every visible link counts, an address or not: one without an address (a touch
 * that calls `Linking.openURL`, as the site's sign-up was) is touched, and the address it opens is
 * read where `openApp` wrote it down; one that opens nothing is listed without a path. It touches:
 * check the focus before.
 */
async function linksOut(page) {
  const out = [];
  for (const link of await page.locator('a, [role="link"]').all()) {
    if (!(await link.isVisible())) continue;
    const name = ((await link.getAttribute('aria-label')) ?? (await link.innerText())).trim();
    let target = await link.evaluate((el) => (el.getAttribute('href') ? el.href : null));
    if (!target) {
      const before = await page.evaluate(() => window.__opened.length);
      await link.click();
      target = await page
        .waitForFunction((n) => window.__opened[n] ?? false, before, { timeout: 3_000 })
        .then((opened) => opened.jsonValue())
        .catch(() => null);
    }
    if (target?.startsWith(`${APP}/`) || target?.startsWith('https://wa.me/')) continue;
    out.push({ name, path: target ? new URL(target).pathname : null });
  }
  return out;
}

/**
 * SPEC-053-02-SC01: the couriers' own texts, read over « Votre activité » and left by « Retour »; the
 * sign-up no longer opens the site. What was filled in is checked by the caller.
 */
async function readTheTexts(page) {
  for (const [link, title, article] of [
    ['Lire les conditions d’utilisation', 'Conditions d’utilisation', /Les espèces$/],
    ['Confidentialité', 'Confidentialité', /Votre position$/],
  ]) {
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: article })).toBeVisible();
    await page.getByRole('button', { name: 'Retour', exact: true }).last().click();
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toHaveCount(0);
  }
}

/** SPEC-046-07 R3: the screen on show measured at the seven widths, the window resized in place. */
async function measureInPlace(page, where, ready) {
  const found = [];
  for (const size of SEVEN_WIDTHS) {
    await page.setViewportSize(size);
    await page.waitForTimeout(400);
    await expect(ready(), `${where} à ${size.width} px`).toBeVisible();
    for (const line of await overflowing(page)) found.push(`${where} à ${size.width} px : ${line}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  return found;
}

/**
 * A field of the screen on show, by its whole label: « Afficher : … » shares its words, and the
 * sign-in stays in the page under the sign-up opened from it.
 */
const field = (page, label) => page.getByLabel(label, { exact: true }).filter({ visible: true });

/** « Vous », as a new courier fills it. */
async function fillAccount(page, { fullName, typedPhone, email }) {
  await page.getByLabel('Nom complet').fill(fullName);
  await page.getByLabel('Numéro de téléphone').fill(typedPhone);
  await field(page, 'E-mail').fill(email);
  await field(page, 'Mot de passe').fill(PASSWORD);
  await field(page, 'Confirmer le mot de passe').fill(PASSWORD);
}

const neighbourhoodChoices = (page) =>
  page.getByRole('radiogroup', { name: 'Quartier où vous travaillez' }).getByRole('radio');
/** Named by its words alone, ticked or not: the tick is drawn, and not read (SPEC-046-01 « UI »). */
const termsBox = (page) =>
  page.getByRole('checkbox', { name: 'J’accepte les conditions d’utilisation', exact: true });

/** « Votre activité »: a vehicle, a neighbourhood of the list (or « Autre » and its name), the date, the terms. */
async function fillActivity(page, { vehicle, birthDate = '12/04/2001', other = null }) {
  await expect(page.getByText('Chargement des quartiers…')).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole('radio', { name: vehicle, exact: true }).click();
  if (other) {
    await page.getByRole('radio', { name: 'Autre', exact: true }).click();
    await page.getByLabel('Nom du quartier').fill(other);
  } else {
    // The list of `GET /geo/neighbourhoods`, then « Autre »: the first of the list.
    expect(await neighbourhoodChoices(page).count()).toBeGreaterThan(1);
    await neighbourhoodChoices(page).first().click();
  }
  await page.getByLabel('Date de naissance (JJ/MM/AAAA)').fill(birthDate);
  if ((await termsBox(page).getAttribute('aria-checked')) !== 'true') await termsBox(page).click();
}

/** What « Votre activité » shows after `fillActivity({ vehicle })` with a listed neighbourhood. */
async function expectActivityKept(page, vehicle, birthDate = '12/04/2001') {
  await expect(page.getByRole('heading', { name: STEP_TWO })).toBeVisible();
  await expect(page.getByRole('radio', { name: vehicle, exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(neighbourhoodChoices(page).first()).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByLabel('Date de naissance (JJ/MM/AAAA)')).toHaveValue(birthDate);
  await expect(termsBox(page)).toHaveAttribute('aria-checked', 'true');
}

/** The sign-in by password, as a courier would; the code of a new device if the server asks one. */
async function passwordSignIn(page, account) {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(account.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const become = page.getByRole('heading', { name: TEXT.become });
  const code = page.getByLabel('Code à 6 chiffres');
  await expect(become.or(code)).toBeVisible({ timeout: 30_000 });
  if (await code.isVisible()) await code.fill(await emailCode(account.email));
  await expect(become).toBeVisible();
}

test('SPEC-046-01-SC01 à SC09, SPEC-046-07-SC03, SPEC-053-02-SC01 (FEAT-046-AC01, FEAT-046-AC03, FEAT-046-AC09) — un nouveau livreur s’inscrit dans l’application, puis ouvre son dossier', async ({
  browser,
}) => {
  test.setTimeout(6 * 60_000);
  const me = newIdentity('nouveau');
  const { context, page, sent } = await openApp(browser);
  try {
    // SPEC-046-01-SC02: the card's « Créer un compte » opens the app's own sign-up, in the app.
    await page.goto('/login');
    const link = page.getByRole('link', { name: 'Créer un compte', exact: true });
    await expect(link).toBeVisible({ timeout: 30_000 });
    await expectTouchSize(page, 'Afficher : Mot de passe');
    expect(await linksOut(page)).toEqual([]);
    await link.click();
    await expect(page).toHaveURL(`${APP}/signup`);
    await expect(page.getByRole('heading', { name: STEP_ONE })).toBeVisible();
    await expectTouchSize(page, 'Afficher : Mot de passe');
    expect(await linksOut(page)).toEqual([]);

    // SPEC-046-01-SC03: « Continuer » on an empty « Vous » — each field says what is missing, the
    // cursor on the name, the second step closed, nothing sent.
    let mark = sent.length;
    await page.getByRole('button', { name: 'Continuer' }).click();
    await expectUnder(page, page.getByLabel('Nom complet'), 'Indiquez votre nom complet.');
    await expectUnder(
      page,
      page.getByLabel('Numéro de téléphone'),
      'Indiquez votre numéro de téléphone.',
    );
    await expectUnder(page, field(page, 'E-mail'), 'Adresse e-mail invalide.');
    await expect(page.getByLabel('Nom complet')).toBeFocused();
    await expect(page.getByRole('heading', { name: STEP_TWO })).toHaveCount(0);
    await page.waitForTimeout(500);
    expect(sent.slice(mark)).toEqual([]);

    // First the demo courier's number, which has an account (SPEC-046-01-SC06): no code goes out.
    await fillAccount(page, {
      fullName: 'Moussa Abdelkerim',
      typedPhone: '66 00 00 02',
      email: me.email,
    });
    await page.getByRole('button', { name: 'Continuer' }).click();
    // SPEC-046-01 « UI »: « Étape 2 sur 2 » read out — the step's title takes the focus.
    await expect(page.getByRole('heading', { name: STEP_TWO })).toBeVisible();
    await expect(page.getByRole('heading', { name: STEP_TWO })).toBeFocused();

    // SPEC-046-01 « UI »: « Créer mon compte » on an empty « Votre activité » — the vehicle's
    // message under its choices, the cursor on the first of them, nothing sent.
    await expect(page.getByText('Chargement des quartiers…')).toHaveCount(0, { timeout: 30_000 });
    mark = sent.length;
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await expectUnder(
      page,
      page.getByRole('radiogroup', { name: 'Véhicule' }),
      'Choisissez votre véhicule.',
    );
    await expect(page.getByRole('radio', { name: 'Moto', exact: true })).toBeFocused();
    await page.waitForTimeout(500);
    expect(count(sent, 'POST /v1/auth/register', mark)).toBe(0);
    expect(await linksOut(page)).toEqual([]);

    // SPEC-046-01-SC04: 17 years old today in N'Djamena — the age under the date, nothing sent.
    await fillActivity(page, { vehicle: 'Moto', birthDate: bornYearsAgo(17) });
    // SPEC-053-02-SC01: the couriers' texts read, then everything is still there.
    await readTheTexts(page);
    await expectActivityKept(page, 'Moto', bornYearsAgo(17));
    mark = sent.length;
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await expectUnder(page, page.getByLabel('Date de naissance (JJ/MM/AAAA)'), TEXT.underage);
    await page.waitForTimeout(500);
    expect(count(sent, 'POST /v1/auth/register', mark)).toBe(0);

    // SPEC-046-01-SC07: a right date, the server out of reach — the network's sentence at the top,
    // the step and everything on it kept.
    await page.getByLabel('Date de naissance (JJ/MM/AAAA)').fill('12/04/2001');
    await cutServer(page);
    try {
      await page.getByRole('button', { name: 'Créer mon compte' }).click();
      await expectNetworkOnTop(page, page.getByRole('heading', { name: STEP_TWO }));
      await expectActivityKept(page, 'Moto');
    } finally {
      await restoreServer(page);
    }

    // SPEC-046-01-SC05: « Retour », then « Continuer » — nothing typed or chosen is lost.
    await page.getByRole('button', { name: 'Retour' }).click();
    await expect(page.getByRole('heading', { name: STEP_ONE })).toBeVisible();
    await expect(page.getByRole('heading', { name: STEP_ONE })).toBeFocused();
    await expect(page.getByLabel('Nom complet')).toHaveValue('Moussa Abdelkerim');
    await expect(page.getByLabel('Numéro de téléphone')).toHaveValue('66 00 00 02');
    await expect(field(page, 'E-mail')).toHaveValue(me.email);
    await expect(field(page, 'Mot de passe')).toHaveValue(PASSWORD);
    await expect(field(page, 'Confirmer le mot de passe')).toHaveValue(PASSWORD);
    await page.getByRole('button', { name: 'Continuer' }).click();
    await expectActivityKept(page, 'Moto');

    // SPEC-046-01-SC06: the number has an account — back to « Vous », the server's words under the
    // number, nothing lost.
    mark = sent.length;
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await expect(page.getByRole('heading', { name: STEP_ONE })).toBeVisible();
    await expectUnder(page, page.getByLabel('Numéro de téléphone'), TEXT.phoneTaken);
    await expect(page.getByLabel('Numéro de téléphone')).toBeFocused();
    await expect(page.getByLabel('Nom complet')).toHaveValue('Moussa Abdelkerim');
    await expect(field(page, 'E-mail')).toHaveValue(me.email);
    expect(count(sent, 'POST /v1/auth/register', mark)).toBe(1);

    // SPEC-046-01-SC09: a number of its own, then two touches in a row on « Créer mon compte » —
    // one request.
    await page.getByLabel('Numéro de téléphone').fill(me.typedPhone);
    await page.getByRole('button', { name: 'Continuer' }).click();
    await expectActivityKept(page, 'Moto');
    mark = sent.length;
    await page.getByRole('button', { name: 'Créer mon compte' }).dblclick();
    const codeTitle = page.getByRole('heading', { name: 'Vérifiez votre e-mail', exact: true });
    await expect(codeTitle).toBeVisible();
    await page.waitForTimeout(1_000);
    expect(count(sent, 'POST /v1/auth/register', mark)).toBe(1);
    expect(await linksOut(page)).toEqual([]);

    // SPEC-046-07-SC03: the code step at the seven widths.
    const found = await measureInPlace(page, 'l’étape du code', () => codeTitle);

    // SPEC-046-01-SC08: a wrong code — its words under the six boxes, no session kept (and the
    // right code works next: no account was made by the wrong one).
    const code = await emailCode(me.email);
    const boxes = page.getByLabel('Code à 6 chiffres');
    await boxes.fill(wrong(code));
    await expectUnder(page, boxes, TEXT.codeRefused);
    expect(await stored(page)).toMatchObject({
      djafat_courier_access: null,
      djafat_courier_refresh: null,
      djafat_courier_user: null,
    });

    // SPEC-046-01-SC01: the right code — the account made, the app signed in, the device
    // remembered.
    await boxes.fill('');
    await boxes.fill(code);
    const created = page.getByRole('heading', { name: TEXT.created });
    await expect(created).toBeVisible();
    // The title takes the focus, as on a phone the screen reader goes to it.
    await expect(created).toBeFocused();
    await expect(
      page.getByText(/complétez votre dossier : photo, pièce d’identité, permis/),
    ).toBeVisible();
    // SPEC-052-02-SC01: a welcome by the first name, and the three steps to come.
    await expect(page.getByText('Bienvenue chez DJAFAT, Moussa !')).toBeVisible();
    await expect(
      page.getByRole('list', { name: 'Et maintenant' }).getByRole('listitem'),
    ).toHaveCount(3);
    const session = await stored(page);
    expect(session.djafat_courier_access).toBeTruthy();
    expect(session.djafat_courier_device).toBeTruthy();
    expect(JSON.parse(session.djafat_courier_user).roles).toContain('courier');
    expect(await linksOut(page)).toEqual([]);
    found.push(...(await measureInPlace(page, '« Compte livreur créé »', () => created)));

    await page.getByRole('button', { name: 'Compléter mon dossier' }).click();
    await expect(page.getByRole('heading', { name: TEXT.dossier })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page).toHaveURL(`${APP}/onboarding`);
    expect(found).toEqual([]);
  } finally {
    await context.close();
  }
});

test('SPEC-046-02-SC01, SC03, SC04, SC07, SPEC-046-07-SC03 (FEAT-046-AC02, FEAT-046-AC03, FEAT-046-AC09) — un compte créé par un code SMS devient livreur dans l’application', async ({
  browser,
}) => {
  test.setTimeout(6 * 60_000);
  const me = newIdentity('sms');
  const { context, page } = await openApp(browser);
  try {
    // A number no account has: the SMS code creates a customer's account (SPEC-021-02).
    await page.goto('/login');
    await page.getByRole('button', { name: 'SMS', exact: true }).click({ timeout: 30_000 });
    await page.getByLabel('Numéro de téléphone').fill(me.typedPhone);
    await page.getByRole('button', { name: 'Envoyer le code' }).click();
    const smsBoxes = page.getByLabel('Code à 6 chiffres');
    await expect(smsBoxes).toBeVisible();
    await smsBoxes.fill(await smsCode(me.phone));

    // SPEC-046-02-SC03: no refusal any more — the account named (no name yet: its number), « pas
    // encore livreur ».
    const title = page.getByRole('heading', { name: TEXT.become });
    await expect(title).toBeVisible();
    // SPEC-046-02 « UI »: the screen opens in place of the form — its title takes the focus.
    await expect(title).toBeFocused();
    await expect(page.getByText(TEXT.notYet, { exact: true })).toBeVisible();
    await expect(page.getByText(me.typedPhone, { exact: true })).toBeVisible();
    await expect(page.getByText(TEXT.denied)).toHaveCount(0);
    // SPEC-046-02-SC04: nothing of this session on the device before the end.
    expect(Object.values(await stored(page))).toEqual([null, null, null, null]);

    // R2: the address first — the name too, no current password (the account has none).
    await expect(
      page.getByRole('heading', { name: 'Votre adresse e-mail', exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel('Mot de passe actuel')).toHaveCount(0);
    await page.getByLabel('Nom complet').fill('Halimé Abakar');

    // SPEC-046-07-SC03 at the seven widths; and across 905 px the step and what is typed stay
    // (FEAT-046-Q36).
    const found = await measureInPlace(page, '« Devenir livreur avec ce compte »', () => title);
    await expect(
      page.getByRole('heading', { name: 'Votre adresse e-mail', exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel('Nom complet')).toHaveValue('Halimé Abakar');

    // SPEC-046-02-SC07: another account's address — the code goes there and, once typed, the
    // address is refused under it (FEAT-046-Q35: the server refuses it at the code).
    const address = field(page, 'E-mail');
    await address.fill(customer.email);
    await page.getByRole('button', { name: 'Recevoir le code' }).click();
    const codeTitle = page.getByRole('heading', { name: 'Vérifiez votre e-mail', exact: true });
    await expect(codeTitle).toBeVisible();
    // R1: the name given here (`PATCH /me`) names the account from now on, in place of its number.
    await expect(page.getByText('Halimé Abakar', { exact: true })).toBeVisible();
    await expect(page.getByText(me.typedPhone, { exact: true })).toHaveCount(0);
    await page.getByLabel('Code à 6 chiffres').fill(await emailCode(customer.email));
    await expect(
      page.getByRole('heading', { name: 'Votre adresse e-mail', exact: true }),
    ).toBeVisible();
    await expectUnder(page, address, TEXT.emailTaken);
    await expect(address).toHaveValue(customer.email);
    await expect(address).toBeFocused();
    expect(Object.values(await stored(page))).toEqual([null, null, null, null]);

    // SPEC-046-02-SC07, then: an address of its own, a wrong code under the six boxes, then the
    // right one.
    await address.fill(me.email);
    await page.getByRole('button', { name: 'Recevoir le code' }).click();
    await expect(codeTitle).toBeVisible();
    const code = await emailCode(me.email);
    const boxes = page.getByLabel('Code à 6 chiffres');
    await boxes.fill(wrong(code));
    await expectUnder(page, boxes, TEXT.codeRefused);
    await boxes.fill('');
    await boxes.fill(code);

    // SPEC-046-02-SC01: « Votre activité », « Devenir livreur » — « Compte livreur créé », signed
    // in as a courier.
    const activity = page.getByRole('heading', { name: 'Votre activité', exact: true });
    await expect(activity).toBeVisible();
    await expect(activity).toBeFocused();
    expect(Object.values(await stored(page))).toEqual([null, null, null, null]);
    // As in the sign-up (SPEC-053-02-SC01): the couriers' texts are in the app, nothing leaves it.
    await expect(page.getByText('Chargement des quartiers…')).toHaveCount(0, { timeout: 30_000 });
    expect(await linksOut(page)).toEqual([]);
    await fillActivity(page, { vehicle: 'Vélo' });
    await readTheTexts(page);
    await expect(page.getByRole('radio', { name: 'Vélo', exact: true })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(termsBox(page)).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('button', { name: 'Devenir livreur', exact: true }).click();
    await expect(page.getByRole('heading', { name: TEXT.created })).toBeVisible();
    const session = await stored(page);
    expect(session.djafat_courier_access).toBeTruthy();
    expect(JSON.parse(session.djafat_courier_user).roles).toContain('courier');
    await page.getByRole('button', { name: 'Compléter mon dossier' }).click();
    await expect(page.getByRole('heading', { name: TEXT.dossier })).toBeVisible({
      timeout: 30_000,
    });
    expect(found).toEqual([]);
  } finally {
    await context.close();
  }
});

test('SPEC-046-02-SC02, SC08, SC06 (FEAT-046-AC02, FEAT-046-AC03) — un client avec mot de passe : « Votre activité » seule, le réseau coupé, puis la réponse perdue', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  const { context, page } = await openApp(browser, customer.deviceToken);
  try {
    // SPEC-046-02-SC02: its address confirmed and its name given — straight to « Votre activité ».
    await passwordSignIn(page, customer);
    await expect(page.getByText('Ida Mahamat', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Votre activité', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Votre adresse e-mail' })).toHaveCount(0);
    await fillActivity(page, { vehicle: 'Voiture', other: 'Klémat Nord' });
    const send = page.getByRole('button', { name: 'Devenir livreur', exact: true });

    // SPEC-046-02-SC08: the server out of reach — its sentence at the top, nothing lost, the button
    // usable again.
    await cutServer(page);
    try {
      await send.click();
      await expectNetworkOnTop(
        page,
        page.getByRole('heading', { name: 'Votre activité', exact: true }),
      );
    } finally {
      await restoreServer(page);
    }
    await expect(page.getByRole('radio', { name: 'Voiture', exact: true })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByLabel('Nom du quartier')).toHaveValue('Klémat Nord');
    await expect(page.getByLabel('Date de naissance (JJ/MM/AAAA)')).toHaveValue('12/04/2001');
    await expect(termsBox(page)).toHaveAttribute('aria-checked', 'true');
    await expect(send).toBeEnabled();

    // SPEC-046-02-SC06: the server takes « Devenir livreur », its answer is lost on the way back.
    const path = `${API_ORIGIN}/v1/me/roles/courier`;
    const reached = [];
    await page.route(path, async (route) => {
      if (route.request().method() !== 'POST' || reached.length > 0) return route.continue();
      // The server must really take this one. In CI the connection to Caddy can drop before it leaves
      // (« socket hang up », TEST-16, TEST-21): sent again once then. A request the server already took
      // would answer 409, and `reached` below would say so.
      const answer = await route.fetch({ maxRetries: 1 });
      reached.push(answer.status());
      return route.abort('connectionreset');
    });
    try {
      await send.click();
      await expectNetworkOnTop(
        page,
        page.getByRole('heading', { name: 'Votre activité', exact: true }),
      );
    } finally {
      await page.unroute(path);
    }
    expect(reached).toEqual([201]);
    // Sent again: `ROLE_ALREADY_HELD`, the account read again, a courier — no error.
    await send.click();
    await expect(page.getByRole('heading', { name: TEXT.created })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    const session = await stored(page);
    expect(JSON.parse(session.djafat_courier_user).roles).toContain('courier');
  } finally {
    await context.close();
  }
});

test('SPEC-046-02-SC05, SC04 (FEAT-046-AC02, FEAT-046-AC03) — un compte dont l’équipe a retiré le rôle livreur ; « Annuler » ferme la session sur le serveur', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  const { context, page } = await openApp(browser, former.deviceToken);
  // Every answer of the sign-in and of the renewals, in order: the last session's refresh token.
  const answers = [];
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (response.request().method() !== 'POST' || !url.pathname.startsWith('/v1/auth/')) return;
    answers.push(response.json().catch(() => null));
  });
  try {
    await passwordSignIn(page, former);
    await expect(page.getByRole('heading', { name: 'Votre activité', exact: true })).toBeVisible();
    await fillActivity(page, { vehicle: 'Moto', other: 'Klémat Nord' });
    await page.getByRole('button', { name: 'Devenir livreur', exact: true }).click();

    // SPEC-046-02-SC05: the server's words at the top, and « Annuler » alone.
    await expect(page.getByRole('alert').filter({ hasText: TEXT.revoked })).toBeVisible();
    const buttons = await page
      .getByRole('button')
      .evaluateAll((all) =>
        all
          .filter((b) => b.checkVisibility())
          .map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim()),
      );
    expect(buttons).toEqual(['Annuler']);
    // SPEC-046-02-SC04: nothing written on the device — the session nor a device token (the one
    // there is the test's, unchanged).
    expect(await stored(page)).toEqual({
      djafat_courier_access: null,
      djafat_courier_refresh: null,
      djafat_courier_user: null,
      djafat_courier_device: former.deviceToken,
    });

    // SPEC-046-02-SC04: « Annuler » — the sign-in form back with no message, the session closed on
    // the server.
    await page.getByRole('button', { name: 'Annuler' }).click();
    await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
    await expect(page.getByRole('heading', { name: TEXT.become })).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
    const refresh = (await Promise.all(answers)).filter((body) => body?.refresh).at(-1)?.refresh;
    expect(refresh, 'un jeton de renouvellement reçu par l’application').toBeTruthy();
    const renewal = await fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    expect(renewal.status).toBe(401);
  } finally {
    await context.close();
  }
});
