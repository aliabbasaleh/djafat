'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { loadCatalogIndex, type CatalogIndex } from '@/lib/catalog-index';
import { listHref, type ListFilters } from '@/lib/restaurant-filters';
import {
  MIN_QUERY_LENGTH,
  foldText,
  menuMatches,
  suggest,
  type SearchRestaurant,
  type Suggestions,
} from '@/lib/site-search';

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

/** R9: how long the typing rests before the server is asked. */
const MENU_DELAY_MS = 300;
/** R9: enough to have 5 left once those found by their name are taken out. */
const MENU_LIMIT = 10;

/**
 * R9: the restaurants the server finds for the text — by their dishes, which the browser does not
 * have. `null` while it is asked; unreadable, none (no message).
 */
function useServerMatches(query: string, wanted: boolean): readonly SearchRestaurant[] | null {
  const text = query.trim();
  const [answer, setAnswer] = useState<{
    readonly text: string;
    readonly items: readonly SearchRestaurant[];
  } | null>(null);
  useEffect(() => {
    if (!wanted || foldText(text).length < MIN_QUERY_LENGTH) return;
    let live = true;
    const timer = setTimeout(() => {
      api.catalog
        .listRestaurants({ search: text, limit: MENU_LIMIT })
        .then(({ items }) => {
          if (live) setAnswer({ text, items });
        })
        .catch(() => {
          if (live) setAnswer({ text, items: [] });
        });
    }, MENU_DELAY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [text, wanted]);
  return answer?.text === text ? answer.items : null;
}

export interface ShownSuggestions extends Suggestions {
  /** R9: « Au menu » — restaurants found by what they serve, not by their name. */
  readonly menu: readonly SearchRestaurant[];
  /** The server has not answered for this text yet. */
  readonly asking: boolean;
}

/** SPEC-027-02 R2, R9: what to propose for the text; `null` before 2 characters or without a catalogue. */
export function useSuggestions(query: string, wanted: boolean): ShownSuggestions | null {
  const catalog = useCatalog(wanted);
  const matches = useServerMatches(query, wanted);
  return useMemo(() => {
    const named = catalog ? suggest(query, catalog.restaurants, catalog.categories) : null;
    if (!named) return null;
    return { ...named, menu: menuMatches(matches ?? [], query), asking: matches === null };
  }, [catalog, matches, query]);
}

/** What a new search keeps from the list it starts from (SPEC-043-04 point 1). */
export type KeptFilters = Pick<ListFilters, 'openNow' | 'sort'>;

/** SPEC-027-02 R3: where Enter and « Tous les résultats » lead. */
export function resultsHref(query: string, keep: KeptFilters): string {
  const list = listHref({ openNow: keep.openNow, sort: keep.sort });
  return `${list}${list.includes('?') ? '&' : '?'}search=${encodeURIComponent(query.trim())}`;
}
