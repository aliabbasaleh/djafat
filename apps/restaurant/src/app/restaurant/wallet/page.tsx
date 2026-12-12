'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type OwnerBalance } from '@djafat/sdk';
import { EmptyState, ErrorState, Heading, Icon, Skeleton, Stack, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import { NO_BALANCE, balanceTiles, countDelivered, type DeliveredCounts } from '@/lib/wallet';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * The statement (Bloc 10, docs/33 §profile; FEAT-032, SPEC-032-07), read only — `GET /restaurants/me/balance`:
 * « Disponible », what a payout could draw on today, and « En attente », accrued but not settled, each with its
 * explanation, amounts as the server gives them (R1); then the delivered orders of today and of this week, at the
 * city's time (R2). Payouts are not touched here (docs/14 §14.1: automated payouts are V1.x).
 */
export default function WalletPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [balances, setBalances] = useState<readonly OwnerBalance[]>([]);
  const [counts, setCounts] = useState<DeliveredCounts | 'loading' | 'error'>('loading');

  const unauthorized = useCallback(
    (err: unknown) => {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return true;
      }
      return false;
    },
    [router],
  );

  const loadBalances = useCallback(async () => {
    setState('loading');
    try {
      setBalances(await api.restaurant.getBalance());
      setState('ready');
    } catch (err) {
      if (unauthorized(err)) return;
      setState('error');
    }
  }, [unauthorized]);

  // R2: pages of 100 delivered orders, the newest first, until the first one from before Monday.
  const loadCounts = useCallback(async () => {
    setCounts('loading');
    try {
      const mine = await api.restaurant.getMine();
      const result = await countDelivered(
        (page, limit) => api.restaurant.orders.list({ status: 'delivered', page, limit }),
        Date.now(),
        mine.cityTimezone,
      );
      setCounts({ today: result.today, week: result.week });
    } catch (err) {
      if (unauthorized(err)) return;
      setCounts('error');
    }
  }, [unauthorized]);

  useEffect(() => {
    void loadBalances();
    void loadCounts();
  }, [loadBalances, loadCounts]);

  const countText = (pick: (value: DeliveredCounts) => number) =>
    counts === 'loading' ? '…' : counts === 'error' ? '—' : String(pick(counts));

  return (
    <Stack gap="lg">
      <Heading level={1}>Relevé</Heading>

      {state === 'loading' && (
        <Stack gap="sm" aria-busy="true" aria-label="Chargement du relevé">
          <Skeleton height={120} radius="12px" />
        </Stack>
      )}

      {state === 'error' && (
        <ErrorState
          title="Impossible de charger le relevé"
          action={<Button onClick={() => void loadBalances()}>Réessayer</Button>}
        />
      )}

      {state === 'ready' && balances.length === 0 && (
        <EmptyState
          icon={<Icon name="wallet" size={24} />}
          title={NO_BALANCE.title}
          message={NO_BALANCE.message}
        />
      )}

      {state === 'ready' &&
        balances.map((balance) => (
          <dl key={balance.currency} className={cx(styles['tiles'])}>
            {balanceTiles(balance).map((tile) => (
              <div
                key={tile.key}
                className={cx(styles['tile'], tile.key === 'available' && styles['available'])}
              >
                <dt className={cx(styles['tileTitle'])}>
                  <Icon name={tile.key === 'available' ? 'wallet' : 'clock'} size={16} />
                  {tile.title}
                </dt>
                <dd className={cx(styles['amount'])}>{tile.amount}</dd>
                <dd className={cx(styles['explain'])}>{tile.explain}</dd>
              </div>
            ))}
          </dl>
        ))}

      <section aria-labelledby="delivered-title" className={cx(styles['delivered'])}>
        <Heading level={2} size="h3" id="delivered-title">
          Commandes livrées
        </Heading>
        <dl className={cx(styles['counts'])} aria-busy={counts === 'loading' ? true : undefined}>
          <div className={cx(styles['tile'])}>
            <dt className={cx(styles['tileTitle'])}>Aujourd’hui</dt>
            <dd className={cx(styles['count'])}>{countText((value) => value.today)}</dd>
          </div>
          <div className={cx(styles['tile'])}>
            <dt className={cx(styles['tileTitle'])}>Cette semaine</dt>
            <dd className={cx(styles['count'])}>{countText((value) => value.week)}</dd>
            <dd className={cx(styles['explain'])}>Depuis lundi.</dd>
          </div>
        </dl>
        {counts === 'error' && (
          <div className={cx(styles['retry'])}>
            <span>Les nombres de commandes n’ont pas pu être lus.</span>
            <Button size="md" variant="secondary" onClick={() => void loadCounts()}>
              Réessayer
            </Button>
          </div>
        )}
      </section>

      <a href="/restaurant/history" className={cx(styles['historyLink'])}>
        Voir l’historique
        <Icon name="chevron-right" size={16} />
      </a>
    </Stack>
  );
}
