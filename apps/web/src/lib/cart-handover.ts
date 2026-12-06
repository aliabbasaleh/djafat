import { isDishRefusal } from './dish-refusal';
import { readGuestCart, writeGuestCart, type GuestCart } from './guest-cart';

/**
 * FEAT-027 (SPEC-027-04 R4): at the first read of a signed-in session's cart, the visitor's cart
 * (browser) becomes the account's — « Keep the new one » (user, 2026-12-05). The browser keeps the
 * choices; the server works out the prices.
 */

/** The three cart calls the handover needs (`api` fits it). */
export interface CartHandoverClient {
  readonly cart: {
    readonly getCart: () => Promise<{
      readonly cart: { readonly items: readonly unknown[] } | null;
    }>;
    readonly clear: () => Promise<unknown>;
    readonly addItem: (params: {
      productId: string;
      quantity: number;
      selectedOptionIds: readonly string[];
      replaceCart?: boolean;
    }) => Promise<unknown>;
  };
}

export interface HandoverOutcome {
  /** The account's cart had dishes: « Votre panier précédent a été remplacé ». */
  readonly replaced: boolean;
  /** Dishes the server refused (no longer offered). */
  readonly missing: readonly string[];
}

/**
 * Empties the account's cart if it had dishes, then adds each of the browser's dishes (the first
 * with `replaceCart`, in case the account's cart belonged to another restaurant). A dish the server
 * refuses is named; a network failure, or an answer about the session or the pace, stops and is
 * thrown, so the browser's cart is kept.
 */
export async function moveGuestCartToAccount(
  client: CartHandoverClient,
  guest: GuestCart,
): Promise<HandoverOutcome> {
  const { cart } = await client.cart.getCart();
  const replaced = !!cart && cart.items.length > 0;
  if (replaced) await client.cart.clear();
  const missing: string[] = [];
  let first = true;
  for (const item of guest.items) {
    try {
      await client.cart.addItem({
        productId: item.productId,
        quantity: item.quantity,
        selectedOptionIds: item.optionIds,
        ...(first ? { replaceCart: true } : {}),
      });
      first = false;
    } catch (err) {
      if (!isDishRefusal(err)) throw err;
      missing.push(item.name);
    }
  }
  return { replaced, missing };
}

/** Runs `work` once even if asked several times while it runs (the bar and the cart page read together). */
export function onceAtATime<T>(work: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null;
  return () => {
    running ??= work().finally(() => {
      running = null;
    });
    return running;
  };
}

const NOTICE_KEY = 'djafat.cart.handover';

function session(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Moves the browser's cart to the signed-in account if there is one, once at a time, and keeps
 * the outcome for `/panier` to say. Nothing to move: `null`.
 */
export function makeHandover(client: CartHandoverClient): () => Promise<HandoverOutcome | null> {
  return onceAtATime(async () => {
    const guest = readGuestCart();
    if (!guest) return null;
    const outcome = await moveGuestCartToAccount(client, guest);
    writeGuestCart(null);
    rememberCartNotice(outcome);
    return outcome;
  });
}

/**
 * Keeps what `/panier` must say when it next opens — a handover's outcome, or the dishes
 * « Recommander » could not add back (SPEC-027-05 R4). Nothing to say: nothing kept.
 */
export function rememberCartNotice(outcome: HandoverOutcome): void {
  if (!outcome.replaced && outcome.missing.length === 0) return;
  try {
    session()?.setItem(NOTICE_KEY, JSON.stringify(outcome));
  } catch {
    // Best effort: a browser that refuses to keep it simply shows no message.
  }
}

/** What `/panier` must say about the last handover, once. */
export function takeHandoverNotice(): HandoverOutcome | null {
  const store = session();
  const raw = store?.getItem(NOTICE_KEY);
  if (!raw) return null;
  store?.removeItem(NOTICE_KEY);
  try {
    const value = JSON.parse(raw) as Partial<HandoverOutcome>;
    return {
      replaced: value.replaced === true,
      missing: Array.isArray(value.missing)
        ? value.missing.filter((m) => typeof m === 'string')
        : [],
    };
  } catch {
    return null;
  }
}
