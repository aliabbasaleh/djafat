// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, type Cart } from '@djafat/sdk';
import { GUEST_CART_KEY, lineKey, type GuestCart } from './guest-cart';
import { createSiteCartStore, type SiteCartAdd, type SiteCartDeps } from './site-cart-store';

const FATIME = { id: 'r1', slug: 'chez-fatime', name: 'Chez Fatimé' };
const SAHEL = { id: 'r2', slug: 'le-sahel-grill', name: 'Le Sahel Grill' };
const money = (minor: string) => ({ minor, currency: 'XAF' });

const frites: SiteCartAdd = {
  restaurant: FATIME,
  productId: 'p-frites',
  name: 'Frites',
  optionIds: [],
  optionNames: [],
  quantity: 1,
  unitPriceMinor: '1000',
};
const brochettes: SiteCartAdd = {
  ...frites,
  restaurant: SAHEL,
  productId: 'p-broch',
  name: 'Brochettes',
};

const guestOf = (restaurant: typeof FATIME, quantity: number, item = frites): GuestCart => ({
  restaurant,
  items: [
    {
      productId: item.productId,
      name: item.name,
      optionIds: [],
      optionNames: [],
      quantity,
      unitPriceMinor: item.unitPriceMinor,
    },
  ],
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A visitor: the browser's cart in memory. */
function visitor(initial: GuestCart | null = null, { available = true } = {}) {
  let stored = initial;
  const deps: SiteCartDeps = {
    cart: {
      getCart: vi.fn(),
      addItem: vi.fn(),
      updateItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    },
    isSignedIn: () => false,
    handover: async () => null,
    guest: {
      available: () => available,
      read: () => stored,
      write: (cart) => {
        stored = cart;
        window.dispatchEvent(new Event('djafat:cart-changed'));
        return true;
      },
    },
    restaurants: async () => ({
      nameById: { r1: FATIME.name, r2: SAHEL.name },
      slugById: { r1: FATIME.slug, r2: SAHEL.slug },
      minOrderById: { r1: money('5000'), r2: money('0') },
    }),
    window,
  };
  return {
    deps,
    stored: () => stored,
    setStored: (cart: GuestCart | null) => {
      stored = cart;
    },
  };
}

/** A signed-in customer: a server cart in memory, behind the SDK's calls. */
function customer(initial: Cart | null = null) {
  let server = initial;
  let nextId = 1;
  const reply = () => ({ cart: server });
  const cart = {
    getCart: vi.fn(async () => reply()),
    addItem: vi.fn(
      async (params: {
        productId: string;
        quantity: number;
        selectedOptionIds?: readonly string[];
        replaceCart?: boolean;
      }) => {
        const restaurantId = params.productId === 'p-broch' ? 'r2' : 'r1';
        if (
          server &&
          server.items.length > 0 &&
          server.restaurantId !== restaurantId &&
          !params.replaceCart
        ) {
          throw new ApiClientError({
            status: 409,
            code: 'CART_RESTAURANT_MISMATCH',
            message: 'other',
          });
        }
        const items =
          server && server.restaurantId === restaurantId && !params.replaceCart ? server.items : [];
        // As the real server does (`carts.service.ts`): a new line at each add, even for a dish already
        // there. This one used to add to the line, which hid a counter stuck at 1.
        const line = {
          id: `i${nextId++}`,
          productId: params.productId,
          name: params.productId,
          quantity: params.quantity,
          unitPrice: money('1000'),
          options: (params.selectedOptionIds ?? []).map((optionId) => ({
            optionId,
            optionGroupId: 'g1',
            name: optionId,
            priceDelta: money('0'),
          })),
        };
        server = {
          id: 'c1',
          restaurantId,
          currency: 'XAF',
          status: 'ACTIVE',
          items: [...items, line],
        };
        return { cart: server };
      },
    ),
    updateItem: vi.fn(async (id: string, params: { quantity?: number }) => {
      if (!server?.items.some((item) => item.id === id)) {
        throw new ApiClientError({ status: 404, code: 'NOT_FOUND', message: `Cart item ${id}` });
      }
      server = {
        ...server,
        items: server.items.map((item) =>
          item.id === id ? { ...item, quantity: params.quantity ?? item.quantity } : item,
        ),
      };
      return { cart: server };
    }),
    removeItem: vi.fn(async (id: string) => {
      const items = server!.items.filter((item) => item.id !== id);
      server = items.length === 0 ? null : { ...server!, items };
      return { cart: server };
    }),
    clear: vi.fn(async () => {
      server = null;
      return { cart: null };
    }),
  };
  const deps: SiteCartDeps = {
    ...visitor().deps,
    cart: cart as unknown as SiteCartDeps['cart'],
    isSignedIn: () => true,
  };
  return {
    deps,
    cart,
    setServer: (next: Cart | null) => {
      server = next;
    },
  };
}

const serverCart = (restaurantId: string, productId: string, quantity: number): Cart => ({
  id: 'c1',
  restaurantId,
  currency: 'XAF',
  status: 'ACTIVE',
  items: [
    { id: 'i-old', productId, name: productId, quantity, unitPrice: money('1000'), options: [] },
  ],
});

/** The stores started by a test, stopped after it: no listener left on `window` for the next one. */
const running: Array<() => void> = [];
afterEach(() => {
  while (running.length > 0) running.pop()!();
});

/** A store with a reader, as a page has (the first reader starts it). */
async function started(deps: SiteCartDeps) {
  const store = createSiteCartStore(deps);
  const stop = store.subscribe(() => {});
  running.push(stop);
  await flush();
  return { store, stop };
}

describe('site-cart-store — un seul panier pour la page (FEAT-041)', () => {
  it('SPEC-041-02-SC01 — « + » ajoute 1 Frites, sans quitter la page, avec « Annuler »', async () => {
    const v = visitor();
    const { store } = await started(v.deps);
    const result = await store.add(frites);
    expect(result.kind).toBe('added');
    expect(result.kind === 'added' && result.undo?.valid()).toBe(true);
    expect(store.getSnapshot().count).toBe(1);
    expect(store.getSnapshot().lines[0]).toMatchObject({ productId: 'p-frites', quantity: 1 });
    expect(store.getSnapshot().restaurant?.name).toBe('Chez Fatimé');
  });

  it('SPEC-041-02-SC02 — le compteur ajoute et enlève : 2 → 3 → 2, le nombre suit', async () => {
    const v = visitor(guestOf(FATIME, 2));
    const { store } = await started(v.deps);
    expect(store.getSnapshot().count).toBe(2);
    await store.add(frites);
    expect(store.getSnapshot().count).toBe(3);
    const key = store.getSnapshot().lines[0]!.key;
    expect(await store.setQuantity(key, 2)).toBe(true);
    expect(store.getSnapshot().count).toBe(2);
    expect(v.stored()?.items[0]?.quantity).toBe(2);
  });

  it('SPEC-041-02-SC08 — « Annuler » rend le panier d’avant (1 Frites), une fois seulement', async () => {
    const v = visitor(guestOf(FATIME, 1));
    const { store } = await started(v.deps);
    const result = await store.add(frites);
    expect(store.getSnapshot().count).toBe(2);
    if (result.kind !== 'added' || !result.undo) throw new Error('no undo');
    expect(await result.undo.run()).toBe(true);
    expect(store.getSnapshot().count).toBe(1);
    expect(result.undo.valid()).toBe(false);
    expect(await result.undo.run()).toBe(false);
    expect(store.getSnapshot().count).toBe(1);
  });

  it('SPEC-041-02-SC08 — « Annuler » d’une ligne nouvelle la retire ; panier changé entre-temps : plus d’« Annuler »', async () => {
    const v = visitor();
    const { store } = await started(v.deps);
    const first = await store.add(frites);
    if (first.kind !== 'added' || !first.undo) throw new Error('no undo');
    expect(await first.undo.run()).toBe(true);
    expect(store.getSnapshot().lines).toEqual([]);
    expect(v.stored()).toBeNull();

    const second = await store.add(frites);
    if (second.kind !== 'added' || !second.undo) throw new Error('no undo');
    await store.setQuantity(lineKey({ productId: 'p-frites', optionIds: [] }), 5);
    expect(second.undo.valid()).toBe(false);
    expect(await second.undo.run()).toBe(false);
    expect(store.getSnapshot().count).toBe(5);
  });

  it('SPEC-041-02 « Erreurs » — visiteur, plat déjà à 99 : « full », rien n’est écrit, pas d’« Ajouté » (revue FEAT-041 #15)', async () => {
    const v = visitor(guestOf(FATIME, 99));
    const { store } = await started(v.deps);
    const result = await store.add(frites);
    expect(result).toEqual({ kind: 'full' });
    expect(v.stored()?.items[0]?.quantity).toBe(99);
    expect(store.getSnapshot().count).toBe(99);
  });

  it('SPEC-041-02-SC09 — panier de Le Sahel Grill : la question nomme ce restaurant, rien ne change', async () => {
    const v = visitor(guestOf(SAHEL, 2, brochettes));
    const { store } = await started(v.deps);
    const result = await store.add(frites);
    expect(result).toEqual({ kind: 'conflict', cartRestaurantName: 'Le Sahel Grill' });
    expect(v.stored()?.restaurant.id).toBe('r2');
    expect(store.getSnapshot().count).toBe(2);
  });

  it('SPEC-041-02-SC10 — « Vider et ajouter » : seul ce plat de Chez Fatimé, sans « Annuler »', async () => {
    const v = visitor(guestOf(SAHEL, 2, brochettes));
    const { store } = await started(v.deps);
    const result = await store.add({ ...frites, replace: true });
    expect(result).toEqual({ kind: 'added', undo: null });
    expect(v.stored()?.restaurant.id).toBe('r1');
    expect(store.getSnapshot().lines.map((l) => l.productId)).toEqual(['p-frites']);
  });

  it('SPEC-041-02-SC11 — client connecté : même compteur, même « Annuler », même question', async () => {
    const c = customer(serverCart('r1', 'p-frites', 1));
    const { store } = await started(c.deps);
    expect(store.getSnapshot()).toMatchObject({ owner: 'account', count: 1 });

    const added = await store.add(frites);
    expect(store.getSnapshot().count).toBe(2);
    if (added.kind !== 'added' || !added.undo) throw new Error('no undo');
    expect(await added.undo.run()).toBe(true);
    expect(c.cart.updateItem).toHaveBeenCalledWith('i-old', { quantity: 1 });
    expect(store.getSnapshot().count).toBe(1);

    const other = await store.add(brochettes);
    expect(other).toEqual({ kind: 'conflict', cartRestaurantName: 'Chez Fatimé' });
    expect(store.getSnapshot().count).toBe(1);

    const replaced = await store.add({ ...brochettes, replace: true });
    expect(replaced).toEqual({ kind: 'added', undo: null });
    expect(c.cart.addItem).toHaveBeenLastCalledWith(
      expect.objectContaining({ productId: 'p-broch', replaceCart: true }),
    );
    expect(store.getSnapshot().restaurant?.id).toBe('r2');
  });

  it('SPEC-041-02-SC11 — client connecté, ligne nouvelle : « Annuler » la retire', async () => {
    const c = customer();
    const { store } = await started(c.deps);
    const added = await store.add(frites);
    if (added.kind !== 'added' || !added.undo) throw new Error('no undo');
    expect(await added.undo.run()).toBe(true);
    expect(c.cart.removeItem).toHaveBeenCalledWith('i1');
    expect(store.getSnapshot().count).toBe(0);
  });

  it('SPEC-041-02-SC11, SPEC-041-02-SC02 — client connecté, « + » trois fois : une seule ligne, le compteur suit ; « Annuler » revient à 2', async () => {
    const c = customer();
    const { store } = await started(c.deps);
    await store.add(frites);
    await store.add(frites);
    const third = await store.add(frites);
    expect(store.getSnapshot().lines).toMatchObject([{ key: 'i1', quantity: 3 }]);
    expect(c.cart.addItem).toHaveBeenCalledTimes(1);
    if (third.kind !== 'added' || !third.undo) throw new Error('no undo');
    expect(await third.undo.run()).toBe(true);
    expect(store.getSnapshot().lines).toMatchObject([{ key: 'i1', quantity: 2 }]);
  });

  it('SPEC-041-02-SC11 — client connecté, un plat à options : les mêmes choix sur une ligne, d’autres choix sur une autre', async () => {
    const c = customer();
    const { store } = await started(c.deps);
    await store.add({ ...frites, optionIds: ['o-mayo', 'o-piment'], quantity: 2 });
    await store.add({ ...frites, optionIds: ['o-piment', 'o-mayo'] });
    await store.add(frites);
    expect(store.getSnapshot().lines.map((l) => [l.optionIds, l.quantity])).toEqual([
      [['o-mayo', 'o-piment'], 3],
      [[], 1],
    ]);
  });

  it('SPEC-041-02 « Erreurs » — client connecté : déjà à 99, « full » sans rien demander au serveur ; à 98, deux de plus s’arrêtent à 99', async () => {
    const full = customer(serverCart('r1', 'p-frites', 99));
    const store = (await started(full.deps)).store;
    expect(await store.add(frites)).toEqual({ kind: 'full' });
    expect(full.cart.updateItem).not.toHaveBeenCalled();
    expect(full.cart.addItem).not.toHaveBeenCalled();

    const near = customer(serverCart('r1', 'p-frites', 98));
    const other = (await started(near.deps)).store;
    expect((await other.add({ ...frites, quantity: 2 })).kind).toBe('added');
    expect(other.getSnapshot().count).toBe(99);
  });

  it('SPEC-041-02-SC11 — client connecté, la ligne partie entre-temps (autre appareil) : le plat est ajouté, « Annuler » le retire', async () => {
    const c = customer(serverCart('r1', 'p-frites', 2));
    const { store } = await started(c.deps);
    c.setServer(null);
    const added = await store.add(frites);
    expect(store.getSnapshot().lines).toMatchObject([{ key: 'i1', quantity: 1 }]);
    if (added.kind !== 'added' || !added.undo) throw new Error('no undo');
    expect(await added.undo.run()).toBe(true);
    expect(store.getSnapshot().count).toBe(0);
  });

  it('SPEC-041-02-SC11, FEAT-041-Q25 — client connecté, « + » avant la première lecture, plat déjà à 2 : ajouté, sans « Annuler » qui retirerait les 2 d’avant', async () => {
    const c = customer(serverCart('r1', 'p-frites', 2));
    let answer: (value: { cart: Cart | null }) => void = () => {};
    c.cart.getCart.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    const { store } = await started(c.deps);
    expect(store.getSnapshot().status).toBe('idle');

    const added = await store.add(frites);
    expect(added).toEqual({ kind: 'added', undo: null });
    expect(store.getSnapshot()).toMatchObject({ status: 'ready', count: 3 });
    expect(store.getSnapshot().lines).toHaveLength(1);
    expect(c.cart.removeItem).not.toHaveBeenCalled();

    // Review FEAT-041 #3: the first read, sent before the add, answers late with the cart of before.
    answer({ cart: serverCart('r1', 'p-frites', 2) });
    await flush();
    expect(store.getSnapshot().count).toBe(3);
  });

  it('SPEC-041-02-SC12 — le serveur refuse l’ajout : rien ne change, « failed »', async () => {
    const c = customer(serverCart('r1', 'p-frites', 2));
    const { store } = await started(c.deps);
    const offline = new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' });
    // A dish already in the cart, then a new one (another choice).
    c.cart.updateItem.mockRejectedValueOnce(offline);
    expect(await store.add(frites)).toEqual({ kind: 'failed' });
    expect(c.cart.addItem).not.toHaveBeenCalled();
    expect(store.getSnapshot().count).toBe(2);
    c.cart.addItem.mockRejectedValueOnce(offline);
    expect(await store.add({ ...frites, optionIds: ['o-piment'] })).toEqual({ kind: 'failed' });
    expect(store.getSnapshot().count).toBe(2);
  });

  it('SPEC-041-02-SC12 — plat devenu indisponible ; navigateur sans panier possible', async () => {
    const c = customer();
    const { store } = await started(c.deps);
    c.cart.addItem.mockRejectedValueOnce(
      new ApiClientError({ status: 409, code: 'CART_ITEM_UNAVAILABLE', message: 'gone' }),
    );
    expect(await store.add(frites)).toEqual({ kind: 'unavailable' });

    const v = visitor(null, { available: false });
    const guestStore = (await started(v.deps)).store;
    expect(await guestStore.add(frites)).toEqual({ kind: 'sign-in' });
  });

  it('SPEC-041-03-SC02 — retirer une ligne ; SPEC-041-03-SC04 — vider le panier', async () => {
    const v = visitor(guestOf(FATIME, 3));
    const { store } = await started(v.deps);
    expect(await store.remove(store.getSnapshot().lines[0]!.key)).toBe(true);
    expect(store.getSnapshot().count).toBe(0);
    v.setStored(guestOf(FATIME, 3));
    await store.refresh();
    expect(await store.clear()).toBe(true);
    expect(v.stored()).toBeNull();
    expect(store.getSnapshot().lines).toEqual([]);

    const c = customer(serverCart('r1', 'p-frites', 3));
    const account = (await started(c.deps)).store;
    expect(await account.clear()).toBe(true);
    expect(c.cart.clear).toHaveBeenCalled();
    expect(account.getSnapshot().count).toBe(0);
  });

  it('SPEC-041-03-SC08 — un autre onglet du visiteur ajoute : le panier se relit (`storage`)', async () => {
    const v = visitor();
    const { store } = await started(v.deps);
    const seen = vi.fn();
    store.subscribe(seen);
    v.setStored(guestOf(FATIME, 2));
    window.dispatchEvent(new StorageEvent('storage', { key: GUEST_CART_KEY }));
    expect(store.getSnapshot().count).toBe(2);
    expect(seen).toHaveBeenCalled();

    // Another key of the browser: no read.
    v.setStored(guestOf(FATIME, 4));
    window.dispatchEvent(new StorageEvent('storage', { key: 'autre.chose' }));
    expect(store.getSnapshot().count).toBe(2);
  });

  it('SPEC-041-03-SC09 — client connecté : au retour sur l’onglet, le panier se relit', async () => {
    const c = customer(serverCart('r1', 'p-frites', 1));
    const { store } = await started(c.deps);
    expect(store.getSnapshot().count).toBe(1);
    c.setServer(serverCart('r1', 'p-frites', 3));
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    try {
      document.dispatchEvent(new Event('visibilitychange'));
      await flush();
      expect(store.getSnapshot().count).toBe(3);
    } finally {
      Reflect.deleteProperty(document, 'visibilityState');
    }
  });

  it('SPEC-041-03-SC12 — le restaurant du panier est nommé, son minimum lu (catalogue ou page)', async () => {
    const c = customer(serverCart('r2', 'p-broch', 1));
    const { store } = await started(c.deps);
    expect(store.getSnapshot().restaurant).toMatchObject({ id: 'r2', name: null, minOrder: null });
    store.requireRestaurantFacts();
    await flush();
    expect(store.getSnapshot().restaurant).toMatchObject({
      name: 'Le Sahel Grill',
      slug: 'le-sahel-grill',
      minOrder: money('0'),
    });

    const v = visitor(guestOf(FATIME, 1));
    const page = (await started(v.deps)).store;
    page.describeRestaurant({ ...FATIME, minOrder: money('5000') });
    expect(page.getSnapshot().restaurant?.minOrder).toEqual(money('5000'));
  });

  it('a page change of the cart elsewhere (`djafat:cart-changed`) is read again; its own is not read twice', async () => {
    const c = customer(serverCart('r1', 'p-frites', 1));
    const { store } = await started(c.deps);
    const reads = c.cart.getCart.mock.calls.length;
    await store.add(frites);
    expect(c.cart.getCart.mock.calls.length).toBe(reads);
    window.dispatchEvent(new Event('djafat:cart-changed'));
    await flush();
    expect(c.cart.getCart.mock.calls.length).toBe(reads + 1);
  });
});
