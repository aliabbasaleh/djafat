// FEAT-047 (SPEC-047-03, SPEC-047-05-SC05): « Sécurité » for the whole team, on the production build
// behind Caddy. The demo support (…05) sees its sessions only, and has no search; the demo finance
// (…06), signed in twice — the browser and a second device (FEAT-047-Q27) — takes its second factor
// off with a code (enrolled through the API with the second device, the codes computed by the
// test), then closes every session of its account. The server takes five codes in five minutes
// from one account (`mfa_verify_rate_limit_per_user`): four reach it here.
import { expect, test } from '@playwright/test';
import { API, ORIGIN, PORTS, call, signIn, signedInContext, totp } from './support.mjs';

test.describe.configure({ mode: 'serial' });

const APP = ORIGIN(PORTS.admin);
const API_ORIGIN = ORIGIN(PORTS.api);
const SUPPORT = '+23566000005';
const FINANCE = '+23566000006';
/** SPEC-047-05 R1: Ctrl K, ⌘ K on a Mac — Playwright presses the one of the machine it runs on. */
const SHORTCUT = 'ControlOrMeta+k';
const COMPUTER = { width: 1366, height: 900 };
const SKELETON = 'main [class*="_skeleton__"]:visible';
/** A device token this browser keeps (the test's own): « Se déconnecter partout » leaves it. */
const DEVICE = 'appareil-essai-securite';
const STORAGE = [
  'djafat.admin.access',
  'djafat.admin.refresh',
  'djafat.admin.user',
  'djafat.admin.device',
];
const TEXT = {
  sessionsIntro:
    'Un ordinateur ou un téléphone perdu ? Fermez toutes les sessions de votre compte.',
  sessionsBody:
    'Toutes les sessions de votre compte se ferment, partout où il est connecté, celle-ci comprise. Un appareil déjà ouvert peut garder l’accès jusqu’à 15 minutes, puis doit se reconnecter.',
  sessionsNetwork:
    'Connexion au serveur impossible : rien n’a changé, vos sessions restent ouvertes. Réessayez.',
  signedOut: 'Vous êtes déconnecté de tous les appareils.',
  disableIntro:
    'Pour changer de téléphone, désactivez-la avec l’ancien, puis activez-la avec le nouveau.',
  disableBody:
    'Tant qu’elle est désactivée, les rôles, la suspension d’un compte, les remboursements et l’annulation d’une commande sont refusés, au plus tard 10 minutes après ce code.',
  invalidCode: 'Code incorrect. Vérifiez l’heure de votre téléphone et réessayez.',
  rateLimited: 'Trop d’essais. Attendez quelques minutes avant de réessayer.',
  disableFailed:
    'La désactivation n’a pas abouti : la double authentification reste activée. Réessayez.',
  disabled: 'Double authentification désactivée. Activez-la avec votre nouveau téléphone.',
};

/** The demo finance's two sessions: the browser (A) and a second device (B). */
let financeA;
let financeB;

/** `session`'s console on a computer, the API's requests written down (« POST /v1/… »). */
async function openConsole(browser, session, { device = null } = {}) {
  const context = await signedInContext(browser, 'admin', session, { viewport: COMPUTER });
  if (device) {
    await context.addInitScript((token) => {
      if (!window.localStorage.getItem('djafat.admin.device')) {
        window.localStorage.setItem('djafat.admin.device', token);
      }
    }, device);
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

/** The page's title (its `h1`) on show, and nothing of its content still loading. */
async function expectReady(page, title) {
  await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.locator(SKELETON), `« ${title} » chargée`).toHaveCount(0, {
    timeout: 30_000,
  });
}

/** SPEC-047-05-SC05: no « Rechercher » in the frame (not even hidden), and the shortcut opens nothing. */
async function expectNoSearch(page) {
  await expect(
    page.locator('header, aside').getByRole('button', { name: 'Rechercher', includeHidden: true }),
  ).toHaveCount(0);
  await page.keyboard.press(SHORTCUT);
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** What the console keeps in the browser: the session and the remembered device. */
const stored = (page) =>
  page.evaluate(
    (keys) => Object.fromEntries(keys.map((key) => [key, window.localStorage.getItem(key)])),
    STORAGE,
  );

/** From now on, the browser's requests to the API fail like a refused connection. */
const cutServer = (page) =>
  page.route(`${API_ORIGIN}/**`, (route) => route.abort('connectionrefused'));
const restoreServer = (page) => page.unroute(`${API_ORIGIN}/**`);

/** A code of six digits that is not `code`. */
const wrong = (code) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

test('SPEC-047-03-SC01, SPEC-047-05-SC05 (FEAT-047-AC04, FEAT-047-AC05, FEAT-047-AC07) — le support : « Sécurité » dans « Réglages », ses sessions seulement, sans lire l’état de la double authentification ; ni bouton ni raccourci de recherche', async ({
  browser,
}) => {
  const support = await signIn(SUPPORT);
  const { context, page, sent } = await openConsole(browser, support);
  try {
    await page.goto('/admin/phone-order');
    await expectReady(page, 'Commande par téléphone');
    // SPEC-047-05-SC05: the support has no search.
    await expectNoSearch(page);

    // SPEC-047-03-SC01: « Sécurité » in « Réglages » …
    const settings = page
      .getByRole('navigation', { name: 'Navigation principale' })
      .locator(':scope > div')
      .filter({ has: page.getByText('Réglages', { exact: true }) });
    const link = settings.getByRole('link', { name: 'Sécurité', exact: true });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(`${APP}/admin/security`);
    // … « Vos sessions » and its button, not the second factor, whose state is never read.
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1, name: 'Sécurité' })).toBeVisible({
      timeout: 30_000,
    });
    await expect(main.getByRole('heading', { level: 2, name: 'Vos sessions' })).toBeVisible();
    await expect(main.getByText(TEXT.sessionsIntro)).toBeVisible();
    await expect(
      main.getByRole('button', { name: 'Se déconnecter de tous les appareils' }),
    ).toBeVisible();
    await expect(main.getByRole('heading', { name: 'Double authentification' })).toHaveCount(0);
    await page.waitForTimeout(500);
    expect(sent).not.toContain('GET /v1/auth/mfa/status');
  } finally {
    await context.close();
  }
});

test('SPEC-047-03-SC06, SPEC-047-03-SC05, SPEC-047-03-SC04, SPEC-047-05-SC05 (FEAT-047-AC05, FEAT-047-AC07) — la finance désactive sa double authentification : le code demandé même actions protégées ouvertes ; un code faux, trop d’essais, le réseau ; puis le bon code', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  financeA = await signIn(FINANCE);
  financeB = await signIn(FINANCE);
  // Enrolled through the API with the second device (B); B's protected actions open with it.
  const { secretBase32 } = await call(financeB.access, 'POST', '/auth/mfa/setup');
  await call(financeB.access, 'POST', '/auth/mfa/verify', { code: totp(secretBase32) });
  const { context, page, sent } = await openConsole(browser, financeA);
  try {
    await page.goto('/admin/security');
    await expectReady(page, 'Sécurité');
    // SPEC-047-05-SC05: the finance has no search either.
    await expectNoSearch(page);
    const main = page.getByRole('main');
    await expect(main.getByText('État : activée', { exact: true })).toBeVisible();
    await expect(main.getByText(TEXT.disableIntro)).toBeVisible();

    // SPEC-047-03-SC06: the protected actions opened with a code (« Confirmer ») …
    await main.getByLabel('Code à 6 chiffres').fill(totp(secretBase32));
    await main.getByRole('button', { name: 'Confirmer', exact: true }).click();
    await expect(main.getByText(/^Actions protégées ouvertes jusqu’à/)).toBeVisible();
    // … and the code is asked all the same to take the second factor off.
    await main.getByRole('button', { name: 'Désactiver la double authentification' }).click();
    const dialog = page.getByRole('dialog', { name: 'Désactiver la double authentification ?' });
    await expect(dialog).toContainText(TEXT.disableBody);
    const boxes = dialog.getByLabel('Code à 6 chiffres');
    const confirm = dialog.getByRole('button', { name: 'Désactiver', exact: true });
    await expect(boxes).toBeVisible();
    await expect(confirm).toBeDisabled();
    const mfaCalls = (from) =>
      sent.slice(from).filter((line) => line.startsWith('POST /v1/auth/mfa/'));

    // SPEC-047-03-SC05: a wrong code — R9's sentence in the window, the code cleared and the focus
    // back in it; nothing taken off.
    let mark = sent.length;
    await boxes.fill(wrong(totp(secretBase32)));
    await confirm.click();
    await expect(dialog.getByRole('alert')).toHaveText(TEXT.invalidCode);
    await expect(boxes).toHaveValue('');
    await expect(boxes).toBeFocused();
    expect(mfaCalls(mark)).toEqual(['POST /v1/auth/mfa/verify']);

    // Too many tries: the server's 429 to the code, imitated here — reaching its real limit would
    // leave this account without codes for five minutes.
    const verifyPath = `${API_ORIGIN}/v1/auth/mfa/verify`;
    await page.route(verifyPath, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({
            status: 429,
            json: {
              error: { code: 'RATE_LIMITED', message: 'Too many MFA attempts. Try again later.' },
            },
          })
        : route.continue(),
    );
    try {
      await boxes.fill(totp(secretBase32));
      await confirm.click();
      await expect(dialog.getByRole('alert')).toHaveText(TEXT.rateLimited);
      await expect(boxes).toHaveValue('');
    } finally {
      await page.unroute(verifyPath);
    }
    // Nothing answers: the third sentence, the code kept.
    await cutServer(page);
    try {
      await boxes.fill(totp(secretBase32));
      await confirm.click();
      await expect(dialog.getByRole('alert')).toHaveText(TEXT.disableFailed);
      await expect(boxes).toHaveValue(/^\d{6}$/);
    } finally {
      await restoreServer(page);
    }
    expect(mfaCalls(mark)).not.toContain('POST /v1/auth/mfa/disable');
    expect((await call(financeB.access, 'GET', '/auth/mfa/status')).enabled).toBe(true);

    // SPEC-047-03-SC04: the right code, « Désactiver » — checked first, then off; the page says it.
    mark = sent.length;
    await boxes.fill(totp(secretBase32));
    await confirm.click();
    await expect(dialog).toHaveCount(0);
    expect(mfaCalls(mark)).toEqual(['POST /v1/auth/mfa/verify', 'POST /v1/auth/mfa/disable']);
    await expect(main.getByText('État : pas activée', { exact: true })).toBeVisible();
    await expect(
      main.getByRole('button', { name: 'Activer la double authentification' }),
    ).toBeVisible();
    await expect(main.getByRole('status').filter({ hasText: TEXT.disabled })).toBeVisible();
    expect((await call(financeB.access, 'GET', '/auth/mfa/status')).enabled).toBe(false);
  } finally {
    // A test stopped half-way leaves no second factor: B's protected actions are still open.
    await call(financeB.access, 'POST', '/auth/mfa/disable').catch(() => {});
    await context.close();
  }
});

test('SPEC-047-03-SC03, SPEC-047-03-SC02 (FEAT-047-AC04) — « Se déconnecter de tous les appareils » : annulé, puis sans réseau, rien ne change ; confirmé, la connexion avec son avis, plus rien de la session ici, et les deux sessions refusées par le serveur', async ({
  browser,
}) => {
  test.setTimeout(3 * 60_000);
  const { context, page, sent } = await openConsole(browser, financeA, { device: DEVICE });
  try {
    await page.goto('/admin/security');
    await expectReady(page, 'Sécurité');
    const main = page.getByRole('main');
    const open = main.getByRole('button', { name: 'Se déconnecter de tous les appareils' });
    const dialog = page.getByRole('dialog', { name: 'Se déconnecter de tous les appareils ?' });
    const confirm = dialog.getByRole('button', { name: 'Se déconnecter partout' });

    // SPEC-047-03-SC03: « Annuler », then Échap — nothing sent, the session kept.
    const mark = sent.length;
    await open.click();
    await expect(dialog).toContainText(TEXT.sessionsBody);
    await dialog.getByRole('button', { name: 'Annuler' }).click();
    await expect(dialog).toHaveCount(0);
    await open.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await page.waitForTimeout(500);
    expect(sent.slice(mark)).not.toContain('POST /v1/auth/logout-all');

    // Confirmed while nothing answers: R5's sentence in the window, which stays; still signed in.
    await open.click();
    await cutServer(page);
    try {
      await confirm.click();
      await expect(dialog.getByRole('alert')).toHaveText(TEXT.sessionsNetwork);
    } finally {
      await restoreServer(page);
    }
    expect((await stored(page))['djafat.admin.access']).toBe(financeA.access);

    // SPEC-047-03-SC02: confirmed — the sign-in with its notice, nothing of the session left in the
    // browser, the device token kept …
    await confirm.click();
    await expect(page).toHaveURL(`${APP}/login?raison=tous-les-appareils`);
    await expect(page.getByRole('status').filter({ hasText: TEXT.signedOut })).toBeVisible();
    expect(await stored(page)).toEqual({
      'djafat.admin.access': null,
      'djafat.admin.refresh': null,
      'djafat.admin.user': null,
      'djafat.admin.device': DEVICE,
    });
    // … and both sessions of the account closed on the server: neither renews.
    for (const [name, session] of [
      ['le navigateur', financeA],
      ['le second appareil', financeB],
    ]) {
      const renewal = await fetch(`${API}/auth/refresh`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refresh: session.refresh }),
      });
      expect(renewal.status, name).toBe(401);
    }
  } finally {
    await context.close();
  }
});
