'use client';

import { useEffect, useState } from 'react';
import type { Route } from 'next';
import type { RestaurantAvailabilityStatus } from '@djafat/sdk';
import { PageLink as Link } from '@djafat/ui';
import { Container, Heading, Text, Stack, EmptyState, Skeleton, cx } from '@djafat/ui';
import { Alert, Button, Icon } from '@/components/ui-client';
import { ConfirmDialog, firstControlOfMain, lineTitle } from '@/components/cart/ConfirmDialog';
import { MinimumBar } from '@/components/cart/MinimumBar';
import { api } from '@/lib/api';
import { closedCartText } from '@/lib/cart-refusal';
import { loadCatalogIndex } from '@/lib/catalog-index';
import { formatMoney } from '@/lib/format';
import { minimumState, minimumTexts } from '@/lib/minimum';
import {
  GUEST_CART_KEY,
  MAX_GUEST_QUANTITY,
  guestSubtotalMinor,
  lineKey,
  readGuestCart,
  removeGuestItem,
  setGuestQuantity,
  writeGuestCart,
  type GuestCart,
  type GuestCartItem,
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
 *
 * FEAT-041 (SPEC-041-03 points 1, 2): « Retirer », « − » at 1 and « Vider le panier » ask first;
 * below the restaurant's minimum order, a bar says what is missing and « Commander » is held back.
 */
export function GuestCartView() {
  const [cart, setCart] = useState<GuestCart | null>(null);
  const [ready, setReady] = useState(false);
  const [confirm, setConfirm] = useState<
    { kind: 'remove'; item: GuestCartItem } | { kind: 'clear' } | null
  >(null);
  /** SPEC-041-03 R1: the restaurant's public minimum, `null` while unknown (R2: nothing blocks). */
  const [minOrderMinor, setMinOrderMinor] = useState<bigint | null>(null);
  /** FEAT-051 (SPEC-051-03 R3): said before the visitor signs in to order; « Commander » stays. */
  const [availability, setAvailability] = useState<RestaurantAvailabilityStatus | undefined>();
  const restaurantId = cart?.restaurant.id ?? null;

  useEffect(() => {
    setMinOrderMinor(null);
    setAvailability(undefined);
    if (!restaurantId) return;
    let live = true;
    loadCatalogIndex(api)
      .then((catalog) => {
        const minOrder = catalog.minOrderById[restaurantId];
        if (live && minOrder) setMinOrderMinor(BigInt(minOrder.minor));
        if (live) setAvailability(catalog.availabilityById[restaurantId]);
      })
      .catch(() => {
        // R2: unknown — no bar, nothing held back.
      });
    return () => {
      live = false;
    };
  }, [restaurantId]);

  useEffect(() => {
    const read = () => setCart(readGuestCart());
    // SPEC-041-03 point 3: another tab's change shows here too, and « Retirer » never writes back the cart
    // of before (review FEAT-041 #4).
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === GUEST_CART_KEY) read();
    };
    read();
    setReady(true);
    window.addEventListener('djafat:cart-changed', read);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('djafat:cart-changed', read);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  function save(next: GuestCart | null) {
    writeGuestCart(next);
    setCart(next);
    setConfirm(null);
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

  const minimum = minimumState(guestSubtotalMinor(cart), minOrderMinor);
  const closedText = closedCartText(cart.restaurant.name, availability);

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
        {closedText && (
          <Alert tone="warning" title="Restaurant fermé">
            {closedText}
          </Alert>
        )}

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
                      onClick={() =>
                        item.quantity <= 1
                          ? setConfirm({ kind: 'remove', item })
                          : save(setGuestQuantity(cart, key, item.quantity - 1))
                      }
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
                    onClick={() => setConfirm({ kind: 'remove', item })}
                  >
                    Retirer
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>

        <Button variant="ghost" size="sm" onClick={() => setConfirm({ kind: 'clear' })}>
          Vider le panier
        </Button>
        <ConfirmDialog
          open={confirm !== null}
          title={confirm?.kind === 'clear' ? 'Vider le panier ?' : 'Retirer ce plat ?'}
          message={
            confirm?.kind === 'remove'
              ? `${lineTitle(confirm.item)} sera retiré du panier.`
              : 'Tous les plats seront retirés du panier.'
          }
          confirmLabel={confirm?.kind === 'clear' ? 'Vider' : 'Retirer'}
          onConfirm={() => {
            if (confirm?.kind === 'remove') save(removeGuestItem(cart, lineKey(confirm.item)));
            else if (confirm?.kind === 'clear') save(null);
          }}
          onClose={() => setConfirm(null)}
          returnFocus={firstControlOfMain}
        />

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

        {minimum && <MinimumBar state={minimum} currency={CURRENCY} />}
        {minimum ? (
          <Button fullWidth disabled>
            {minimumTexts(minimum, CURRENCY).missing}
          </Button>
        ) : (
          <Button fullWidth href="/compte?redirect=%2Fpanier">
            Commander
          </Button>
        )}
      </Stack>
    </Container>
  );
}
