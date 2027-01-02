import { useSyncExternalStore } from 'react';
import {
  createContactsStore,
  supportLinks,
  type ShownContacts,
  type SupportLinks,
} from '@djafat/sdk';
import { BUILT_NUMBERS, api } from './api';

const store = createContactsStore(BUILT_NUMBERS, () => api.contacts.get());

/**
 * FEAT-030 (SPEC-030-04 R3, R4): DJAFAT's contacts in this app — the build's at first, then the ones
 * the admin saved in « Paramètres ».
 */
export function useContacts(): ShownContacts {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

/** FEAT-051 (SPEC-051-02 R2): « Appeler DJAFAT » and WhatsApp, wherever the app says to call. */
export function useSupportLinks(): SupportLinks {
  return supportLinks(useContacts());
}
