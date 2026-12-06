'use client';

import { useEffect, useRef, useState } from 'react';
import type { Order } from '@djafat/sdk';
import { Container, Heading, cx } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { api } from '@/lib/api';
import { rememberCartNotice } from '@/lib/cart-handover';
import { reorder } from '@/lib/reorder';
import styles from './Checkout.module.css';

/**
 * FEAT-028 (SPEC-028-02 R9): the order was not paid within its 15 minutes — it did not go to the
 * restaurant. « Recommander » puts the same dishes back in the cart (FEAT-027) and the page is the
 * cart again.
 */
export function PaymentTimeUp({
  order,
  onReordered,
}: {
  readonly order: Order;
  readonly onReordered: () => void;
}) {
  const titleRef = useRef<HTMLSpanElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  async function putBack() {
    setBusy(true);
    setFailed(false);
    try {
      const { missing } = await reorder(api, order.id, { replaceCart: false });
      rememberCartNotice({ replaced: false, missing });
      window.dispatchEvent(new Event('djafat:cart-changed'));
      onReordered();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container as="main" maxWidth={640} className={cx(styles['main'])}>
      <p className={styles['kicker']}>Commande {order.code}</p>
      <Heading level={1}>
        <span ref={titleRef} tabIndex={-1} className={styles['focusTarget']}>
          Le délai de paiement est passé
        </span>
      </Heading>
      <Alert tone="danger" title="La commande n’a pas été payée dans les 15 minutes.">
        Elle n’est pas partie au restaurant.
      </Alert>
      {failed && <Alert tone="danger">Impossible de recommander pour le moment</Alert>}
      <div className={styles['actions']}>
        <Button fullWidth loading={busy} onClick={() => void putBack()}>
          Recommander
        </Button>
        <Button fullWidth variant="secondary" href="/restaurants">
          Voir les restaurants
        </Button>
      </div>
      <p className={styles['muted']}>« Recommander » remet les mêmes plats dans votre panier.</p>
    </Container>
  );
}
