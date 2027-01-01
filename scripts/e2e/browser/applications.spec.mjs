// FEAT-052 (SPEC-052-01, -02, -04, -05): what a courier and a restaurant see from « Compte créé » to
// DJAFAT's decision, on the production build behind Caddy. A courier's file, sent, then the page that
// follows it, until an admin approves it; the same for a restaurant, whose dish takes a category an
// admin has just added with its icon — and the customer finds the restaurant with that category. The
// accounts are new at each run; the e-mails are the mock provider's, read in Redis.
import { expect, test } from '@playwright/test';
import {
  API,
  ORIGIN,
  PORTS,
  adminSignIn,
  call,
  measureInPlace,
  newIdentity,
  redisGet,
  registerAccount,
  signedInContext,
} from './support.mjs';

const PASSWORD = 'Baobab-Moursal-77';
const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1366, height: 900 };
/** The smallest JPEG the API's photo storage accepts: a start, a scan, an end. */
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x04, 0x01, 0x02, 0x33, 0xff, 0xd9]);

async function upload(access, path) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${access}`, 'content-type': 'image/jpeg' },
    body: JPEG,
  });
  if (!res.ok) throw new Error(`POST ${path} → ${res.status} ${await res.text()}`);
}

/** The last account notice « sent » to this address. */
const notice = async (email) => JSON.parse((await redisGet(`mail:mock:${email}`)) ?? '{}');

/** The page comes back in front, as when one returns to the tab: what reads again then, reads. */
const comeBack = (page) =>
  page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
  });

const track = (page) => page.getByRole('list', { name: 'Où en est votre demande' });
const stages = (page) => track(page).getByRole('listitem');

/** SPEC-052-04 R2: the three stages under one another on a phone, side by side on a computer. */
async function expectTrack(page) {
  await expect(stages(page)).toHaveCount(3);
  await expect(stages(page).nth(0)).toContainText('Dossier envoyé');
  await expect(stages(page).nth(1)).toContainText('DJAFAT vérifie votre dossier');
  await expect(stages(page).nth(2)).toContainText('Validation');
  const tops = async () => {
    const boxes = [];
    for (const stage of await stages(page).all()) boxes.push((await stage.boundingBox()).y);
    return boxes;
  };
  await page.setViewportSize(PHONE);
  await expect.poll(async () => new Set(await tops()).size).toBe(3);
  await page.setViewportSize(COMPUTER);
  await expect.poll(async () => new Set(await tops()).size).toBe(1);
  await page.setViewportSize(PHONE);
}

test('SPEC-052-02-SC03, SPEC-052-03-SC04, SPEC-052-04-SC01, SPEC-052-04-SC03, SPEC-052-04-SC04, SPEC-052-04-SC05, SPEC-052-04-SC06, SPEC-052-05-SC04, SPEC-052-05-SC06 — un livreur envoie son dossier : « Merci », « En attente de validation », l’e-mail de suivi, puis l’accueil une fois validé', async ({
  browser,
}) => {
  test.setTimeout(4 * 60_000);
  const me = newIdentity('dossier');
  const session = await registerAccount({
    fullName: 'Moussa Abdelkerim',
    phone: me.typedPhone,
    email: me.email,
    password: PASSWORD,
    accountType: 'courier',
    vehicle: 'moto',
    neighbourhoodOther: 'Klémat Nord',
    birthDate: '2001-04-12',
    acceptTerms: true,
  });
  const context = await signedInContext(browser, 'courier', session, { viewport: PHONE });
  const page = await context.newPage();
  const found = [];
  const measure = async (where, ready) => {
    for (const line of await measureInPlace(
      page,
      where,
      () => expect(ready()).toBeVisible(),
      PHONE,
    ))
      found.push(line);
  };
  try {
    // The file to fill: the list, how far it is, nothing to send yet.
    await page.goto('/');
    const file = page.getByRole('heading', { name: 'Avant votre première course' });
    await expect(file).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('0 élément prêt sur 6')).toBeVisible();
    const send = page.getByRole('button', { name: 'Envoyer pour validation' });
    await expect(send).toBeDisabled();
    await measure('le dossier à remplir', () => file);

    // A photo's two ways: a box in the middle of a computer, a sheet at the bottom of a phone.
    await page.getByRole('button', { name: 'Photo de votre visage : À faire' }).click();
    await page.getByRole('button', { name: 'Photo de votre visage : Ajouter' }).click();
    const gallery = page.getByRole('button', { name: 'Choisir dans la galerie' });
    const cancel = page.getByRole('button', { name: 'Annuler' });
    await page.setViewportSize(COMPUTER);
    // The sheet slides in: its place once it has stopped.
    await expect
      .poll(async () => {
        const box = await gallery.boundingBox();
        return Math.abs(box.y + box.height / 2 - COMPUTER.height / 2);
      })
      .toBeLessThan(120);
    const box = await gallery.boundingBox();
    expect(box.width).toBeLessThanOrEqual(560);
    expect(Math.abs(box.x + box.width / 2 - COMPUTER.width / 2)).toBeLessThan(2);
    await page.setViewportSize(PHONE);
    await expect
      .poll(async () => {
        const last = await cancel.boundingBox();
        return PHONE.height - last.y - last.height;
      })
      .toBeLessThan(40);
    await cancel.click();
    await expect(gallery).toHaveCount(0);

    for (const kind of [
      'face',
      'id_card',
      'driving_licence',
      'vehicle_registration',
      'insurance',
      'plate',
    ])
      await upload(session.access, `/couriers/me/application/files/${kind}`);
    await call(session.access, 'PUT', '/couriers/me/application', {
      mobileMoney: { provider: 'airtel', number: '66 00 00 01' },
      emergencyContact: { name: 'Halimé Abakar', phone: '99 11 22 33' },
    });
    await page.reload();
    await expect(page.getByText('6 éléments prêts sur 6')).toBeVisible({ timeout: 30_000 });

    // Sent: the thanks, read out first, and the three stages.
    await send.click();
    const thanks = page.getByRole('heading', { name: 'Merci Moussa, votre dossier est envoyé !' });
    await expect(thanks).toBeVisible();
    await expect(thanks).toBeFocused();
    await expect(thanks).toBeInViewport();
    await expect(page.getByText('En attente de validation')).toBeVisible();
    await expectTrack(page);
    await measure('le suivi du dossier', () => thanks);
    await expect.poll(async () => (await notice(me.email)).kind).toBe('application_received');

    // « Voir mon dossier »: to read, nothing to send; and back.
    await page.getByRole('button', { name: 'Voir mon dossier' }).click();
    await expect(file).toBeVisible();
    await expect(send).toHaveCount(0);
    await page.getByRole('button', { name: 'Suivre ma demande' }).click();
    await expect(thanks).toBeVisible();

    // Opened again later: still the same page.
    await page.goto('/');
    await expect(thanks).toBeVisible({ timeout: 30_000 });

    // DJAFAT approves: the courier comes back to the app, and it opens on the home.
    const admin = await adminSignIn();
    await call(admin.access, 'POST', `/admin/applications/courier/${session.user.id}/approve`, {});
    await comeBack(page);
    await expect(page.getByRole('switch', { name: 'Hors ligne' })).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    await expect(page).toHaveURL(`${ORIGIN(PORTS.courier)}/home`);
  } finally {
    await context.close();
  }
  expect(found).toEqual([]);
});

test('SPEC-052-01-SC03, SPEC-052-01-SC04, SPEC-052-01-SC05, SPEC-052-01-SC07, SPEC-052-03-SC04, SPEC-052-04-SC01, SPEC-052-04-SC02, SPEC-052-04-SC03, SPEC-052-04-SC04, SPEC-052-04-SC06 — l’admin ajoute une catégorie avec son icône ; un nouveau restaurant la choisit dans la liste, envoie son dossier et attend ; validé, les clients le trouvent par elle', async ({
  browser,
}) => {
  test.setTimeout(5 * 60_000);
  const stamp = Date.now().toString(36).slice(-5);
  const category = `Glaces au bissap ${stamp}`;
  const dish = `Coupe bissap ${stamp}`;
  const restaurant = `La Terrasse ${stamp}`;
  const admin = await adminSignIn();
  const found = [];
  const contexts = [];
  const open = async (app, session, options) => {
    const context = await signedInContext(browser, app, session, options);
    contexts.push(context);
    return context.newPage();
  };
  try {
    // The admin: a name, a group, an icon from the library — nothing to paste, nothing to upload.
    const console_ = await open('admin', admin, { viewport: COMPUTER });
    await console_.goto('/admin/categories');
    const title = console_.getByRole('heading', { level: 1, name: 'Catégories' });
    await expect(title).toBeVisible({ timeout: 30_000 });
    await expect(console_.getByRole('button', { name: 'Modifier Pizzas' })).toBeVisible();
    await console_.getByRole('button', { name: 'Ajouter une catégorie' }).click();
    const dialog = console_.getByRole('dialog', { name: 'Nouvelle catégorie' });
    await dialog.getByLabel('Nom', { exact: true }).fill(category);
    await dialog.getByLabel('Groupe', { exact: true }).selectOption({ label: 'Pains et douceurs' });
    await dialog.getByLabel('Chercher une icône').fill('glace');
    const icon = dialog.getByRole('radio').first();
    await icon.check({ force: true });
    for (const line of await measureInPlace(
      console_,
      'la nouvelle catégorie',
      () => expect(dialog).toBeVisible(),
      COMPUTER,
    ))
      found.push(line);
    await dialog.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(
      console_.getByText(`« ${category} » est ajoutée : les restaurants peuvent la choisir.`),
    ).toBeVisible();

    // The restaurant: its first dish, the category found in the list by typing.
    const me = newIdentity('resto-dossier');
    const session = await registerAccount({
      fullName: 'Khadidja Oumar',
      phone: me.typedPhone,
      email: me.email,
      password: PASSWORD,
      accountType: 'restaurant',
      restaurantName: restaurant,
      neighbourhoodOther: 'Klémat Nord',
      acceptTerms: true,
    });
    const page = await open('restaurant', session, { viewport: PHONE });
    await page.goto('/restaurant/menu?etape=3');
    await expect(page.getByText('Votre menu est vide')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/URL de l.image/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Ajouter un plat' }).first().click();
    const choice = page.getByRole('button', { name: /^Catégorie/ });
    await expect(choice).toHaveText('Choisir une catégorie');
    await choice.click();
    const list = page.getByRole('listbox', { name: 'Catégories' });
    expect(await list.getByRole('option').count()).toBeGreaterThanOrEqual(60);
    // From 905 px the sheet is a panel beside the menu: the list, closed by the change, is opened again.
    const listOpen = async () => {
      if (!(await list.isVisible())) await choice.click();
      await expect(list).toBeVisible();
    };
    for (const line of await measureInPlace(page, 'la liste des catégories', listOpen, PHONE))
      found.push(line);
    // Back on the phone: once the panel is the sheet again, the list closed by the change is opened.
    await expect(page.getByRole('dialog', { name: 'Nouveau plat' })).toBeVisible();
    await listOpen();
    await page.getByRole('combobox', { name: 'Chercher une catégorie' }).fill('bissap');
    const option = list.getByRole('option', { name: category });
    await expect(option.locator('svg').first()).toBeVisible();
    await option.click();
    await expect(choice).toHaveText(category);
    await page.getByLabel('Nom du plat').fill(dish);
    await page.getByLabel('Prix en FCFA').fill('1500');
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.getByRole('heading', { name: new RegExp(category) })).toBeVisible();

    // The other steps, through the routes; then the file is sent.
    const as = (method, path, body) => call(session.access, method, path, body);
    await as('PUT', '/restaurants/me/application/location', {
      lat: 12.1067,
      lng: 15.0444,
      addressText: 'Avenue Charles de Gaulle, Klémat',
      landmark: 'En face de la pharmacie du Centre',
    });
    await as('PUT', '/restaurants/me/hours', {
      hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        opensMinutes: 0,
        closesMinutes: 0,
      })),
    });
    for (const kind of ['logo', 'cover'])
      await upload(session.access, `/restaurants/me/photos/${kind}`);
    await as('PUT', '/restaurants/me/application/papers', {
      registryNumber: 'TD-NDJ-2026-B-1234',
      mobileMoney: { provider: 'airtel', number: '66 00 00 01' },
    });
    for (const kind of ['registry', 'owner_id'])
      await upload(session.access, `/restaurants/me/application/files/${kind}`);
    await page.goto('/restaurant');
    await page.getByRole('button', { name: 'Envoyer pour validation' }).click();
    const thanks = page.getByRole('heading', {
      name: 'Merci Khadidja, votre dossier est envoyé !',
    });
    await expect(thanks).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('En attente de validation')).toBeVisible();
    await expectTrack(page);
    for (const line of await measureInPlace(
      page,
      'le suivi du restaurant',
      () => expect(thanks).toBeVisible(),
      PHONE,
    ))
      found.push(line);
    await expect.poll(async () => (await notice(me.email)).kind).toBe('application_received');
    await page.getByRole('button', { name: 'Voir mon dossier' }).click();
    await expect(page.getByRole('list', { name: 'Les 5 étapes' })).toBeVisible();
    await page.getByRole('button', { name: 'Suivre ma demande' }).click();
    await expect(thanks).toBeVisible();

    // Approved: the console opens on its orders.
    const mine = await as('GET', '/restaurants/me');
    await call(admin.access, 'POST', `/admin/applications/restaurant/${mine.id}/approve`, {});
    await comeBack(page);
    await expect(thanks).toHaveCount(0, { timeout: 30_000 });

    // The customer: the category in the filters with its icon; the restaurant, its menu.
    const kind = (await call(null, 'GET', '/category-types')).categories.find(
      (type) => type.label === category,
    ).key;
    const visitor = await browser.newContext({ baseURL: ORIGIN(PORTS.web), viewport: PHONE });
    contexts.push(visitor);
    const site = await visitor.newPage();
    const chip = site
      .getByRole('navigation', { name: 'Filtres' })
      .getByRole('link', { name: category });
    await expect(async () => {
      await site.goto(`/restaurants?kind=${kind}`);
      await expect(chip).toHaveAttribute('aria-current', 'true', { timeout: 3_000 });
    }).toPass({ timeout: 90_000 });
    await expect(chip.locator('svg')).toHaveCount(1);
    await expect(site.getByRole('link', { name: new RegExp(restaurant) }).first()).toBeVisible();
    await expect(site.getByText('Chez Fatimé')).toHaveCount(0);
    await site
      .getByRole('link', { name: new RegExp(restaurant) })
      .first()
      .click();
    await expect(site.getByText(dish).first()).toBeVisible({ timeout: 30_000 });
    await expect(site.getByRole('heading', { name: category })).toBeVisible();
  } finally {
    for (const context of contexts) await context.close();
  }
  expect(found).toEqual([]);
});
