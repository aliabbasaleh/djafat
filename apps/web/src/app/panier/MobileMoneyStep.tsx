'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError, type Order, type Payment, type PaymentMethodOption } from '@djafat/sdk';
import { Container, Heading, cx } from '@djafat/ui';
import { Alert, Button, Icon, Input } from '@/components/ui-client';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth-storage';
import {
  firstOperator,
  paymentKey,
  rememberPayment,
  secondsLeft,
  timeLeftText,
  type CheckoutMemory,
  type NextStep,
} from '@/lib/checkout';
import { formatMoney } from '@/lib/format';
import { useRoomRealtime } from '@/lib/realtime';
import styles from './Checkout.module.css';

type PayStep = Exclude<NextStep, { kind: 'pay-cash' }>;

interface Props {
  readonly order: Order;
  readonly step: PayStep;
  /** FEAT-028-Q04: the phone's clock against the server's. */
  readonly skewMs: number;
  readonly memory: CheckoutMemory;
  readonly onRemember: (memory: CheckoutMemory) => void;
  /** The order is paid (or on its way): its page opens. */
  readonly onPaid: () => void;
  /** SPEC-028-02 R9. */
  readonly onExpired: () => void;
}

const PAYMENT_FAILED = 'Le paiement n’a pas pu être lancé. Réessayez dans un instant.';

/**
 * FEAT-028 (SPEC-028-02 R3 to R8, R12): « Payez votre commande », right after « Commander » on the
 * same page — the time left on the order's 15 minutes, the order's operators, the server's
 * instructions, « J'ai payé », and another way to pay. Every amount and instruction comes from the
 * server.
 */
export function MobileMoneyStep({
  order,
  step,
  skewMs,
  memory,
  onRemember,
  onPaid,
  onExpired,
}: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [left, setLeft] = useState(() => secondsLeft(order.expiresAt ?? '', Date.now(), skewMs));
  const wallets = step.kind === 'mobile-money' ? step.wallets : [];
  const cash = step.kind === 'no-method' ? null : step.cash;
  const [operator, setOperator] = useState<PaymentMethodOption | null>(() =>
    firstOperator(wallets, memory.operator),
  );
  const [payments, setPayments] = useState<Readonly<Record<string, Payment>>>({});
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [ref, setRef] = useState('');
  const [payerPhone, setPayerPhone] = useState(getStoredUser()?.phone ?? '');
  const [claiming, setClaiming] = useState(false);
  const [claimInfo, setClaimInfo] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false);
  const [payingCash, setPayingCash] = useState(false);

  // R12: the step's title has the focus when it appears.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  // R3, R9: the time left, every second; at 0 the order has expired.
  useEffect(() => {
    if (!order.expiresAt) return;
    const tick = () => {
      const s = secondsLeft(order.expiresAt ?? '', Date.now(), skewMs);
      setLeft(s);
      if (s <= 0) onExpired();
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [order.expiresAt, skewMs, onExpired]);

  // R5: paid meanwhile (DJAFAT saw the transfer) — the order's page opens; expired — R9.
  const reread = useCallback(async () => {
    try {
      const fresh = await api.orders.get(order.id);
      if (fresh.status === 'expired') onExpired();
      else if (fresh.status !== 'awaiting_payment') onPaid();
    } catch {
      // The step stays; the next nudge reads again.
    }
  }, [order.id, onExpired, onPaid]);
  useRoomRealtime(`order:${order.id}`, reread);

  // R4: the checked operator's payment (one per order and operator) and its instructions. Started
  // once per operator: the key replays the same payment anyway, the ref spares the extra call.
  const started = useRef(new Set<string>());
  const startPayment = useCallback(
    async (wallet: PaymentMethodOption) => {
      if (started.current.has(wallet.providerCode)) return;
      started.current.add(wallet.providerCode);
      setStarting(true);
      setStartError(null);
      try {
        const { payment } = await api.payments.create(paymentKey(order.id, wallet.providerCode), {
          orderId: order.id,
          providerCode: wallet.providerCode,
          methodCode: wallet.methodCode,
        });
        setPayments((all) => ({ ...all, [wallet.providerCode]: payment }));
        onRemember(
          rememberPayment(
            memory,
            'mobile_money',
            wallet.providerCode,
            step.kind === 'mobile-money' ? step.wallets.map((w) => w.displayName) : undefined,
          ),
        );
      } catch (err) {
        started.current.delete(wallet.providerCode); // « Réessayer » may start it again
        setStartError(err instanceof ApiClientError ? err.message : PAYMENT_FAILED);
      } finally {
        setStarting(false);
      }
    },
    [order.id, memory, step, onRemember],
  );

  const [initialOperator] = useState(operator);
  useEffect(() => {
    if (initialOperator) void startPayment(initialOperator);
  }, [initialOperator, startPayment]);

  function chooseOperator(wallet: PaymentMethodOption) {
    setOperator(wallet);
    setClaimInfo(null);
    setClaimError(null);
    // R10: the operator remembered is the one checked last, its payment new or replayed.
    onRemember(
      rememberPayment(
        memory,
        'mobile_money',
        wallet.providerCode,
        step.kind === 'mobile-money' ? step.wallets.map((w) => w.displayName) : undefined,
      ),
    );
    void startPayment(wallet);
  }

  const payment = operator ? payments[operator.providerCode] : undefined;

  async function claim() {
    if (!payment) return;
    setClaiming(true);
    setClaimError(null);
    try {
      const res = await api.payments.claimTransfer(payment.id, {
        ...(ref.trim() ? { transactionRef: ref.trim() } : {}),
        ...(payerPhone.trim() ? { payerPhone: payerPhone.trim() } : {}),
      });
      if (res.outcome === 'paid') {
        setClaimInfo(null);
        onPaid();
      } else if (res.outcome === 'amount_mismatch') {
        setClaimError('Le montant reçu ne correspond pas au total. Contactez le support DJAFAT.');
      } else {
        setClaimInfo(
          'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert.',
        );
      }
    } catch (err) {
      setClaimError(
        err instanceof ApiClientError ? err.message : 'Vérification impossible pour le moment.',
      );
    } finally {
      setClaiming(false);
    }
  }

  /** R7, R8: pay on delivery instead. */
  async function payCash(method: PaymentMethodOption) {
    setPayingCash(true);
    setStartError(null);
    try {
      await api.payments.create(paymentKey(order.id, method.providerCode), {
        orderId: order.id,
        providerCode: method.providerCode,
        methodCode: method.methodCode,
      });
      onRemember(
        rememberPayment(
          memory,
          'cash',
          undefined,
          wallets.map((w) => w.displayName),
        ),
      );
      onPaid();
    } catch (err) {
      setStartError(err instanceof ApiClientError ? err.message : PAYMENT_FAILED);
    } finally {
      setPayingCash(false);
    }
  }

  const total = formatMoney(order.total);

  return (
    <Container as="main" maxWidth={640} className={cx(styles['main'])}>
      <p className={styles['kicker']}>Commande {order.code}</p>
      <Heading level={1}>
        <span ref={titleRef} tabIndex={-1} className={styles['focusTarget']}>
          Payez votre commande
        </span>
      </Heading>
      {order.expiresAt && (
        <p className={styles['timeLeft']} role="timer" aria-live="off">
          <Icon name="clock" size={16} />
          {timeLeftText(left)}
        </p>
      )}

      {step.kind === 'mobile-money' && step.cashRefused && (
        <Alert
          tone="warning"
          title="Le paiement à la livraison n’est pas possible pour cette commande."
        >
          Payez par mobile money : elle part au restaurant dès que DJAFAT a reçu le transfert.
        </Alert>
      )}

      {step.kind === 'no-mobile-money' && (
        <div className={styles['card']}>
          <Alert tone="warning">Le mobile money n’est pas disponible pour cette commande.</Alert>
          <Button fullWidth loading={payingCash} onClick={() => void payCash(step.cash)}>
            Payer en espèces à la livraison
          </Button>
          {startError && <Alert tone="danger">{startError}</Alert>}
        </div>
      )}

      {step.kind === 'no-method' && (
        <Alert tone="danger">Aucun moyen de paiement n’est disponible pour cette commande.</Alert>
      )}

      {step.kind === 'mobile-money' && (
        <section className={styles['card']} aria-labelledby="payer-mobile-money">
          <h2 id="payer-mobile-money" className={styles['cardTitle']}>
            Payez {total} par mobile money
          </h2>
          <fieldset className={styles['operators']}>
            <legend className={styles['visuallyHidden']}>Opérateur</legend>
            {wallets.map((wallet) => (
              <label
                key={wallet.providerCode}
                className={cx(
                  styles['operator'],
                  operator?.providerCode === wallet.providerCode && styles['operatorOn'],
                )}
              >
                <input
                  type="radio"
                  name="operateur"
                  className={styles['operatorInput']}
                  checked={operator?.providerCode === wallet.providerCode}
                  onChange={() => chooseOperator(wallet)}
                />
                {wallet.displayName}
              </label>
            ))}
          </fieldset>

          {starting && !payment && <p className={styles['muted']}>Un instant…</p>}
          {startError && (
            <Alert tone="danger">
              {startError}{' '}
              {operator && (
                <button
                  type="button"
                  className={styles['linkButton']}
                  onClick={() => void startPayment(operator)}
                >
                  Réessayer
                </button>
              )}
            </Alert>
          )}
          {payment?.action?.instructions && (
            <p className={styles['instructions']}>{payment.action.instructions}</p>
          )}

          <Input
            label="Numéro de transaction (dans le SMS de l’opérateur)"
            placeholder="ex. CI251107.1432.A81234"
            value={ref}
            onChange={(event) => setRef(event.target.value)}
          />
          <Input
            label="Numéro qui a payé"
            helpText="Si vous avez payé depuis un autre téléphone, indiquez ce numéro."
            value={payerPhone}
            onChange={(event) => setPayerPhone(event.target.value)}
          />
          {claimError && <Alert tone="danger">{claimError}</Alert>}
          {claimInfo && <Alert tone="info">{claimInfo}</Alert>}
          <Button
            fullWidth
            loading={claiming}
            disabled={!payment || claiming}
            onClick={() => void claim()}
          >
            J’ai payé
          </Button>
          <p className={styles['muted']}>
            Votre commande part au restaurant dès que DJAFAT a reçu le transfert.
          </p>
        </section>
      )}

      {step.kind === 'mobile-money' && (cash || wallets.length > 1) && (
        <div className={styles['others']}>
          {!showOthers ? (
            <button
              type="button"
              className={styles['linkButton']}
              onClick={() => setShowOthers(true)}
            >
              Choisir un autre moyen de paiement
            </button>
          ) : (
            <div className={styles['card']} role="group" aria-label="Autres moyens de paiement">
              {cash && (
                <Button
                  variant="secondary"
                  fullWidth
                  loading={payingCash}
                  onClick={() => void payCash(cash)}
                >
                  Espèces à la livraison
                </Button>
              )}
              {wallets
                .filter((wallet) => wallet.providerCode !== operator?.providerCode)
                .map((wallet) => (
                  <Button
                    key={wallet.providerCode}
                    variant="secondary"
                    fullWidth
                    onClick={() => {
                      chooseOperator(wallet);
                      setShowOthers(false);
                    }}
                  >
                    {wallet.displayName}
                  </Button>
                ))}
            </div>
          )}
        </div>
      )}
    </Container>
  );
}
