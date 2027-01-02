// FEAT-055 (SPEC-055-01-SC07): the sign-in and the sign-up of the four portals, side by side — the same
// card, logo, switch, fields and button, at the same places and sizes, on a phone, a tablet and a
// computer. The courier app draws them with its own code (React Native): this is what keeps it alike.
import { expect, test } from '@playwright/test';
import { ORIGIN, PORTS } from './support.mjs';

const PORTALS = [
  { app: 'web', title: 'Mon compte', signin: '/compte', signup: '/compte?onglet=inscription' },
  { app: 'admin', title: 'Admin', signin: '/login', signup: '/signup' },
  { app: 'restaurant', title: 'Restaurant', signin: '/login', signup: '/signup' },
  { app: 'courier', title: 'Livreur', signin: '/login', signup: '/signup' },
];
const SIZES = [
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 1440, height: 900 },
];
/** Two fonts and two ways to draw: a pixel or two apart is the same place. */
const SAME = 3;

/** Left edge, width and height, in whole pixels; heights from the logo down are compared apart. */
async function places(page, mode) {
  const box = async (locator, what) => {
    await expect(locator, what).toBeVisible({ timeout: 30_000 });
    return locator.boundingBox();
  };
  const field = (label) => page.getByLabel(label, { exact: true });
  const choice = (name) =>
    page.getByRole('tab', { name, exact: true }).or(page.getByRole('link', { name, exact: true }));
  const logo = await box(page.getByRole('img', { name: 'DJAFAT' }), 'le logo');
  const email = await box(field('E-mail'), 'E-mail');
  const password = await box(field('Mot de passe'), 'Mot de passe');
  const submit = await box(
    page.getByRole('button', {
      name: mode === 'signin' ? 'Se connecter' : /^(Créer mon compte|Continuer)$/,
      exact: true,
    }),
    'le bouton',
  );
  const first = await box(choice('Se connecter'), 'Se connecter');
  const second = await box(choice('Créer un compte'), 'Créer un compte');
  return {
    logo: [logo.x, logo.width, logo.height],
    choice: [first.x, first.width, second.x, second.width, first.y - logo.y],
    email: [email.x, email.width, email.height],
    password: [password.x, password.width, password.height],
    submit: [submit.x, submit.width, submit.height],
  };
}

for (const mode of ['signin', 'signup']) {
  const name = mode === 'signin' ? 'la connexion' : 'l’inscription';
  test(`SPEC-055-01-SC07 — ${name} : la même carte sur les quatre portails, du téléphone à l’ordinateur`, async ({
    browser,
  }) => {
    for (const size of SIZES) {
      const seen = await Promise.all(
        PORTALS.map(async (portal) => {
          const ctx = await browser.newContext({
            baseURL: ORIGIN(PORTS[portal.app]),
            viewport: size,
            // Nothing slides: measured where it stays.
            reducedMotion: 'reduce',
          });
          const page = await ctx.newPage();
          await page.goto(portal[mode]);
          await expect(page.getByRole('heading', { level: 1, name: portal.title })).toBeVisible({
            timeout: 30_000,
          });
          // One picture, the logo: no photo of a dish on any portal.
          await expect(page.getByRole('img')).toHaveCount(1);
          const found = await places(page, mode);
          await ctx.close();
          return found;
        }),
      );
      const [site, ...others] = seen;
      others.forEach((found, i) => {
        for (const [what, numbers] of Object.entries(found)) {
          numbers.forEach((value, n) => {
            expect(
              Math.abs(value - site[what][n]),
              `${PORTALS[i + 1].app}, ${what}[${n}] à ${size.width} px : ${value}, ${site[what][n]} sur le site`,
            ).toBeLessThanOrEqual(SAME);
          });
        }
      });
    }
  });
}

test('SPEC-055-01-SC03 — « Mot de passe oublié ? » : le choix s’efface et l’étape a le même titre sur les quatre portails', async ({
  browser,
}) => {
  await Promise.all(
    PORTALS.map(async (portal) => {
      const ctx = await browser.newContext({
        baseURL: ORIGIN(PORTS[portal.app]),
        viewport: SIZES[0],
        reducedMotion: 'reduce',
      });
      const page = await ctx.newPage();
      await page.goto(portal.signin);
      await page.getByRole('button', { name: 'Mot de passe oublié ?' }).click({ timeout: 30_000 });
      await expect(
        page.getByRole('heading', { level: 2, name: 'Mot de passe oublié', exact: true }),
        portal.app,
      ).toBeVisible();
      await expect(
        page
          .getByRole('tab', { name: 'Créer un compte', exact: true })
          .or(page.getByRole('link', { name: 'Créer un compte', exact: true })),
        portal.app,
      ).toHaveCount(0);
      await ctx.close();
    }),
  );
});

test('SPEC-055-01-SC02 — de la connexion à l’inscription et retour : la page n’est jamais rechargée, sur les quatre portails', async ({
  browser,
}) => {
  await Promise.all(
    PORTALS.map(async (portal) => {
      const ctx = await browser.newContext({
        baseURL: ORIGIN(PORTS[portal.app]),
        viewport: SIZES[0],
      });
      const page = await ctx.newPage();
      await page.goto(portal.signin);
      // Lost if the browser loads a page again.
      await page.evaluate(() => (window.djafatSamePage = true));
      for (const [name, label] of [
        ['Créer un compte', 'Confirmer le mot de passe'],
        ['Se connecter', 'Mot de passe'],
        ['Créer un compte', 'Confirmer le mot de passe'],
      ]) {
        await page
          .getByRole('tab', { name, exact: true })
          .or(page.getByRole('link', { name, exact: true }))
          .filter({ visible: true })
          .click({ timeout: 30_000 });
        await expect(
          page.getByLabel(label, { exact: true }).filter({ visible: true }),
          `${portal.app}, « ${name} »`,
        ).toBeVisible();
        if (name === 'Se connecter') {
          await expect(
            page.getByLabel('Confirmer le mot de passe', { exact: true }).filter({ visible: true }),
            portal.app,
          ).toHaveCount(0);
        }
        expect(await page.evaluate(() => window.djafatSamePage), `${portal.app}, « ${name} »`).toBe(
          true,
        );
      }
      await ctx.close();
    }),
  );
});

test('SPEC-055-01-SC08 — l’inscription du livreur ouverte par son adresse : les conditions, le retour du navigateur, et ce qui est tapé est là', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    baseURL: ORIGIN(PORTS.courier),
    viewport: SIZES[0],
  });
  const page = await ctx.newPage();
  const field = (label) => page.getByLabel(label, { exact: true }).filter({ visible: true });
  // By its address: the router's first record of the visit is this page.
  await page.goto('/signup');
  await field('Nom complet').fill('Awa Mahamat', { timeout: 30_000 });
  await field('Numéro de téléphone, indicatif +235').fill('66 12 34 56');
  await field('E-mail').fill('awa@exemple.td');
  await field('Mot de passe').fill('Baobab-Moursal-77');
  await field('Confirmer le mot de passe').fill('Baobab-Moursal-77');
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  const birthDate = page.getByPlaceholder('12/04/2001').filter({ visible: true });
  await birthDate.fill('12/04/1999');
  for (const [link, path] of [
    ['Lire les conditions d’utilisation', '/terms'],
    ['Confidentialité', '/privacy'],
  ]) {
    await page.getByRole('link', { name: link, exact: true }).filter({ visible: true }).click();
    await page.waitForURL((url) => url.pathname === path);
    await page.goBack();
    await page.waitForURL((url) => url.pathname === '/signup');
    await expect(birthDate, link).toHaveValue('12/04/1999');
  }
  await page.getByRole('button', { name: 'Retour', exact: true }).filter({ visible: true }).click();
  await expect(field('Nom complet')).toHaveValue('Awa Mahamat');
  await ctx.close();
});
