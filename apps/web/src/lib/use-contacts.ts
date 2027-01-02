'use client';

import { useSyncExternalStore } from 'react';
import { createContactsStore, type ShownContacts } from '@djafat/sdk';
import { api } from '@/lib/api';
import { SUPPORT_NUMBERS } from '@/lib/support-contact';

const store = createContactsStore(SUPPORT_NUMBERS, () => api.contacts.get());

/**
 * FEAT-030 (SPEC-030-04 R3, R4): DJAFAT's contacts on this site — the build's at first, then the ones
 * the admin saved in « Paramètres ».
 */
export function useContacts(): ShownContacts {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}
