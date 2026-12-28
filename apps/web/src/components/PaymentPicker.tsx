'use client';

import { useEffect, useRef, useState } from 'react';
import { type PaymentMethodOption, type Payment } from '@djafat/sdk';
import { cx } from '@djafat/ui';
import { Alert, Button, Icon, Input } from '@/components/ui-client';
import { ConfirmDialog } from '@/components/cart/ConfirmDialog';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth-storage';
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
  rememberWalletPayment,
  rememberedPaymentIds,
  type ClaimOutcome,
  type PaymentRequest,
} from '@/lib/payment-memory';
import styles from './PaymentPicker.module.css';

const VERIFYING =
  'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert. Cette page se met à jour toute seule.';

/** The methods the page offers (as before FEAT-045: the test provider is never shown). */
function usable(list: readonly PaymentMethodOption[]): PaymentMethodOption[] {
  return list.filter((m) => m.providerCode !== 'mock');
}

/**
 * Payment step of an order awaiting payment (FEAT-009 backend):
 * - cash on delivery: one tap, the order goes to the restaurant;
 * - mobile money (Airtel Money, Tigo Cash) to DJAFAT's merchant number: the
 *   instructions are shown, the customer gives the transaction number from
 *   the operator SMS, and the payment is checked against what DJAFAT really
 *   received — never a screenshot.
 */
/** FEAT-028 (SPEC-028-03 R1): drawn icons, as on the rest of the site (FEAT-025). */
function MethodIcon({ method }: { method: PaymentMethodOption }) {
  return <Icon name={method.capabilities.collectedOnDelivery ? 'banknote' : 'smartphone'} />;
}

/** SPEC-045-02 R1, FEAT-045-Q34: what « J'ai payé »'s answer says — the transfer checked, or the support. */
function ClaimSentence({ outcome }: { outcome: ClaimOutcome }) {
  return outcome === 'amount_mismatch' ? (
    <Alert tone="danger">{CLAIM_MISMATCH}</Alert>
  ) : (
    <Alert tone="info">{VERIFYING}</Alert>
  );
}

export function PaymentPicker({ orderId, onChanged }: { orderId: string; onChanged: () => void }) {
  const [methods, setMethods] = useState<PaymentMethodOption[] | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [ref, setRef] = useState('');
  const [payerPhone, setPayerPhone] = useState(getStoredUser()?.phone ?? '');
  /** R1, FEAT-045-Q34: « J'ai payé »'s answer said on the payment shown (none on a later one). */
  const [claimInfo, setClaimInfo] = useState<ClaimOutcome | null>(null);
  /**
   * FEAT-045 (SPEC-045-02 R1): « J'ai payé » answered — the money was sent. v3 (review FEAT-045
   * 2.1): for any payment of the order in this browser, even one this page cannot show again.
   * FEAT-045-Q34: and how it was answered.
   */
  const [claimedAs, setClaimedAs] = useState<ClaimOutcome | null>(() => orderClaim(orderId));
  const claimed = claimedAs !== null;
  /** R1 v3 (review FEAT-045 M1): « J'ai payé » waiting for its answer — no change meanwhile. */
  const [claiming, setClaiming] = useState(false);
  /** SPEC-045-02 R2, R3, R10: the warning, the change running, its failure. */
  const [asking, setAsking] = useState(false);
  const [changing, setChanging] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  /** SPEC-045-02 v3 (review FEAT-045 2.3, M3): why the page is back to its methods. */
  const [notice, setNotice] = useState<string | null>(null);
  /** SPEC-045-02 R5: the key of the payment being started, kept for its retries. */
  const payKey = useRef<{ provider: string; key: string } | null>(null);
  /** SPEC-045-02 R5: the cancel keys of one « Payer autrement », kept for its retries. */
  const attempt = useRef<string | null>(null);
  /** R10 v3 (review FEAT-045 2.3): what the failed attempts of the open window sent. */
  const stopped = useRef<StoppedChange | null>(null);
  /** R7, R10 v3: cancels without a clear answer, sent again by the next change (storage refused). */
  const unsure = useRef<string[]>([]);
  /** v3 (review FEAT-045 M3): the payments this page saw in the memory — the only ones it drops. */
  const seen = useRef(new Set<string>());
  /** SPEC-045-02 R9. */
  const running = useRef(false);
  /** SPEC-045-02 UI: where the focus goes once the change is done (its link has gone). */
  const chooseTitle = useRef<HTMLParagraphElement>(null);
  /**
   * UI v3 (review FEAT-045 M2): « Vérification en cours… », then the payment's title — where the
   * focus goes when the link leaves because « J'ai payé » was answered in another tab.
   */
  const claimNotice = useRef<HTMLDivElement>(null);
  const paymentTitle = useRef<HTMLParagraphElement>(null);
  const changeLink = useRef<HTMLButtonElement>(null);
  /** UI v3 (review FEAT-045 M2, M3): where a focus lost with what left the page goes, once drawn. */
  const refocus = useRef<(() => HTMLElement | null) | null>(null);
  /** UI v3 (FEAT-045-Q34): the payment's card — a focus inside it leaves with it. */
  const paymentCard = useRef<HTMLElement>(null);
  /** UI (FEAT-045-Q35): the cash option — it leaves once « J'ai payé » was answered (R1). */
  const cashOption = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      let list: PaymentMethodOption[];
      try {
        list = usable(await api.payments.methodsForOrder(orderId));
      } catch {
        if (live) setMethods([]);
        return;
      }
      // SPEC-045-02 R8: the mobile money payment this browser started, shown again if it still waits.
      const last = orderPayments(orderId).payments.at(-1);
      const method = last && list.find((m) => m.providerCode === last.providerCode);
      if (last && method) {
        try {
          const now = await api.payments.get(last.id);
          if (now.status === 'pending') {
            // The same key and the same request: the server answers the same payment, instructions
            // included (`GET` does not carry them).
            const replayed = await api.payments.create(last.key, last.request);
            if (!live) return;
            setMethods(list);
            setChoice(method.providerCode);
            setPayment(replayed.payment);
            if (rememberedPaymentIds(orderId)?.has(replayed.payment.id)) {
              seen.current.add(replayed.payment.id);
            }
            // R1 (review FEAT-045 #2): any payment of the order whose « J'ai payé » was answered.
            const claim = orderClaim(orderId);
            if (claim) {
              setClaimedAs(claim);
              setClaimInfo(claim);
            }
            return;
          }
          // R5 v3 (review FEAT-045 M3): its key, if the cart made it, is never used again there —
          // counted once, even read twice (React's check in development, two tabs reloading).
          if (rememberedPaymentIds(orderId)?.has(last.id)) {
            forgetPayments(orderId, [last.id]);
            countChange(orderId);
          }
        } catch {
          // Unknown: the methods, as before.
        }
      }
      if (!live) return;
      setMethods(list);
      setChoice(list[0]?.providerCode ?? null);
    })();
    return () => {
      live = false;
    };
  }, [orderId]);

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

  // R1, FEAT-045-Q34: once « J'ai payé » was answered, cash is no longer offered — paid on delivery
  // too, the order would be paid twice.
  const offered = (methods ?? []).filter((m) => !claimed || !m.capabilities.collectedOnDelivery);
  const selected = offered.find((m) => m.providerCode === choice) ?? offered[0] ?? null;

  async function pay() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    // SPEC-045-02 R5: a new key per payment started, the same for its retries.
    if (payKey.current?.provider !== selected.providerCode) {
      payKey.current = { provider: selected.providerCode, key: newKey() };
    }
    const key = payKey.current.key;
    const request: PaymentRequest = {
      orderId,
      providerCode: selected.providerCode,
      methodCode: selected.methodCode,
      ...(selected.capabilities.requiresPayerPhone && payerPhone ? { payerPhone } : {}),
    };
    try {
      const res = await api.payments.create(key, request);
      payKey.current = null;
      if (selected.capabilities.matchedByTransferReceipt) {
        rememberWalletPayment(selected, {
          id: res.payment.id,
          providerCode: selected.providerCode,
          key,
          request,
        });
        // v3 (review FEAT-045 M3): a payment the memory could not keep is never dropped later.
        if (rememberedPaymentIds(orderId)?.has(res.payment.id)) seen.current.add(res.payment.id);
        setNotice(null);
        // R1 v3: « Vérification en cours… » belongs to a payment declared paid, never to a new one.
        setClaimInfo(null);
        setPayment(res.payment); // show instructions + transaction number form
      } else {
        onChanged(); // cash: the order is placed right away
      }
    } catch (err) {
      const failure = await paymentStartFailure(orderId, err);
      if (failure.kind === 'failed') setError(failure.message);
      else onChanged(); // paid or expired meanwhile: the order's page follows it
    } finally {
      setBusy(false);
    }
  }

  /**
   * Back to « Comment voulez-vous payer ? »: after a change, with the methods read again (`list`),
   * or once the payment shown no longer waits, with the methods the page has (`list` null).
   */
  function showMethods(list: PaymentMethodOption[] | null, info: string | null) {
    setPayment(null);
    setRef('');
    setError(null);
    setClaimInfo(null);
    setNotice(info);
    if (list) {
      setMethods(list);
      setChoice(list[0]?.providerCode ?? null);
    }
  }

  /**
   * R1 v3 (review FEAT-045 M2): « J'ai payé » answered, in another tab of this browser too.
   * `linkFocused`: the link that goes had the focus — it moves to « Vérification en cours… » (UI v3).
   */
  function showClaimed(linkFocused = false) {
    // UI (FEAT-045-Q35): the cash option leaves too — a focus on it goes to the methods' title.
    const cashFocused =
      cashOption.current !== null && document.activeElement === cashOption.current;
    const outcome = orderClaim(orderId) ?? 'pending';
    setClaimedAs(outcome);
    setError(null); // FEAT-045-Q34: an earlier failure no longer stands next to it
    setClaimInfo(outcome);
    if (linkFocused) refocus.current = () => claimNotice.current ?? paymentTitle.current;
    else if (cashFocused) refocus.current = () => chooseTitle.current;
  }

  /** UI v3 (FEAT-045-Q34): the focus is in the payment's card, which is about to leave. */
  function focusInPayment(): boolean {
    const active = document.activeElement;
    if (active === null || active === document.body) return false;
    return paymentCard.current?.contains(active) ?? false;
  }

  /**
   * R10 v3, SC18: the payment shown leaves — back to the methods, with why (`info`); a focus that was
   * in it goes to « Comment voulez-vous payer ? » (UI v3), any other stays put.
   */
  function leavePayment(list: PaymentMethodOption[] | null, info: string) {
    const lost = focusInPayment();
    showMethods(list, info);
    if (lost) refocus.current = () => chooseTitle.current;
  }

  /** SPEC-045-02 R3, R4: « Payer autrement » confirmed — cancelled, then the methods again. */
  async function changeMethod() {
    // R1 v3 (review FEAT-045 M1): never while « J'ai payé » waits for its answer. FEAT-045-Q34: also
    // once the payment left (forgotten in another tab meanwhile) — what is remembered is cancelled.
    if (running.current || claiming) return;
    // R1 v3 (review FEAT-045 M2): read again — answered in another tab, nothing is sent.
    if (claimed || orderClaimed(orderId)) {
      endChange();
      if (!claimed) showClaimed(); // this page's own answer is already shown
      return;
    }
    running.current = true;
    setChanging(true);
    setChangeError(null);
    attempt.current ??= newKey();
    // R1: never a payment whose « J'ai payé » was answered — its money was sent.
    const known = cancellablePayments(orderId, [
      ...unsure.current,
      ...(payment ? [payment.id] : []),
    ]);
    const outcome = await changePaymentMethod(orderId, known, (id) =>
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
    if (outcome.kind !== 'ready') {
      onChanged(); // paid or expired meanwhile: the order is read again
      return;
    }
    forgetPayments(orderId, outcome.cancelled);
    countChange(orderId);
    unsure.current = [];
    showMethods(usable(outcome.methods), null);
  }

  /**
   * R2, R5: « Garder », Échap or the cross end the action — the next confirmation is a new one, with
   * new keys. R10 v3 (review FEAT-045 2.3): after an attempt stopped midway, the payments cancelled
   * are forgotten, those without a clear answer stay for a later change, a change is counted, and
   * the payment shown, if one of them, is not shown again — unless « J'ai payé » was answered
   * meanwhile (R1 v3): the money was sent, the payment stays with « Vérification en cours… ».
   * FEAT-045-Q35: « J'ai payé » never waits for its answer then — the window cannot be open.
   */
  function endChange() {
    setAsking(false);
    setChangeError(null);
    attempt.current = null;
    const sent = stopped.current;
    stopped.current = null;
    if (!sent) return; // nothing was sent: the payment stays shown
    forgetPayments(orderId, sent.cancelled);
    countChange(orderId);
    unsure.current = [...new Set([...unsure.current, ...sent.unsure])];
    if (claimed || orderClaimed(orderId)) return; // R1 v3 (review FEAT-045 M2): never the methods
    const touched = [...sent.cancelled, ...sent.unsure];
    for (const id of touched) seen.current.delete(id);
    if (!payment || !touched.includes(payment.id)) return;
    leavePayment(sent.methods ? usable(sent.methods) : null, CHANGE_STOPPED);
  }

  // SPEC-045-02 v3 (review FEAT-045 M2, M3): what another tab of this browser did with the order's
  // payments, read with this render's state.
  const onStorage = useRef<(event: StorageEvent) => void>(() => {});
  onStorage.current = (event) => {
    if (event.key !== null && event.key !== PAYMENTS_KEY) return;
    // R1 v3: once « J'ai payé » was answered, the money was sent — the page no longer goes back to
    // the methods by itself. FEAT-045-Q35: a later answer there is said here too; the memory gone
    // there as a whole (« Déconnexion ») changes nothing here.
    const answer = orderClaim(orderId);
    if (claimed || answer) {
      if (answer && answer !== claimedAs) {
        showClaimed(document.activeElement === changeLink.current);
      }
      return;
    }
    // Forgotten there (cancelled by its « Payer autrement », or found no longer waiting on its
    // reload): not shown here either — only a payment seen in the memory, never on a memory gone
    // whole (« Déconnexion » there).
    const kept = rememberedPaymentIds(orderId);
    if (!payment || !kept || !seen.current.has(payment.id) || kept.has(payment.id)) return;
    seen.current.delete(payment.id);
    if (!changing) endChange(); // its window goes with it (a change running finishes on its own)
    leavePayment(null, PAYMENT_GONE);
  };
  useEffect(() => {
    const listener = (event: StorageEvent) => onStorage.current(event);
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }, []);

  async function claim() {
    if (!payment) return;
    setBusy(true);
    setClaiming(true);
    setError(null);
    try {
      const res = await api.payments.claimTransfer(payment.id, {
        ...(ref.trim() ? { transactionRef: ref.trim() } : {}),
        ...(payerPhone.trim() ? { payerPhone: payerPhone.trim() } : {}),
      });
      if (res.outcome === 'paid') {
        setClaimInfo(null);
        onChanged();
      } else {
        // SPEC-045-02 R1: the money was sent — no more « Choisir un autre moyen de paiement ».
        setClaimedAs(res.outcome);
        markClaimed(orderId, payment.id, Date.now(), res.outcome);
        setClaimInfo(res.outcome);
      }
    } catch (err) {
      setError(claimFailure(err)); // R10 v3: a payment no longer waiting, said in French
    } finally {
      setBusy(false);
      setClaiming(false);
    }
  }

  // One window for the page, outside the views it switches between: after a change, its focus goes
  // to « Comment voulez-vous payer ? » — the link that opened it is gone (review FEAT-045 #4).
  const dialog = (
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
      returnFocus={() => chooseTitle.current ?? claimNotice.current ?? paymentTitle.current}
    />
  );

  if (methods === null)
    return <p className={cx(styles['muted'])}>Chargement des moyens de paiement…</p>;
  if (!payment && offered.length === 0) {
    // SPEC-045-02 R3.3: the cart's sentence, also after a change that leaves no method. UI v3 (review
    // FEAT-045 2.5): under the methods view's title, which takes the focus once the window closes.
    // FEAT-045-Q34: declared paid with only cash left, nothing to choose — the answer is said.
    return (
      <>
        <section className={cx(styles['card'])}>
          <p ref={chooseTitle} tabIndex={-1} className={cx(styles['heading'])}>
            Comment voulez-vous payer ?
          </p>
          {claimedAs ? (
            <ClaimSentence outcome={claimedAs} />
          ) : (
            notice && <Alert tone="info">{notice}</Alert>
          )}
          {!claimed && (
            <Alert tone="danger">
              Aucun moyen de paiement n’est disponible pour cette commande.
            </Alert>
          )}
        </section>
        {dialog}
      </>
    );
  }

  if (payment) {
    return (
      <>
        <section ref={paymentCard} className={cx(styles['card'])}>
          <p ref={paymentTitle} tabIndex={-1} className={cx(styles['heading'])}>
            Payer avec {selected?.displayName}
          </p>
          <div className={cx(styles['instructions'])}>{payment.action?.instructions}</div>
          <Input
            label="Numéro de transaction (dans le SMS de l'opérateur)"
            placeholder="ex. CI251107.1432.A81234"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
          />
          <Input
            label="Numéro qui a payé"
            helpText="Si vous avez payé depuis un autre téléphone, indiquez ce numéro."
            value={payerPhone}
            onChange={(e) => setPayerPhone(e.target.value)}
          />
          {error && <Alert tone="danger">{error}</Alert>}
          {claimInfo && (
            <div ref={claimNotice} tabIndex={-1}>
              <ClaimSentence outcome={claimInfo} />
            </div>
          )}
          {/* FEAT-045-Q35: not while the window « Payer autrement ? » is open. */}
          <Button fullWidth onClick={() => void claim()} disabled={busy || asking}>
            {busy ? 'Vérification…' : "J'ai payé"}
          </Button>
          {/* R1 v3 (review FEAT-045 M1): not while « J'ai payé » waits for its answer. */}
          {!claimed && !claiming && (
            <button
              ref={changeLink}
              type="button"
              className={cx(styles['linkButton'])}
              onClick={() => {
                // R1 v3 (review FEAT-045 M2): read again — answered in another tab, no window.
                if (orderClaimed(orderId)) {
                  showClaimed(true);
                  return;
                }
                setChangeError(null);
                setAsking(true);
              }}
            >
              {CHANGE_LINK}
            </button>
          )}
        </section>
        {dialog}
      </>
    );
  }

  return (
    <>
      <section className={cx(styles['card'])}>
        <p ref={chooseTitle} tabIndex={-1} className={cx(styles['heading'])}>
          Comment voulez-vous payer ?
        </p>
        {/* FEAT-045-Q34: « J'ai payé » answered (another tab, before a reload): said here too. */}
        {claimedAs ? (
          <ClaimSentence outcome={claimedAs} />
        ) : (
          notice && <Alert tone="info">{notice}</Alert>
        )}
        <div className={cx(styles['options'])} role="radiogroup" aria-label="Moyen de paiement">
          {offered.map((m) => (
            <button
              key={m.providerCode}
              ref={m.capabilities.collectedOnDelivery ? cashOption : undefined}
              type="button"
              role="radio"
              aria-checked={selected?.providerCode === m.providerCode}
              className={cx(
                styles['option'],
                selected?.providerCode === m.providerCode && styles['selected'],
              )}
              onClick={() => setChoice(m.providerCode)}
            >
              <span className={cx(styles['optionIcon'])} aria-hidden="true">
                <MethodIcon method={m} />
              </span>
              <span>
                <span className={cx(styles['optionName'])}>
                  {m.capabilities.collectedOnDelivery ? 'Espèces à la livraison' : m.displayName}
                </span>
                <span className={cx(styles['optionHint'])}>
                  {m.capabilities.collectedOnDelivery
                    ? 'Vous payez le livreur à la réception'
                    : 'Paiement maintenant, au numéro marchand DJAFAT'}
                </span>
              </span>
            </button>
          ))}
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
        <Button fullWidth onClick={() => void pay()} disabled={busy || !selected}>
          {busy
            ? 'Un instant…'
            : selected?.capabilities.collectedOnDelivery
              ? 'Confirmer la commande'
              : 'Continuer'}
        </Button>
      </section>
      {dialog}
    </>
  );
}
