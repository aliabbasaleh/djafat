'use client';

import { createContext } from 'react';

/**
 * FEAT-041 (SPEC-041-02 point 3): inside the dish's panel, « Ajouter au panier » closes it. Absent on
 * the dish's own page, which stays.
 */
export const DishPanelContext = createContext<{ readonly close: () => void } | null>(null);
