import { describe, expect, it, vi } from 'vitest';
import {
  NO_COUNTS,
  accountRole,
  adminGroups,
  firstAllowedHref,
  isAllowedPath,
  readAdminCounts,
  withCounts,
  type AdminCounts,
  type AdminCountsReader,
} from './admin-nav';

const FULL = [{ href: '/admin' }, { href: '/admin/users' }, { href: '/admin/applications' }];
const SUPPORT = [{ href: '/admin/phone-order' }, { href: '/admin/orders' }];

describe('isAllowedPath — the console’s page gate', () => {
  it('SPEC-022-07-SC07 — a full admin opens a courier’s application and a user’s detail page', () => {
    expect(isAllowedPath('/admin/applications', FULL)).toBe(true);
    expect(isAllowedPath('/admin/applications/courier/7d1c', FULL)).toBe(true);
    expect(isAllowedPath('/admin/users/7d1c', FULL)).toBe(true);
  });

  it('SPEC-022-07 « Autorisations » — support never reaches the queue, not even a detail page', () => {
    expect(isAllowedPath('/admin/applications', SUPPORT)).toBe(false);
    expect(isAllowedPath('/admin/applications/courier/7d1c', SUPPORT)).toBe(false);
  });

  it('the dashboard entry does not open every page under /admin', () => {
    expect(isAllowedPath('/admin/finance', [{ href: '/admin' }])).toBe(false);
    expect(isAllowedPath('/admin/usersX', FULL)).toBe(false);
  });
});

const user = (...roles: string[]) => ({ roles });
const hrefs = (groups: ReturnType<typeof adminGroups>) =>
  groups.flatMap((group) => group.items.map((item) => item.href));
const badge = (groups: ReturnType<typeof adminGroups>, href: string) =>
  groups.flatMap((group) => group.items).find((item) => item.href === href)?.badge;

function fakeAdmin(
  over: Partial<Record<'applications' | 'refunds' | 'payouts', () => Promise<unknown>>> = {},
) {
  const applications = vi.fn(
    over.applications ??
      (() => Promise.resolve({ items: [], counts: { restaurant: 1, courier: 2 } })),
  );
  const refunds = vi.fn(over.refunds ?? (() => Promise.resolve([{ id: 'r1' }])));
  const payouts = vi.fn(over.payouts ?? (() => Promise.resolve([{ id: 'p1' }])));
  return {
    client: {
      applications: { list: applications },
      refunds: { listOpen: refunds },
      payouts: { list: payouts },
    } as unknown as AdminCountsReader,
    applications,
    refunds,
    payouts,
  };
}

async function countsOf(groups: ReturnType<typeof adminGroups>, client: AdminCountsReader) {
  let counts: AdminCounts = NO_COUNTS;
  await readAdminCounts(client, groups, (key, count) => {
    counts = { ...counts, [key]: count };
  });
  return withCounts(groups, counts);
}

describe('adminGroups — le menu de la console admin (FEAT-026)', () => {
  // FEAT-030 (SPEC-030-01 R1) adds « Paramètres » at the end of « Réglages », FEAT-034 (SPEC-034-04 R1,
  // v2) « Événements bloqués » just before it: fourteen pages since (SPEC-026-03 v2).
  it('SPEC-026-03-SC01 — un administrateur voit les quinze pages (« Paramètres » depuis FEAT-030, « Événements bloqués » depuis FEAT-034, « Catégories » depuis FEAT-052), en cinq groupes, dans cet ordre', () => {
    for (const roles of [['admin'], ['super_admin']]) {
      const groups = adminGroups(user(...roles));
      expect(groups.map((group) => group.title ?? null)).toEqual([
        null,
        'Opérations',
        'Clients',
        'Finance',
        'Réglages',
      ]);
      expect(
        groups.map((group) => group.items.map((item) => [item.label, item.href, item.icon])),
      ).toEqual([
        [['Tableau de bord', '/admin', 'layout-dashboard']],
        [
          ['Commande par téléphone', '/admin/phone-order', 'phone-call'],
          ['Commandes', '/admin/orders', 'receipt-text'],
          ['Demandes', '/admin/applications', 'clipboard-check'],
          ['Livreurs', '/admin/couriers', 'bike'],
          ['Restaurants', '/admin/restaurants', 'store'],
        ],
        [['Utilisateurs', '/admin/users', 'users']],
        [
          ['Finance', '/admin/finance', 'landmark'],
          ['Remboursements', '/admin/refunds', 'undo-2'],
          ['Versements livreurs', '/admin/payouts', 'hand-coins'],
        ],
        [
          ['Catégories', '/admin/categories', 'tag'],
          ['Quartiers', '/admin/neighbourhoods', 'map-pinned'],
          ['Sécurité', '/admin/security', 'shield-check'],
          ['Événements bloqués', '/admin/events', 'triangle-alert'],
          ['Paramètres', '/admin/settings', 'settings'],
        ],
      ]);
      // The dashboard is lit on its own address only.
      expect(groups[0]!.items[0]!.exact).toBe(true);
      expect(firstAllowedHref(groups)).toBe('/admin');
    }
  });

  // SPEC-026-03 v3 (FEAT-047): the support also sees « Sécurité », for its sessions.
  it('SPEC-026-03-SC02 — le support voit ses deux pages dans Opérations, et Sécurité dans Réglages ; il commence au téléphone', () => {
    const groups = adminGroups(user('support'));
    expect(groups.map((group) => group.title)).toEqual(['Opérations', 'Réglages']);
    expect(hrefs(groups)).toEqual(['/admin/phone-order', '/admin/orders', '/admin/security']);
    expect(firstAllowedHref(groups)).toBe('/admin/phone-order');
  });

  it('SPEC-047-03-SC01 — « Sécurité » au menu de toute l’équipe : support, finance, administrateurs', () => {
    for (const roles of [['support'], ['finance'], ['admin'], ['super_admin']]) {
      const items = adminGroups(user(...roles)).flatMap((group) => group.items);
      expect(items.map((item) => item.label)).toContain('Sécurité');
      expect(isAllowedPath('/admin/security', items)).toBe(true);
    }
  });

  it('SPEC-034-04-SC03 — « Événements bloqués » pour les admins seulement, ni support ni finance', () => {
    expect(hrefs(adminGroups(user('admin')))).toContain('/admin/events');
    expect(hrefs(adminGroups(user('super_admin')))).toContain('/admin/events');
    expect(hrefs(adminGroups(user('support')))).not.toContain('/admin/events');
    expect(hrefs(adminGroups(user('finance')))).not.toContain('/admin/events');
  });

  it('SPEC-026-03-SC03 — la finance voit Finance, Remboursements et Sécurité ; elle commence à Finance', () => {
    const groups = adminGroups(user('finance'));
    expect(groups.map((group) => group.title)).toEqual(['Finance', 'Réglages']);
    expect(hrefs(groups)).toEqual(['/admin/finance', '/admin/refunds', '/admin/security']);
    expect(firstAllowedHref(groups)).toBe('/admin/finance');
  });

  it('SPEC-026-03 R2 — un compte support et finance voit l’union ; sans rôle de la console, rien', () => {
    expect(hrefs(adminGroups(user('support', 'finance')))).toEqual([
      '/admin/phone-order',
      '/admin/orders',
      '/admin/finance',
      '/admin/refunds',
      '/admin/security',
    ]);
    expect(adminGroups(user('customer'))).toEqual([]);
    expect(adminGroups(null)).toEqual([]);
    expect(firstAllowedHref([])).toBe('/login');
  });

  it('SPEC-026-03-SC04 — une adresse interdite est refusée et renvoie vers la première page permise', () => {
    const groups = adminGroups(user('support'));
    const items = groups.flatMap((group) => group.items);
    expect(isAllowedPath('/admin/applications', items)).toBe(false);
    expect(firstAllowedHref(groups)).toBe('/admin/phone-order');
    expect(isAllowedPath('/admin/orders/7d1c', items)).toBe(true);
  });

  it('SPEC-026-03-SC05 — Demandes « 3 », Remboursements « 1 », Versements livreurs « 1 », chacun avec sa phrase', async () => {
    const { client, applications, payouts } = fakeAdmin();
    const groups = await countsOf(adminGroups(user('admin')), client);
    expect(applications).toHaveBeenCalledWith('restaurant');
    expect(payouts).toHaveBeenCalledWith('requested');
    const asked = badge(groups, '/admin/applications')!;
    expect(asked.count).toBe(3);
    expect(asked.label(3)).toBe('3 demandes à vérifier');
    expect(asked.label(1)).toBe('1 demande à vérifier');
    const refunds = badge(groups, '/admin/refunds')!;
    expect(refunds.count).toBe(1);
    expect(refunds.label(1)).toBe('1 remboursement à faire');
    expect(refunds.label(4)).toBe('4 remboursements à faire');
    const sent = badge(groups, '/admin/payouts')!;
    expect(sent.count).toBe(1);
    expect(sent.label(1)).toBe('1 versement à envoyer');
    expect(sent.label(2)).toBe('2 versements à envoyer');
    // No other entry carries a counter.
    const others = groups
      .flatMap((group) => group.items)
      .filter(
        (item) => !['/admin/applications', '/admin/refunds', '/admin/payouts'].includes(item.href),
      );
    expect(others.every((item) => item.badge === undefined)).toBe(true);
  });

  it('SPEC-026-03-SC06 — la finance ne lit que les remboursements', async () => {
    const { client, applications, refunds, payouts } = fakeAdmin();
    const groups = await countsOf(adminGroups(user('finance')), client);
    expect(refunds).toHaveBeenCalledTimes(1);
    expect(applications).not.toHaveBeenCalled();
    expect(payouts).not.toHaveBeenCalled();
    expect(badge(groups, '/admin/refunds')!.count).toBe(1);
  });

  it('SPEC-026-03-SC07 — une lecture en erreur n’efface que son nombre, sans attendre ni bloquer les autres', async () => {
    const { client } = fakeAdmin({ applications: () => Promise.reject(new Error('403')) });
    const groups = await countsOf(adminGroups(user('admin')), client);
    expect(badge(groups, '/admin/applications')!.count).toBeNull();
    expect(badge(groups, '/admin/refunds')!.count).toBe(1);
    expect(badge(groups, '/admin/payouts')!.count).toBe(1);
  });

  it('SPEC-026-03 « Erreurs et cas limites » — les trois lectures partent ensemble ; une réponse lente ne retient pas les autres', async () => {
    let release: (value: unknown) => void = () => {};
    const slow = new Promise((resolve) => {
      release = resolve;
    });
    const { client, refunds, payouts } = fakeAdmin({ applications: () => slow });
    const seen: string[] = [];
    const done = readAdminCounts(client, adminGroups(user('admin')), (key) => seen.push(key));
    await vi.waitFor(() => expect(seen).toEqual(expect.arrayContaining(['refunds', 'payouts'])));
    expect(refunds).toHaveBeenCalledTimes(1);
    expect(payouts).toHaveBeenCalledTimes(1);
    expect(seen).not.toContain('applications');
    release({ items: [], counts: { restaurant: 0, courier: 0 } });
    await done;
    expect(seen).toContain('applications');
  });

  it('FEAT-026-VIS03 — sous le nom, dans le panneau « Menu » : ce qu’est le compte', () => {
    expect(accountRole(user('admin'))).toBe('Administrateur');
    expect(accountRole(user('customer', 'super_admin'))).toBe('Administrateur');
    expect(accountRole(user('support'))).toBe('Support');
    expect(accountRole(user('finance'))).toBe('Finance');
    expect(accountRole(user('support', 'finance'))).toBe('Support et Finance');
    expect(accountRole(user('customer'))).toBeUndefined();
    expect(accountRole(null)).toBeUndefined();
  });
});
