'use client';

import { createContext, useContext } from 'react';

/**
 * FEAT-026 (SPEC-026-02 R2): the menu shows the restaurant's name and state. A page that changes
 * them (Profil: « Fermer maintenant », « Rouvrir », the name) asks the menu to read them again, so
 * the two never disagree on the same screen. Outside the console's layout it does nothing.
 */
export const RestaurantShellRefresh = createContext<() => void>(() => {});

export function useRefreshRestaurantShell(): () => void {
  return useContext(RestaurantShellRefresh);
}
