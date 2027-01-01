'use client';

import type { Route } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { highlightRange, type SearchRestaurant } from '@/lib/site-search';
import { Icon } from '@/components/ui-client';
import { categoryHref } from '@/lib/restaurant-filters';
import { resultsHref, type KeptFilters, type ShownSuggestions } from './useSuggestions';
import styles from './SiteSearch.module.css';

/** R2: what a restaurant's line says about now. */
function availabilityText(availability: string): string {
  return availability === 'OPEN' ? 'Ouvert' : 'Fermé pour le moment';
}

function restaurantsText(count: number): string {
  return count === 1 ? '1 restaurant' : `${count} restaurants`;
}

/** VIS03, VIS05: the name, the letters that match the text underlined. */
function Highlighted({ text, query }: { readonly text: string; readonly query: string }) {
  const range = highlightRange(text, query);
  if (!range) return <>{text}</>;
  return (
    <>
      {text.slice(0, range.start)}
      <span className={styles['match']}>{text.slice(range.start, range.end)}</span>
      {text.slice(range.end)}
    </>
  );
}

/** VIS03: a chevron at the end of a row on a phone (none under the computer's field). */
function Chevron() {
  return (
    <span className={styles['chevron']} aria-hidden="true">
      <Icon name="chevron-right" size={20} />
    </span>
  );
}

/** A group of restaurants: « Restaurants » (by their name), « Au menu » (by what they serve). */
function RestaurantGroup({
  title,
  restaurants,
  query,
  onPick,
}: {
  readonly title: string;
  readonly restaurants: readonly SearchRestaurant[];
  readonly query: string;
  readonly onPick: () => void;
}) {
  if (restaurants.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3 className={styles['groupTitle']}>{title}</h3>
      <ul className={styles['list']}>
        {restaurants.map((restaurant) => (
          <li key={restaurant.id}>
            <Link
              href={`/restaurants/${restaurant.slug}` as Route}
              className={styles['option']}
              onClick={onPick}
            >
              <span className={styles['optionIcon']} aria-hidden="true">
                <Icon name="store" size={20} />
              </span>
              <span className={styles['optionText']}>
                <span className={styles['optionName']}>
                  <Highlighted text={restaurant.name} query={query} />
                </span>
                <span className={styles['optionMeta']}>
                  {availabilityText(restaurant.availability)}
                </span>
              </span>
              <Chevron />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * FEAT-027 (SPEC-027-02 R2, R3, R7, R9): the suggestions under a search field — restaurants, then
 * categories, then the restaurants that serve it (« Au menu »), then « Tous les résultats pour « … » », which stays when nothing matches (the API may
 * still find a dish). Shared by the bar's field and the phone's search window.
 */
export function SuggestionList({
  query,
  suggestions,
  keep,
  onPick,
}: {
  readonly query: string;
  readonly suggestions: ShownSuggestions;
  readonly keep: KeptFilters;
  readonly onPick: () => void;
}) {
  const text = query.trim();
  const none =
    !suggestions.asking &&
    suggestions.restaurants.length === 0 &&
    suggestions.categories.length === 0 &&
    suggestions.menu.length === 0;
  return (
    <div className={styles['suggestions']}>
      <RestaurantGroup
        title="Restaurants"
        restaurants={suggestions.restaurants}
        query={text}
        onPick={onPick}
      />
      {suggestions.categories.length > 0 && (
        <section aria-label="Catégories">
          <h3 className={styles['groupTitle']}>Catégories</h3>
          <ul className={styles['list']}>
            {suggestions.categories.map((category) => (
              <li key={category.name}>
                <Link
                  // FEAT-052: the same filter as the list's chips.
                  href={
                    categoryHref(keep, {
                      name: category.name,
                      kind: category.kind ?? null,
                    }) as Route
                  }
                  className={styles['option']}
                  onClick={onPick}
                >
                  <span className={styles['optionIcon']} aria-hidden="true">
                    <Icon name="tag" size={20} />
                  </span>
                  <span className={styles['optionText']}>
                    <span className={styles['optionName']}>
                      <Highlighted text={category.name} query={text} />
                    </span>
                    <span className={styles['optionMeta']}>
                      {restaurantsText(category.restaurantCount)}
                    </span>
                  </span>
                  <Chevron />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <RestaurantGroup
        title="Au menu"
        restaurants={suggestions.menu}
        query={text}
        onPick={onPick}
      />
      {none && <p className={styles['none']}>Aucun restaurant ni catégorie pour « {text} »</p>}
      <Link href={resultsHref(text, keep) as Route} className={styles['all']} onClick={onPick}>
        <Icon name="search" size={16} />
        <span>Tous les résultats pour « {text} »</span>
      </Link>
    </div>
  );
}
