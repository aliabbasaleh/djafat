'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError, type AdminOrderSummary, type Order } from '@djafat/sdk';
import { Badge, Heading, Skeleton, Stack, Text, WIDE_QUERY, cx, useMediaQuery } from '@djafat/ui';
import { Alert, Button, Drawer, Textarea } from '@/components/ui-client';
import { useStepUp } from '@/components/StepUp';
import { api } from '@/lib/api';
import { StepUpCancelled } from '@/lib/step-up-flow';
import { cancelReasonProblem, cancelledMessage, orderDetail, type Person } from '@/lib/orders';
import { readPerson } from '@/lib/people';
import styles from './OrderPanel.module.css';

type Loaded =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | {
      readonly kind: 'ready';
      readonly order: Order;
      readonly customer: Person | null;
      readonly courier: Person | null;
    };

/**
 * FEAT-034 (SPEC-034-03): one order in a panel — from the right on a computer, from the bottom on
 * a phone (the kit's `Drawer`): its dishes, amounts, restaurant, customer, times, and « Annuler la
 * commande » with a reason when the server allows it. Only what the server gives to staff: no
 * address, no payment, no history, and no courier yet (`GET /orders/:id` does not say who
 * delivers — the owner's list, FEAT-034-Q17, SPEC-034-03 v2).
 */
export function OrderPanel({
  summary,
  restaurant,
  canCancelOrders,
  onClose,
  onCancelled,
}: {
  summary: AdminOrderSummary;
  restaurant: string;
  /** Full admins only (the console's rule); the server checks again. */
  canCancelOrders: boolean;
  onClose: () => void;
  onCancelled: (message: string) => void;
}) {
  const wide = useMediaQuery(WIDE_QUERY);
  const withStepUp = useStepUp();
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'loading' });
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // R3: the cancellation said inside the panel too (the page's message is behind it).
  const [done, setDone] = useState<string | null>(null);
  // Only the latest reading draws (another order opened meanwhile drops the older answer).
  const ticket = useRef(0);

  const load = useCallback(
    async (quiet = false) => {
      const mine = ++ticket.current;
      if (!quiet) setLoaded({ kind: 'loading' });
      try {
        const order = await api.orders.get(summary.id);
        const [customer, courier] = await Promise.all([
          readPerson(summary.customerId),
          readPerson(order.courierId ?? null),
        ]);
        if (mine === ticket.current) setLoaded({ kind: 'ready', order, customer, courier });
      } catch {
        if (mine === ticket.current) setLoaded({ kind: 'error' });
      }
    },
    [summary.id, summary.customerId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmCancel(order: Order) {
    const why = cancelReasonProblem(reason);
    setProblem(why);
    if (why) return;
    setBusy(true);
    setRefusal(null);
    try {
      await withStepUp(() => api.admin.orders.cancel(order.id, reason.trim()));
      setCancelling(false);
      setReason('');
      setDone(cancelledMessage(order.code));
      onCancelled(cancelledMessage(order.code));
      await load(true);
    } catch (err) {
      if (err instanceof StepUpCancelled) return;
      setRefusal(err instanceof ApiClientError ? err.message : 'Annulation impossible.');
    } finally {
      setBusy(false);
    }
  }

  const title = `Commande ${summary.code}`;
  // Drawn from what was read, with the restaurant's name as it is now (no new reading for it).
  const detail =
    loaded.kind === 'ready'
      ? orderDetail(
          loaded.order,
          { restaurant, customer: loaded.customer, courier: loaded.courier },
          Date.now(),
        )
      : null;
  return (
    <Drawer
      open
      onClose={onClose}
      title={title}
      side={wide ? 'right' : 'bottom'}
      className={cx(styles['panel'])}
    >
      {loaded.kind === 'loading' ? (
        <Stack gap="sm">
          <Skeleton height={20} />
          <Skeleton height={120} />
        </Stack>
      ) : null}
      {loaded.kind === 'error' ? (
        <Stack gap="sm">
          <Text>Connexion au serveur impossible.</Text>
          <Button variant="secondary" onClick={() => void load()}>
            Réessayer
          </Button>
        </Stack>
      ) : null}
      {loaded.kind === 'ready' && detail ? (
        <Stack gap="md">
          {done ? <Alert tone="success">{done}</Alert> : null}
          <div className={cx(styles['state'])}>
            <Badge tone={detail.status.tone}>{detail.status.words}</Badge>
          </div>
          <dl className={cx(styles['people'])}>
            <div>
              <dt>Restaurant</dt>
              <dd>{detail.restaurant}</dd>
            </div>
            <div>
              <dt>Client</dt>
              <dd>{detail.customer}</dd>
            </div>
            {detail.courier !== null ? (
              <div>
                <dt>Livreur</dt>
                <dd>{detail.courier}</dd>
              </div>
            ) : null}
          </dl>

          <section aria-labelledby="order-dishes">
            <Heading level={3} id="order-dishes">
              Plats
            </Heading>
            <ul className={cx(styles['dishes'])}>
              {detail.dishes.map((dish, i) => (
                <li key={`${dish.name}-${i}`} className={cx(styles['dish'])}>
                  <span>
                    {dish.quantity} × {dish.name}
                    {dish.options ? (
                      <span className={cx(styles['options'])}>{dish.options}</span>
                    ) : null}
                  </span>
                  <span className={cx(styles['amount'])}>{dish.amount}</span>
                </li>
              ))}
            </ul>
          </section>

          <dl className={cx(styles['amounts'])}>
            {detail.amounts.map((line) => (
              <div key={line.label} className={cx(line.label === 'Total' && styles['total'])}>
                <dt>{line.label}</dt>
                <dd className={cx(styles['amount'])}>{line.value}</dd>
              </div>
            ))}
          </dl>

          <dl className={cx(styles['times'])}>
            {detail.times.map((line) => (
              <div key={line.label}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </dl>

          {canCancelOrders && detail.cancellable ? (
            cancelling ? (
              <Stack gap="sm">
                <Textarea
                  label="Raison"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setProblem(null);
                  }}
                  rows={3}
                  {...(problem ? { error: problem } : {})}
                />
                {refusal ? <Alert tone="danger">{refusal}</Alert> : null}
                <div className={cx(styles['actions'])}>
                  <Button
                    variant="danger"
                    loading={busy}
                    onClick={() => void confirmCancel(loaded.order)}
                  >
                    Confirmer l’annulation
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                      setCancelling(false);
                      setProblem(null);
                      setRefusal(null);
                    }}
                  >
                    Garder la commande
                  </Button>
                </div>
              </Stack>
            ) : (
              <Button variant="secondary" onClick={() => setCancelling(true)}>
                Annuler la commande
              </Button>
            )
          ) : null}
        </Stack>
      ) : null}
    </Drawer>
  );
}
