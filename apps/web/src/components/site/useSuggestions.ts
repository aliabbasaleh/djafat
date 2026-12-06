'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { loadCatalogIndex, type CatalogIndex } from '@/lib/catalog-index';
import { suggest, type Suggestions } from '@/lib/site-search';

/**
 * FEAT-027 (SPEC-027-02 R4): the public catalogue, read once per page load from the first time a
 * search field wants it. Unreadable: no suggestions and no message (« Erreurs et cas limites »).
 */
function useCatalog(wanted: boolean): CatalogIndex | null {
  const [catalog, setCatalog] = useState<CatalogIndex | null>(null);
  useEffect(() => {
    if (!wanted || catalog) return;
    let live = true;
    loadCatalogIndex(api)
      .then((index) => {
        if (live) setCatalog(index);
      })
      .catch(() => {
        // No suggestions; Enter still opens the results.
      });
    return () => {
      live = false;
    };
  }, [wanted, catalog]);
  return catalog;
}

/** SPEC-027-02 R2: what to propose for the text; `null` before 2 characters or without a catalogue. */
export function useSuggestions(query: string, wanted: boolean): Suggestions | null {
  const catalog = useCatalog(wanted);
  return useMemo(
    () => (catalog ? suggest(query, catalog.restaurants, catalog.categories) : null),
    [catalog, query],
  );
}

/** SPEC-027-02 R3: where Enter and « Tous les résultats » lead. */
export function resultsHref(query: string): string {
  return `/restaurants?search=${encodeURIComponent(query.trim())}`;
}
