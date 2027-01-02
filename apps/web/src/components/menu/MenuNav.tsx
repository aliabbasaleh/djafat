'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { MenuCategoryWithProducts } from '@djafat/sdk';
import { cx } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { MENU_SEARCH_MAX, categoryAnchor } from '@/lib/menu-view';
import styles from './Menu.module.css';

/**
 * FEAT-041 (SPEC-041-01 points 2, 3): the menu's categories, a row of links kept under the site's
 * bar, the one being read marked (`aria-current`) and kept in view; at its end, « Rechercher dans
 * le menu », which turns the row into a search field until « Fermer la recherche ».
 */
export function MenuNav({
  categories,
  icons,
  activeId,
  onSelect,
  searchOpen,
  query,
  onQuery,
  onOpenSearch,
  onCloseSearch,
}: {
  readonly categories: readonly MenuCategoryWithProducts[];
  readonly icons: Readonly<Record<string, ReactNode>>;
  readonly activeId: string | null;
  readonly onSelect: (categoryId: string) => void;
  readonly searchOpen: boolean;
  readonly query: string;
  readonly onQuery: (query: string) => void;
  readonly onOpenSearch: () => void;
  readonly onCloseSearch: () => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(searchOpen);

  // SC06: closing the search gives the focus back to « Rechercher dans le menu ».
  useEffect(() => {
    if (searchOpen) fieldRef.current?.focus();
    else if (wasOpen.current) searchButtonRef.current?.focus();
    wasOpen.current = searchOpen;
  }, [searchOpen]);

  // Point 2: the row scrolls itself to keep the active tab in view.
  useEffect(() => {
    const row = rowRef.current;
    if (!row || activeId === null) return;
    const tab = row.querySelector<HTMLElement>(`[data-category="${CSS.escape(activeId)}"]`);
    if (!tab || typeof row.scrollTo !== 'function') return;
    const left = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left) });
  }, [activeId]);

  return (
    <nav className={styles['nav']} aria-label="Catégories du menu" data-menu-nav="">
      {searchOpen ? (
        <div className={styles['searchRow']}>
          <Icon name="search" size={20} />
          <input
            ref={fieldRef}
            type="search"
            className={styles['searchField']}
            aria-label="Rechercher un plat"
            placeholder="Rechercher un plat"
            maxLength={MENU_SEARCH_MAX}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onCloseSearch();
            }}
          />
          <button
            type="button"
            className={styles['navButton']}
            aria-label="Fermer la recherche"
            onClick={onCloseSearch}
          >
            <Icon name="x" size={20} />
          </button>
        </div>
      ) : (
        <div className={styles['navRow']}>
          <div ref={rowRef} className={styles['tabs']}>
            {categories.map((category) => (
              <a
                key={category.id}
                href={`#${categoryAnchor(category.id)}`}
                data-category={category.id}
                className={cx(styles['tab'])}
                aria-current={activeId === category.id ? 'true' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onSelect(category.id);
                }}
              >
                {icons[category.id]}
                {category.name}
              </a>
            ))}
          </div>
          <button
            ref={searchButtonRef}
            type="button"
            className={styles['navButton']}
            aria-label="Rechercher dans le menu"
            onClick={onOpenSearch}
          >
            <Icon name="search" size={20} />
          </button>
        </div>
      )}
    </nav>
  );
}
