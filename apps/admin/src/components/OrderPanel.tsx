'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminOrderSummary, Order } from '@djafat/sdk';
import { Badge, Heading, Skeleton, Stack, Text, WIDE_QUERY, cx, useMediaQuery } from '@djafat/ui';
import { Alert, Button, Drawer, Textarea } from '@/components/ui-client';
import { OrderAddress, OrderHistory, OrderPayments } from '@/components/OrderSections';
import { useStepUp } from '@/components/StepUp';
import { api } from '@/lib/api';
import { StepUpCancelled } from '@/lib/step-up-flow';
import { cancelReasonProblem, cancelledMessage, orderDetail, type Person } from '@/lib/orders';
import { orderReader, type OrderRead, type PaymentsRead } from '@/lib/order-reading';
import { readPerson } from '@/lib/people';
import styles from './OrderPanel.module.css';
import { adminRefusal } from '@/lib/refusals';

type Loaded =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | {
      readonly kind: 'ready';
      readonly read: OrderRead;
      readonly payments: PaymentsRead;
      readonly customer: Person | null;
      readonly courier: Person | null;
    };

/** One for the console: what it learns of the server's routes serves every order (SPEC-050-01 R2). */
const reader = orderReader({
  adminOrder: (id) => api.admin.orders.get(id),
  order: (id) => api.orders.get(id),
  payments: (id) => api.admin.payments.ofOrder(id),
});

/**
 * FEAT-034 (SPEC-034-03): one order in a panel — from the right on a computer, from the bottom on
 * a phone (the kit's `Drawer`): its dishes, amounts, restaurant, customer, times, and « Annuler la
 * commande » with a reason when the server allows it. FEAT-050: its address, its payment and its
 * history as soon as the server gives them (B-22); no courier yet (B-20).
 */
export function OrderPanel({
  summary,
  restaurant,
  canCancelOrders,
  onClose,
  onCancelled,
}: {
  /** FEAT-051: the bell knows no more than an order's id and number. */
  summary: Pick<AdminOrderSummary, 'id' | 'code'> & Partial<Pick<AdminOrderSummary, 'customerId'>>;
  /** Its name, or how to find it once the order is read. */
  restaurant: string | ((restaurantId: string) => string);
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
        const known = summary.customerId;
        const [read, payments, person] = await Promise.all([
          reader.order(summary.id),
          reader.payments(summary.id),
          known === undefined ? null : readPerson(known),
        ]);
        const [customer, courier] = await Promise.all([
          known === undefined ? readPerson(read.order.customerId) : person,
          readPerson(read.order.courierId ?? null),
        ]);
        if (mine === ticket.current)
          setLoaded({ kind: 'ready', read, payments, customer, courier });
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
      setRefusal(
        adminRefusal(err, 'Annulation impossible.', {
          ORDER_INVALID_TRANSITION:
            'Cette commande ne peut plus être annulée : le livreur l’a déjà prise, ou elle est terminée.',
        }),
      );
    } finally {
      setBusy(false);
    }
  }

  const title = summary.code ? `Commande ${summary.code}` : 'Commande';
  const now = Date.now();
  // Drawn from what was read, with the restaurant's name as it is now (no new reading for it).
  const detail =
    loaded.kind === 'ready'
      ? orderDetail(
          loaded.read.order,
          {
            restaurant:
              typeof restaurant === 'string'
                ? restaurant
                : restaurant(loaded.read.order.restaurantId),
            customer: loaded.customer,
            courier: loaded.courier,
          },
          now,
        )
      : null;
  // SPEC-050-04 R4: the history tells every time but the one to come, « Expire ».
  const times =
    loaded.kind === 'ready' && loaded.read.history
      ? (detail?.times ?? []).filter((line) => line.label === 'Expire')
      : (detail?.times ?? []);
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

          {loaded.read.dropoff ? <OrderAddress dropoff={loaded.read.dropoff} /> : null}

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

          <OrderPayments payments={loaded.payments} now={now} />

          {times.length > 0 ? (
            <dl className={cx(styles['times'])}>
              {times.map((line) => (
                <div key={line.label}>
                  <dt>{line.label}</dt>
                  <dd>{line.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {loaded.read.history ? <OrderHistory history={loaded.read.history} now={now} /> : null}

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
                    onClick={() => void confirmCancel(loaded.read.order)}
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
