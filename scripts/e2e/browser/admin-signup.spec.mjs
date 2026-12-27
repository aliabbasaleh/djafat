// FEAT-047 (SPEC-047-01, SPEC-047-02-SC02, SPEC-047-06-SC03, SPEC-047-07-SC03): « Créer un compte »
// in the admin console, on the production build behind Caddy. The way there and back (SC01), then
// one journey through the form: empty (SC03), a number that has an account, the server cut, an
// address that has an account (SC04, SC06), a wrong code and the address to change (SC05), the
// right code and « Compte créé » (SC02) — the code step and « Compte créé » measured at the seven
// widths. Last, an existing customer refused after the code of a new device (SPEC-047-02-SC02), and
// the sign-in without the server. No SMS: the codes go by e-mail, read in Redis (the mock provider);
// numbers and addresses are new at each run (`newIdentity`).
import { expect, test } from '@playwright/test';
import {
  ORIGIN,
  PORTS,
  call,
  emailCode,
  measureInPlace,
  newIdentity,
  registerAccount,
} from './support.mjs';

test.describe.configure({ mode: 'serial' });

const APP = ORIGIN(PORTS.admin);
const API_ORIGIN = ORIGIN(PORTS.api);
const PHONE = { width: 390, height: 844 };
const PASSWORD = 'Baobab-Moursal-77';
const REGISTER = 'POST /v1/auth/register';
const RAW = /Failed to fetch|Request failed with|NetworkError|Load failed/;
const OFFLINE = 'Vous êtes hors connexion. Vérifiez votre réseau.';
const STORAGE = [
  'djafat.admin.access',
  'djafat.admin.refresh',
  'djafat.admin.user',
  'djafat.admin.device',
];
/** The words of SPEC-047-01 (R1 to R8) and SPEC-047-02 R1, with the console's apostrophe. */
const TEXT = {
  noAccount: 'Pas encore de compte ?',
  title: 'Créer un compte',
  intro: 'Pour l’équipe DJAFAT. Un administrateur donne ensuite l’accès à la console.',
  hint: 'Un code de confirmation sera envoyé à votre adresse e-mail.',
  haveAccount: 'Déjà un compte ?',
  phoneTaken:
    'Ce numéro a déjà un compte DJAFAT : inutile d’en créer un autre. Donnez ce numéro à un administrateur.',
  network: 'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.',
  codeTitle: 'Vérifiez votre e-mail',
  codeRefused: 'Code invalide ou expiré.',
  changeEmail: 'Modifier l’adresse e-mail',
  created: 'Compte créé',
  backToLogin: 'Retour à la connexion',
  denied:
    'Ce compte n’a pas accès à l’administration DJAFAT. Pour l’obtenir, un administrateur doit lui donner un rôle.',
};
/** SPEC-047-01 R10: what an invitation to another portal would say (none is on show). */
const OTHER_PORTAL =
  /djafat\.com|Devenir livreur|Devenir partenaire|livreur ou restaurant|Inscrire (mon|votre) restaurant|application livreur|console (des )?restaurants?/i;
const PASSWORD_LABEL = 'Mot de passe (8 caractères minimum)';

/** A customer with a password, made through the routes: an address and a number that have an account. */
let taken;

test.beforeAll(async () => {
  const t = newIdentity('existant');
  await registerAccount({
    fullName: 'Zénaba Ousmane',
    phone: t.typedPhone,
    email: t.email,
    password: PASSWORD,
    accountType: 'customer',
  });
  taken = t;
});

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

/** How many requests `what` went out since `from`. */
const count = (sent, what, from) => sent.slice(from).filter((line) => line === what).length;

/** From now on, the browser's requests to the API fail like a refused connection. */
const cutServer = (page) =>
  page.route(`${API_ORIGIN}/**`, (route) => route.abort('connectionrefused'));
const restoreServer = (page) => page.unroute(`${API_ORIGIN}/**`);

/** A field by its whole label (the password's « Afficher : … » button shares its words). */
const field = (page, label) => page.getByLabel(label, { exact: true });
/** The number's label is read with the « +235 » in front (« , indicatif +235 »). */
const phoneField = (page) => page.getByLabel('Numéro de téléphone');
const codeBoxes = (page) => page.getByLabel('Code à 6 chiffres');
const submitButton = (page) => page.getByRole('button', { name: 'Créer mon compte', exact: true });

/** R6: the address as the code step writes it (`maskEmail`): its first letter, then the domain. */
const masked = (email) => `${email[0]}***${email.slice(email.indexOf('@'))}`;
const codeIntro = (email) =>
  `Entrez le code à 6 chiffres envoyé à ${masked(email)} (valable 5 min).`;

/**
 * `text` under `input`: the message the field names (`aria-describedby`), the field marked wrong
 * (`aria-invalid`), the message just below it. The list at the top repeats the words, so the
 * message is found by the field's own link, not by its text alone.
 */
async function expectUnder(input, text) {
  await expect(input, `« ${text} » : le champ marqué faux`).toHaveAttribute('aria-invalid', 'true');
  const under = () =>
    input.evaluate((el, wanted) => {
      const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      for (const id of ids) {
        const message = document.getElementById(id);
        if (message && message.textContent.trim() === wanted) {
          const a = el.getBoundingClientRect();
          const b = message.getBoundingClientRect();
          return Math.round(b.top - a.bottom);
        }
      }
      return null;
    }, text);
  await expect.poll(under, { message: `« ${text} » relié à son champ` }).not.toBeNull();
  const gap = await under();
  expect(gap, `« ${text} » sous son champ`).toBeGreaterThanOrEqual(-1);
  expect(gap, `« ${text} » juste sous son champ`).toBeLessThan(48);
}

/** R3: the five fields, as a person types them. */
async function fillForm(page, { fullName, typedPhone, email }) {
  await field(page, 'Nom complet').fill(fullName);
  await phoneField(page).fill(typedPhone);
  await field(page, 'E-mail').fill(email);
  await field(page, PASSWORD_LABEL).fill(PASSWORD);
  await field(page, 'Confirmer le mot de passe').fill(PASSWORD);
}

/** R5, R6: nothing typed is lost. */
async function expectKept(page, { fullName, typedPhone, email }) {
  await expect(field(page, 'Nom complet')).toHaveValue(fullName);
  await expect(phoneField(page)).toHaveValue(typedPhone);
  await expect(field(page, 'E-mail')).toHaveValue(email);
  await expect(field(page, PASSWORD_LABEL)).toHaveValue(PASSWORD);
  await expect(field(page, 'Confirmer le mot de passe')).toHaveValue(PASSWORD);
}

/** R10: every link on show stays in the console, and no other portal is named. */
async function expectOnlyThisConsole(page, where) {
  const links = await page
    .locator('a[href]')
    .evaluateAll((all) =>
      all
        .filter((a) => a.checkVisibility())
        .map((a) => ({ text: a.innerText.trim(), href: a.href })),
    );
  expect(
    links.filter((link) => !link.href.startsWith(`${APP}/`)),
    `${where} : aucun lien hors de la console`,
  ).toEqual([]);
  await expect(page.locator('body'), `${where} : aucun autre portail nommé`).not.toContainText(
    OTHER_PORTAL,
  );
}

test('SPEC-047-01-SC01 (FEAT-047-AC01) — de la connexion à l’inscription, et retour ; aucune des deux ne nomme un autre portail', async ({
  browser,
}) => {
  const { context, page } = await openPage(browser);
  try {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Se connecter', exact: true })).toBeVisible();
    // R1: under the sign-in's buttons, « Pas encore de compte ? » and its link.
    const invite = page.getByText(TEXT.noAccount);
    await expect(invite).toBeVisible();
    const signIn = await page
      .getByRole('button', { name: 'Se connecter', exact: true })
      .boundingBox();
    expect((await invite.boundingBox()).y, 'le lien sous le bouton').toBeGreaterThan(signIn.y);
    await expectOnlyThisConsole(page, 'la connexion');

    await page.getByRole('link', { name: TEXT.title, exact: true }).click();
    await expect(page).toHaveURL(`${APP}/signup`);
    await expect(page.getByRole('heading', { name: TEXT.title, exact: true })).toBeVisible();
    await expect(page.getByText(TEXT.intro, { exact: true })).toBeVisible();
    await expect(page.getByText(TEXT.hint, { exact: true })).toBeVisible();
    await expect(page.getByText(TEXT.haveAccount)).toBeVisible();
    await expectOnlyThisConsole(page, 'l’inscription');

    await page.getByRole('link', { name: 'Se connecter', exact: true }).click();
    await expect(page).toHaveURL(`${APP}/login`);
    await expect(page.getByRole('button', { name: 'Se connecter', exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('SPEC-047-01-SC03, SPEC-047-01-SC04, SPEC-047-06-SC03, SPEC-047-01-SC06, SPEC-047-01-SC05, SPEC-047-07-SC03, SPEC-047-01-SC02 (FEAT-047-AC01, FEAT-047-AC02, FEAT-047-AC08, FEAT-047-AC09) — le formulaire vide, les refus à leur place, un double clic, le code faux, puis le compte créé sans session gardée et sa première connexion sans code', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  const me = newIdentity('inscrit');
  const { context, page, sent } = await openPage(browser);
  const found = [];
  try {
    await page.goto('/signup');
    const submit = submitButton(page);
    await expect(submit).toBeEnabled();

    // SPEC-047-01-SC03: the empty form — nothing sent; each field says its problem, the list at
    // the top, the focus on the name.
    let mark = sent.length;
    await submit.click();
    const summary = page.getByRole('region', { name: /^\d+ points? à corriger$/ });
    await expect(summary).toBeVisible();
    await expect(summary).toHaveAccessibleName('4 points à corriger');
    await expectUnder(field(page, 'Nom complet'), 'Indiquez votre nom complet.');
    await expectUnder(phoneField(page), 'Indiquez votre numéro de téléphone.');
    await expectUnder(field(page, 'E-mail'), 'Adresse e-mail invalide.');
    await expectUnder(field(page, PASSWORD_LABEL), 'Au moins 8 caractères.');
    const [list, name] = await Promise.all([
      summary.boundingBox(),
      field(page, 'Nom complet').boundingBox(),
    ]);
    expect(list.y + list.height, 'la liste au-dessus du premier champ').toBeLessThanOrEqual(name.y);
    await expect(field(page, 'Nom complet')).toBeFocused();
    expect(count(sent, REGISTER, mark), 'aucune demande pour un formulaire vide').toBe(0);

    // SPEC-047-01-SC04: a number that has an account (the bench's customer) — the sentence under
    // the number, the focus there, everything typed kept.
    const typed = { fullName: 'Mariam Abakar', typedPhone: '66 00 00 01', email: me.email };
    await fillForm(page, typed);
    await expect(summary).toHaveCount(0);
    mark = sent.length;
    await submit.click();
    await expectUnder(phoneField(page), TEXT.phoneTaken);
    await expect(phoneField(page)).toBeFocused();
    await expectKept(page, typed);
    expect(count(sent, REGISTER, mark), 'une demande').toBe(1);

    // SPEC-047-01-SC04, SPEC-047-06-SC03: the server cut — the page's own sentence at the top of
    // the form, no banner, nothing typed lost.
    const mine = { ...typed, typedPhone: me.typedPhone };
    await phoneField(page).fill(me.typedPhone);
    await cutServer(page);
    await submit.click();
    const top = page.getByRole('alert').filter({ hasText: TEXT.network });
    await expect(top).toBeVisible();
    await expect(top).toHaveText(TEXT.network);
    const [alert, first] = await Promise.all([
      top.boundingBox(),
      field(page, 'Nom complet').boundingBox(),
    ]);
    expect(alert.y + alert.height, 'la phrase du réseau en haut du formulaire').toBeLessThanOrEqual(
      first.y,
    );
    await expect(page.getByText(OFFLINE), 'aucune bannière sur l’inscription').toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(RAW);
    await expectKept(page, mine);
    await restoreServer(page);

    // SPEC-047-01-SC04 (v2), SPEC-047-01-SC06: an address that has an account is not told apart
    // from a free one (FEAT-020-Q16: the server sends it a notice, not a code) — the code step
    // opens as for any address; a double click sends one request.
    await field(page, 'E-mail').fill(taken.email);
    mark = sent.length;
    await submit.dblclick();
    await expect(page.getByRole('heading', { name: TEXT.codeTitle, exact: true })).toBeVisible({
      timeout: 30_000,
    });
    expect(count(sent, REGISTER, mark), 'un double clic, une demande').toBe(1);
    await expect(page.getByText(codeIntro(taken.email), { exact: true })).toBeVisible();
    await expect(codeBoxes(page), 'le focus dans les cases du code').toBeFocused();

    // SPEC-047-01-SC05: any code is refused there — under the boxes, emptied, the focus back in
    // them; « Renvoyer le code » waits; « Modifier l'adresse e-mail » brings the form back.
    await codeBoxes(page).fill('000000');
    await expectUnder(codeBoxes(page), TEXT.codeRefused);
    await expect(codeBoxes(page)).toHaveValue('');
    await expect(codeBoxes(page)).toBeFocused();
    await expect(
      page.getByRole('button', { name: /^Renvoyer le code \(dans \d+ s\)$/ }),
    ).toBeDisabled();
    await page.getByRole('button', { name: TEXT.changeEmail, exact: true }).click();
    await expect(submit).toBeVisible();
    await expectKept(page, { ...mine, email: taken.email });
    await expect(field(page, 'E-mail'), 'le focus sur l’adresse').toBeFocused();

    // A free address: the code step, measured in place at the seven widths (SPEC-047-07-SC03),
    // the step and the address kept.
    await field(page, 'E-mail').fill(me.email);
    mark = sent.length;
    await submit.click();
    const intro = page.getByText(codeIntro(me.email), { exact: true });
    await expect(intro).toBeVisible({ timeout: 30_000 });
    expect(count(sent, REGISTER, mark)).toBe(1);
    found.push(
      ...(await measureInPlace(page, 'l’étape du code', () => expect(intro).toBeVisible(), PHONE)),
    );

    // SPEC-047-01-SC02: the right code — the session the server opened is closed with ITS token
    // (204, then its refresh refused), nothing of it kept but the device token.
    const verified = page.waitForResponse(
      (r) => r.url() === `${API_ORIGIN}/v1/auth/register/verify` && r.request().method() === 'POST',
    );
    const closing = page.waitForRequest(
      (r) => r.url() === `${API_ORIGIN}/v1/auth/logout` && r.method() === 'POST',
    );
    await codeBoxes(page).fill(await emailCode(me.email));
    const session = await (await verified).json();
    const logout = await closing;
    expect((await logout.allHeaders())['authorization']).toBe(`Bearer ${session.access}`);
    expect((await logout.response())?.status(), 'la session de l’inscription fermée').toBe(204);
    await expect(
      call(null, 'POST', '/auth/refresh', { refresh: session.refresh }),
      'la session fermée ne se renouvelle plus',
    ).rejects.toThrow(/→ 401/);

    // R8: « Compte créé », the number to give, the way back; the focus on « Compte créé ».
    const created = page.getByText(TEXT.created, { exact: true });
    await expect(created).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.textContent ?? ''))
      .toContain(TEXT.created);
    await expect(
      page.getByText(
        `Pour ouvrir la console, un administrateur DJAFAT doit donner un rôle à ce compte. Donnez-lui son numéro de téléphone : ${me.typedPhone}. Il le retrouve dans « Utilisateurs ».`,
        { exact: true },
      ),
    ).toBeVisible();
    expect(await stored(page)).toEqual({
      'djafat.admin.access': null,
      'djafat.admin.refresh': null,
      'djafat.admin.user': null,
      'djafat.admin.device': session.deviceToken,
    });
    found.push(
      ...(await measureInPlace(
        page,
        '« Compte créé »',
        () => expect(created).toBeVisible(),
        PHONE,
      )),
    );
    expect(found, 'l’étape du code et « Compte créé » tiennent aux 7 tailles').toEqual([]);

    // Its first sign-in on this browser asks no code (the device token kept), and the console
    // refuses it as long as it has no role (SPEC-047-02 R1).
    await page.getByRole('button', { name: TEXT.backToLogin, exact: true }).click();
    await expect(page).toHaveURL(`${APP}/login`);
    await field(page, 'E-mail').fill(me.email);
    await field(page, 'Mot de passe').fill(PASSWORD);
    mark = sent.length;
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: TEXT.denied })).toBeVisible({
      timeout: 30_000,
    });
    expect(sent.slice(mark), 'la connexion sans code').toEqual(['POST /v1/auth/password/login']);
    await expect(codeBoxes(page)).toHaveCount(0);
    await expect(field(page, 'E-mail')).toHaveValue(me.email);
    expect((await stored(page))['djafat.admin.access'], 'aucune session gardée').toBeNull();
  } finally {
    await context.close();
  }
});

test('SPEC-047-02-SC02, SPEC-047-06-SC03 (FEAT-047-AC03, FEAT-047-AC08) — un client refusé après le code d’un nouvel appareil, de retour au formulaire ; la connexion sans le serveur : la phrase de la page, aucune bannière', async ({
  browser,
}) => {
  const { context, page } = await openPage(browser);
  try {
    // SPEC-047-02-SC02: an account with a password, on a browser the console does not know.
    await page.goto('/login');
    await field(page, 'E-mail').fill(taken.email);
    await field(page, 'Mot de passe').fill(PASSWORD);
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await expect(codeBoxes(page)).toBeVisible({ timeout: 30_000 });
    await codeBoxes(page).fill(await emailCode(taken.email));
    await expect(page.getByRole('alert').filter({ hasText: TEXT.denied })).toBeVisible({
      timeout: 30_000,
    });
    await expect(field(page, 'E-mail'), 'l’adresse gardée').toHaveValue(taken.email);
    await expect(field(page, 'Mot de passe')).toBeVisible();
    await expect(codeBoxes(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Vérifier', exact: true })).toHaveCount(0);
    expect((await stored(page))['djafat.admin.access'], 'aucune session gardée').toBeNull();

    // SPEC-047-06-SC03: the server cut — the page's sentence, and no banner.
    await field(page, 'Mot de passe').fill(PASSWORD);
    await cutServer(page);
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await expect(
      page.getByRole('alert').filter({ hasText: /^Connexion au serveur impossible/ }),
    ).toBeVisible();
    await expect(page.getByText(OFFLINE), 'aucune bannière sur la connexion').toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(RAW);
    await restoreServer(page);
  } finally {
    await context.close();
  }
});
