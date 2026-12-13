'use client';

import { createContext, useContext } from 'react';
import { NO_COUNTS, type AdminCounts } from '@/lib/admin-nav';

/**
 * FEAT-034 (SPEC-034-01 R5): the counts the layout reads for the menu (demandes, remboursements,
 * versements), shared with the Accueil so they are not read twice — with the ones read at least
 * once, so the Accueil tells « not read yet » (« … ») from « unreadable » (« — »).
 */
export interface SharedCounts {
  readonly counts: AdminCounts;
  readonly read: ReadonlySet<keyof AdminCounts>;
}

const AdminCountsContext = createContext<SharedCounts>({ counts: NO_COUNTS, read: new Set() });

export const AdminCountsProvider = AdminCountsContext.Provider;

export function useAdminCounts(): SharedCounts {
  return useContext(AdminCountsContext);
}
