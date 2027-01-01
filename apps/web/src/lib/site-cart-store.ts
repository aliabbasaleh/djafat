import { ApiClientError, type ApiClient, type Cart } from '@djafat/sdk';
import type { MoneyJson } from '@djafat/types';
import {
  GUEST_CART_KEY,
  MAX_GUEST_QUANTITY,
  addToGuestCart,
  lineKey,
  removeGuestItem,
  setGuestQuantity,
  type GuestCart,
  type GuestCartRestaurant,
} from './guest-cart';
import { serverUnitMinor } from './cart-summary';

/**
 * FEAT-041 (SPEC-041-02, SPEC-041-03 R4, R5): the one state of the cart for the page — the bar's
 * cart button, the « Voir le panier » bar, the menu's counters, the cart column and the mini-cart
 * read it. A visitor's cart is the browser's (`guest-cart.ts`), a signed-in customer's the server's
 * (`/carts`, read once for the moment, FEAT-039); both become the same lines here, and every
 * change goes through the same functions as `/panier`. Another tab's change is seen at once for a
 * visitor (`storage`), on coming back to the tab for a customer (`visibilitychange`).
 */

export interface SiteCartLine {
  /** The line's handle: `lineKey` in the browser's cart, the item's id on the server. */
  readonly key: string;
  readonly productId: string;
  readonly name: string;
  readonly optionIds: readonly string[];
  readonly optionNames: readonly string[];
  readonly quantity: number;
  /** Display only: the dish's price with its options, in minor units. */
  readonly unitMinor: bigint;
}

export interface SiteCartRestaurant {
  readonly id: string;
  /** `null` until the public catalogue names it (a server cart only knows the id). */
  readonly name: string | null;
  readonly slug: string | null;
  /** The public minimum order; `null` while unknown (SPEC-041-03 R2: then nothing blocks). */
  readonly minOrder: MoneyJson | null;
}

export interface SiteCartState {
  /** `idle` before the first read, `ready` once read, `error` when the server could not be read. */
  readonly status: 'idle' | 'ready' | 'error';
  readonly owner: 'guest' | 'account';
  readonly restaurant: SiteCartRestaurant | null;
  readonly currency: string;
  readonly lines: readonly SiteCartLine[];
  /** The number of dishes (the quantities added up). */
  readonly count: number;
  /** The dishes' price with their options, without delivery (SPEC-041-03 R1). */
  readonly subtotalMinor: bigint;
}

export const EMPTY_SITE_CART: SiteCartState = {
  status: 'idle',
  owner: 'guest',
  restaurant: null,
  currency: 'XAF',
  lines: [],
  count: 0,
  subtotalMinor: 0n,
};

/** A dish to add, as the menu or the dish panel knows it. */
export interface SiteCartAdd {
  readonly restaurant: GuestCartRestaurant;
  readonly productId: string;
  readonly name: string;
  readonly optionIds: readonly string[];
  readonly optionNames: readonly string[];
  readonly quantity: number;
  /** The dish's price with the chosen options, in minor units (bigint as a string). */
  readonly unitPriceMinor: string;
  /** « Vider et ajouter »: empties another restaurant's cart first. */
  readonly replace?: boolean;
}

/** « Annuler » of one add (SPEC-041-02 R3, FEAT-041-Q14). */
export interface SiteCartUndo {
  /** Gives the cart back as it was before the add; `false` once used or when the cart changed since. */
  run(): Promise<boolean>;
  /** Whether « Annuler » still applies: not used, and the cart unchanged since the add. */
  valid(): boolean;
}

export type SiteCartAddResult =
  /** `undo`: `null` after a replace — the question was already asked (FEAT-041-Q21). */
  | { readonly kind: 'added'; readonly undo: SiteCartUndo | null }
  /** The cart holds another restaurant's dishes (SPEC-041-02 point 5). */
  | { readonly kind: 'conflict'; readonly cartRestaurantName: string | null }
  /** `CART_ITEM_UNAVAILABLE`: « Ce plat n'est plus disponible. » */
  | { readonly kind: 'unavailable' }
  /** The browser cannot keep a visitor's cart: sign in first (SPEC-041-02 R4). */
  | { readonly kind: 'sign-in' }
  /** The dish is already there 99 times: nothing added (SPEC-041-02 « Erreurs », « 99 au plus »). */
  | { readonly kind: 'full' }
  /** Network or server failure: nothing changed (SPEC-041-02-SC12). */
  | { readonly kind: 'failed' };

export interface RestaurantFacts {
  readonly nameById: Readonly<Record<string, string>>;
  readonly slugById: Readonly<Record<string, string>>;
  readonly minOrderById: Readonly<Record<string, MoneyJson>>;
}

export interface SiteCartDeps {
  readonly cart: Pick<
    ApiClient['cart'],
    'getCart' | 'addItem' | 'updateItem' | 'removeItem' | 'clear'
  >;
  readonly isSignedIn: () => boolean;
  /** Moves the browser's cart to the account once signed in (FEAT-027). */
  readonly handover: () => Promise<unknown>;
  readonly guest: {
    readonly available: () => boolean;
    readonly read: () => GuestCart | null;
    readonly write: (cart: GuestCart | null) => boolean;
  };
  /** The public catalogue's names and minimums, read once per page load. */
  readonly restaurants: () => Promise<RestaurantFacts>;
  /** The window to listen to; `null` on the server. */
  readonly window: Window | null;
}

export interface SiteCartStore {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => SiteCartState;
  readonly refresh: () => Promise<void>;
  readonly add: (input: SiteCartAdd) => Promise<SiteCartAddResult>;
  readonly setQuantity: (key: string, quantity: number) => Promise<boolean>;
  readonly remove: (key: string) => Promise<boolean>;
  readonly clear: () => Promise<boolean>;
  /** What the page knows of a restaurant (its detail), so its cart needs no catalogue read. */
  readonly describeRestaurant: (restaurant: {
    readonly id: string;
    readonly name: string;
    readonly slug: string;
    readonly minOrder: MoneyJson;
  }) => void;
  /** Names the cart's restaurant and reads its minimum, from the catalogue if the page does not know it. */
  readonly requireRestaurantFacts: () => void;
}

const sameOptions = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().join(',') === [...b].sort().join(',');

/** The line of a dish with these options. */
export function findLine(
  lines: readonly SiteCartLine[],
  productId: string,
  optionIds: readonly string[],
): SiteCartLine | undefined {
  return lines.find(
    (line) => line.productId === productId && sameOptions(line.optionIds, optionIds),
  );
}

/** What changes count for « Annuler »: each line and its quantity. */
const signature = (state: SiteCartState) =>
  `${state.owner}:${state.restaurant?.id ?? ''}:${state.lines
    .map((line) => `${line.key}=${line.quantity}`)
    .join(';')}`;

function linesFromGuest(cart: GuestCart): SiteCartLine[] {
  return cart.items.map((item) => ({
    key: lineKey(item),
    productId: item.productId,
    name: item.name,
    optionIds: item.optionIds,
    optionNames: item.optionNames,
    quantity: item.quantity,
    unitMinor: BigInt(item.unitPriceMinor),
  }));
}

function linesFromServer(cart: Cart): SiteCartLine[] {
  return cart.items.map((item) => ({
    key: item.id,
    productId: item.productId,
    name: item.name,
    optionIds: item.options.map((option) => option.optionId),
    optionNames: item.options.map((option) => option.name),
    quantity: item.quantity,
    unitMinor: serverUnitMinor(item),
  }));
}

const totals = (lines: readonly SiteCartLine[]) => ({
  count: lines.reduce((sum, line) => sum + line.quantity, 0),
  subtotalMinor: lines.reduce((sum, line) => sum + line.unitMinor * BigInt(line.quantity), 0n),
});

export function createSiteCartStore(deps: SiteCartDeps): SiteCartStore {
  let state: SiteCartState = EMPTY_SITE_CART;
  const listeners = new Set<() => void>();
  /** What the page or the catalogue taught about restaurants, by id. */
  const known = new Map<string, Partial<Omit<SiteCartRestaurant, 'id'>>>();
  let factsRequested = false;
  /** Only the latest read counts: an older answer arriving late never overwrites a newer one. */
  let latestRead = 0;
  /** While the store itself announces a change, its own listener does not read again. */
  let announcing = false;

  function emit() {
    for (const listener of listeners) listener();
  }

  function restaurantFor(
    id: string | null,
    fallback?: { readonly name: string | null; readonly slug: string | null },
  ): SiteCartRestaurant | null {
    if (id === null) return null;
    const facts = known.get(id) ?? {};
    return {
      id,
      name: facts.name ?? fallback?.name ?? null,
      slug: facts.slug ?? fallback?.slug ?? null,
      minOrder: facts.minOrder ?? null,
    };
  }

  function set(next: Omit<SiteCartState, 'count' | 'subtotalMinor'>) {
    state = { ...next, ...totals(next.lines) };
    emit();
    if (factsRequested) void fillFacts();
  }

  function fromGuest(cart: GuestCart | null) {
    set({
      status: 'ready',
      owner: 'guest',
      restaurant: cart ? restaurantFor(cart.restaurant.id, cart.restaurant) : null,
      currency: 'XAF',
      lines: cart ? linesFromGuest(cart) : [],
    });
  }

  function fromServer(cart: Cart | null) {
    set({
      status: 'ready',
      owner: 'account',
      restaurant: cart && cart.items.length > 0 ? restaurantFor(cart.restaurantId) : null,
      currency: cart?.currency ?? 'XAF',
      lines: cart ? linesFromServer(cart) : [],
    });
  }

  /**
   * A change's answer: its cart, or a new read when the answer has none. The answer is newer than any read
   * still on its way: that read no longer counts (review FEAT-041 #3: the first read answering after an add).
   */
  async function applyReply(reply: { readonly cart?: Cart | null } | undefined) {
    if (reply?.cart === undefined) await refresh();
    else {
      latestRead += 1;
      fromServer(reply.cart);
    }
    announce();
  }

  /** Tells the page's other cart readers (`/panier`, `useCartSummary`'s callers) without reading again. */
  function announce() {
    const win = deps.window;
    if (!win) return;
    announcing = true;
    try {
      win.dispatchEvent(new Event('djafat:cart-changed'));
    } finally {
      announcing = false;
    }
  }

  function writeGuest(cart: GuestCart | null): boolean {
    announcing = true;
    let ok: boolean;
    try {
      ok = deps.guest.write(cart);
    } finally {
      announcing = false;
    }
    if (ok) fromGuest(cart);
    return ok;
  }

  async function refresh() {
    const read = ++latestRead;
    if (!deps.isSignedIn()) {
      fromGuest(deps.guest.read());
      return;
    }
    try {
      await deps.handover();
    } catch {
      // The browser's cart is kept; the next read tries again (SPEC-027-04 « Erreurs »).
    }
    try {
      const { cart } = await deps.cart.getCart();
      if (read === latestRead) fromServer(cart);
    } catch {
      if (read === latestRead) set({ ...state, status: 'error', owner: 'account' });
    }
  }

  async function fillFacts() {
    const id = state.restaurant?.id;
    if (!id) return;
    const facts = known.get(id);
    if (facts?.name && facts.minOrder) return;
    let catalogue: RestaurantFacts;
    try {
      catalogue = await deps.restaurants();
    } catch {
      return; // R2: unknown — no minimum bar, nothing blocked.
    }
    let changed = false;
    for (const rid of Object.keys(catalogue.nameById)) {
      if (known.get(rid)?.name) continue;
      known.set(rid, {
        name: catalogue.nameById[rid] ?? null,
        slug: catalogue.slugById[rid] ?? null,
        minOrder: catalogue.minOrderById[rid] ?? null,
      });
      changed = true;
    }
    const current = state.restaurant;
    if (changed && current) {
      state = { ...state, restaurant: restaurantFor(current.id, current) };
      emit();
    }
  }

  // ---- Listening to the page, the other tabs and the tab's return ----
  const onPageChange = () => {
    if (!announcing) void refresh();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === GUEST_CART_KEY || event.key.startsWith('djafat.auth.'))
      void refresh();
  };
  const onVisibility = () => {
    if (deps.window?.document.visibilityState === 'visible') void refresh();
  };

  function start() {
    const win = deps.window;
    if (!win) return;
    win.addEventListener('djafat:cart-changed', onPageChange);
    win.addEventListener('djafat:auth-changed', onPageChange);
    win.addEventListener('storage', onStorage);
    win.document.addEventListener('visibilitychange', onVisibility);
    void refresh();
  }

  function stop() {
    const win = deps.window;
    if (!win) return;
    win.removeEventListener('djafat:cart-changed', onPageChange);
    win.removeEventListener('djafat:auth-changed', onPageChange);
    win.removeEventListener('storage', onStorage);
    win.document.removeEventListener('visibilitychange', onVisibility);
    // Nobody reads it any more: the next reader starts from a fresh read, never a stale count.
    latestRead += 1;
    state = EMPTY_SITE_CART;
  }

  // ---- Changes ----
  async function setQuantity(key: string, quantity: number): Promise<boolean> {
    const q = Math.min(MAX_GUEST_QUANTITY, Math.max(1, Math.floor(quantity)));
    if (!deps.isSignedIn()) {
      const cart = deps.guest.read();
      if (!cart) return false;
      return writeGuest(setGuestQuantity(cart, key, q));
    }
    try {
      await applyReply(await deps.cart.updateItem(key, { quantity: q }));
      return true;
    } catch {
      return false;
    }
  }

  async function remove(key: string): Promise<boolean> {
    if (!deps.isSignedIn()) {
      const cart = deps.guest.read();
      if (!cart) return false;
      return writeGuest(removeGuestItem(cart, key));
    }
    try {
      await applyReply(await deps.cart.removeItem(key));
      return true;
    } catch {
      return false;
    }
  }

  async function clear(): Promise<boolean> {
    if (!deps.isSignedIn()) return writeGuest(null);
    try {
      await deps.cart.clear();
      fromServer(null);
      announce();
      return true;
    } catch {
      return false;
    }
  }

  /** R3 (FEAT-041-Q14): back to the quantity before the add, or without the line it created. */
  function undoFor(
    before: SiteCartLine | undefined,
    added: SiteCartLine | undefined,
  ): SiteCartUndo | null {
    if (!added) return null;
    const after = signature(state);
    let used = false;
    // Once only, and never when the cart changed since (another tab, another touch).
    const valid = () => !used && signature(state) === after;
    return {
      valid,
      async run() {
        if (!valid()) return false;
        used = true;
        return before ? setQuantity(added.key, before.quantity) : remove(added.key);
      },
    };
  }

  async function add(input: SiteCartAdd): Promise<SiteCartAddResult> {
    if (!deps.isSignedIn()) {
      if (!deps.guest.available()) return { kind: 'sign-in' };
      const current = deps.guest.read();
      const beforeLines = current ? linesFromGuest(current) : [];
      const already =
        current?.restaurant.id === input.restaurant.id
          ? findLine(beforeLines, input.productId, input.optionIds)
          : undefined;
      // The browser's cart stops at 99 (`addToGuestCart` would keep 99 and say nothing).
      if (!input.replace && already && already.quantity >= MAX_GUEST_QUANTITY) {
        return { kind: 'full' };
      }
      const result = addToGuestCart(
        current,
        input.restaurant,
        {
          productId: input.productId,
          name: input.name,
          optionIds: input.optionIds,
          optionNames: input.optionNames,
          quantity: input.quantity,
          unitPriceMinor: input.unitPriceMinor,
        },
        { replace: input.replace === true },
      );
      if ('conflict' in result) {
        fromGuest(current);
        return { kind: 'conflict', cartRestaurantName: result.conflict.name };
      }
      if (!writeGuest(result.cart)) return { kind: 'sign-in' };
      if (input.replace) return { kind: 'added', undo: null };
      const before = findLine(beforeLines, input.productId, input.optionIds);
      return {
        kind: 'added',
        undo: undoFor(before, findLine(state.lines, input.productId, input.optionIds)),
      };
    }

    const accountLines = () =>
      state.status === 'ready' && state.owner === 'account' ? state.lines : null;
    // The cart of before is known only once read: before that, no « Annuler » (FEAT-041-Q14, Q25), which
    // would remove a line that was already there.
    const known = accountLines() !== null;
    // Not read yet: read now, the dish may be in it. A read that fails changes nothing: the dish is added.
    if (!known && !input.replace) await refresh();
    let before = input.replace
      ? undefined
      : findLine(accountLines() ?? [], input.productId, input.optionIds);
    if (before && before.quantity >= MAX_GUEST_QUANTITY) return { kind: 'full' };
    try {
      let reply: { readonly cart?: Cart | null } | undefined;
      if (before) {
        // The server makes a new line at each add, even for this dish with these choices: its line's
        // quantity goes up instead, as in the browser's cart. One line, so the counter and « Annuler »
        // are right.
        try {
          reply = await deps.cart.updateItem(before.key, {
            quantity: Math.min(MAX_GUEST_QUANTITY, before.quantity + input.quantity),
          });
        } catch (err) {
          // The line has left the cart since (another device): the dish is added again.
          if (!(err instanceof ApiClientError && err.status === 404)) throw err;
          before = undefined;
        }
      }
      reply ??= await deps.cart.addItem({
        productId: input.productId,
        quantity: input.quantity,
        selectedOptionIds: input.optionIds,
        ...(input.replace ? { replaceCart: true } : {}),
      });
      await applyReply(reply);
      if (input.replace || !known) return { kind: 'added', undo: null };
      return {
        kind: 'added',
        undo: undoFor(before, findLine(state.lines, input.productId, input.optionIds)),
      };
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'CART_RESTAURANT_MISMATCH') {
        await refresh();
        await fillFacts();
        return { kind: 'conflict', cartRestaurantName: state.restaurant?.name ?? null };
      }
      if (err instanceof ApiClientError && err.code === 'CART_ITEM_UNAVAILABLE') {
        return { kind: 'unavailable' };
      }
      return { kind: 'failed' };
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) start();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
    getSnapshot: () => state,
    refresh,
    add,
    setQuantity,
    remove,
    clear,
    describeRestaurant(restaurant) {
      known.set(restaurant.id, {
        name: restaurant.name,
        slug: restaurant.slug,
        minOrder: restaurant.minOrder,
      });
      const current = state.restaurant;
      if (current?.id === restaurant.id) {
        state = { ...state, restaurant: restaurantFor(current.id, current) };
        emit();
      }
    },
    requireRestaurantFacts() {
      factsRequested = true;
      void fillFacts();
    },
  };
}
