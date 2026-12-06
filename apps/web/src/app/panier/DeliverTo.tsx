'use client';

import type { Address } from '@djafat/sdk';
import { Button, Icon } from '@/components/ui-client';
import { addressDetail, addressLine } from '@/components/site/AddressChip';
import styles from './Checkout.module.css';

/** The address « Commander » uses: the default one, else the first (SPEC-028-01 R2). */
export function deliveryAddress(addresses: readonly Address[] | null): Address | null {
  return addresses?.find((a) => a.isDefault) ?? addresses?.[0] ?? null;
}

/**
 * FEAT-028 (SPEC-028-01 R2): « Livrer à » on the checkout — the default address and its landmark;
 * « Changer » opens the bar's « Livrer à » panel (FEAT-028-Q02), whose choice this section follows.
 */
export function DeliverTo({
  addresses,
  failed,
  onRetry,
}: {
  readonly addresses: readonly Address[] | null;
  readonly failed: boolean;
  readonly onRetry: () => void;
}) {
  const chosen = deliveryAddress(addresses);
  return (
    <section className={styles['section']} aria-labelledby="livrer-a">
      <h2 id="livrer-a" className={styles['sectionTitle']}>
        Livrer à
      </h2>
      {failed ? (
        <div className={styles['card']}>
          <p className={styles['cardText']}>Impossible de charger vos adresses</p>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Réessayer
          </Button>
        </div>
      ) : addresses === null ? (
        <div className={styles['card']} aria-busy="true">
          <p className={styles['muted']}>Chargement…</p>
        </div>
      ) : chosen ? (
        <div className={`${styles['card']} ${styles['row']}`}>
          <span className={styles['rowIcon']} aria-hidden="true">
            <Icon name="map-pin" />
          </span>
          <span className={styles['rowText']}>
            <strong>{addressLine(chosen)}</strong>
            {addressDetail(chosen) && <small>{addressDetail(chosen)}</small>}
          </span>
          <button
            type="button"
            className={styles['linkButton']}
            aria-label="Changer l’adresse de livraison"
            onClick={() => window.dispatchEvent(new Event('djafat:open-address-panel'))}
          >
            Changer
          </button>
        </div>
      ) : (
        <div className={styles['card']}>
          <p className={styles['cardText']}>Ajoutez une adresse de livraison</p>
          <Button size="sm" href="/adresses?ajout=1">
            Ajouter une adresse
          </Button>
        </div>
      )}
    </section>
  );
}
