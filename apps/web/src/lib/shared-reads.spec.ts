import { describe, expect, it, vi } from 'vitest';
import { sharedRead, withSharedRead } from './shared-reads';

/** A load whose answers the test releases by hand. */
function controlledLoad<T>() {
  const pending: Array<{ resolve: (v: T) => void; reject: (e: unknown) => void }> = [];
  const load = vi.fn(
    () =>
      new Promise<T>((resolve, reject) => {
        pending.push({ resolve, reject });
      }),
  );
  return { load, pending };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('sharedRead (FEAT-039, F-77)', () => {
  it('SPEC-039-01-SC01 — reads asked at the same moment share one request', async () => {
    const { load, pending } = controlledLoad<string>();
    const read = sharedRead(load, 2000, () => 'token-a');
    const a = read.read();
    const b = read.read();
    expect(load).toHaveBeenCalledTimes(1);
    pending[0]!.resolve('panier');
    await expect(Promise.all([a, b])).resolves.toEqual(['panier', 'panier']);
  });

  it('SPEC-039-01-SC02 — the answer is reused for 2 s, then a new request', async () => {
    let clock = 1_000;
    const { load, pending } = controlledLoad<string>();
    const read = sharedRead(
      load,
      2000,
      () => 'token-a',
      () => clock,
    );
    const first = read.read();
    pending[0]!.resolve('v1');
    await first;
    await flush();
    clock += 1_999;
    await expect(read.read()).resolves.toBe('v1');
    expect(load).toHaveBeenCalledTimes(1);
    clock += 1;
    const again = read.read();
    expect(load).toHaveBeenCalledTimes(2);
    pending[1]!.resolve('v2');
    await expect(again).resolves.toBe('v2');
  });

  it('SPEC-039-01-SC03 — a change forgets the answer, even when the change fails', async () => {
    const { load, pending } = controlledLoad<string>();
    const cart = sharedRead(load, 2000, () => 'token-a');
    const first = cart.read();
    pending[0]!.resolve('vide');
    await first;
    const ns = withSharedRead(
      {
        getCart: () => Promise.resolve('jamais appelé'),
        addItem: vi.fn(() => Promise.resolve('ajouté')),
        removeItem: vi.fn(() => Promise.reject(new Error('refusé'))),
        quote: vi.fn(() => Promise.resolve('devis')),
      },
      { shared: { name: 'getCart', read: cart }, untouched: ['quote'], forgets: [cart] },
    );
    await expect(ns.getCart()).resolves.toBe('vide');
    expect(load).toHaveBeenCalledTimes(1);

    await expect(ns.addItem()).resolves.toBe('ajouté');
    void ns.getCart();
    expect(load).toHaveBeenCalledTimes(2);
    pending[1]!.resolve('frites');
    await flush();

    await expect(ns.removeItem()).rejects.toThrow('refusé');
    void ns.getCart();
    expect(load).toHaveBeenCalledTimes(3);

    // A read that changes nothing (the quote) keeps the answer.
    pending[2]!.resolve('frites');
    await flush();
    await expect(ns.quote()).resolves.toBe('devis');
    void ns.getCart();
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('SPEC-039-01-SC04 — another session never reuses the answer; a failed read is never kept', async () => {
    let token = 'token-a';
    const { load, pending } = controlledLoad<string>();
    const read = sharedRead(load, 2000, () => token);
    const a = read.read();
    pending[0]!.resolve('panier de A');
    await a;
    token = 'token-b';
    void read.read();
    expect(load).toHaveBeenCalledTimes(2);
    pending[1]!.reject(new Error('réseau'));
    await flush();
    void read.read();
    expect(load).toHaveBeenCalledTimes(3);
  });
});
