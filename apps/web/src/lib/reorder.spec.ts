import { describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { reorder, type ReorderClient } from './reorder';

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

function fakeClient(refuse: string[] = []) {
  const calls: string[] = [];
  const client = {
    orders: { get: vi.fn(async () => ORDER) },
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
          if (refuse.includes(p.productId)) {
            throw new ApiClientError({ status: 404, code: 'NOT_FOUND', message: 'gone' });
          }
        },
      ),
    },
  } as unknown as ReorderClient;
  return { client, calls };
}

describe('reorder — « Recommander » (FEAT-027)', () => {
  it('SPEC-027-05-SC02 — les plats et leurs options vont au panier ; un plat sans identifiant est nommé', async () => {
    const { client, calls } = fakeClient();
    await expect(reorder(client, 'o1', { replaceCart: false })).resolves.toEqual({
      added: 2,
      missing: ['Jus de bissap'],
    });
    expect(calls).toEqual(['add p1×1 [o-demi] replace', 'add p2×2 []']);
  });

  it('SPEC-027-05-SC03 — un plat qui n’est plus proposé est nommé, les autres passent', async () => {
    const { client } = fakeClient(['p1']);
    await expect(reorder(client, 'o1', { replaceCart: false })).resolves.toEqual({
      added: 1,
      missing: ['Poulet braisé', 'Jus de bissap'],
    });
  });

  it('SPEC-027-05-SC04 — un panier déjà rempli, et oui à la question : il est vidé d’abord', async () => {
    const { client, calls } = fakeClient();
    await reorder(client, 'o1', { replaceCart: true });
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
      await expect(reorder(client, 'o1', { replaceCart: false })).rejects.toBeInstanceOf(
        ApiClientError,
      );
    },
  );

  it('SPEC-027-05 « Erreurs et cas limites » — une panne réseau est rendue telle quelle', async () => {
    const { client } = fakeClient();
    vi.mocked(client.cart.addItem).mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    await expect(reorder(client, 'o1', { replaceCart: false })).rejects.toBeInstanceOf(
      ApiClientError,
    );
  });
});
