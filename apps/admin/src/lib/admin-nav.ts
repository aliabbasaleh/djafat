import type { ShellNavGroup, ShellNavItem } from '@djafat/ui';
import { isFinance, isFullAdmin, type StoredAdminUser } from './auth-storage';

/**
 * A console page is allowed when it is an entry of the nav or a page under
 * one (`/admin/users/<id>`, `/admin/applications/courier/<id>`). An exact
 * match only — the rule since 0.23.0 — sent a full admin opening a detail
 * page back to the first entry (found by FEAT-022 part 2).
 */
export function isAllowedPath(
  pathname: string,
  items: ReadonlyArray<{ readonly href: string }>,
): boolean {
  return items.some(
    (i) => pathname === i.href || (i.href !== '/admin' && pathname.startsWith(`${i.href}/`)),
  );
}

type Access = 'support' | 'finance';

/** An entry and the jobs, besides full admins, that see it (none: full admins only). */
interface AdminEntry extends ShellNavItem {
  readonly access?: readonly Access[];
}

/**
 * FEAT-026 (SPEC-026-03 R1, R2): the console's pages grouped by job, in this order. The rights do not
 * change: full admins see every page; support and finance only the pages listed for them.
 */
const GROUPS: ReadonlyArray<{ readonly title?: string; readonly items: readonly AdminEntry[] }> = [
  { items: [{ label: 'Tableau de bord', href: '/admin', exact: true, icon: 'layout-dashboard' }] },
  {
    title: 'Opérations',
    items: [
      {
        label: 'Commande par téléphone',
        href: '/admin/phone-order',
        icon: 'phone-call',
        access: ['support'],
      },
      { label: 'Commandes', href: '/admin/orders', icon: 'receipt-text', access: ['support'] },
      // FEAT-022 (SPEC-022-07): full admins only — support and finance do not see the queue.
      { label: 'Demandes', href: '/admin/applications', icon: 'clipboard-check' },
      { label: 'Livreurs', href: '/admin/couriers', icon: 'bike' },
      { label: 'Restaurants', href: '/admin/restaurants', icon: 'store' },
    ],
  },
  { title: 'Clients', items: [{ label: 'Utilisateurs', href: '/admin/users', icon: 'users' }] },
  {
    title: 'Finance',
    items: [
      { label: 'Finance', href: '/admin/finance', icon: 'landmark', access: ['finance'] },
      { label: 'Remboursements', href: '/admin/refunds', icon: 'undo-2', access: ['finance'] },
      { label: 'Versements livreurs', href: '/admin/payouts', icon: 'hand-coins' },
    ],
  },
  {
    title: 'Réglages',
    items: [
      // FEAT-052 (SPEC-052-01 R6): the list restaurants choose from, admins only (the route's roles).
      { label: 'Catégories', href: '/admin/categories', icon: 'tag' },
      // FEAT-022 (SPEC-022-09 R3, R4): the neighbourhood list, admins only.
      { label: 'Quartiers', href: '/admin/neighbourhoods', icon: 'map-pinned' },
      // FEAT-047 (SPEC-047-03 R1): the whole team — support for its sessions only (the second factor
      // is for admins and finance, `MFA_ENROLLABLE_ROLES`).
      {
        label: 'Sécurité',
        href: '/admin/security',
        icon: 'shield-check',
        access: ['finance', 'support'],
      },
      // FEAT-034 (SPEC-034-04 R1): what the system could not send — full admins only (the route's
      // roles), before « Paramètres », which stays the group's last entry (SPEC-030-01 R1).
      { label: 'Événements bloqués', href: '/admin/events', icon: 'triangle-alert' },
      // FEAT-030 (SPEC-030-01 R1): DJAFAT's settings — full admins only, each change with the code.
      { label: 'Paramètres', href: '/admin/settings', icon: 'settings' },
    ],
  },
];

type AdminAccount = Pick<StoredAdminUser, 'roles'> | null;

/** The jobs besides full admin, decided by the same rules as the console's gate (`auth-storage.ts`). */
function jobsOf(user: AdminAccount): readonly Access[] {
  return [
    ...(user?.roles.includes('support') ? (['support'] as const) : []),
    ...(isFinance(user) ? (['finance'] as const) : []),
  ];
}

/** R2: the groups the account may see; a group without an allowed page is left out. */
export function adminGroups(user: AdminAccount): readonly ShellNavGroup[] {
  if (!user) return [];
  const full = isFullAdmin(user);
  const jobs = jobsOf(user);
  return GROUPS.map((group) => ({
    ...(group.title ? { title: group.title } : {}),
    items: group.items
      .filter((item) => full || item.access?.some((job) => jobs.includes(job)))
      .map(({ access: _access, ...item }) => item),
  })).filter((group) => group.items.length > 0);
}

/** FEAT-026-VIS03: what the account is, under its name in the « Menu » panel. */
export function accountRole(user: AdminAccount): string | undefined {
  if (isFullAdmin(user)) return 'Administrateur';
  const names = jobsOf(user).map((job) => (job === 'support' ? 'Support' : 'Finance'));
  return names.length > 0 ? names.join(' et ') : undefined;
}

/** R3: the first allowed page in the groups' order — where a forbidden address sends the account. */
export function firstAllowedHref(groups: readonly ShellNavGroup[]): string {
  return groups[0]?.items[0]?.href ?? '/login';
}

/** R4: what waits for a decision; `null` when unknown (not read, or on error). */
export interface AdminCounts {
  readonly applications: number | null;
  readonly refunds: number | null;
  readonly payouts: number | null;
}
export const NO_COUNTS: AdminCounts = { applications: null, refunds: null, payouts: null };

type CountKey = keyof AdminCounts;

const plural = (count: number, one: string, many: string) =>
  count === 1 ? `1 ${one}` : `${count} ${many}`;

const COUNTERS: Record<CountKey, { readonly href: string; readonly label: (n: number) => string }> =
  {
    applications: {
      href: '/admin/applications',
      label: (n) => plural(n, 'demande à vérifier', 'demandes à vérifier'),
    },
    refunds: {
      href: '/admin/refunds',
      label: (n) => plural(n, 'remboursement à faire', 'remboursements à faire'),
    },
    payouts: {
      href: '/admin/payouts',
      label: (n) => plural(n, 'versement à envoyer', 'versements à envoyer'),
    },
  };

/** The entries with their counters (Demandes, Remboursements, Versements livreurs). */
export function withCounts(
  groups: readonly ShellNavGroup[],
  counts: AdminCounts,
): readonly ShellNavGroup[] {
  return groups.map((group) => ({
    ...group,
    items: group.items.map((item) => {
      const key = (Object.keys(COUNTERS) as CountKey[]).find(
        (counter) => COUNTERS[counter].href === item.href,
      );
      return key ? { ...item, badge: { count: counts[key], label: COUNTERS[key].label } } : item;
    }),
  }));
}

/** The three reads the counters need (`api.admin` fits it). */
export interface AdminCountsReader {
  readonly applications: {
    readonly list: (type: 'restaurant') => Promise<{
      readonly counts: { readonly restaurant: number; readonly courier: number };
    }>;
  };
  readonly refunds: { readonly listOpen: () => Promise<ReadonlyArray<unknown>> };
  readonly payouts: { readonly list: (status?: string) => Promise<ReadonlyArray<unknown>> };
}

/**
 * R4, R6: reads the counters of the pages the account sees — and only those — all at once; each
 * number is handed over as soon as it arrives (`null` on error, without a message). Resolves when
 * every read has ended.
 */
export async function readAdminCounts(
  client: AdminCountsReader,
  groups: readonly ShellNavGroup[],
  onCount: (key: CountKey, count: number | null) => void,
): Promise<void> {
  const visible = new Set(groups.flatMap((group) => group.items.map((item) => item.href)));
  const reads: Record<CountKey, () => Promise<number>> = {
    applications: async () => {
      const { counts } = await client.applications.list('restaurant');
      return counts.restaurant + counts.courier;
    },
    refunds: async () => (await client.refunds.listOpen()).length,
    payouts: async () => (await client.payouts.list('requested')).length,
  };
  await Promise.all(
    (Object.keys(reads) as CountKey[])
      .filter((key) => visible.has(COUNTERS[key].href))
      .map((key) =>
        reads[key]().then(
          (count) => onCount(key, Number.isInteger(count) ? count : null),
          () => onCount(key, null),
        ),
      ),
  );
}
