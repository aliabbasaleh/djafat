'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { type Order, type Payment, type PaymentMethodOption } from '@djafat/sdk';
import { Container, Heading, cx } from '@djafat/ui';
import { Alert, Button, Icon, Input } from '@/components/ui-client';
import { ConfirmDialog } from '@/components/cart/ConfirmDialog';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth-storage';
import {
  cashMethod,
  firstOperator,
  paymentKey,
  rememberPayment,
  secondsLeft,
  timeLeftText,
  walletMethods,
  type CheckoutMemory,
  type NextStep,
} from '@/lib/checkout';
import { formatMoney } from '@/lib/format';
import {
  CHANGE_CONFIRM,
  CHANGE_LINK,
  CHANGE_STOPPED,
  CLAIM_MISMATCH,
  CHANGE_TEXT,
  CHANGE_TITLE,
  PAYMENT_GONE,
  cancelKey,
  changePaymentMethod,
  claimFailure,
  newKey,
  paymentStartFailure,
  stoppedChange,
  type StoppedChange,
} from '@/lib/payment-change';
import {
  PAYMENTS_KEY,
  cancellablePayments,
  countChange,
  forgetPayments,
  markClaimed,
  orderClaim,
  orderClaimed,
  orderPayments,
  paymentClaim,
  rememberWalletPayment,
  rememberedPaymentIds,
  type ClaimOutcome,
  type StartedPayment,
} from '@/lib/payment-memory';
import { useRoomRealtime } from '@/lib/realtime';
import styles from './Checkout.module.css';

type PayStep = Exclude<NextStep, { kind: 'pay-cash' }>;

const VERIFYING =
  'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert.';
/** UI (FEAT-045-Q35): « Espèces à la livraison » among the choices — it leaves once declared paid. */
const CASH_CHOICE = 'payer-especes';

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

/** SPEC-045-02 R1, FEAT-045-Q34: what « J'ai payé »'s answer says — the transfer checked, or the support. */
function ClaimSentence({ outcome }: { outcome: ClaimOutcome }) {
  return outcome === 'amount_mismatch' ? (
    <Alert tone="danger">{CLAIM_MISMATCH}</Alert>
  ) : (
    <Alert tone="info">{VERIFYING}</Alert>
  );
}

/** The methods proposed after « Payer autrement » (SPEC-045-02 R3), read again from the server. */
interface FreshMethods {
  readonly wallets: PaymentMethodOption[];
  readonly cash: PaymentMethodOption | null;
}

/**
 * FEAT-028 (SPEC-028-02 R3 to R8, R12): « Payez votre commande », right after « Commander » on the
 * same page — the time left on the order's 15 minutes, the order's operators, the server's
 * instructions, « J'ai payé », and another way to pay. Every amount and instruction comes from the
 * server.
 *
 * FEAT-045 (SPEC-045-02, F-06): « Choisir un autre moyen de paiement » warns first, cancels the
 * order's mobile money payments still waiting, then proposes the methods the order allows now.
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
  /** SPEC-045-02 R3: after « Payer autrement », the methods read again replace the first ones. */
  const [fresh, setFresh] = useState<FreshMethods | null>(null);
  const wallets = fresh ? fresh.wallets : step.kind === 'mobile-money' ? step.wallets : [];
  const cash = fresh ? fresh.cash : step.kind === 'no-method' ? null : step.cash;
  const [operator, setOperator] = useState<PaymentMethodOption | null>(() =>
    firstOperator(wallets, memory.operator),
  );
  const [payments, setPayments] = useState<Readonly<Record<string, Payment>>>({});
  /** R1 v3 (review FEAT-045 2.4): the payments being created — every one, not the first to answer. */
  const [starting, setStarting] = useState(0);
  const [startError, setStartError] = useState<string | null>(null);
  const [ref, setRef] = useState('');
  const [payerPhone, setPayerPhone] = useState(getStoredUser()?.phone ?? '');
  const [claiming, setClaiming] = useState(false);
  /** R1, FEAT-045-Q34: « J'ai payé »'s answer said on the payment shown (none on a later one). */
  const [claimInfo, setClaimInfo] = useState<ClaimOutcome | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [payingCash, setPayingCash] = useState(false);
  /** SPEC-045-02: the warning, the change running, its failure, the methods to choose again. */
  const [asking, setAsking] = useState(false);
  const [changing, setChanging] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  /** SPEC-045-02 v3 (review FEAT-045 2.3, M3): why the methods are proposed again. */
  const [changeInfo, setChangeInfo] = useState<string | null>(null);
  /**
   * R1: « J'ai payé » answered « en attente » or « montant différent » for one of the order's
   * payments — the money was sent (review FEAT-045 #2: in this browser before, too). FEAT-045-Q34:
   * and how it was answered.
   */
  const [claimedAs, setClaimedAs] = useState<ClaimOutcome | null>(() => orderClaim(order.id));
  const claimed = claimedAs !== null;
  /** R5: the changes already made for this order in this browser, for the next payment's key. */
  const [changesBefore] = useState(() => orderPayments(order.id).changes);
  const changes = useRef(changesBefore);
  /** R5: the cancel keys of one attempt, kept for its retries. */
  const attempt = useRef<string | null>(null);
  /** R10 v3 (review FEAT-045 2.3): what the failed attempts of the open window sent. */
  const stopped = useRef<StoppedChange | null>(null);
  /** R7, R10 v3: cancels without a clear answer, sent again by the next change (storage refused). */
  const unsure = useRef<string[]>([]);
  /** v3 (review FEAT-045 M3): the payments this step saw in the memory — the only ones it drops. */
  const seen = useRef(new Set<string>());
  /** R9: one change at a time, even before the button shows that it is busy. */
  const running = useRef(false);
  /** SPEC-045-02 UI: where the focus goes once the change is done (its link has gone). */
  const choiceTitle = useRef<HTMLHeadingElement>(null);
  /**
   * UI v3 (review FEAT-045 M2): « Vérification en cours… », then the card's title — where the focus
   * goes when the link leaves because « J'ai payé » was answered in another tab.
   */
  const claimNotice = useRef<HTMLDivElement>(null);
  const payTitle = useRef<HTMLHeadingElement>(null);
  const changeLink = useRef<HTMLButtonElement>(null);
  /** UI v3 (review FEAT-045 M2, M3): where a focus lost with what left the step goes, once drawn. */
  const refocus = useRef<(() => HTMLElement | null) | null>(null);
  /** UI v3 (FEAT-045-Q34): the payment's card — a focus inside it (or on its link) leaves with it. */
  const payCard = useRef<HTMLElement>(null);

  // R12: the step's title has the focus when it appears.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  // UI v3 (review FEAT-045 M2, M3): a view changed by itself (another tab, « J'ai payé » there) —
  // the focus that left with the link or the payment goes to its new place; any other stays put.
  useEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    target()?.focus();
  });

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
  /** SPEC-045-02 R7: each operator's payment as remembered, to move it back to the end. */
  const startedPayments = useRef(new Map<string, StartedPayment>());
  const remember = useCallback(
    (wallet: PaymentMethodOption, kept: StartedPayment) => {
      rememberWalletPayment(wallet, kept);
      // v3 (review FEAT-045 M3): a payment the memory could not keep is never dropped later.
      if (rememberedPaymentIds(order.id)?.has(kept.id)) seen.current.add(kept.id);
    },
    [order.id],
  );
  const startPayment = useCallback(
    async (wallet: PaymentMethodOption) => {
      if (started.current.has(wallet.providerCode)) {
        // R7, R8 (review FEAT-045 #3): checked again, its payment is again the one shown last.
        const before = startedPayments.current.get(wallet.providerCode);
        if (before) remember(wallet, before);
        return;
      }
      started.current.add(wallet.providerCode);
      setStarting((n) => n + 1);
      setStartError(null);
      try {
        const key = paymentKey(order.id, wallet.providerCode, changes.current);
        const request = {
          orderId: order.id,
          providerCode: wallet.providerCode,
          methodCode: wallet.methodCode,
        };
        const { payment } = await api.payments.create(key, request);
        setPayments((all) => ({ ...all, [wallet.providerCode]: payment }));
        // SPEC-045-02 R7: remembered, to be cancelled if she pays another way.
        const kept = { id: payment.id, providerCode: wallet.providerCode, key, request };
        startedPayments.current.set(wallet.providerCode, kept);
        remember(wallet, kept);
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
        // SPEC-045-02 R10: in French; an order paid or expired meanwhile is followed.
        const failure = await paymentStartFailure(order.id, err);
        if (failure.kind === 'paid') onPaid();
        else if (failure.kind === 'expired') onExpired();
        else setStartError(failure.message);
      } finally {
        setStarting((n) => n - 1);
      }
    },
    [order.id, memory, step, remember, onRemember, onPaid, onExpired],
  );

  const [initialOperator] = useState(operator);
  /** Once: after « Payer autrement » the started operators are forgotten, not this first one. */
  const initialStarted = useRef(false);
  useEffect(() => {
    if (initialStarted.current || !initialOperator) return;
    initialStarted.current = true;
    void startPayment(initialOperator);
  }, [initialOperator, startPayment]);

  function chooseOperator(wallet: PaymentMethodOption) {
    setOperator(wallet);
    // FEAT-045-Q35: checked again, a payment whose « J'ai payé » was answered says its answer again.
    setClaimInfo(paymentClaim(order.id, payments[wallet.providerCode]?.id));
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
      } else {
        // SPEC-045-02 R1: the money was sent — no more « Choisir un autre moyen de paiement ».
        setClaimedAs(res.outcome);
        markClaimed(order.id, payment.id, Date.now(), res.outcome);
        setClaimInfo(res.outcome);
      }
    } catch (err) {
      setClaimError(claimFailure(err)); // R10 v3: a payment no longer waiting, said in French
    } finally {
      setClaiming(false);
    }
  }

  /**
   * R1 v3 (review FEAT-045 M2): « J'ai payé » answered, in another tab of this browser too.
   * `linkFocused`: the link that goes had the focus — it moves to « Vérification en cours… » (UI v3).
   */
  function showClaimed(linkFocused = false) {
    // UI (FEAT-045-Q35): « Espèces à la livraison » leaves too — a focus on it goes to the title.
    const cashFocused = document.activeElement?.id === CASH_CHOICE;
    const outcome = orderClaim(order.id) ?? 'pending';
    setClaimedAs(outcome);
    setClaimError(null); // FEAT-045-Q34: an earlier failure no longer stands next to it
    setClaimInfo(outcome);
    if (linkFocused) refocus.current = () => claimNotice.current ?? payTitle.current;
    else if (cashFocused) refocus.current = () => choiceTitle.current;
  }

  /** UI v3 (FEAT-045-Q34): the focus is in the payment's card or on its link, about to leave. */
  function focusInPayment(): boolean {
    const active = document.activeElement;
    if (active === null || active === document.body) return false;
    return active === changeLink.current || (payCard.current?.contains(active) ?? false);
  }

  /**
   * v3 (review FEAT-045 2.3, M3): payments perhaps cancelled, or no longer waiting, leave the step —
   * their operator, checked again, starts a new payment with a fresh key.
   */
  function dropPayments(ids: ReadonlySet<string>) {
    for (const [provider, kept] of startedPayments.current) {
      if (!ids.has(kept.id)) continue;
      started.current.delete(provider);
      startedPayments.current.delete(provider);
    }
    for (const id of ids) seen.current.delete(id);
    setPayments((all) =>
      Object.fromEntries(Object.entries(all).filter(([, shown]) => !ids.has(shown.id))),
    );
  }

  /** SPEC-045-02 R3: « Comment voulez-vous payer ? », with why it is proposed again (v3). */
  function showChoices(info: string | null) {
    setOperator(null);
    setStartError(null);
    setClaimInfo(null);
    setClaimError(null);
    setChangeInfo(info);
    setChoosing(true);
  }

  /**
   * R10 v3, SC18: the payment shown leaves — the choices again, with why (`info`) and the methods
   * read (`methods`, if any); a focus that was in it goes to their title (UI v3), any other stays.
   */
  function leaveForChoices(methods: PaymentMethodOption[] | null, info: string) {
    const lost = focusInPayment();
    if (methods) setFresh({ wallets: walletMethods(methods), cash: cashMethod(methods) });
    showChoices(info);
    if (lost) refocus.current = () => choiceTitle.current;
  }

  /** R7, R8: pay on delivery instead (cash keeps its key: it is never cancelled). */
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
      const failure = await paymentStartFailure(order.id, err);
      if (failure.kind === 'paid') onPaid();
      else if (failure.kind === 'expired') onExpired();
      else setStartError(failure.message);
    } finally {
      setPayingCash(false);
    }
  }

  /**
   * SPEC-045-02 R3, R4: « Payer autrement » confirmed — the methods read again, the order's mobile
   * money payments still waiting cancelled one by one, then the methods proposed.
   */
  async function changeMethod() {
    // R1 v3 (review FEAT-045 M1): never while « J'ai payé » waits for its answer.
    if (running.current || claiming) return;
    // R1 v3 (review FEAT-045 M2): read again — answered in another tab, nothing is sent.
    if (claimed || orderClaimed(order.id)) {
      endChange();
      if (!claimed) showClaimed(); // this step's own answer is already shown
      return;
    }
    running.current = true;
    setChanging(true);
    setChangeError(null);
    attempt.current ??= newKey();
    // R1: never a payment whose « J'ai payé » was answered — its money was sent.
    const known = cancellablePayments(order.id, [
      ...unsure.current,
      ...Object.values(payments).map((p) => p.id),
    ]);
    const outcome = await changePaymentMethod(order.id, known, (id) =>
      cancelKey(id, attempt.current ?? ''),
    );
    running.current = false;
    setChanging(false);
    if (outcome.kind === 'failed') {
      // R10 v3 (review FEAT-045 2.3): what was sent is settled when the window closes.
      stopped.current = stoppedChange(stopped.current, outcome);
      setChangeError(outcome.message);
      return;
    }
    attempt.current = null;
    stopped.current = null;
    setAsking(false);
    if (outcome.kind === 'paid') return onPaid();
    if (outcome.kind === 'expired') return onExpired();
    forgetPayments(order.id, outcome.cancelled);
    // R5: never a key already used — this page's own count wins when the storage is refused (R7).
    changes.current = Math.max(changes.current + 1, countChange(order.id));
    unsure.current = [];
    seen.current = new Set();
    started.current = new Set();
    startedPayments.current = new Map();
    setPayments({});
    setFresh({ wallets: walletMethods(outcome.methods), cash: cashMethod(outcome.methods) });
    showChoices(null);
  }

  /**
   * R2, R5: « Garder », Échap or the cross end the action — the next confirmation is a new one, with
   * new keys. R10 v3 (review FEAT-045 2.3): after an attempt stopped midway, the payments cancelled
   * are forgotten, those without a clear answer stay for a later change, a change is counted, and
   * none of them is shown again — unless « J'ai payé » was answered meanwhile (R1 v3): the money was
   * sent, the payment shown stays, with « Vérification en cours… », the others leave all the same.
   * FEAT-045-Q35: « J'ai payé » never waits for its answer then — the window cannot be open.
   */
  function endChange() {
    setAsking(false);
    setChangeError(null);
    attempt.current = null;
    const sent = stopped.current;
    stopped.current = null;
    if (!sent) return; // nothing was sent: the payment stays shown
    forgetPayments(order.id, sent.cancelled);
    changes.current = Math.max(changes.current + 1, countChange(order.id));
    unsure.current = [...new Set([...unsure.current, ...sent.unsure])];
    const touched = new Set([...sent.cancelled, ...sent.unsure]);
    const shown = payment && touched.has(payment.id) ? payment : undefined;
    // R1 v3 (review FEAT-045 M2): never the choices once « J'ai payé » was answered.
    const declared = claimed || orderClaimed(order.id);
    if (shown && declared) touched.delete(shown.id);
    dropPayments(touched);
    if (!shown || declared) return;
    leaveForChoices(sent.methods, CHANGE_STOPPED);
  }

  // SPEC-045-02 v3 (review FEAT-045 M2, M3): what another tab of this browser did with the order's
  // payments, read with this render's state.
  const onStorage = useRef<(event: StorageEvent) => void>(() => {});
  onStorage.current = (event) => {
    if (event.key !== null && event.key !== PAYMENTS_KEY) return;
    // R5: a change counted there — never a key already used, here either.
    changes.current = Math.max(changes.current, orderPayments(order.id).changes);
    // R1 v3: once « J'ai payé » was answered, the money was sent — the step no longer goes back to
    // the choices by itself. FEAT-045-Q35: a later answer there is said here too; the memory gone
    // there as a whole (« Déconnexion ») changes nothing here.
    const answer = orderClaim(order.id);
    if (claimed || answer) {
      if (answer && answer !== claimedAs) {
        showClaimed(document.activeElement === changeLink.current);
      }
      return;
    }
    // Forgotten there (cancelled by its « Payer autrement », or found no longer waiting on its
    // reload): not shown here either — only payments seen in the memory, never on a memory gone
    // whole (« Déconnexion » there).
    const kept = rememberedPaymentIds(order.id);
    if (!kept) return;
    const gone = new Set(
      Object.values(payments)
        .map((p) => p.id)
        .filter((id) => seen.current.has(id) && !kept.has(id)),
    );
    if (gone.size === 0) return;
    const shownGone = payment !== undefined && gone.has(payment.id);
    const lost = shownGone && focusInPayment(); // UI v3: read before anything leaves
    // Its window goes with it (a change running finishes on its own).
    if (shownGone && !changing) endChange();
    // R5 v3 (review FEAT-045 M3): forgotten there without a change counted — the key it was
    // started with here is never used again (the server would answer the same, finished payment).
    // Read after the window's end, which may count one itself (FEAT-045-Q34).
    const reused = [...startedPayments.current.values()].some(
      (entry) =>
        gone.has(entry.id) &&
        entry.key === paymentKey(order.id, entry.providerCode, changes.current),
    );
    if (reused) changes.current += 1;
    dropPayments(gone);
    if (!shownGone) return;
    showChoices(PAYMENT_GONE);
    if (lost) refocus.current = () => choiceTitle.current;
  };
  useEffect(() => {
    const listener = (event: StorageEvent) => onStorage.current(event);
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }, []);

  /** SPEC-045-02 R3: an operator chosen after the change — its new payment, its instructions. */
  function chooseAfterChange(wallet: PaymentMethodOption) {
    setChoosing(false);
    setChangeInfo(null);
    chooseOperator(wallet);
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

      {/* Review FEAT-045 #16: once the methods read again allow cash, the warning goes. */}
      {step.kind === 'mobile-money' && step.cashRefused && !fresh?.cash && (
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

      {step.kind === 'mobile-money' && choosing && (
        <section className={styles['card']} aria-labelledby="payer-autrement">
          {/* UI (FEAT-045-Q35): the cart hides the outline of its titles (SPEC-028-02 R12). */}
          <h2
            id="payer-autrement"
            ref={choiceTitle}
            tabIndex={-1}
            className={cx(styles['cardTitle'], styles['focusTarget'])}
          >
            Comment voulez-vous payer ?
          </h2>
          {/* FEAT-045-Q34: « J'ai payé » answered in another tab meanwhile: said here, no cash. */}
          {claimedAs ? (
            <ClaimSentence outcome={claimedAs} />
          ) : (
            changeInfo && <Alert tone="info">{changeInfo}</Alert>
          )}
          {cash && !claimed && (
            <Button
              id={CASH_CHOICE}
              variant="secondary"
              fullWidth
              loading={payingCash}
              onClick={() => void payCash(cash)}
            >
              Espèces à la livraison
            </Button>
          )}
          {wallets.map((wallet) => (
            <Button
              key={wallet.providerCode}
              variant="secondary"
              fullWidth
              disabled={payingCash}
              onClick={() => chooseAfterChange(wallet)}
            >
              {wallet.displayName}
            </Button>
          ))}
          {!claimed && !cash && wallets.length === 0 && (
            <Alert tone="danger">
              Aucun moyen de paiement n’est disponible pour cette commande.
            </Alert>
          )}
          {/* FEAT-045-Q34: « J'ai payé » refused once the step was back to the choices. */}
          {claimError && <Alert tone="danger">{claimError}</Alert>}
          {startError && <Alert tone="danger">{startError}</Alert>}
        </section>
      )}

      {step.kind === 'mobile-money' && !choosing && (
        <section ref={payCard} className={styles['card']} aria-labelledby="payer-mobile-money">
          <h2
            id="payer-mobile-money"
            ref={payTitle}
            tabIndex={-1}
            className={cx(styles['cardTitle'], styles['focusTarget'])}
          >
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

          {starting > 0 && !payment && <p className={styles['muted']}>Un instant…</p>}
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
          {claimInfo && (
            <div ref={claimNotice} tabIndex={-1} className={styles['focusTarget']}>
              <ClaimSentence outcome={claimInfo} />
            </div>
          )}
          {/* FEAT-045-Q35: not while the window « Payer autrement ? » is open. */}
          <Button
            fullWidth
            loading={claiming}
            disabled={!payment || claiming || asking}
            onClick={() => void claim()}
          >
            J’ai payé
          </Button>
          <p className={styles['muted']}>
            Votre commande part au restaurant dès que DJAFAT a reçu le transfert.
          </p>
        </section>
      )}

      {/* Review FEAT-045 #6: not while a payment is being started — it would not be cancelled. v3
          (review FEAT-045 2.4, M1): until every one has answered; not while « J'ai payé » waits. */}
      {step.kind === 'mobile-money' &&
        !choosing &&
        !claimed &&
        !claiming &&
        starting === 0 &&
        (cash || wallets.length > 1) && (
          <div className={styles['others']}>
            <button
              ref={changeLink}
              type="button"
              className={styles['linkButton']}
              onClick={() => {
                // R1 v3 (review FEAT-045 M2): read again — answered in another tab, no window.
                if (orderClaimed(order.id)) {
                  showClaimed(true);
                  return;
                }
                setChangeError(null);
                setAsking(true);
              }}
            >
              {CHANGE_LINK}
            </button>
          </div>
        )}

      <ConfirmDialog
        open={asking}
        title={CHANGE_TITLE}
        message={CHANGE_TEXT}
        cancelLabel="Garder"
        confirmLabel={CHANGE_CONFIRM}
        confirmVariant="primary"
        busy={changing}
        error={changeError}
        onConfirm={() => void changeMethod()}
        onClose={() => {
          if (!changing) endChange();
        }}
        // UI v3 (review FEAT-045 M2): closed on a payment declared paid, its link gone.
        returnFocus={() => choiceTitle.current ?? claimNotice.current ?? payTitle.current}
      />
    </Container>
  );
}
