import { describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import {
  applyReorder,
  nothingToReorder,
  planReorder,
  reorder,
  reorderOffer,
  type CheckingReorderClient,
} from './reorder';

const ORDER = {
  id: 'o1',
  items: [
    {
      productId: 'p1',
      name: 'Poulet braisé',
      quantity: 1,
      options: [{ optionId: 'o-demi', name: 'Demi' }],
    },
    { productId: 'p2', name: 'Frites', quantity: 2, options: [] },
    { productId: null, name: 'Jus de bissap', quantity: 1, options: [] },
  ],
};

/** A dish of the public catalogue as `GET /products/:id` answers it (SPEC-043-02 point 1). */
function product(
  id: string,
  {
    available = true,
    options = [],
  }: { available?: boolean; options?: ReadonlyArray<{ id: string; isAvailable?: boolean }> } = {},
) {
  return {
    id,
    isAvailable: available,
    optionGroups: [
      {
        id: `g-${id}`,
        options: options.map((o) => ({ id: o.id, isAvailable: o.isAvailable ?? true })),
      },
    ],
  };
}

const gone = () => new ApiClientError({ status: 404, code: 'NOT_FOUND', message: 'gone' });

/**
 * The fake client: the order, the catalogue (FEAT-043: each dish is read before the cart is
 * touched — `p1` with its option `o-demi`, `p2` by default) and the cart, whose calls are logged in
 * order.
 */
function fakeClient(
  refuse: string[] = [],
  {
    order = ORDER,
    catalogue = [product('p1', { options: [{ id: 'o-demi' }] }), product('p2')],
  }: { order?: unknown; catalogue?: ReadonlyArray<ReturnType<typeof product>> } = {},
) {
  const calls: string[] = [];
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const client = {
    orders: { get: vi.fn(async () => order) },
    catalog: {
      getProduct: vi.fn(async (id: string) => {
        const found = byId.get(id);
        if (!found) throw gone();
        return found;
      }),
    },
    cart: {
      clear: vi.fn(async () => {
        calls.push('clear');
      }),
      addItem: vi.fn(
        async (p: {
          productId: string;
          quantity: number;
          selectedOptionIds: readonly string[];
          replaceCart?: boolean;
        }) => {
          calls.push(
            `add ${p.productId}×${p.quantity} [${p.selectedOptionIds.join(',')}]${p.replaceCart ? ' replace' : ''}`,
          );
          if (refuse.includes(p.productId)) throw gone();
        },
      ),
    },
  } as unknown as CheckingReorderClient;
  return { client, calls };
}

/**
 * « Mes commandes »'s « Recommander », in its two steps since FEAT-043 (SPEC-043-02): check the
 * dishes, then fill the cart. The FEAT-027 scenarios below run through it unchanged.
 */
async function checkAndReorder(
  client: CheckingReorderClient,
  orderId: string,
  options: { replaceCart: boolean },
): Promise<{ readonly added: number; readonly missing: readonly string[] }> {
  return applyReorder(client, await planReorder(client, orderId), options);
}

describe('reorder — « Recommander » (FEAT-027)', () => {
  it('SPEC-027-05-SC02 — les plats et leurs options vont au panier ; un plat sans identifiant est nommé', async () => {
    const { client, calls } = fakeClient();
    await expect(checkAndReorder(client, 'o1', { replaceCart: false })).resolves.toEqual({
      added: 2,
      missing: ['Jus de bissap'],
    });
    expect(calls).toEqual(['add p1×1 [o-demi] replace', 'add p2×2 []']);
  });

  it('SPEC-027-05-SC03 — un plat qui n’est plus proposé est nommé, les autres passent', async () => {
    const { client } = fakeClient(['p1']);
    await expect(checkAndReorder(client, 'o1', { replaceCart: false })).resolves.toEqual({
      added: 1,
      missing: ['Poulet braisé', 'Jus de bissap'],
    });
  });

  it('SPEC-027-05-SC04 — un panier déjà rempli, et oui à la question : il est vidé d’abord', async () => {
    const { client, calls } = fakeClient();
    await checkAndReorder(client, 'o1', { replaceCart: true });
    expect(calls[0]).toBe('clear');
  });

  it.each([
    [401, 'UNAUTHENTICATED'],
    [403, 'FORBIDDEN'],
    [429, 'RATE_LIMITED'],
  ] as const)(
    'SPEC-027-05 « Erreurs et cas limites » — une réponse %i ne dit pas qu’un plat n’est plus proposé : elle est rendue',
    async (status, code) => {
      const { client } = fakeClient();
      vi.mocked(client.cart.addItem).mockRejectedValueOnce(
        new ApiClientError({ status, code, message: 'refused' }),
      );
      await expect(checkAndReorder(client, 'o1', { replaceCart: false })).rejects.toBeInstanceOf(
        ApiClientError,
      );
    },
  );

  it('SPEC-027-05 « Erreurs et cas limites » — une panne réseau est rendue telle quelle', async () => {
    const { client } = fakeClient();
    vi.mocked(client.cart.addItem).mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    await expect(checkAndReorder(client, 'o1', { replaceCart: false })).rejects.toBeInstanceOf(
      ApiClientError,
    );
  });
});

describe('reorder — « Le délai de paiement est passé » (FEAT-028)', () => {
  it('SPEC-028-02 R9 — l’étape unique de FEAT-027 est gardée : les plats ne sont pas relus, le panier n’est pas vidé', async () => {
    const { client, calls } = fakeClient();
    await expect(reorder(client, 'o1', { replaceCart: false })).resolves.toEqual({
      added: 2,
      missing: ['Jus de bissap'],
    });
    expect(calls).toEqual(['add p1×1 [o-demi] replace', 'add p2×2 []']);
    expect(vi.mocked(client.catalog.getProduct)).not.toHaveBeenCalled();
  });
});

/** SPEC-043-02's order: 2 × Frites and 1 × Jus de bissap (with ice). */
const FRITES_BISSAP = {
  id: 'o2',
  items: [
    { productId: 'p-frites', name: 'Frites', quantity: 2, options: [] },
    {
      productId: 'p-bissap',
      name: 'Jus de bissap',
      quantity: 1,
      options: [{ optionId: 'o-glace', name: 'Glacé' }],
    },
  ],
};
const BOTH_OFFERED = [product('p-frites'), product('p-bissap', { options: [{ id: 'o-glace' }] })];

describe('SPEC-043-02 — « Recommander » vérifie les plats avant de toucher au panier', () => {
  it('SPEC-043-02-SC01 — les deux plats sont ajoutés avec leurs quantités et leurs options, le premier avec replaceCart', async () => {
    const { client, calls } = fakeClient([], { order: FRITES_BISSAP, catalogue: BOTH_OFFERED });
    const plan = await planReorder(client, 'o2');
    expect(nothingToReorder(plan)).toBe(false);
    // The check only reads: nothing has touched the cart yet.
    expect(calls).toEqual([]);
    await expect(applyReorder(client, plan, { replaceCart: false })).resolves.toEqual({
      added: 2,
      missing: [],
    });
    expect(calls).toEqual(['add p-frites×2 [] replace', 'add p-bissap×1 [o-glace]']);
  });

  it('SPEC-043-02-SC02 — après « Remplacer » : le panier est vidé, puis les plats de la commande ajoutés', async () => {
    const { client, calls } = fakeClient([], { order: FRITES_BISSAP, catalogue: BOTH_OFFERED });
    const plan = await planReorder(client, 'o2');
    await applyReorder(client, plan, { replaceCart: true });
    expect(calls).toEqual(['clear', 'add p-frites×2 [] replace', 'add p-bissap×1 [o-glace]']);
  });

  it.each([
    ['le Jus de bissap indisponible', product('p-bissap', { available: false })],
    ['son option « Glacé » retirée', product('p-bissap', { options: [{ id: 'o-sucre' }] })],
    [
      'son option « Glacé » indisponible',
      product('p-bissap', { options: [{ id: 'o-glace', isAvailable: false }] }),
    ],
  ])(
    'SPEC-043-02-SC04 — %s : seules les Frites sont ajoutées, le Jus de bissap est nommé',
    async (_case, bissap) => {
      const { client, calls } = fakeClient([], {
        order: FRITES_BISSAP,
        catalogue: [product('p-frites'), bissap],
      });
      await expect(checkAndReorder(client, 'o2', { replaceCart: false })).resolves.toEqual({
        added: 1,
        missing: ['Jus de bissap'],
      });
      expect(calls).toEqual(['add p-frites×2 [] replace']);
    },
  );

  it('SPEC-043-02-SC04 — une option de la commande sans identifiant (on ne peut pas la vérifier) : le Jus de bissap est nommé, jamais remis sans elle', async () => {
    const order = {
      ...FRITES_BISSAP,
      items: [
        FRITES_BISSAP.items[0],
        { ...FRITES_BISSAP.items[1], options: [{ optionId: null, name: 'Glacé' }] },
      ],
    };
    const { client, calls } = fakeClient([], { order, catalogue: BOTH_OFFERED });
    await expect(checkAndReorder(client, 'o2', { replaceCart: false })).resolves.toEqual({
      added: 1,
      missing: ['Jus de bissap'],
    });
    expect(calls).toEqual(['add p-frites×2 [] replace']);
  });

  it('SPEC-043-02-SC04 — le Jus de bissap retiré du menu (404) : seules les Frites sont ajoutées', async () => {
    const { client, calls } = fakeClient([], {
      order: FRITES_BISSAP,
      catalogue: [product('p-frites')],
    });
    await expect(checkAndReorder(client, 'o2', { replaceCart: false })).resolves.toEqual({
      added: 1,
      missing: ['Jus de bissap'],
    });
    expect(calls).toEqual(['add p-frites×2 [] replace']);
  });

  it.each([
    ['aucun plat n’est plus proposé', FRITES_BISSAP],
    ['la commande n’a pas de plats', { id: 'o3', items: [] }],
    [
      'ses plats n’ont plus d’identifiant',
      { id: 'o4', items: [{ productId: null, name: 'Frites', quantity: 1, options: [] }] },
    ],
  ])(
    'SPEC-043-02-SC05 — %s : rien à remettre, et rien n’a touché au panier',
    async (_case, order) => {
      const { client, calls } = fakeClient([], { order, catalogue: [] });
      const plan = await planReorder(client, 'o2');
      expect(nothingToReorder(plan)).toBe(true);
      expect(calls).toEqual([]);
    },
  );

  it('SPEC-043-02-SC06 — deux plats vérifiés, le second refusé à l’ajout : le premier est ajouté, le second nommé', async () => {
    const { client, calls } = fakeClient(['p-bissap'], {
      order: FRITES_BISSAP,
      catalogue: BOTH_OFFERED,
    });
    await expect(checkAndReorder(client, 'o2', { replaceCart: false })).resolves.toEqual({
      added: 1,
      missing: ['Jus de bissap'],
    });
    expect(calls).toEqual(['add p-frites×2 [] replace', 'add p-bissap×1 [o-glace]']);
  });

  it.each([
    ['la commande', 'order', new ApiClientError({ status: 0, code: 'NETWORK', message: 'x' })],
    ['un plat', 'product', new ApiClientError({ status: 0, code: 'NETWORK', message: 'x' })],
    [
      'un plat',
      'product',
      new ApiClientError({ status: 401, code: 'UNAUTHENTICATED', message: 'x' }),
    ],
    ['un plat', 'product', new ApiClientError({ status: 403, code: 'FORBIDDEN', message: 'x' })],
    ['un plat', 'product', new ApiClientError({ status: 408, code: 'UNKNOWN', message: 'x' })],
    ['un plat', 'product', new ApiClientError({ status: 429, code: 'RATE_LIMITED', message: 'x' })],
  ] as const)(
    'SPEC-043-02-SC07 — la relecture de %s échoue (%s) : l’erreur est rendue, le panier n’a pas changé, aucun plat n’est nommé',
    async (_what, where, error) => {
      const { client, calls } = fakeClient([], { order: FRITES_BISSAP, catalogue: BOTH_OFFERED });
      if (where === 'order') vi.mocked(client.orders.get).mockRejectedValueOnce(error);
      else vi.mocked(client.catalog.getProduct).mockRejectedValueOnce(error);
      await expect(planReorder(client, 'o2')).rejects.toBe(error);
      expect(calls).toEqual([]);
    },
  );

  it('SPEC-043-02 « Erreurs et cas limites » — un plat sans identifiant est nommé sans demande ; un plat en deux lignes est lu une fois, ajouté deux fois', async () => {
    const order = {
      id: 'o5',
      items: [
        { productId: 'p-frites', name: 'Frites', quantity: 1, options: [] },
        { productId: null, name: 'Plat supprimé', quantity: 1, options: [] },
        { productId: 'p-frites', name: 'Frites', quantity: 2, options: [] },
      ],
    };
    const { client, calls } = fakeClient([], { order, catalogue: [product('p-frites')] });
    await expect(checkAndReorder(client, 'o5', { replaceCart: false })).resolves.toEqual({
      added: 2,
      missing: ['Plat supprimé'],
    });
    expect(client.catalog.getProduct).toHaveBeenCalledTimes(1);
    expect(client.catalog.getProduct).toHaveBeenCalledWith('p-frites');
    expect(calls).toEqual(['add p-frites×1 [] replace', 'add p-frites×2 []']);
  });
});

describe('SPEC-043-02 points 4 à 6 — le bouton selon le restaurant (reorderOffer)', () => {
  const availability = {
    'r-ouvert': 'OPEN',
    'r-ferme': 'CLOSED',
    'r-pause': 'PAUSED',
    'r-indispo': 'UNAVAILABLE',
  } as const;

  it('SPEC-043-02-SC08 — restaurant ouvert : « Recommander »', () => {
    expect(reorderOffer(availability, 'r-ouvert')).toBe('reorder');
  });

  it.each(['r-ferme', 'r-pause', 'r-indispo'])(
    'SPEC-043-02-SC09 — restaurant pas ouvert en ce moment (%s) : « Fermé pour le moment »',
    (restaurantId) => {
      expect(reorderOffer(availability, restaurantId)).toBe('closed');
    },
  );

  it('SPEC-043-02-SC10 — restaurant absent de la liste publique : pas de bouton', () => {
    expect(reorderOffer(availability, 'r-parti')).toBe('none');
  });

  it('SPEC-043-02 point 6 — liste publique pas encore lue ou illisible : le bouton reste', () => {
    expect(reorderOffer(null, 'r-ferme')).toBe('reorder');
  });
});
