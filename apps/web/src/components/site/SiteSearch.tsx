'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { VisuallyHidden, useOverlay } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { suggestionsLabel, type Suggestions } from '@/lib/site-search';
import { SuggestionList } from './SuggestionList';
import { resultsHref, useSuggestions } from './useSuggestions';
import headerStyles from './SiteHeader.module.css';
import styles from './SiteSearch.module.css';

export const SEARCH_LABEL = 'Rechercher un restaurant ou une catégorie';

/** « 2 suggestions » for the polite zone; nothing before 2 characters. */
function announce(suggestions: Suggestions | null): string {
  return suggestions
    ? suggestionsLabel(suggestions.restaurants.length + suggestions.categories.length)
    : '';
}

/**
 * FEAT-027 (SPEC-027-02 R1): the bar's search. From 905 px, a field in the bar with the suggestions
 * under it; under 905 px, a magnifier that opens the « Rechercher » window over the page (back
 * button, the field with the focus, a button to clear). Without JavaScript the field stays a form
 * that opens the results.
 */
export function SiteSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [showList, setShowList] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const suggestions = useSuggestions(query, showList || sheetOpen);

  const go = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (query.trim() === '') return; // « Erreurs »: an empty text searches nothing.
      setShowList(false);
      setSheetOpen(false);
      router.push(resultsHref(query) as Route);
    },
    [query, router],
  );

  const picked = useCallback(() => {
    setShowList(false);
    setSheetOpen(false);
    setQuery('');
  }, []);

  // Stable: the overlay's focus trap starts again whenever its `onClose` changes.
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <>
      <div
        className={headerStyles['searchField']}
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
          />
        </form>
        <VisuallyHidden>
          <span aria-live="polite">{showList ? announce(suggestions) : ''}</span>
        </VisuallyHidden>
        {showList && suggestions && (
          <div className={styles['dropdown']}>
            <SuggestionList query={query} suggestions={suggestions} onPick={picked} />
          </div>
        )}
      </div>

      <button
        type="button"
        className={`${headerStyles['iconButton']} ${headerStyles['searchButton']}`}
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
          onSubmit={go}
          onPick={picked}
          onClose={closeSheet}
        />
      )}
    </>
  );
}

/** The search field itself: an `input type="search"` named for what it finds. */
function SearchBox({
  query,
  onQuery,
  onFocus,
  onEscape,
  inputRef,
}: {
  readonly query: string;
  readonly onQuery: (text: string) => void;
  readonly onFocus?: () => void;
  readonly onEscape?: () => void;
  readonly inputRef?: RefObject<HTMLInputElement | null>;
}) {
  return (
    <span className={styles['box']}>
      <span className={styles['boxIcon']} aria-hidden="true">
        <Icon name="search" size={20} />
      </span>
      <input
        ref={inputRef}
        type="search"
        name="search"
        className={styles['input']}
        aria-label={SEARCH_LABEL}
        placeholder="Rechercher un restaurant, une catégorie"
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
    </span>
  );
}

/** R1 (phone): the « Rechercher » window over the page; Échap and the back button close it. */
function SearchSheet({
  query,
  onQuery,
  suggestions,
  onSubmit,
  onPick,
  onClose,
}: {
  readonly query: string;
  readonly onQuery: (text: string) => void;
  readonly suggestions: Suggestions | null;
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
          <SuggestionList query={query} suggestions={suggestions} onPick={onPick} />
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
