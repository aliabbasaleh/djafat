import type { PaymentMethodOption } from '@djafat/sdk';

/**
 * FEAT-028 (SPEC-028-01, SPEC-028-02): the one-page checkout's rules — what the customer chose
 * before « Commander », what that leads to once the order's real payment methods are known, and
 * the time left on the order's 15 minutes. Amounts never come from here: the server's quote and
 * order decide.
 */

/** SPEC-028-01 R3: the two choices before « Commander » (the operators are only known after). */
export type PaymentChoice = 'cash' | 'mobile_money';

/** What the browser remembers for the next checkout (SPEC-028-01 R4, SPEC-028-02 R10). */
export interface CheckoutMemory {
  readonly payment: PaymentChoice;
  /** The last operator used (`providerCode`). */
  readonly operator?: string;
  /** The operators' names seen at the last order (FEAT-028-Q01). */
  readonly operators?: readonly string[];
}

export const CHECKOUT_KEY = 'djafat.checkout';

const FIRST_TIME: CheckoutMemory = { payment: 'cash' };

/** SPEC-028-01 R4: the remembered choice; nothing or something unreadable is the first time. */
export function parseMemory(raw: string | null): CheckoutMemory {
  if (!raw) return FIRST_TIME;
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof CheckoutMemory, unknown>>;
    if (value.payment !== 'cash' && value.payment !== 'mobile_money') return FIRST_TIME;
    const operators = Array.isArray(value.operators)
      ? value.operators.filter((name): name is string => typeof name === 'string')
      : undefined;
    return {
      payment: value.payment,
      ...(typeof value.operator === 'string' ? { operator: value.operator } : {}),
      ...(operators && operators.length > 0 ? { operators } : {}),
    };
  } catch {
    return FIRST_TIME;
  }
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readMemory(): CheckoutMemory {
  try {
    return parseMemory(storage()?.getItem(CHECKOUT_KEY) ?? null);
  } catch {
    return FIRST_TIME;
  }
}

/** Best effort: a browser that refuses simply starts on cash next time (« Erreurs »). */
export function writeMemory(memory: CheckoutMemory): void {
  try {
    storage()?.setItem(CHECKOUT_KEY, JSON.stringify(memory));
  } catch {
    // Ignored.
  }
}

/** SPEC-028-02 R10: the memory once a payment was started. */
export function rememberPayment(
  memory: CheckoutMemory,
  payment: PaymentChoice,
  operator: string | undefined,
  operators: readonly string[] | undefined,
): CheckoutMemory {
  const keptOperator = operator ?? memory.operator;
  const keptOperators = operators && operators.length > 0 ? operators : memory.operators;
  return {
    payment,
    ...(keptOperator ? { operator: keptOperator } : {}),
    ...(keptOperators ? { operators: keptOperators } : {}),
  };
}

/** SPEC-028-01 R3: the line under « Mobile money », before « Commander ». */
export function mobileMoneyHint(memory: CheckoutMemory): string {
  const who =
    memory.operators && memory.operators.length > 0
      ? memory.operators.join(', ')
      : 'Votre opérateur mobile';
  return `${who} — vous payez tout de suite, au numéro DJAFAT`;
}

/** Pay on delivery (FEAT-015 removes it from an order when this customer is not trusted for it). */
export function cashMethod(methods: readonly PaymentMethodOption[]): PaymentMethodOption | null {
  return methods.find((m) => m.capabilities.collectedOnDelivery === true) ?? null;
}

/** DJAFAT's merchant wallets: paid by transfer, then the customer gives the transaction number (FEAT-009). */
export function walletMethods(methods: readonly PaymentMethodOption[]): PaymentMethodOption[] {
  return methods.filter((m) => m.capabilities.matchedByTransferReceipt === true);
}

export type NextStep =
  | { readonly kind: 'pay-cash'; readonly method: PaymentMethodOption }
  | {
      readonly kind: 'mobile-money';
      readonly wallets: PaymentMethodOption[];
      /** SPEC-028-02 R6: cash was chosen but this order may not use it. */
      readonly cashRefused: boolean;
      /** For « Choisir un autre moyen de paiement » (R8). */
      readonly cash: PaymentMethodOption | null;
    }
  | { readonly kind: 'no-mobile-money'; readonly cash: PaymentMethodOption }
  | { readonly kind: 'no-method' };

/** SPEC-028-02 R2, R3, R6, R7: what « Commander » leads to, from the choice and the order's methods. */
export function nextStep(choice: PaymentChoice, methods: readonly PaymentMethodOption[]): NextStep {
  const cash = cashMethod(methods);
  const wallets = walletMethods(methods);
  if (choice === 'cash') {
    if (cash) return { kind: 'pay-cash', method: cash };
    return wallets.length > 0
      ? { kind: 'mobile-money', wallets, cashRefused: true, cash: null }
      : { kind: 'no-method' };
  }
  if (wallets.length > 0) return { kind: 'mobile-money', wallets, cashRefused: false, cash };
  return cash ? { kind: 'no-mobile-money', cash } : { kind: 'no-method' };
}

/** SPEC-028-02 R3: the operator checked first — the one used last time if offered, else the first. */
export function firstOperator(
  wallets: readonly PaymentMethodOption[],
  remembered: string | undefined,
): PaymentMethodOption | null {
  return wallets.find((w) => w.providerCode === remembered) ?? wallets[0] ?? null;
}

/**
 * SPEC-028-02 R4 (FEAT-028-Q03): one payment per order and operator — coming back to one replays it.
 * FEAT-045 (SPEC-045-02 R5): after `changes` « Payer autrement », a new key — the old one would
 * replay the payment just cancelled.
 */
export function paymentKey(orderId: string, providerCode: string, changes = 0): string {
  return changes > 0
    ? `pay-${orderId}-${providerCode}-${changes}`
    : `pay-${orderId}-${providerCode}`;
}

/**
 * FEAT-028-Q04: how far the phone's clock is from the server's, from the order's creation time
 * and the moment its answer arrived (the order was created just before).
 */
export function clockSkewMs(createdAtIso: string, receivedAtMs: number): number {
  const created = Date.parse(createdAtIso);
  return Number.isFinite(created) ? created - receivedAtMs : 0;
}

/** SPEC-028-02 R3: whole seconds left before `expiresAt`, on the server's clock; never negative. */
export function secondsLeft(expiresAtIso: string, nowMs: number, skewMs: number): number {
  const expires = Date.parse(expiresAtIso);
  if (!Number.isFinite(expires)) return 0;
  return Math.max(0, Math.floor((expires - (nowMs + skewMs)) / 1000));
}

/** « Il reste 14:52 pour payer ». */
export function timeLeftText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `Il reste ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} pour payer`;
}

/** SPEC-028-02 R11: the offline panel's first choice (FEAT-017 knows cash and Airtel Money). */
export function offlinePaymentFor(choice: PaymentChoice): 'cash' | 'airtel' {
  return choice === 'cash' ? 'cash' : 'airtel';
}
