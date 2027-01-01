import type { CategoryOption } from '@djafat/sdk';
import { CategoryChip, cx } from '@djafat/ui';
import { CategoryIcon } from '@djafat/ui/category-icon';
import { categoryHref } from '@/lib/restaurant-filters';
import styles from './CategoryChipRow.module.css';

/**
 * « Browse by category » (docs/20 §11): each category with its icon (FEAT-052, SPEC-052-01 R4), a
 * link to the restaurant list filtered by it. Drawn on the server: the page carries only the icons
 * it shows.
 */
export function CategoryChipRow({ categories }: { categories: readonly CategoryOption[] }) {
  if (categories.length === 0) return null;

  return (
    <nav aria-label="Catégories" className={cx(styles['row'])}>
      <ul className={cx(styles['list'])}>
        {categories.map((category) => (
          <li key={category.name}>
            <CategoryChip
              label={category.name}
              href={categoryHref({ openNow: false }, category)}
              icon={<CategoryIcon icon={category.icon} size={20} />}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
