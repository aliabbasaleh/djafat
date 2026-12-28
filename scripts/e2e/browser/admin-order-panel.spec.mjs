// FEAT-050 (SPEC-050-01 to SPEC-050-05): the order's panel in the admin console — its address, its
// payment and its history. The server has none of the two routes yet (B-22 of the plan): the answers
// given here are those of `docs/40-contrats-console-equipe.md`, and a 404 stands for a server without
// them, whatever the real one does the day it has them. The panel opened on a real order, against the
// real server, is in `admin-alerts` (SPEC-049-01-SC03). Nothing is written in the database.
import { expect, test } from '@playwright/test';
import { ORIGIN, PORTS, measureInPlace, signIn, signedInContext } from './support.mjs';

test.describe.configure({ mode: 'serial' });

const APP = ORIGIN(PORTS.admin);
const SUPER_ADMIN = '+23566000008';
const COMPUTER = { width: 1366, height: 900 };
const MINUTE = 60_000;
const ID = '00000000-0000-4000-8000-000000000050';
const CODE = 'DJF-8F90FE57AD';
const RESTAURANT = '00000000-0000-4000-8000-0000000000aa';
const CUSTOMER = '00000000-0000-4000-8000-0000000000cc';

let admin;

test.beforeAll(async () => {
  admin = await signIn(SUPER_ADMIN);
});

const ago = (minutes) => new Date(Date.now() - minutes * MINUTE).toISOString();
const money = (minor) => ({ minor: String(minor), currency: 'XAF' });

const summary = {
  id: ID,
  code: CODE,
  status: 'ready',
  restaurantId: RESTAURANT,
  customerId: CUSTOMER,
  total: money(5000),
  createdAt: ago(40),
};
const order = {
  ...summary,
  currency: 'XAF',
  items: [
    {
      productId: 'p1',
      name: 'Poulet braisé',
      quantity: 2,
      unitPrice: money(2000),
      lineTotal: money(4000),
      options: [],
    },
  ],
  subtotal: money(4000),
  deliveryFee: money(1000),
  commission: money(400),
  courierFee: money(1000),
  placedAt: ago(39),
  deliveredAt: null,
  expiresAt: null,
  updatedAt: ago(10),
};
const dropoff = {
  label: 'Maison',
  city: 'N’Djamena',
  quartier: 'Moursal',
  street: 'Rue 3042',
  landmark: 'Près du marché',
  instructions: 'Sonner deux fois',
  recipientPhone: '+23566000071',
  doorHint: 'Portail bleu',
  geocodeStatus: 'ok',
};
const step = (fromStatus, toStatus, actorRole, reason, minutes) => ({
  fromStatus,
  toStatus,
  actorRole,
  reason,
  at: ago(minutes),
});
const history = [
  step(null, 'awaiting_payment', 'customer', 'order_created', 40),
  step('awaiting_payment', 'placed', null, 'payment.succeeded:abc', 39),
  step('placed', 'confirmed', 'restaurant_owner', null, 30),
  step('confirmed', 'ready', 'restaurant_owner', null, 10),
];
const payment = {
  id: 'pay1',
  orderId: ID,
  status: 'partially_refunded',
  providerCode: 'airtel_money',
  methodCode: 'airtel_money',
  amount: money(5000),
  attemptNo: 1,
  createdAt: ago(40),
  updatedAt: ago(39),
  refunds: [
    {
      id: 'ref1',
      status: 'succeeded',
      amount: money(1000),
      reason: 'Plat manquant',
      createdAt: ago(5),
    },
  ],
  providerRef: 'AM-778812',
  doorTransferClaim: null,
};
const MISSING = {
  status: 404,
  json: { error: { code: 'NOT_FOUND', message: 'Introuvable' } },
};

/**
 * The console with one order in its list. `detail` and `payments` are the answers of the two routes
 * of `docs/40`; `asked` counts the requests they receive.
 */
async function openOrders(browser, { detail, payments, roles = ['super_admin'], names = {} }) {
  const session = { ...admin, user: { ...admin.user, roles } };
  const context = await signedInContext(browser, 'admin', session, { viewport: COMPUTER });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: APP });
  const page = await context.newPage();
  const asked = { detail: 0, payments: 0 };
  const answer = (pathname, response, count) =>
    page.route(
      (url) => url.pathname === pathname,
      (route) => {
        if (count) asked[count] += 1;
        return route.fulfill(response);
      },
    );
  const list = (items) => ({ json: { items, page: 1, limit: 50, total: items.length } });
  // The bar of FEAT-049 reads the « Prête » orders: none, it is not what is tested here.
  await page.route(
    (url) => url.pathname === '/v1/admin/orders',
    (route) =>
      route.fulfill(
        list(
          new URL(route.request().url()).searchParams.get('status') === 'ready' ? [] : [summary],
        ),
      ),
  );
  await answer(
    '/v1/admin/restaurants',
    list([{ id: RESTAURANT, name: names.restaurant ?? 'Chez Fatimé' }]),
  );
  await answer(`/v1/admin/users/${CUSTOMER}`, {
    json: { id: CUSTOMER, fullName: names.customer ?? 'Achta Mahamat', phone: '+23566000071' },
  });
  await answer(`/v1/orders/${ID}`, { json: order });
  await answer(`/v1/admin/orders/${ID}`, detail, 'detail');
  await answer('/v1/admin/payments', payments, 'payments');
  await page.goto('/admin/orders');
  return { context, page, asked };
}

const panelOf = (page) => page.getByRole('dialog', { name: `Commande ${CODE}` });
const section = (page, name) => panelOf(page).getByRole('region', { name, exact: true });

async function openPanel(page) {
  await page.getByRole('main').getByText(CODE).first().click({ timeout: 30_000 });
  await expect(panelOf(page).getByText('2 × Poulet braisé')).toBeVisible();
}

test('SPEC-050-01-SC05 (FEAT-050-AC04) — un serveur sans les deux routes : le panneau d’avant, avec ses heures, sans adresse, paiement ni historique ; la seconde ouverture ne les demande plus', async ({
  browser,
}) => {
  const { context, page, asked } = await openOrders(browser, {
    detail: MISSING,
    payments: MISSING,
  });
  try {
    await openPanel(page);
    const panel = panelOf(page);
    await expect(panel.getByText('Achta Mahamat')).toBeVisible();
    await expect(panel.getByText('Créée', { exact: true })).toBeVisible();
    await expect(panel.getByText('Passée', { exact: true })).toBeVisible();
    for (const name of ['Livraison', 'Paiement', 'Historique', 'Dernière étape']) {
      await expect(section(page, name), name).toHaveCount(0);
    }
    expect(asked).toEqual({ detail: 1, payments: 1 });
    await panel.getByRole('button', { name: 'Fermer' }).click();
    await expect(panel).toHaveCount(0);
    await openPanel(page);
    expect(asked).toEqual({ detail: 1, payments: 1 });
  } finally {
    await context.close();
  }
});

test('SPEC-050-02-SC04, SPEC-050-03-SC04, SPEC-050-04-SC04 (FEAT-050-AC01, FEAT-050-AC02, FEAT-050-AC03) — l’adresse à lire, à appeler et à copier ; le paiement à lire seulement ; la dernière étape, puis l’historique ouvert et refermé', async ({
  browser,
}) => {
  const { context, page } = await openOrders(browser, {
    detail: { json: { ...order, dropoff, history } },
    payments: { json: { items: [payment] } },
  });
  try {
    await openPanel(page);
    const address = section(page, 'Livraison');
    for (const line of [
      'Maison',
      'Moursal, N’Djamena',
      'Rue 3042',
      'Repère : Près du marché',
      'Porte : Portail bleu',
      'Sonner deux fois',
    ]) {
      await expect(address.getByText(line, { exact: true })).toBeVisible();
    }
    await expect(address.getByRole('link')).toHaveAttribute('href', 'tel:+23566000071');
    await address.getByRole('button', { name: 'Copier l’adresse' }).click();
    await expect(address.getByRole('status')).toHaveText('Adresse copiée.');
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('Moursal, N’Djamena\nRue 3042\nRepère : Près du marché');
    // A browser that refuses the clipboard: said, the text stays to be selected.
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error('refusé'));
    });
    await address.getByRole('button', { name: 'Copier l’adresse' }).click();
    await expect(address.getByRole('status')).toHaveText(
      'Copie impossible : sélectionnez le texte.',
    );

    const paid = section(page, 'Paiement');
    await expect(paid).toContainText('Airtel Money');
    await expect(paid).toContainText('Remboursé en partie');
    await expect(paid).toContainText('Référence AM-778812');
    await expect(paid).toContainText(/Remboursement de 1\s000\sFCFA : Envoyé/);
    await expect(paid.getByRole('button')).toHaveCount(0); // R1: nothing to do here, only to read

    const last = section(page, 'Dernière étape');
    await expect(last).toContainText('Prête · ');
    await expect(last.getByRole('listitem')).toHaveCount(0);
    const open = last.getByRole('button', { name: 'Voir l’historique (4)' });
    await expect(open).toHaveAttribute('aria-expanded', 'false');
    await open.click();
    const whole = section(page, 'Historique');
    await expect(whole.getByRole('listitem')).toHaveCount(4);
    await expect(whole.getByRole('listitem').nth(0)).toContainText('Créée · client');
    await expect(whole.getByRole('listitem').nth(1)).toContainText('Passée · paiement reçu');
    await expect(whole.getByRole('listitem').nth(3)).toContainText('Prête · restaurant');
    await expect(whole).not.toContainText(/order_created|payment\.succeeded/);
    // The times are the history's: « Créée » and « Passée » are not said twice.
    await expect(panelOf(page).getByText('Passée', { exact: true })).toHaveCount(0);
    const close = whole.getByRole('button', { name: 'Masquer l’historique' });
    await expect(close).toBeFocused();
    await close.click();
    await expect(section(page, 'Dernière étape').getByRole('listitem')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('SPEC-050-03-SC05 (FEAT-050-AC02) — le support lit le paiement sans la référence de l’opérateur ; un paiement illisible n’empêche pas de lire la commande', async ({
  browser,
}) => {
  const { providerRef: _ref, doorTransferClaim: _claim, ...forSupport } = payment;
  for (const [payments, words] of [
    [{ json: { items: [forSupport] } }, 'Remboursé en partie'],
    [
      { status: 500, json: { error: { code: 'INTERNAL', message: 'Erreur' } } },
      'Le paiement n’a pas pu être lu.',
    ],
  ]) {
    const { context, page } = await openOrders(browser, {
      detail: { json: { ...order, dropoff, history } },
      payments,
      roles: ['support'],
    });
    try {
      await openPanel(page);
      await expect(section(page, 'Paiement')).toContainText(words);
      await expect(section(page, 'Paiement')).not.toContainText('Référence');
      await expect(section(page, 'Livraison')).toContainText('Rue 3042');
    } finally {
      await context.close();
    }
  }
});

test('SPEC-050-05-SC01 (FEAT-050-AC05) — les textes les plus longs, l’historique ouvert : rien ne sort du panneau aux 7 tailles', async ({
  browser,
}) => {
  test.setTimeout(2 * MINUTE);
  const long = `Derrière${'x'.repeat(70)} la grande mosquée `.repeat(5).slice(0, 400);
  const { context, page } = await openOrders(browser, {
    names: {
      restaurant: 'Restaurant familial Chez Grand-mère Achta et ses filles',
      customer: 'Mahamat-Nour Abdelkerim Ousmane Hassan',
    },
    detail: {
      json: {
        ...order,
        dropoff: {
          ...dropoff,
          label: long.slice(0, 60),
          street: long.slice(0, 200),
          landmark: long,
          instructions: long,
          doorHint: long.slice(0, 200),
        },
        history: [
          ...history,
          step('ready', 'ready', null, 'payment.door_claimed:abc', 8),
          step('ready', 'cancelled', 'super_admin', long, 3 * 24 * 60),
        ],
      },
    },
    payments: {
      json: {
        items: [
          {
            ...payment,
            amount: money(123456789),
            providerRef: `REF${'9'.repeat(60)}`,
            refunds: [{ ...payment.refunds[0], amount: money(123456789), status: 'processing' }],
          },
          { ...payment, id: 'pay2', status: 'needs_review', refunds: [] },
        ],
      },
    },
  });
  try {
    await openPanel(page);
    const measure = (what) =>
      measureInPlace(page, what, () => expect(panelOf(page)).toBeVisible(), COMPUTER);
    const found = await measure('le panneau');
    await panelOf(page).getByRole('button', { name: 'Voir l’historique (6)' }).click();
    found.push(...(await measure('l’historique ouvert')));
    expect(found).toEqual([]);
  } finally {
    await context.close();
  }
});
