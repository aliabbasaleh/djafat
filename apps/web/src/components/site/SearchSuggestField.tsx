'use client';

import { useState } from 'react';
import { VisuallyHidden } from '@djafat/ui';
import { SearchInput } from '@/components/ui-client';
import { suggestionsLabel } from '@/lib/site-search';
import { SuggestionList } from './SuggestionList';
import { useSuggestions } from './useSuggestions';
import styles from './SiteSearch.module.css';

/**
 * FEAT-027 (SPEC-027-02 R6): the big search fields of the home page and `/restaurants` keep their
 * place and propose the same suggestions as the bar. The field stays inside its `GET` form: without
 * JavaScript, or with Enter, it opens the results page as before.
 */
export function SearchSuggestField({
  label,
  defaultValue,
}: {
  readonly label: string;
  readonly defaultValue: string;
}) {
  const [query, setQuery] = useState(defaultValue);
  const [show, setShow] = useState(false);
  const suggestions = useSuggestions(query, show);
  const count = suggestions ? suggestions.restaurants.length + suggestions.categories.length : 0;

  return (
    <div
      className={styles['field']}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setShow(false);
      }}
    >
      <SearchInput
        label={label}
        name="search"
        placeholder={label}
        value={query}
        maxLength={80}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => {
          setQuery(event.target.value);
          setShow(true);
        }}
        onFocus={() => setShow(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setShow(false);
        }}
      />
      <VisuallyHidden>
        <span aria-live="polite">{show && suggestions ? suggestionsLabel(count) : ''}</span>
      </VisuallyHidden>
      {show && suggestions && (
        <div className={styles['dropdown']}>
          <SuggestionList query={query} suggestions={suggestions} onPick={() => setShow(false)} />
        </div>
      )}
    </div>
  );
}
