import { describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { moveGuestCartToAccount, onceAtATime, type CartHandoverClient } from './cart-handover';
import type { GuestCart } from './guest-cart';

const GUEST: GuestCart = {
  restaurant: { id: 'r1', slug: 'chez-fatime', name: 'Chez Fatimé' },
  items: [
    {
      productId: 'p1',
      name: 'Poulet braisé',
      optionIds: ['o-demi'],
      optionNames: ['Demi'],
      quantity: 1,
      unitPriceMinor: '3500',
    },
    {
      productId: 'p2',
      name: 'Frites',
      optionIds: [],
      optionNames: [],
      quantity: 2,
      unitPriceMinor: '1000',
    },
  ],
};

function fakeClient(accountItems: number, refuse: string[] = []) {
  const calls: string[] = [];
  const client = {
    cart: {
      getCart: vi.fn(async () => {
        calls.push('get');
        return {
          cart: accountItems
            ? { items: Array.from({ length: accountItems }, () => ({ quantity: 1 })) }
            : null,
        };
      }),
      clear: vi.fn(async () => {
        calls.push('clear');
        return { cart: null };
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
            throw new ApiClientError({
              status: 422,
              code: 'CART_ITEM_UNAVAILABLE',
              message: 'unavailable',
            });
          }
          return {};
        },
      ),
    },
  } as unknown as CartHandoverClient;
  return { client, calls };
}

describe('cart-handover — le panier du navigateur passe au compte (FEAT-027)', () => {
  it('SPEC-027-04-SC04 — il remplace le panier du compte, qui avait des plats : le message est dû', async () => {
    const { client, calls } = fakeClient(1);
    await expect(moveGuestCartToAccount(client, GUEST)).resolves.toEqual({
      replaced: true,
      missing: [],
    });
    expect(calls).toEqual(['get', 'clear', 'add p1×1 [o-demi] replace', 'add p2×2 []']);
  });

  it('SPEC-027-04 R4 — un compte au panier vide : rien à vider, pas de message', async () => {
    const { client, calls } = fakeClient(0);
    await expect(moveGuestCartToAccount(client, GUEST)).resolves.toEqual({
      replaced: false,
      missing: [],
    });
    expect(calls).toEqual(['get', 'add p1×1 [o-demi] replace', 'add p2×2 []']);
  });

  it('SPEC-027-04-SC05 — un plat qui n’est plus proposé est nommé, les autres passent', async () => {
    const { client } = fakeClient(0, ['p1']);
    await expect(moveGuestCartToAccount(client, GUEST)).resolves.toEqual({
      replaced: false,
      missing: ['Poulet braisé'],
    });
  });

  it('SPEC-027-04 « Erreurs et cas limites » — une panne réseau arrête tout : le panier du navigateur sera gardé', async () => {
    const { client } = fakeClient(0);
    vi.mocked(client.cart.addItem).mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    await expect(moveGuestCartToAccount(client, GUEST)).rejects.toBeInstanceOf(ApiClientError);
  });

  it.each([
    [401, 'UNAUTHENTICATED'],
    [403, 'FORBIDDEN'],
    [429, 'RATE_LIMITED'],
  ] as const)(
    'SPEC-027-04 « Erreurs et cas limites » — une réponse %i ne dit rien du plat : tout s’arrête, le panier du navigateur sera gardé',
    async (status, code) => {
      const { client } = fakeClient(0);
      vi.mocked(client.cart.addItem).mockRejectedValueOnce(
        new ApiClientError({ status, code, message: 'refused' }),
      );
      await expect(moveGuestCartToAccount(client, GUEST)).rejects.toBeInstanceOf(ApiClientError);
      expect(client.cart.addItem).toHaveBeenCalledTimes(1);
    },
  );

  it('SPEC-027-04 R4 — un seul passage à la fois, même lu deux fois ensemble', async () => {
    let runs = 0;
    const work = vi.fn(async () => {
      runs += 1;
      await new Promise((r) => setTimeout(r, 5));
      return runs;
    });
    const run = onceAtATime(work);
    const [a, b] = await Promise.all([run(), run()]);
    expect(work).toHaveBeenCalledTimes(1);
    expect([a, b]).toEqual([1, 1]);
    await run();
    expect(work).toHaveBeenCalledTimes(2);
  });
});
