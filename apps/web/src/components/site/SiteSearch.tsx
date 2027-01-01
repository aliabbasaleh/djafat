'use client';

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import type { Route } from 'next';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { VisuallyHidden, useOverlay } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { listHref, parseSort, type SortKey } from '@/lib/restaurant-filters';
import { EARLY_SEARCH, SEARCH_READY } from '@/lib/pre-paint';
import { suggestionsLabel } from '@/lib/site-search';
import { SuggestionList } from './SuggestionList';
import {
  resultsHref,
  useSuggestions,
  type KeptFilters,
  type ShownSuggestions,
} from './useSuggestions';
import headerStyles from './SiteHeader.module.css';
import styles from './SiteSearch.module.css';

export const SEARCH_LABEL = 'Rechercher un restaurant ou un plat';

/** « 2 suggestions » for the polite zone; nothing before 2 characters. */
function announce(suggestions: ShownSuggestions | null): string {
  if (!suggestions) return '';
  const count =
    suggestions.restaurants.length + suggestions.categories.length + suggestions.menu.length;
  // Nothing yet is not « Aucune suggestion » while the server is still asked for the dishes.
  return count === 0 && suggestions.asking ? '' : suggestionsLabel(count);
}

/**
 * SPEC-027-02 v3 (FEAT-051-Q15): the site's only search. On the list, the field shows the address's
 * search, and a new one keeps « Ouvert maintenant » and the sort (SPEC-043-04 point 1).
 * The boundary: a page built ahead of time does not know its query; it gets the same field, empty.
 */
export function SiteSearch() {
  return (
    <Suspense fallback={<BarSearch search="" openNow={false} sort={undefined} />}>
      <AddressSearch />
    </Suspense>
  );
}

function AddressSearch() {
  const onList = usePathname() === '/restaurants';
  const params = useSearchParams();
  return (
    <BarSearch
      search={onList ? (params.get('search')?.trim() ?? '') : ''}
      openNow={onList && params.get('openNow') === 'true'}
      sort={onList ? parseSort(params.get('sort') ?? undefined) : undefined}
    />
  );
}

/**
 * FEAT-027 (SPEC-027-02 R1): the bar's search. From 905 px, a field in the bar with the suggestions
 * under it; under 905 px, a magnifier that opens the « Rechercher » window over the page (back
 * button, the field with the focus, a button to clear). Without JavaScript the field stays a form
 * that opens the results.
 */
function BarSearch({
  search,
  openNow,
  sort,
}: {
  /** The search in the list's address; empty everywhere else. */
  readonly search: string;
  readonly openNow: boolean;
  readonly sort: SortKey | undefined;
}) {
  const router = useRouter();
  const keep = useMemo<KeptFilters>(() => ({ openNow, sort }), [openNow, sort]);
  const [query, setQuery] = useState(search);
  // The address changed (a chip, back, another page): the field follows it.
  const [shown, setShown] = useState(search);
  if (shown !== search) {
    setShown(search);
    setQuery(search);
  }
  const [showList, setShowList] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const suggestions = useSuggestions(query, showList || sheetOpen);

  // R8: the magnifier was touched before this script came — its window takes over, with the text.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute(SEARCH_READY, '');
    const typed = root.getAttribute(EARLY_SEARCH);
    if (typed === null) return;
    root.removeAttribute(EARLY_SEARCH);
    setQuery(typed);
    setSheetOpen(true);
  }, []);

  const go = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const text = query.trim();
      // « Erreurs »: an empty text searches nothing; on results, it takes their search out.
      if (text === '' && search === '') return;
      setShowList(false);
      setSheetOpen(false);
      router.push((text === '' ? listHref(keep) : resultsHref(text, keep)) as Route);
    },
    [query, search, keep, router],
  );

  const picked = useCallback(() => {
    setShowList(false);
    setSheetOpen(false);
    setQuery(search);
  }, [search]);

  // Stable: the overlay's focus trap starts again whenever its `onClose` changes.
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <>
      <div
        className={headerStyles['searchField']}
        data-site-search=""
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setShowList(false);
        }}
      >
        <form action="/restaurants" method="get" role="search" onSubmit={go}>
          <SearchBox
            query={query}
            onQuery={(text) => {
              setQuery(text);
              setShowList(true);
            }}
            onFocus={() => setShowList(true)}
            onEscape={() => setShowList(false)}
            clearable
          />
          <KeptFields keep={keep} />
        </form>
        <VisuallyHidden>
          <span aria-live="polite">{showList ? announce(suggestions) : ''}</span>
        </VisuallyHidden>
        {showList && suggestions && (
          <div className={styles['dropdown']}>
            <SuggestionList query={query} suggestions={suggestions} keep={keep} onPick={picked} />
          </div>
        )}
      </div>

      <button
        type="button"
        className={`${headerStyles['iconButton']} ${headerStyles['searchButton']}`}
        data-search-open=""
        aria-label="Rechercher"
        aria-haspopup="dialog"
        aria-expanded={sheetOpen}
        onClick={() => setSheetOpen(true)}
      >
        <Icon name="search" size={24} />
      </button>
      {sheetOpen && (
        <SearchSheet
          query={query}
          onQuery={setQuery}
          suggestions={suggestions}
          keep={keep}
          onSubmit={go}
          onPick={picked}
          onClose={closeSheet}
        />
      )}
    </>
  );
}

/** Without JavaScript too, a new search keeps the list's filters. */
function KeptFields({ keep }: { readonly keep: KeptFilters }) {
  return (
    <>
      {keep.openNow && <input type="hidden" name="openNow" value="true" />}
      {keep.sort && keep.sort !== 'recommended' && (
        <input type="hidden" name="sort" value={keep.sort} />
      )}
    </>
  );
}

/**
 * The search field itself: an `input type="search"` named for what it finds, its magnifier, which
 * sends the search, and (`clearable`) a cross — the phone's window has its own beside the field.
 */
function SearchBox({
  query,
  onQuery,
  onFocus,
  onEscape,
  inputRef,
  clearable = false,
}: {
  readonly query: string;
  readonly onQuery: (text: string) => void;
  readonly onFocus?: () => void;
  readonly onEscape?: () => void;
  readonly inputRef?: RefObject<HTMLInputElement | null>;
  readonly clearable?: boolean;
}) {
  const ownRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? ownRef;
  return (
    <span className={styles['box']}>
      <button type="submit" className={styles['boxButton']} aria-label="Lancer la recherche">
        <Icon name="search" size={20} />
      </button>
      <input
        ref={ref}
        type="search"
        name="search"
        className={styles['input']}
        aria-label={SEARCH_LABEL}
        placeholder={SEARCH_LABEL}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        maxLength={80}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onFocus={onFocus}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          if (event.key === 'Escape' && onEscape) {
            event.preventDefault();
            onEscape();
          }
        }}
      />
      {clearable && query !== '' && (
        <button
          type="button"
          className={styles['boxButton']}
          aria-label="Effacer la recherche"
          onClick={() => {
            onQuery('');
            ref.current?.focus();
          }}
        >
          <Icon name="x" size={20} />
        </button>
      )}
    </span>
  );
}

/** R1 (phone): the « Rechercher » window over the page; Échap and the back button close it. */
function SearchSheet({
  query,
  onQuery,
  suggestions,
  keep,
  onSubmit,
  onPick,
  onClose,
}: {
  readonly query: string;
  readonly onQuery: (text: string) => void;
  readonly suggestions: ShownSuggestions | null;
  readonly keep: KeptFilters;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onPick: () => void;
  readonly onClose: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useOverlay(true, onClose, sheetRef);

  // The field has the focus (the overlay gives it to the first button first); the page stays put.
  useEffect(() => {
    inputRef.current?.focus();
    const body = document.body;
    const before = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = before;
    };
  }, []);

  return createPortal(
    <div
      ref={sheetRef}
      className={styles['sheet']}
      role="dialog"
      aria-modal="true"
      aria-label="Rechercher"
    >
      <form
        action="/restaurants"
        method="get"
        role="search"
        className={styles['sheetBar']}
        onSubmit={onSubmit}
      >
        <button
          type="button"
          className={styles['sheetButton']}
          aria-label="Retour"
          onClick={onClose}
        >
          <Icon name="arrow-left" size={24} />
        </button>
        <SearchBox query={query} onQuery={onQuery} inputRef={inputRef} />
        <KeptFields keep={keep} />
        {query !== '' && (
          <button
            type="button"
            className={styles['sheetButton']}
            aria-label="Effacer la recherche"
            onClick={() => {
              onQuery('');
              inputRef.current?.focus();
            }}
          >
            <Icon name="x" size={20} />
          </button>
        )}
      </form>
      <VisuallyHidden>
        <span aria-live="polite">{announce(suggestions)}</span>
      </VisuallyHidden>
      <div className={styles['sheetBody']}>
        {suggestions ? (
          <SuggestionList query={query} suggestions={suggestions} keep={keep} onPick={onPick} />
        ) : (
          <p className={styles['hint']}>
            Tapez au moins 2 lettres : un restaurant, un plat, une catégorie.
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}
