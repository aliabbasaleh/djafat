'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Route } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { useRouter } from 'next/navigation';
import {
  ApiClientError,
  type Address,
  type Cart,
  type CartQuote,
  type Order,
  type RestaurantAvailabilityStatus,
} from '@djafat/sdk';
import type { MoneyJson } from '@djafat/types';
import { Container, Heading, Text, Stack, EmptyState, ErrorState, Skeleton, cx } from '@djafat/ui';
import { Button, Radio, Alert, Icon } from '@/components/ui-client';
import { api } from '@/lib/api';
import { isAuthenticated, clearSession } from '@/lib/auth-storage';
import { takeHandoverNotice, type HandoverOutcome } from '@/lib/cart-handover';
import {
  ORDER_FAILED,
  TOTAL_FAILED,
  cartRefusal,
  closedCartText,
  type CartRefusal,
} from '@/lib/cart-refusal';
import { serverCartSummary } from '@/lib/cart-summary';
import { loadCatalogIndex } from '@/lib/catalog-index';
import { minimumState, minimumTexts } from '@/lib/minimum';
import {
  clockSkewMs,
  nextStep,
  offlinePaymentFor,
  paymentKey,
  readMemory,
  rememberPayment,
  walletMethods,
  writeMemory,
  type CheckoutMemory,
  type NextStep,
  type PaymentChoice as Choice,
} from '@/lib/checkout';
import { formatMoney } from '@/lib/format';
import { paymentStartFailure } from '@/lib/payment-change';
import { handoverGuestCart } from '@/lib/site-cart';
import {
  RETRY_DELAYS_S,
  isTransient,
  newOrderKey,
  offlineLinks,
  offlineOrderText,
} from '@/lib/offline-order';
import { ConfirmDialog, firstControlOfMain, lineTitle } from '@/components/cart/ConfirmDialog';
import { MinimumBar } from '@/components/cart/MinimumBar';
import { CHANGE_FAILED } from '@/components/cart/useConfirmRemove';
import { TermsNotice } from '@/components/site/TermsNotice';
import { DeliverTo, deliveryAddress } from './DeliverTo';
import { GuestCartView } from './GuestCartView';
import { MobileMoneyStep } from './MobileMoneyStep';
import { PaymentChoice } from './PaymentChoice';
import { PaymentTimeUp } from './PaymentTimeUp';
import checkout from './Checkout.module.css';
import styles from './page.module.css';

/** DJAFAT's number for orders sent by WhatsApp / SMS (FEAT-017); no panel without it. */
const ORDER_NUMBER = process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] ?? '';
/** Number to call (may differ from the WhatsApp/SMS one). */
const CALL_NUMBER = process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'] || ORDER_NUMBER;
const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
/** FEAT-051 (SPEC-051-03 R3): a closed restaurant is looked at again each minute, on a fresh read. */
const CLOSED_REREAD_MS = 60_000;
const CART_CATALOG_MAX_AGE_MS = 50_000;

/** FEAT-027: a visitor's cart is the browser's (`GuestCartView`). */
type LoadState = 'loading' | 'ready' | 'error' | 'visitor';

/** FEAT-028 (SPEC-028-02): the checkout, then — once the order exists — paying it, on this page. */
type Stage =
  | { readonly kind: 'cart' }
  | {
      readonly kind: 'pay';
      readonly order: Order;
      readonly step: Exclude<NextStep, { kind: 'pay-cash' }>;
      readonly skewMs: number;
    }
  | {
      readonly kind: 'pay-failed';
      readonly order: Order;
      readonly skewMs: number;
      readonly message: string;
    }
  | { readonly kind: 'expired'; readonly order: Order };

/**
 * `/panier` — the cart, and since FEAT-028 the whole checkout (docs/22 §3, §8, §9, §17.6):
 * « Livrer à », the payment chosen before « Commander », the server's total, then paying on the
 * same page. Entirely a Client Component: cart state lives server-side keyed to the caller's token,
 * which is only readable from the browser (docs/22 §17.3). `quote()` is the one live, authoritative
 * recompute — displayed prices always come from it, never from the cart's display-only snapshot.
 *
 * FEAT-041 (SPEC-041-03 points 1, 2): « Retirer », « − » at 1 and « Vider le panier » ask first;
 * below the restaurant's minimum order, a bar says what is missing and « Commander » is held back
 * (« Il manque 500 FCFA ») — the server does not check the minimum yet (audit ORD-03).
 *
 * FEAT-051 (SPEC-051-03): a dish sold out or whose options changed is named, with « Retirer » beside
 * the sentence; a closed restaurant is said before ordering, and « Commander » waits for it to open.
 */
export default function PanierPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [stage, setStage] = useState<Stage>({ kind: 'cart' });
  const [cart, setCart] = useState<Cart | null>(null);
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [quoteRefusal, setQuoteRefusal] = useState<CartRefusal | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [orderRefusal, setOrderRefusal] = useState<CartRefusal | null>(null);
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [addressesFailed, setAddressesFailed] = useState(false);
  const [restaurant, setRestaurant] = useState<{
    name: string;
    slug: string;
    minOrder: MoneyJson | null;
    availability: RestaurantAvailabilityStatus | undefined;
  } | null>(null);
  /** FEAT-041 (SPEC-041-03 point 1): « Retirer ce plat ? », « Vider le panier ? » before the change. */
  const [confirm, setConfirm] = useState<
    { kind: 'remove'; item: Cart['items'][number] } | { kind: 'clear' } | null
  >(null);
  const [changeError, setChangeError] = useState<string | null>(null);
  // FEAT-017: one key per order attempt, kept across retries and shared with
  // the WhatsApp/SMS message, so the order is created once whatever gets through.
  const orderKey = useRef<string | null>(null);
  const [retryIn, setRetryIn] = useState<number | null>(null);
  const [offline, setOffline] = useState(false);
  const [offlinePayment, setOfflinePayment] = useState<'cash' | 'airtel'>('cash');
  /** FEAT-027 (SPEC-027-04 R4, SPEC-027-05 R4): what the last handover or « Recommander » left to say. */
  const [notice, setNotice] = useState<HandoverOutcome | null>(null);
  /** FEAT-028 (SPEC-028-01 R4): the payment chosen last time, read in the browser. */
  const [memory, setMemory] = useState<CheckoutMemory>({ payment: 'cash' });
  const [choice, setChoice] = useState<Choice>('cash');

  // SPEC-051-03 R2: on a phone « Commander » is fixed at the bottom: the refusal comes into view.
  const refusalBox = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (orderRefusal) refusalBox.current?.scrollIntoView?.({ block: 'center' });
  }, [orderRefusal]);

  useEffect(() => {
    const kept = readMemory();
    setMemory(kept);
    setChoice(kept.payment);
  }, []);

  const remember = useCallback((next: CheckoutMemory) => {
    setMemory(next);
    writeMemory(next);
  }, []);

  /** SPEC-028-01 R2: the addresses, apart, so that a failure there leaves the rest of the page. */
  const readAddresses = useCallback(async () => {
    try {
      setAddresses(await api.addresses.list());
      setAddressesFailed(false);
    } catch {
      setAddressesFailed(true);
    }
  }, []);

  /** `quiet`: a new read on coming back to the tab keeps the page on screen (SPEC-041-03-SC09). */
  const load = useCallback(
    async ({ quiet = false }: { readonly quiet?: boolean } = {}) => {
      if (!isAuthenticated()) {
        setState('visitor');
        return;
      }
      if (!quiet) setState('loading');
      try {
        try {
          // FEAT-027 (SPEC-027-04 R4): the browser's cart becomes the account's before the read.
          await handoverGuestCart();
        } catch {
          // Kept in the browser; the next read moves it (« Erreurs et cas limites »).
        }
        const kept = takeHandoverNotice();
        if (kept) setNotice(kept);
        const { cart: fetchedCart } = await api.cart.getCart();
        setCart(fetchedCart);
        if (fetchedCart && fetchedCart.items.length > 0) {
          try {
            const fetchedQuote = await api.cart.quote();
            setQuote(fetchedQuote);
            setQuoteRefusal(null);
          } catch (err) {
            setQuote(null);
            setQuoteRefusal(cartRefusal(err, fetchedCart, null, TOTAL_FAILED));
          }
        } else {
          setQuote(null);
          setQuoteRefusal(null);
        }
        setState('ready');
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          clearSession();
          router.push('/compte?redirect=%2Fpanier' as Route);
          return;
        }
        setState('error');
      }
      void readAddresses();
    },
    [router, readAddresses],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // SPEC-041-03 point 3: another tab may have changed the cart — read it again on coming back to this one
  // (review FEAT-041 #4).
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && isAuthenticated()) void load({ quiet: true });
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [load]);

  // SPEC-028-01 R2 (FEAT-028-Q02): an address chosen in the bar's « Livrer à » panel.
  useEffect(() => {
    const onChanged = () => void readAddresses();
    window.addEventListener('djafat:addresses-changed', onChanged);
    return () => window.removeEventListener('djafat:addresses-changed', onChanged);
  }, [readAddresses]);

  // SPEC-028-01 R1: the restaurant's name, from the public list (as « Mes commandes » does).
  const restaurantId = cart?.restaurantId ?? null;
  /** Its state now (`undefined`: not known); the page simply does not name it when unread. */
  const readRestaurant = useCallback(
    async (maxAgeMs: number): Promise<RestaurantAvailabilityStatus | undefined> => {
      if (!restaurantId) return undefined;
      try {
        const catalog = await loadCatalogIndex(api, maxAgeMs);
        const name = catalog.nameById[restaurantId];
        const slug = catalog.slugById[restaurantId];
        // FEAT-041 (SPEC-041-03 R1): its public minimum too.
        const minOrder = catalog.minOrderById[restaurantId] ?? null;
        const availability = catalog.availabilityById[restaurantId];
        if (name && slug) setRestaurant({ name, slug, minOrder, availability });
        return availability;
      } catch {
        return undefined;
      }
    },
    [restaurantId],
  );
  // FEAT-051 (SPEC-051-03 R3): closed, it is read again each minute and on coming back to the tab,
  // so « Commander » comes back by itself when it opens.
  const closedText = restaurant ? closedCartText(restaurant.name, restaurant.availability) : null;
  const closed = closedText !== null;
  useEffect(() => {
    void readRestaurant(CART_CATALOG_MAX_AGE_MS);
    const timer = closed
      ? setInterval(() => void readRestaurant(CART_CATALOG_MAX_AGE_MS), CLOSED_REREAD_MS)
      : null;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void readRestaurant(CART_CATALOG_MAX_AGE_MS);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [readRestaurant, closed]);

  // SPEC-028-01 R7 (FEAT-028-Q06): while the fixed bar is there, the page keeps room for it.
  const showsBar = state === 'ready' && stage.kind === 'cart' && !!cart && cart.items.length > 0;
  useEffect(() => {
    if (!showsBar) return;
    document.body.dataset['checkoutBar'] = 'on';
    return () => {
      delete document.body.dataset['checkoutBar'];
    };
  }, [showsBar]);

  const expire = useCallback(() => {
    setStage((current) =>
      current.kind === 'pay' || current.kind === 'pay-failed'
        ? { kind: 'expired', order: current.order }
        : current,
    );
  }, []);

  /**
   * SPEC-041-03 « Erreurs »: a change that fails leaves the line as it was and says so; the
   * question, if any, closes.
   */
  async function change(busyId: string, work: () => Promise<unknown>) {
    setBusyItemId(busyId);
    setChangeError(null);
    setOrderRefusal(null);
    try {
      await work();
      window.dispatchEvent(new Event('djafat:cart-changed'));
      // The page stays on screen while it reads the cart again: the focus stays on the stepper used.
      await load({ quiet: true });
    } catch {
      setChangeError(CHANGE_FAILED);
    } finally {
      setBusyItemId(null);
      setConfirm(null);
    }
  }

  const updateQuantity = (itemId: string, quantity: number) =>
    change(itemId, () => api.cart.updateItem(itemId, { quantity }));
  const removeItem = (itemId: string) => change(itemId, () => api.cart.removeItem(itemId));
  const clearCart = () => change('__clear__', () => api.cart.clear());

  /** SPEC-028-02 R1 to R7: the order exists — pay it as chosen, or show the payment step. */
  async function afterOrder(order: Order, skewMs: number) {
    let methods;
    try {
      methods = await api.payments.methodsForOrder(order.id);
    } catch {
      setStage({
        kind: 'pay-failed',
        order,
        skewMs,
        message: 'Impossible de charger les moyens de paiement',
      });
      return;
    }
    const names = walletMethods(methods).map((m) => m.displayName);
    const step = nextStep(choice, methods);
    if (step.kind === 'pay-cash') {
      try {
        await api.payments.create(paymentKey(order.id, step.method.providerCode), {
          orderId: order.id,
          providerCode: step.method.providerCode,
          methodCode: step.method.methodCode,
        });
        remember(rememberPayment(memory, 'cash', undefined, names));
        router.push(`/commandes/${order.id}` as Route);
      } catch (err) {
        if (err instanceof ApiClientError && err.code === 'COD_LIMIT') {
          // R6, FEAT-028-Q05: the rule changed between the read and the payment.
          const wallets = walletMethods(methods);
          setStage({
            kind: 'pay',
            order,
            skewMs,
            step:
              wallets.length > 0
                ? { kind: 'mobile-money', wallets, cashRefused: true, cash: null }
                : { kind: 'no-method' },
          });
          return;
        }
        // FEAT-051 (audit FE-23): said in French, or the order moved on meanwhile (paid, expired).
        const failure = await paymentStartFailure(order.id, err);
        if (failure.kind === 'paid') router.push(`/commandes/${order.id}` as Route);
        else if (failure.kind === 'expired') setStage({ kind: 'expired', order });
        else setStage({ kind: 'pay-failed', order, skewMs, message: failure.message });
      }
      return;
    }
    if (names.length > 0) remember({ ...memory, operators: names });
    setStage({ kind: 'pay', order, skewMs, step });
  }

  /** When ordering, `NOT_FOUND` is the address or the restaurant: the cart's total knows which. */
  const restaurantGone = () =>
    api.cart.quote().then(
      () => false,
      (err: unknown) => err instanceof ApiClientError && err.code === 'NOT_FOUND',
    );

  async function placeOrder() {
    setOrderRefusal(null);
    setOffline(false);
    setOrdering(true);
    orderKey.current ??= newOrderKey();
    const key = orderKey.current;
    const address = deliveryAddress(addresses);
    try {
      for (let attempt = 0; ; attempt += 1) {
        try {
          const { order } = await api.orders.create(key, address?.id);
          const skewMs = clockSkewMs(order.createdAt, Date.now());
          orderKey.current = null;
          window.dispatchEvent(new Event('djafat:cart-changed'));
          await afterOrder(order, skewMs);
          return;
        } catch (err) {
          const wait = RETRY_DELAYS_S[attempt];
          if (!isTransient(err) || wait === undefined) throw err;
          setRetryIn(wait);
          await sleep(wait);
          setRetryIn(null);
        }
      }
    } catch (err) {
      if (isTransient(err)) {
        setOfflinePayment(offlinePaymentFor(choice)); // SPEC-028-02 R11
        setOffline(true); // same key: "Commander" again, or send it by message
        return;
      }
      orderKey.current = null;
      const code = err instanceof ApiClientError ? err.code : null;
      if (code === 'NOT_FOUND' && !(await restaurantGone())) {
        setOrderRefusal({
          message: 'Cette adresse n’existe plus — choisissez-en une autre.',
          itemId: null,
        });
        void readAddresses();
        return;
      }
      // FEAT-051 (SPEC-051-03 R3): it closed meanwhile — the page says so above, and on the button.
      if (code === 'RESTAURANT_CLOSED') {
        const now = await readRestaurant(0);
        if (closedCartText(null, now) !== null) return;
      }
      setOrderRefusal(cartRefusal(err, cart, restaurant?.name ?? null, ORDER_FAILED));
      // A dish sold out, a cart changed in another tab: the rest of the page follows.
      void load({ quiet: true });
    } finally {
      setRetryIn(null);
      setOrdering(false);
    }
  }

  if (state === 'visitor') return <GuestCartView />;

  if (stage.kind === 'pay') {
    const order = stage.order;
    return (
      <MobileMoneyStep
        order={order}
        step={stage.step}
        skewMs={stage.skewMs}
        memory={memory}
        onRemember={remember}
        onPaid={() => router.push(`/commandes/${order.id}` as Route)}
        onExpired={expire}
      />
    );
  }

  if (stage.kind === 'pay-failed') {
    const { order, skewMs, message } = stage;
    return (
      <Container as="main" maxWidth={640} className={cx(checkout['main'])}>
        <p className={checkout['kicker']}>Commande {order.code}</p>
        <Heading level={1}>Payez votre commande</Heading>
        <Alert tone="danger">{message}</Alert>
        <div className={checkout['actions']}>
          <Button fullWidth onClick={() => void afterOrder(order, skewMs)}>
            Réessayer
          </Button>
          <Button fullWidth variant="secondary" href={`/commandes/${order.id}`}>
            Voir la commande
          </Button>
        </div>
      </Container>
    );
  }

  if (stage.kind === 'expired') {
    return (
      <PaymentTimeUp
        order={stage.order}
        onReordered={() => {
          setStage({ kind: 'cart' });
          void load();
        }}
      />
    );
  }

  if (state === 'loading') {
    return (
      <Container
        as="main"
        className={cx(styles['main'])}
        aria-busy="true"
        aria-label="Chargement du panier"
      >
        <Skeleton width={160} height={28} />
        <Skeleton height={80} radius="12px" className={cx(styles['skeletonRow'])} />
        <Skeleton height={80} radius="12px" className={cx(styles['skeletonRow'])} />
      </Container>
    );
  }

  if (state === 'error') {
    return (
      <Container as="main" className={cx(styles['main'])}>
        <ErrorState
          title="Impossible de charger votre panier"
          action={<Button onClick={() => void load()}>Réessayer</Button>}
        />
      </Container>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Container as="main" className={cx(styles['main'])}>
        <CartNotice notice={notice} />
        <EmptyState
          icon={<Icon name="shopping-bag" size={24} />}
          title="Votre panier est vide"
          message="Parcourez les restaurants pour commencer une commande."
          action={<Button href="/restaurants">Découvrir les restaurants</Button>}
        />
      </Container>
    );
  }

  const lineByItemId = new Map((quote?.lines ?? []).map((line) => [line.cartItemId, line]));
  // FEAT-041 (SPEC-041-03 point 2, R1, R2): the dishes' subtotal against the restaurant's minimum;
  // nothing is held back while the minimum is unknown.
  const subtotalMinor = quote ? BigInt(quote.subtotal.minor) : serverCartSummary(cart).totalMinor;
  const currency = quote?.currency ?? cart.currency ?? 'XAF';
  const minimum = minimumState(
    subtotalMinor,
    restaurant?.minOrder ? BigInt(restaurant.minOrder.minor) : null,
  );
  const address = deliveryAddress(addresses);
  const blocked = closed
    ? 'Le restaurant est fermé pour le moment.'
    : addressesFailed
      ? 'Impossible de charger vos adresses.'
      : addresses !== null && !address
        ? 'Ajoutez une adresse de livraison pour commander.'
        : !quote
          ? quoteRefusal?.itemId
            ? 'Un plat du panier est à revoir.'
            : 'Le total n’est pas disponible pour le moment.'
          : null;
  const faultyId = orderRefusal?.itemId ?? quoteRefusal?.itemId ?? null;
  /** SPEC-051-03 R2: the way out beside the sentence — the same question as the line's « Retirer ». */
  const wayOut = (refusal: CartRefusal) => {
    const item = cart.items.find((i) => i.id === refusal.itemId);
    return item ? (
      <Button variant="secondary" onClick={() => setConfirm({ kind: 'remove', item })}>
        Retirer {item.name}
      </Button>
    ) : undefined;
  };

  return (
    <Container as="main" maxWidth={1120} className={cx(checkout['main'])}>
      <div className={checkout['layout']}>
        <div className={checkout['primary']}>
          <Heading level={1}>Mon panier</Heading>
          <CartNotice notice={notice} />
          {restaurant && (
            <Link
              href={`/restaurants/${restaurant.slug}` as Route}
              className={cx(styles['restaurantLink'])}
            >
              <Icon name="store" size={20} />
              {restaurant.name}
            </Link>
          )}
          {closedText && (
            <Alert tone="warning" title="Restaurant fermé">
              {closedText}
            </Alert>
          )}
          {/* Refused on « Commander » for the same reason: said once, beside the button. */}
          {quoteRefusal && quoteRefusal.message !== orderRefusal?.message && (
            <ErrorState
              title="Total indisponible"
              message={quoteRefusal.message}
              action={wayOut(quoteRefusal)}
            />
          )}

          <ul className={cx(styles['items'])}>
            {cart.items.map((item) => {
              const line = lineByItemId.get(item.id);
              const isBusy = busyItemId === item.id;
              return (
                <li key={item.id} className={cx(styles['item'])}>
                  <div className={cx(styles['itemHeader'])}>
                    <Text weight="bold">{item.name}</Text>
                    <Text weight="bold" tone="brand">
                      {formatMoney(line ? line.lineTotal : item.unitPrice)}
                    </Text>
                  </div>
                  {item.options.length > 0 && (
                    <Text size="small" tone="secondary">
                      {item.options.map((o) => o.name).join(', ')}
                    </Text>
                  )}
                  {item.id === faultyId && (
                    <p className={cx(styles['itemFault'])}>
                      <Icon name="circle-alert" size={16} /> À retirer pour commander
                    </p>
                  )}
                  <div className={cx(styles['itemFooter'])}>
                    <div className={cx(styles['stepper'])}>
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Diminuer la quantité de ${item.name}`}
                        disabled={isBusy}
                        onClick={() =>
                          item.quantity <= 1
                            ? setConfirm({ kind: 'remove', item })
                            : void updateQuantity(item.id, item.quantity - 1)
                        }
                      >
                        −
                      </Button>
                      <span className={cx(styles['quantityValue'])}>{item.quantity}</span>
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Augmenter la quantité de ${item.name}`}
                        disabled={isBusy}
                        onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                      >
                        +
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setConfirm({ kind: 'remove', item })}
                    >
                      Retirer
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          {changeError && <Alert tone="danger">{changeError}</Alert>}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirm({ kind: 'clear' })}
            disabled={busyItemId !== null}
          >
            Vider le panier
          </Button>
          <ConfirmDialog
            open={confirm !== null}
            title={confirm?.kind === 'clear' ? 'Vider le panier ?' : 'Retirer ce plat ?'}
            message={
              confirm?.kind === 'remove'
                ? `${lineTitle({
                    name: confirm.item.name,
                    optionNames: confirm.item.options.map((option) => option.name),
                  })} sera retiré du panier.`
                : 'Tous les plats seront retirés du panier.'
            }
            confirmLabel={confirm?.kind === 'clear' ? 'Vider' : 'Retirer'}
            busy={busyItemId !== null}
            onConfirm={() => {
              if (confirm?.kind === 'remove') void removeItem(confirm.item.id);
              else if (confirm?.kind === 'clear') void clearCart();
            }}
            onClose={() => setConfirm(null)}
            returnFocus={firstControlOfMain}
          />

          <DeliverTo
            addresses={addresses}
            failed={addressesFailed}
            onRetry={() => void readAddresses()}
          />
          <PaymentChoice value={choice} memory={memory} onChange={setChoice} />

          {orderRefusal && (
            <div ref={refusalBox}>
              <ErrorState
                title="Commande impossible"
                message={orderRefusal.message}
                action={wayOut(orderRefusal)}
              />
            </div>
          )}
          {retryIn !== null && (
            <Alert tone="info">Connexion instable — nouvel essai dans {retryIn} s…</Alert>
          )}
          {offline && (
            <OfflinePanel
              text={
                orderKey.current && address
                  ? offlineOrderText(cart, address.id, offlinePayment, orderKey.current)
                  : null
              }
              payment={offlinePayment}
              onPayment={setOfflinePayment}
            />
          )}
        </div>

        <aside className={checkout['side']} aria-labelledby="recapitulatif">
          <section className={checkout['section']}>
            <h2 id="recapitulatif" className={checkout['sectionTitle']}>
              Récapitulatif
            </h2>
            {quote && (
              <div className={checkout['card']}>
                <div className={checkout['summaryRow']}>
                  <span>Sous-total</span>
                  <span>{formatMoney(quote.subtotal)}</span>
                </div>
                <div className={checkout['summaryRow']}>
                  <span>Frais de livraison</span>
                  <span>{formatMoney(quote.deliveryFee)}</span>
                </div>
                <div className={cx(checkout['summaryRow'], checkout['summaryTotal'])}>
                  <span>Total</span>
                  <span>{formatMoney(quote.total)}</span>
                </div>
              </div>
            )}
          </section>
          {minimum && <MinimumBar state={minimum} currency={currency} />}
          {blocked && <p className={checkout['reason']}>{blocked}</p>}
          <div className={checkout['orderBar']}>
            <span className={checkout['orderBarTotal']}>
              <small>Total</small>
              <strong>{quote ? formatMoney(quote.total) : '—'}</strong>
            </span>
            <span className={checkout['orderBarButton']}>
              <Button
                fullWidth
                loading={ordering}
                disabled={blocked !== null || minimum !== null || ordering}
                onClick={() => void placeOrder()}
              >
                {ordering
                  ? 'Un instant…'
                  : closed
                    ? 'Restaurant fermé'
                    : minimum
                      ? minimumTexts(minimum, currency).missing
                      : offline
                        ? 'Réessayer l’envoi par Internet'
                        : 'Commander'}
              </Button>
            </span>
            <TermsNotice act="order" className={checkout['orderBarTerms']} />
          </div>
        </aside>
      </div>
    </Container>
  );
}

/** FEAT-027 (SPEC-027-04 R4): « Votre panier précédent a été remplacé », « Plus proposés : Frites ». */
function CartNotice({ notice }: { notice: HandoverOutcome | null }) {
  if (!notice || (!notice.replaced && notice.missing.length === 0)) return null;
  return (
    <Alert tone="info">
      {notice.replaced && (
        <span className={cx(styles['noticeLine'])}>Votre panier précédent a été remplacé</span>
      )}
      {notice.missing.length > 0 && (
        <span className={cx(styles['noticeLine'])}>
          Plus proposés : {notice.missing.join(', ')}
        </span>
      )}
    </Alert>
  );
}

/** FEAT-017 — the order by WhatsApp or SMS, or a call, when the data connection is down. */
function OfflinePanel({
  text,
  payment,
  onPayment,
}: {
  text: string | null;
  payment: 'cash' | 'airtel';
  onPayment: (p: 'cash' | 'airtel') => void;
}) {
  const links = text && ORDER_NUMBER ? offlineLinks(ORDER_NUMBER, text, CALL_NUMBER) : null;
  return (
    <section className={cx(styles['offlinePanel'])} aria-label="Commander par message">
      <Text weight="bold">Pas de connexion Internet ?</Text>
      <Text size="small" tone="secondary">
        Envoyez la même commande par message : vous recevez la réponse avec le numéro de commande et
        le code à donner au livreur. Elle ne sera jamais passée deux fois.
      </Text>
      <Stack gap="xs">
        <Radio
          name="offline-payment"
          label="Espèces à la livraison"
          checked={payment === 'cash'}
          onChange={() => onPayment('cash')}
        />
        <Radio
          name="offline-payment"
          label="Airtel Money"
          checked={payment === 'airtel'}
          onChange={() => onPayment('airtel')}
        />
      </Stack>
      {links ? (
        <div className={cx(styles['offlineActions'])}>
          <Button href={links.whatsapp} fullWidth>
            Envoyer par WhatsApp
          </Button>
          <Button href={links.sms} variant="secondary" fullWidth>
            Envoyer par SMS
          </Button>
          <Button href={links.call} variant="ghost" fullWidth>
            Appeler DJAFAT
          </Button>
        </div>
      ) : (
        <Alert tone="warning">Réessayez dans un instant.</Alert>
      )}
    </section>
  );
}
