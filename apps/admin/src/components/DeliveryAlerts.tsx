'use client';

import { useEffect, useState } from 'react';
import type { AdminOrderSummary } from '@djafat/sdk';
import {
  Badge,
  Icon,
  Stack,
  Text,
  VisuallyHidden,
  WIDE_QUERY,
  cx,
  useMediaQuery,
} from '@djafat/ui';
import { OrderPanel } from '@/components/OrderPanel';
import { Button, Drawer } from '@/components/ui-client';
import type { DeliveryAlerts } from '@/components/useDeliveryAlerts';
import { api } from '@/lib/api';
import { alertOrder, alertWhen, barWords } from '@/lib/delivery-alerts';
import { restaurantNames } from '@/lib/paging';
import styles from './DeliveryAlerts.module.css';

const OPEN_BUTTON = 'alertes-voir';

/** SPEC-049-03 R6: on only when chosen and allowed by the browser. */
function SoundButton({ alerts }: { readonly alerts: DeliveryAlerts }) {
  return (
    <button
      type="button"
      className={cx(styles['sound'])}
      aria-pressed={alerts.soundOn}
      onClick={alerts.toggleSound}
    >
      <Icon name={alerts.soundOn ? 'volume-2' : 'volume-x'} size={20} />
      {alerts.soundOn ? 'Son activé' : 'Son coupé'}
    </button>
  );
}

/**
 * FEAT-049 (SPEC-049-03 R1, R2): the bar at the top of every page while a delivery needs someone —
 * how many, the latest, « Voir ». The sentence for screen readers stays in place without an alert,
 * so that the first one is read out; it does not follow the minutes.
 */
export function DeliveryAlertsBar({
  alerts,
  onOpen,
}: {
  readonly alerts: DeliveryAlerts;
  readonly onOpen: () => void;
}) {
  const words = barWords(alerts.alerts, alerts.now);
  return (
    <>
      <div aria-live="polite">
        <VisuallyHidden>{alerts.announcement}</VisuallyHidden>
      </div>
      {words && (
        <section aria-label="Livraisons à traiter" className={cx(styles['bar'])}>
          <Icon name="triangle-alert" size={20} />
          <p className={cx(styles['words'])}>
            {words.count && <strong className={cx(styles['count'])}>{words.count}</strong>}
            <span>{words.latest}</span>
          </p>
          <div className={cx(styles['actions'])}>
            <SoundButton alerts={alerts} />
            <Button id={OPEN_BUTTON} variant="secondary" onClick={onOpen}>
              Voir
            </Button>
          </div>
        </section>
      )}
    </>
  );
}

/** FEAT-049 (SPEC-049-03 R3, R4): every alert, « Vu » for a failure, and the order's own panel. */
export function DeliveryAlertsList({
  alerts,
  fullAdmin,
  onClose,
}: {
  readonly alerts: DeliveryAlerts;
  readonly fullAdmin: boolean;
  readonly onClose: () => void;
}) {
  const wide = useMediaQuery(WIDE_QUERY);
  const [names, setNames] = useState<ReadonlyMap<string, string> | null>(null);
  const [order, setOrder] = useState<AdminOrderSummary | null>(null);

  useEffect(() => {
    void restaurantNames(fullAdmin, {
      admin: (page) => api.admin.restaurants.list({ page, limit: 50 }),
      catalogue: (page) => api.catalog.listRestaurants({ page, limit: 50 }),
    }).then(
      (all) => setNames(new Map(all.map((restaurant) => [restaurant.id, restaurant.name]))),
      () => setNames(new Map()),
    );
  }, [fullAdmin]);
  const nameOf = (id: string) => (names ? (names.get(id) ?? 'Restaurant inconnu') : '…');

  /** The focus goes back to « Voir », or to the page once the bar is gone. */
  function close() {
    onClose();
    requestAnimationFrame(() =>
      (document.getElementById(OPEN_BUTTON) ?? document.getElementById('contenu'))?.focus(),
    );
  }

  if (order) {
    return (
      <OrderPanel
        summary={order}
        restaurant={nameOf(order.restaurantId)}
        canCancelOrders={fullAdmin}
        onClose={() => setOrder(null)}
        onCancelled={alerts.refresh}
      />
    );
  }
  return (
    <Drawer open onClose={close} title="Livraisons à traiter" side={wide ? 'right' : 'bottom'}>
      <Stack gap="md">
        {alerts.alerts.length === 0 ? (
          <Text>Aucune livraison à traiter.</Text>
        ) : (
          <ul className={cx(styles['list'])}>
            {alerts.alerts.map((alert) => (
              <li key={alert.key} className={cx(styles['item'])}>
                <div className={cx(styles['head'])}>
                  <strong>{alertOrder(alert)}</strong>
                  <Badge tone={alert.kind === 'failed' ? 'danger' : 'warning'}>
                    {alert.kind === 'failed' ? 'Livraison échouée' : 'Pas de livreur'}
                  </Badge>
                </div>
                <p className={cx(styles['line'])}>
                  {alert.order && `${nameOf(alert.order.restaurantId)} · `}
                  {alertWhen(alert, alerts.now)}
                </p>
                {alert.reason && (
                  <p className={cx(styles['line'])}>Motif du livreur : {alert.reason}</p>
                )}
                <div className={cx(styles['actions'])}>
                  {alert.order && (
                    <Button variant="secondary" onClick={() => setOrder(alert.order)}>
                      Voir la commande
                      <VisuallyHidden> {alert.order.code}</VisuallyHidden>
                    </Button>
                  )}
                  {alert.deliveryId && (
                    <Button
                      variant="secondary"
                      onClick={(event) => {
                        // This button goes away with its alert: the focus stays in the list.
                        event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus();
                        alerts.seen(alert.deliveryId!);
                      }}
                    >
                      Vu
                      <VisuallyHidden> : {alertOrder(alert)}</VisuallyHidden>
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Text>
          Une livraison échouée pendant que la console était fermée ou sans réseau n’apparaît pas
          ici.
        </Text>
        <div>
          <SoundButton alerts={alerts} />
        </div>
      </Stack>
    </Drawer>
  );
}
