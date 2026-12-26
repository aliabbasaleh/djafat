'use client';

import { useEffect, useId, useState } from 'react';
import { ApiClientError, type CustomerOrderSummary } from '@djafat/sdk';
import { cx } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { useSession } from '@/components/site/useSession';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import { loadCatalogIndex } from '@/lib/catalog-index';
import { dishesLine } from '@/lib/my-orders';
import { reorderOffer } from '@/lib/reorder';
import { useReorder } from './useReorder';
import styles from './LastOrderCard.module.css';

interface Card {
  readonly order: CustomerOrderSummary;
  readonly restaurant: string;
  /** SPEC-043-03 point 3: open — « Recommander »; not open now — « Fermé pour le moment ». */
  readonly offer: 'reorder' | 'closed';
}

/**
 * FEAT-043 (SPEC-043-03): « Votre dernière commande » on the home page — the customer's most recent
 * delivered order, its restaurant and dishes, and « Recommander » (SPEC-043-02, `useReorder`). No
 * card for a visitor, a customer without a delivered order, a restaurant no longer on the site, or
 * when a read fails (no message: the home page stays as it was). It follows the session.
 */
export function LastOrderCard() {
  const session = useSession();
  const userId = session.user?.id ?? null;
  const [card, setCard] = useState<Card | null>(null);
  const reorder = useReorder();
  const titleId = useId();

  useEffect(() => {
    if (!session.ready) return;
    if (!session.authed) {
      setCard(null);
      return;
    }
    let current = true;
    void (async () => {
      try {
        // R1, point 2: the most recent delivered order (the API lists the newest first).
        const page = await api.orders.listMine({ status: 'delivered', page: 1, limit: 1 });
        const order = page.items[0];
        if (!order) {
          if (current) setCard(null);
          return;
        }
        // FEAT-043-Q16: the public list is read only once a delivered order is found.
        const catalog = await loadCatalogIndex(api);
        const restaurant = catalog.nameById[order.restaurantId];
        const offer = reorderOffer(catalog.availabilityById, order.restaurantId);
        if (!current) return;
        setCard(restaurant && offer !== 'none' ? { order, restaurant, offer } : null);
      } catch (err) {
        // « Erreurs »: an expired session is cleared, as elsewhere on the site.
        if (err instanceof ApiClientError && err.status === 401) clearSession();
        if (current) setCard(null);
      }
    })();
    return () => {
      current = false;
    };
  }, [session.ready, session.authed, userId]);

  if (!card) return null;

  return (
    <section aria-labelledby={titleId} className={cx(styles['card'])}>
      <h2 id={titleId} className={styles['title']}>
        Votre dernière commande
      </h2>
      <div className={styles['body']}>
        <p className={styles['restaurant']}>{card.restaurant}</p>
        <p className={styles['dishes']}>{dishesLine(card.order.items)}</p>
      </div>
      <div className={styles['action']}>
        {card.offer === 'closed' ? (
          <span className={styles['closed']}>Fermé pour le moment</span>
        ) : (
          <Button
            variant="secondary"
            className={cx(styles['button'])}
            loading={reorder.busyId === card.order.id}
            // Not disabled while it works (the kit disables a loading button unless told): the
            // keyboard focus stays on it, and comes back to it after « Annuler ». A second touch
            // does nothing all the same (`useReorder`, SPEC-043-02 R6).
            disabled={false}
            onClick={() => reorder.start(card.order.id)}
          >
            Recommander
          </Button>
        )}
      </div>
      {reorder.message && (
        <Alert tone={reorder.message.tone} className={cx(styles['message'])}>
          {reorder.message.text}
        </Alert>
      )}
      {reorder.dialog}
    </section>
  );
}
