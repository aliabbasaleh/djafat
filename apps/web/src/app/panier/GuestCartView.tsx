'use client';

import { useEffect, useState } from 'react';
import type { Route } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { Container, Heading, Text, Stack, EmptyState, Skeleton, cx } from '@djafat/ui';
import { Button, Icon } from '@/components/ui-client';
import { formatMoney } from '@/lib/format';
import {
  MAX_GUEST_QUANTITY,
  guestSubtotalMinor,
  lineKey,
  readGuestCart,
  removeGuestItem,
  setGuestQuantity,
  writeGuestCart,
  type GuestCart,
} from '@/lib/guest-cart';
import styles from './page.module.css';

/** The site sells in one currency; the browser's cart keeps minor units only. */
const CURRENCY = 'XAF';
const money = (minor: bigint) => formatMoney({ minor: minor.toString(), currency: CURRENCY });

/**
 * FEAT-027 (SPEC-027-04 R3): a visitor's `/panier` — the browser's cart: the restaurant, each dish
 * (name, options, quantity from 1 to 99, price shown), « Retirer », « Vider le panier », the
 * subtotal, and « Commander », which signs in first. The server works out every amount once the
 * cart is the account's: delivery and total come after signing in.
 */
export function GuestCartView() {
  const [cart, setCart] = useState<GuestCart | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const read = () => setCart(readGuestCart());
    read();
    setReady(true);
    window.addEventListener('djafat:cart-changed', read);
    return () => window.removeEventListener('djafat:cart-changed', read);
  }, []);

  function save(next: GuestCart | null) {
    writeGuestCart(next);
    setCart(next);
  }

  if (!ready) {
    return (
      <Container
        as="main"
        className={cx(styles['main'])}
        aria-busy="true"
        aria-label="Chargement du panier"
      >
        <Skeleton width={160} height={28} />
        <Skeleton height={80} radius="12px" className={cx(styles['skeletonRow'])} />
      </Container>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Container as="main" className={cx(styles['main'])}>
        <EmptyState
          icon={<Icon name="shopping-bag" size={24} />}
          title="Votre panier est vide"
          message="Parcourez les restaurants pour commencer une commande."
          action={<Button href="/restaurants">Voir les restaurants</Button>}
        />
      </Container>
    );
  }

  return (
    <Container as="main" maxWidth={720} className={cx(styles['main'])}>
      <Stack gap="lg">
        <Heading level={1}>Mon panier</Heading>
        <Link
          href={`/restaurants/${cart.restaurant.slug}` as Route}
          className={cx(styles['restaurantLink'])}
        >
          <Icon name="store" size={20} />
          {cart.restaurant.name}
        </Link>

        <ul className={cx(styles['items'])}>
          {cart.items.map((item) => {
            const key = lineKey(item);
            return (
              <li key={key} className={cx(styles['item'])}>
                <div className={cx(styles['itemHeader'])}>
                  <Text weight="bold">{item.name}</Text>
                  <Text weight="bold" tone="brand">
                    {money(BigInt(item.unitPriceMinor) * BigInt(item.quantity))}
                  </Text>
                </div>
                {item.optionNames.length > 0 && (
                  <Text size="small" tone="secondary">
                    {item.optionNames.join(', ')}
                  </Text>
                )}
                <div className={cx(styles['itemFooter'])}>
                  <div className={cx(styles['stepper'])}>
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label={`Diminuer la quantité de ${item.name}`}
                      disabled={item.quantity <= 1}
                      onClick={() => save(setGuestQuantity(cart, key, item.quantity - 1))}
                    >
                      −
                    </Button>
                    <span className={cx(styles['quantityValue'])}>{item.quantity}</span>
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label={`Augmenter la quantité de ${item.name}`}
                      disabled={item.quantity >= MAX_GUEST_QUANTITY}
                      onClick={() => save(setGuestQuantity(cart, key, item.quantity + 1))}
                    >
                      +
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => save(removeGuestItem(cart, key))}
                  >
                    Retirer
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>

        <Button variant="ghost" size="sm" onClick={() => save(null)}>
          Vider le panier
        </Button>

        <div className={cx(styles['summary'])}>
          <div className={cx(styles['summaryRow'])}>
            <Text weight="bold">Sous-total</Text>
            <Text weight="bold" tone="brand">
              {money(guestSubtotalMinor(cart))}
            </Text>
          </div>
          <Text size="small" tone="secondary">
            Frais de livraison et total après la connexion
          </Text>
        </div>

        <Button fullWidth href="/compte?redirect=%2Fpanier">
          Commander
        </Button>
      </Stack>
    </Container>
  );
}
