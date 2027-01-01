'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { MenuCategoryWithProducts, RestaurantAvailabilityStatus } from '@djafat/sdk';
import type { MoneyJson } from '@djafat/types';
import { EmptyState, ProductCard } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { CartColumn } from '@/components/cart/CartColumn';
import { useCartAdd } from '@/components/cart/useCartAdd';
import { useConfirmRemove } from '@/components/cart/useConfirmRemove';
import { formatMoney } from '@/lib/format';
import {
  CLOSED_REASON,
  acceptsOrders,
  categoryAnchor,
  closedNotice,
  filterMenu,
  nonEmptyCategories,
  searchResultText,
  sectionBeingRead,
} from '@/lib/menu-view';
import { siteCart } from '@/lib/site-cart';
import { DishAddButton } from './DishAddButton';
import { MenuNav } from './MenuNav';
import styles from './Menu.module.css';

export interface MenuRestaurant {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly availability: RestaurantAvailabilityStatus;
  readonly minOrder: MoneyJson;
}

/**
 * FEAT-041 (SPEC-041-01, SPEC-041-02 point 1): a restaurant's menu — the « fermé » banner, the
 * category row kept in view with its search, each category's dishes (one column on a phone, two
 * from 905 px) with their « + », and the cart column from 1240 px (SPEC-041-03 point 4). The server
 * renders it whole: without script, the titles, dishes and anchor links still work.
 */
export function RestaurantMenu({
  restaurant,
  menu,
  icons = {},
}: {
  readonly restaurant: MenuRestaurant;
  readonly menu: readonly MenuCategoryWithProducts[];
  /** FEAT-052 (SPEC-052-01 R4): each category's icon by its id, drawn on the server. */
  readonly icons?: Readonly<Record<string, ReactNode>>;
}) {
  const categories = useMemo(() => nonEmptyCategories(menu), [menu]);
  const [activeId, setActiveId] = useState<string | null>(categories[0]?.id ?? null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const view = useMemo(() => filterMenu(menu, searchOpen ? query : ''), [menu, searchOpen, query]);
  const sectionsRef = useRef<HTMLDivElement>(null);

  const cartAdd = useCartAdd();
  // SPEC-041-03 UI: the counter's « − » leaves with its line; the dish's « + » takes its place and the focus.
  const confirm = useConfirmRemove({
    returnFocus: (line) =>
      Array.from(sectionsRef.current?.querySelectorAll<HTMLElement>('[data-dish-add]') ?? []).find(
        (button) => button.dataset['dishAdd'] === line.productId,
      ) ?? null,
  });
  const notice = closedNotice(restaurant.availability);
  const disabledReason = acceptsOrders(restaurant.availability) ? null : CLOSED_REASON;
  const cartRestaurant = useMemo(
    () => ({ id: restaurant.id, slug: restaurant.slug, name: restaurant.name }),
    [restaurant.id, restaurant.slug, restaurant.name],
  );

  // SPEC-041-03 R1: the page knows this restaurant's name and minimum — no catalogue read for it.
  useEffect(() => {
    siteCart.describeRestaurant({
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      minOrder: restaurant.minOrder,
    });
  }, [restaurant.id, restaurant.name, restaurant.slug, restaurant.minOrder]);

  /** A tab touched stays marked until the person scrolls themselves (SC02). */
  const pinned = useRef<string | null>(null);

  // SC01: the tab of the section being read, measured as the page scrolls (once per frame).
  useEffect(() => {
    const root = sectionsRef.current;
    if (!root) return;
    let frame = 0;
    let scheduled = false;
    const measure = () => {
      if (pinned.current !== null) return;
      const nav = document.querySelector<HTMLElement>('[data-menu-nav]');
      const line = (nav?.getBoundingClientRect().bottom ?? 0) + 8;
      const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-category-id]')).map(
        (section) => ({
          id: section.dataset['categoryId'] ?? '',
          top: section.getBoundingClientRect().top,
        }),
      );
      const scroller = document.documentElement;
      const id = sectionBeingRead(sections, {
        line,
        viewportHeight: window.innerHeight,
        atBottom: window.innerHeight + window.scrollY >= scroller.scrollHeight - 2,
      });
      if (id) setActiveId(id);
    };
    const onScroll = () => {
      if (scheduled) return;
      scheduled = true;
      frame = window.requestAnimationFrame(() => {
        scheduled = false;
        measure();
      });
    };
    // The person's own scrolling frees a touched tab — the wheel, a finger, the keys, or a press on the
    // scrollbar (review FEAT-041 #15).
    const unpin = () => {
      pinned.current = null;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('wheel', unpin, { passive: true });
    window.addEventListener('touchstart', unpin, { passive: true });
    window.addEventListener('pointerdown', unpin, { passive: true });
    window.addEventListener('keydown', unpin);
    return () => {
      if (scheduled) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('wheel', unpin);
      window.removeEventListener('touchstart', unpin);
      window.removeEventListener('pointerdown', unpin);
      window.removeEventListener('keydown', unpin);
    };
  }, [categories, searchOpen]);

  // SC02: down to the section, its title under the row, and the focus on it.
  const select = useCallback((categoryId: string) => {
    pinned.current = categoryId;
    setActiveId(categoryId);
    const heading = document.getElementById(categoryAnchor(categoryId));
    if (!heading) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof heading.scrollIntoView === 'function') {
      heading.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    heading.focus({ preventScroll: true });
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery('');
  }, []);

  return (
    <div className={styles['layout']}>
      <div className={styles['menuArea']}>
        {notice && (
          <Alert tone="info" title={notice.title}>
            {notice.text}
          </Alert>
        )}

        <MenuNav
          categories={categories}
          icons={icons}
          activeId={activeId}
          onSelect={select}
          searchOpen={searchOpen}
          query={query}
          onQuery={setQuery}
          onOpenSearch={() => setSearchOpen(true)}
          onCloseSearch={closeSearch}
        />

        {/* R4: the number of dishes found, read without moving the focus. */}
        <p className={styles['visuallyHidden']} aria-live="polite">
          {view.filtered ? searchResultText(view.count) : ''}
        </p>

        {view.filtered && view.count === 0 ? (
          <EmptyState
            title="Aucun plat ne correspond"
            message="Essayez un autre mot."
            action={
              <Button variant="secondary" onClick={() => setQuery('')}>
                Effacer
              </Button>
            }
          />
        ) : (
          <div ref={sectionsRef}>
            {view.categories.map((category) => (
              <section
                key={category.id}
                data-category-id={category.id}
                aria-labelledby={categoryAnchor(category.id)}
                className={styles['category']}
              >
                <h2
                  id={categoryAnchor(category.id)}
                  tabIndex={-1}
                  className={styles['categoryTitle']}
                >
                  {icons[category.id]}
                  {category.name}
                </h2>
                <ul className={styles['productList']}>
                  {category.products.map((product) => {
                    const href = `/restaurants/${restaurant.slug}/products/${product.id}`;
                    return (
                      <li key={product.id} className={styles['productItem']}>
                        <ProductCard
                          href={href}
                          scroll={false}
                          name={product.name}
                          description={product.description}
                          imageUrl={product.imageUrl}
                          priceLabel={formatMoney(product.price)}
                          isAvailable={product.isAvailable}
                          hasOptions={product.hasOptions}
                          action={
                            product.isAvailable ? (
                              <DishAddButton
                                product={product}
                                restaurant={cartRestaurant}
                                href={href}
                                disabledReason={disabledReason}
                                busy={cartAdd.busy}
                                onAdd={(input) => void cartAdd.add(input)}
                                onAskRemove={confirm.ask}
                              />
                            ) : undefined
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <CartColumn restaurantId={restaurant.id} />
      {cartAdd.dialog}
      {confirm.dialog}
    </div>
  );
}
