'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiClientError } from '@djafat/sdk';
import { Greeting, Heading, Icon, Skeleton, Stack, Text, cx, type IconName } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { useAdminCounts } from '@/components/AdminCounts';
import { api } from '@/lib/api';
import { adminGroups } from '@/lib/admin-nav';
import {
  clearSession,
  getStoredUser,
  isFinance,
  isFullAdmin,
  type StoredAdminUser,
} from '@/lib/auth-storage';
import { PHONES_TAB_HREF, silentCount, silentLine } from '@/lib/sms-gateways';
import {
  TODAY_PAGE_SIZE,
  basketTile,
  couriersTile,
  readCouriersAtWork,
  readToday,
  stuckLine,
  todayTiles,
  todoLines,
  type Count,
  type CouriersAtWork,
  type HomeCounts,
  type TodayFigures,
  type TodayTile,
} from '@/lib/home';
import styles from './page.module.css';

/** Each line of « À traiter » with the icon of its page in the menu. */
const TODO_ICON: Readonly<Record<keyof HomeCounts, IconName>> = {
  applications: 'clipboard-check',
  refunds: 'undo-2',
  payouts: 'hand-coins',
  newOrders: 'receipt-text',
  delivering: 'bike',
  stuck: 'triangle-alert',
};

const DELIVERING = ['courier_assigned', 'picked_up', 'on_the_way'] as const;

type OrderCounts = Pick<HomeCounts, 'newOrders' | 'delivering'>;
type Today =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | { readonly kind: 'ready'; readonly figures: TodayFigures };

/** FEAT-047 (SPEC-047-04 R3): the six figures, in this order — the four of FEAT-034 unchanged (R4). */
function dayTiles(figures: TodayFigures, couriers: CouriersAtWork): readonly TodayTile[] {
  return [...todayTiles(figures), basketTile(figures), couriersTile(couriers)];
}

/** The skeleton has as many tiles as the day (R3). */
const TILE_SLOTS = [0, 1, 2, 3, 4, 5] as const;

async function totalOf(status: string): Promise<number> {
  return (await api.admin.orders.list({ status, limit: 1 })).total;
}

/** R2: the orders that wait for the restaurant, and those on their way; `null` when unreadable. */
async function readOrderCounts(): Promise<OrderCounts> {
  const [newOrders, delivering] = await Promise.all([
    totalOf('placed').catch(() => null),
    Promise.all(DELIVERING.map(totalOf))
      .then((totals) => totals.reduce((sum, n) => sum + n, 0))
      .catch(() => null),
  ]);
  return { newOrders, delivering };
}

/**
 * The Accueil (FEAT-034, SPEC-034-01): the greeting, what waits for the team (« À traiter »), the
 * day in figures (« Aujourd’hui », from midnight in N'Djamena) and, when the system could not send
 * something, the stuck events' line. The menu's three counts come from the layout (shared, not
 * read twice); the others are read on opening and when the browser tab comes back.
 */
export default function AdminDashboardPage() {
  const router = useRouter();
  const shared = useAdminCounts();
  const [user, setUser] = useState<StoredAdminUser | null>(null);
  const [orderCounts, setOrderCounts] = useState<OrderCounts>({
    newOrders: undefined,
    delivering: undefined,
  });
  const [stuck, setStuck] = useState<Count>(undefined);
  // FEAT-036 (SPEC-036-03): active merchant phones silent for 5 minutes; null when unreadable.
  const [silent, setSilent] = useState<number | null>(null);
  // The day's reading stops when the page is left (up to ten pages are read one after another).
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [today, setToday] = useState<Today>({ kind: 'loading' });
  // FEAT-047 (SPEC-047-04 R2): « … » until read, « — » when unreadable, never stopping the others.
  const [couriers, setCouriers] = useState<CouriersAtWork>('loading');

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  const visible = useMemo(
    () => new Set(adminGroups(user).flatMap((group) => group.items.map((item) => item.href))),
    [user],
  );
  const seesOrders = visible.has('/admin/orders');
  const fullAdmin = isFullAdmin(user);
  // SPEC-036-03 R1: the phones' route is for admins and finance.
  const seesPhones = fullAdmin || isFinance(user);

  // R3: the day read in the list, newest first, up to the first order before midnight or 10 pages
  // (`lib/home.ts` `readToday`); it stops when the page is left.
  const readDay = useCallback(async () => {
    try {
      const figures = await readToday(
        (page) => api.admin.orders.list({ page, limit: TODAY_PAGE_SIZE }),
        Date.now(),
        () => mounted.current,
      );
      if (figures && mounted.current) setToday({ kind: 'ready', figures });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      if (mounted.current) setToday({ kind: 'error' });
    }
  }, [router]);

  // R4: the stuck events' total (admins only: the route's roles).
  const readStuck = useCallback(async () => {
    try {
      setStuck((await api.admin.outbox.stuck({ limit: 1 })).total);
    } catch {
      setStuck(null);
    }
  }, []);

  // SPEC-047-04 R2: the couriers online and those on a delivery, both totals read together.
  const readCouriers = useCallback(async () => {
    const reading = await readCouriersAtWork((params) => api.admin.couriers.list(params));
    if (mounted.current) setCouriers(reading);
  }, []);

  const readPhones = useCallback(async () => {
    try {
      setSilent(silentCount(await api.admin.smsGateways.list()));
    } catch {
      setSilent(null);
    }
  }, []);

  const readAll = useCallback(() => {
    if (seesOrders) {
      void readOrderCounts().then(setOrderCounts);
      void readDay();
      void readCouriers();
    }
    if (fullAdmin) void readStuck();
    if (seesPhones) void readPhones();
  }, [seesOrders, fullAdmin, seesPhones, readDay, readCouriers, readStuck, readPhones]);

  // R5: on opening and when the browser tab comes back. No timer.
  useEffect(() => {
    if (user === null) return;
    readAll();
    const onVisible = () => {
      if (document.visibilityState === 'visible') readAll();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [user, readAll]);

  // The menu's counts: « … » until the layout has read them once, « — » if it could not.
  const menu = (key: keyof typeof shared.counts): Count =>
    shared.read.has(key) ? shared.counts[key] : undefined;
  const lines = todoLines(
    {
      applications: menu('applications'),
      refunds: menu('refunds'),
      payouts: menu('payouts'),
      ...orderCounts,
      stuck,
    },
    visible,
  );
  const stuckText = fullAdmin ? stuckLine(stuck) : null;
  const silentText = seesPhones && silent !== null ? silentLine(silent) : null;

  return (
    <Stack gap="lg">
      <Greeting
        name={user?.fullName ?? null}
        message="Ravi de vous revoir — voici un aperçu de DJAFAT aujourd'hui."
      />

      {stuckText ? (
        <div className={cx(styles['stuck'])}>
          <Icon name="triangle-alert" size={20} />
          <Text weight="bold">{stuckText}</Text>
          <Link
            href="/admin/events"
            aria-label={`Voir : ${stuckText}`}
            className={cx(styles['stuckLink'])}
          >
            Voir
          </Link>
        </div>
      ) : null}

      {silentText ? (
        <div className={cx(styles['stuck'])}>
          <Icon name="smartphone" size={20} />
          <Text weight="bold">{silentText}</Text>
          <Link
            href={PHONES_TAB_HREF}
            aria-label={`Voir : ${silentText}`}
            className={cx(styles['stuckLink'])}
          >
            Voir
          </Link>
        </div>
      ) : null}

      {lines.length > 0 ? (
        <section aria-labelledby="todo-title" className={cx(styles['section'])}>
          <Heading level={2} id="todo-title">
            À traiter
          </Heading>
          <ul className={cx(styles['todo'])}>
            {lines.map((line) => (
              <li key={line.key}>
                <Link
                  href={line.href}
                  aria-label={line.a11y}
                  className={cx(styles['todoLink'], line.zero && styles['zero'])}
                >
                  <Icon name={TODO_ICON[line.key]} size={20} />
                  <span className={cx(styles['todoLabel'])}>{line.label}</span>
                  <span className={cx(styles['todoCount'])}>{line.count}</span>
                  <Icon name="chevron-right" size={16} className={cx(styles['chevron'])} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {seesOrders ? (
        <section aria-labelledby="today-title" className={cx(styles['section'])}>
          <Heading level={2} id="today-title">
            Aujourd’hui
          </Heading>
          {today.kind === 'loading' ? (
            <div className={cx(styles['tiles'])}>
              {TILE_SLOTS.map((i) => (
                <Skeleton key={i} height={84} />
              ))}
            </div>
          ) : null}
          {today.kind === 'error' ? (
            <Stack gap="sm">
              <Text tone="secondary">Connexion au serveur impossible.</Text>
              <div>
                <Button variant="secondary" size="sm" onClick={() => void readDay()}>
                  Réessayer
                </Button>
              </div>
            </Stack>
          ) : null}
          {today.kind === 'ready' ? (
            <dl className={cx(styles['tiles'])}>
              {dayTiles(today.figures, couriers).map((tile) => (
                <div key={tile.label} className={cx(styles['tile'])}>
                  <dt className={cx(styles['tileLabel'])}>{tile.label}</dt>
                  <dd className={cx(styles['tileValue'])}>{tile.value}</dd>
                  {tile.note ? <dd className={cx(styles['tileNote'])}>{tile.note}</dd> : null}
                </div>
              ))}
            </dl>
          ) : null}
        </section>
      ) : null}
    </Stack>
  );
}
