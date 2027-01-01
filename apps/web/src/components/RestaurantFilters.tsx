'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Route } from 'next';
import type { CategoryOption } from '@djafat/sdk';
import { CategoryChip, Drawer, PageLink, Popover, WIDE_QUERY, cx, useMediaQuery } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import {
  SORT_CHOICES,
  categoryHref,
  isCategorySelected,
  openNowHref,
  sortHref,
  sortLabel,
  type ListFilters,
} from '@/lib/restaurant-filters';
import styles from './RestaurantFilters.module.css';

const SORT_TITLE = 'Trier les restaurants';

/**
 * FEAT-043 (SPEC-043-04 points 2 to 6): the list's row of chips, under the title — « Ouvert
 * maintenant », « Trier : … », then the categories, in the server's order. The chips are links
 * (they work without JavaScript, R3); « Trier » opens a sheet from the bottom under 905 px and a
 * menu under the chip above, whose choices are links too. What is chosen looks chosen and is
 * announced (`aria-current`). One line at every width (FEAT-043-Q18): under 905 px the whole row
 * scrolls sideways; from 905 px « Ouvert maintenant » and « Trier » stay and the categories scroll
 * (two lists, so that « Trier »'s menu is never cut by the scrolling).
 */
export function RestaurantFilters({
  filters,
  categories,
  icons = {},
}: {
  readonly filters: ListFilters;
  readonly categories: readonly CategoryOption[];
  /** FEAT-052: each category's icon by its name, drawn on the server (the library stays there). */
  readonly icons?: Readonly<Record<string, ReactNode>>;
}) {
  const wide = useMediaQuery(WIDE_QUERY);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const sorted = filters.sort !== undefined && filters.sort !== 'recommended';
  const current = filters.sort ?? 'recommended';
  const rowRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLUListElement>(null);

  // Point 6: the chosen category is seen — what scrolls (the row under 905 px, the categories
  // from 905 px) scrolls sideways to show it.
  useEffect(() => {
    const chosen = categoriesRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const candidates: ReadonlyArray<HTMLElement | null> = [categoriesRef.current, rowRef.current];
    const scroller = candidates.find(
      (el): el is HTMLElement => el !== null && el.scrollWidth > el.clientWidth,
    );
    if (!chosen || !scroller) return;
    const box = scroller.getBoundingClientRect();
    const chip = chosen.getBoundingClientRect();
    // Only as far as needed: the start of the row (« Ouvert maintenant », « Trier ») stays in
    // view as much as the screen allows.
    if (chip.right > box.right) scroller.scrollLeft += chip.right - box.right + 16;
    else if (chip.left < box.left) scroller.scrollLeft -= box.left - chip.left + 16;
  }, [filters.search, filters.kind]);

  const trigger = (
    <button
      type="button"
      className={cx(styles['sortChip'], sorted && styles['selected'])}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => setOpen((was) => !was)}
    >
      {`Trier : ${sortLabel(filters.sort)}`}
      <Icon name="chevron-down" size={16} />
    </button>
  );

  const choices = (
    <ul className={styles['choices']}>
      {SORT_CHOICES.map((choice) => {
        const chosen = choice.value === current;
        return (
          <li key={choice.value}>
            <PageLink
              // FEAT-045 (SPEC-045-04 R3): a built link, typed where it is given.
              href={sortHref(filters, choice.value) as Route}
              className={cx(styles['choice'], chosen && styles['choiceCurrent'])}
              aria-current={chosen ? 'true' : undefined}
              onClick={close}
            >
              {choice.label}
              {chosen && <Icon name="circle-check" size={20} />}
            </PageLink>
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav aria-label="Filtres" className={styles['row']}>
      <div ref={rowRef} className={styles['scroller']}>
        <ul className={styles['controls']}>
          <li>
            <CategoryChip
              label="Ouvert maintenant"
              href={openNowHref(filters)}
              selected={filters.openNow}
            />
          </li>
          <li>
            {wide ? (
              <Popover open={open} onClose={close} trigger={trigger} label={SORT_TITLE}>
                {choices}
              </Popover>
            ) : (
              trigger
            )}
          </li>
        </ul>
        {categories.length > 0 && (
          <ul ref={categoriesRef} className={styles['categories']}>
            {categories.map((category) => (
              <li key={category.name} data-category="">
                <CategoryChip
                  label={category.name}
                  href={categoryHref(filters, category)}
                  icon={icons[category.name]}
                  selected={isCategorySelected(filters, category)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      {!wide && (
        <Drawer open={open} onClose={close} title={SORT_TITLE} side="bottom">
          {choices}
        </Drawer>
      )}
    </nav>
  );
}
