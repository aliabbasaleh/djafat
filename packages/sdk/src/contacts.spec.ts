import { describe, expect, it, vi } from 'vitest';
import type { ContactSettings } from './admin-settings.js';
import { createApiClient } from './client.js';
import { CONTACTS_KEEP_MS, createContactsStore, shownContacts } from './contacts.js';
import { SUPPORT_EMAIL } from './support.js';

// FEAT-030 — docs/features/FEAT-030-parametres-admin (SPEC-030-04). Fictitious numbers.

const BUILT = { order: '+23566000000', call: '+23530000000' };
const SAVED: ContactSettings = {
  whatsappOrderNumber: '+23560000001',
  callNumber: '+23530000002',
  supportEmail: 'aide@djafat.test',
};
const EMPTY: ContactSettings = { whatsappOrderNumber: null, callNumber: null, supportEmail: null };
/** Lets the store's read, and what follows it, end. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('SPEC-030-04 — les contacts montrés', () => {
  it('SPEC-030-04-SC03 — la lecture publique : GET /config/contacts', async () => {
    const fetchImpl = vi.fn((_url: string | URL | Request) =>
      Promise.resolve(
        new Response(JSON.stringify(SAVED), { headers: { 'content-type': 'application/json' } }),
      ),
    );
    const api = createApiClient({ baseUrl: 'http://api.test/v1', fetchImpl });
    expect(await api.contacts.get()).toEqual(SAVED);
    expect(String(fetchImpl.mock.calls[0]![0])).toBe('http://api.test/v1/config/contacts');
  });

  it('SPEC-030-04-SC04 — l’enregistré d’abord, celui de la construction pour un champ vide', () => {
    expect(shownContacts(SAVED, BUILT)).toEqual({
      order: '+23560000001',
      call: '+23530000002',
      email: 'aide@djafat.test',
    });
    expect(shownContacts({ ...SAVED, callNumber: null }, BUILT).call).toBe(BUILT.call);
    for (const nothing of [EMPTY, null]) {
      expect(shownContacts(nothing, BUILT)).toEqual({ ...BUILT, email: SUPPORT_EMAIL });
    }
    expect(shownContacts(null, { order: undefined })).toEqual({
      order: '',
      call: '',
      email: SUPPORT_EMAIL,
    });
  });

  it('SPEC-030-04-SC04 — la construction tout de suite, puis l’enregistré, en une seule lecture', async () => {
    const load = vi.fn(() => Promise.resolve(SAVED));
    const store = createContactsStore(BUILT, load);
    const [first, second] = [vi.fn(), vi.fn()];
    expect(load).not.toHaveBeenCalled();
    store.subscribe(first);
    store.subscribe(second);
    expect(store.getSnapshot()).toEqual({ ...BUILT, email: SUPPORT_EMAIL });

    await settled();

    expect(load).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().order).toBe(SAVED.whatsappOrderNumber);
    // What the server rendered stays what React compares the page with.
    expect(store.getServerSnapshot().order).toBe(BUILT.order);
  });

  it('SPEC-030-04-SC04 — rien de changé : aucun écran redessiné, le même objet', async () => {
    const store = createContactsStore(BUILT, () => Promise.resolve(EMPTY));
    const before = store.getSnapshot();
    const listener = vi.fn();
    store.subscribe(listener);
    await settled();
    expect(listener).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toBe(before);
  });

  it('SPEC-030-04-SC04 — une lecture ratée garde tout ; l’écran suivant réessaie', async () => {
    const load = vi
      .fn<() => Promise<ContactSettings>>()
      .mockRejectedValueOnce(new Error('404'))
      .mockResolvedValue(SAVED);
    const store = createContactsStore(BUILT, load);
    store.subscribe(vi.fn())();
    await settled();
    expect(store.getSnapshot().order).toBe(BUILT.order);
    store.subscribe(vi.fn());
    await settled();
    expect(store.getSnapshot().order).toBe(SAVED.whatsappOrderNumber);
  });

  it('SPEC-030-04 R4 — relue par un écran ouvert après 10 minutes, pas avant', async () => {
    let time = 0;
    const load = vi.fn(() => Promise.resolve(SAVED));
    const store = createContactsStore(BUILT, load, () => time);
    store.subscribe(vi.fn());
    await settled();
    time = CONTACTS_KEEP_MS - 1;
    store.subscribe(vi.fn());
    await settled();
    expect(load).toHaveBeenCalledTimes(1);
    time = CONTACTS_KEEP_MS;
    store.subscribe(vi.fn());
    await settled();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
