import type { ContactSettings } from './admin-settings.js';
import type { ApiHttp } from './http.js';
import { SUPPORT_EMAIL, type SupportNumbers } from './support.js';

/** FEAT-030 (SPEC-030-04 R2): `api.contacts`, what the admin saved in « Paramètres », for everyone. */
export function createContactsClient(http: ApiHttp) {
  return {
    get: () => http.get<ContactSettings>('/config/contacts'),
  };
}

/** DJAFAT's contacts as an app shows them. */
export interface ShownContacts extends SupportNumbers {
  readonly order: string;
  readonly call: string;
  readonly email: string;
}

/**
 * SPEC-030-04 R3: each contact the admin saved, else the one of the build — so a field left empty,
 * or a server that does not answer, never leaves a customer without a way to reach DJAFAT.
 */
export function shownContacts(saved: ContactSettings | null, built: SupportNumbers): ShownContacts {
  return {
    order: saved?.whatsappOrderNumber || built.order || '',
    call: saved?.callNumber || built.call || '',
    email: saved?.supportEmail || SUPPORT_EMAIL,
  };
}

/** What React's `useSyncExternalStore` takes. */
export interface ContactsStore {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => ShownContacts;
  readonly getServerSnapshot: () => ShownContacts;
}

/** An app left open (a console, a courier's phone) asks again when a screen with a contact opens. */
export const CONTACTS_KEEP_MS = 10 * 60_000;

/**
 * SPEC-030-04 R3, R4: the contacts of one app. The build's show at once; the saved ones are asked
 * for when the first screen that shows a contact opens, once for all of them. A failed read changes
 * nothing and is tried again by the next screen.
 */
export function createContactsStore(
  built: SupportNumbers,
  load: () => Promise<ContactSettings>,
  now: () => number = Date.now,
): ContactsStore {
  const initial = shownContacts(null, built);
  const listeners = new Set<() => void>();
  let current = initial;
  let loading = false;
  let loadedAt: number | null = null;

  async function read(): Promise<void> {
    if (loading || (loadedAt !== null && now() - loadedAt < CONTACTS_KEEP_MS)) return;
    loading = true;
    try {
      const next = shownContacts(await load(), built);
      loadedAt = now();
      if (
        next.order !== current.order ||
        next.call !== current.call ||
        next.email !== current.email
      ) {
        current = next;
        for (const listener of listeners) listener();
      }
    } catch {
      // The contacts already shown stay.
    } finally {
      loading = false;
    }
  }

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      void read();
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => current,
    getServerSnapshot: () => initial,
  };
}
