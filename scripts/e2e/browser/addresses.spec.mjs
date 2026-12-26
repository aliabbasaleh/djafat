// FEAT-044 (SPEC-044-06 R3, R4): the address book in a real browser, on the production build — a
// new address refused while it lacks what the courier needs, then saved with a landmark picked from
// the list (no phone, no geolocation), then deleted after the question; on the way, a link of the
// site asks before leaving what was typed. The demo customer's addresses end as they began; an
// address of this journey left by a failed run is removed first.
import { expect, test } from '@playwright/test';
import { PHONES, call, signIn, signedInContext } from './support.mjs';

const LABEL = 'Parcours FEAT-044';
let customer;

/** The addresses this journey made (by their name), deleted through the API. */
async function removeOurs() {
  const list = await call(customer.access, 'GET', '/users/me/addresses');
  for (const address of list.filter((a) => a.label === LABEL)) {
    await call(customer.access, 'DELETE', `/users/me/addresses/${address.id}`);
  }
}

test.beforeAll(async () => {
  customer = await signIn(PHONES.customer);
  await removeOurs();
});

test.afterAll(async () => {
  if (customer) await removeOurs();
});

test('SPEC-044-06-SC04 (FEAT-044-AC09) — une adresse refusée sans quartier ni repère, enregistrée avec « Marché central », supprimée après la question', async ({
  browser,
}) => {
  const before = await call(customer.access, 'GET', '/users/me/addresses');
  const ctx = await signedInContext(browser, 'web', customer, {
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  let sent = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/users/me/addresses')) {
      sent += 1;
    }
  });

  // 1. « Ajouter une adresse » from the bar: the account's number is already there.
  await page.goto('/adresses?ajout=1');
  await expect(page.getByRole('heading', { name: 'Nouvelle adresse' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByLabel(/^Téléphone du destinataire/)).toHaveValue('66 00 00 01');

  // 2. A name only: nothing leaves, the box lists the quartier and the landmark or position.
  await page.getByLabel('Nom de l’adresse (facultatif)').fill(LABEL);
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  const summary = page.getByRole('region', { name: '2 points à corriger' });
  await expect(summary).toBeVisible();
  await expect(summary.getByRole('button')).toHaveText([
    'Indiquez le quartier.',
    'Choisissez un repère dans la liste, ou touchez « Utiliser ma position ».',
  ]);
  await expect(page.getByLabel('Quartier', { exact: true })).toBeFocused();
  expect(sent).toBe(0);

  // 2b. Something typed: a link of the site — the tab bar's, Next's own `Link` — asks first;
  // « Continuer la saisie » stays here with what was typed (SPEC-044-03-SC06).
  await page
    .getByRole('navigation', { name: 'Navigation' })
    .getByRole('link', { name: 'Restaurants' })
    .click();
  const leave = page.getByRole('dialog', { name: 'Abandonner les modifications ?' });
  await expect(leave).toBeVisible();
  await leave.getByRole('button', { name: 'Continuer la saisie' }).click();
  await expect(leave).toBeHidden();
  await expect(page).toHaveURL(/\/adresses\?ajout=1$/);
  await expect(page.getByLabel('Nom de l’adresse (facultatif)')).toHaveValue(LABEL);

  // 3. A quartier, « Marché central » picked: the box goes, the address is saved and complete.
  await page.getByLabel('Quartier', { exact: true }).fill('Klemat');
  await page.getByLabel('Repère proche').fill('Marché');
  await page.getByRole('button', { name: 'Marché central', exact: true }).click();
  await expect(page.getByText('Repère choisi : Marché central')).toBeVisible();
  await expect(page.getByRole('region', { name: /points? à corriger/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  const card = page.locator('li').filter({ has: page.getByText(LABEL, { exact: true }) });
  await expect(card).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nouvelle adresse' })).toHaveCount(0);
  await expect(card.getByText('À compléter')).toHaveCount(0);
  expect(sent).toBe(1);

  // 4. « Supprimer » asks first: « Annuler » keeps it, « Supprimer » removes it.
  const dialog = page.getByRole('dialog', { name: 'Supprimer cette adresse ?' });
  await card.getByRole('button', { name: /^Supprimer/ }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(`« ${LABEL} » sera retirée de vos adresses.`)).toBeVisible();
  await dialog.getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: /^Supprimer/ }).click();
  await dialog.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(card).toHaveCount(0);

  // 5. The account's addresses are back as they were.
  const after = await call(customer.access, 'GET', '/users/me/addresses');
  expect(after.map((a) => a.id).sort()).toEqual(before.map((a) => a.id).sort());
  await ctx.close();
});
