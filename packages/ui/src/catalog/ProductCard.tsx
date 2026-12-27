import Image from 'next/image';
import type { ReactNode } from 'react';
import { PageLink as Link } from '../navigation/PageLink.js';
import { Icon } from '../icons/Icon.js';
import { cx } from '../utils/cx.js';
import styles from './Catalog.module.css';

export interface ProductCardProps {
  readonly href: string;
  readonly name: string;
  readonly description?: string | null;
  readonly imageUrl?: string | null;
  /** Pre-formatted, localized price string — `packages/ui` never formats currency itself (docs/21 §2). */
  readonly priceLabel: string;
  readonly isAvailable?: boolean;
  readonly hasOptions?: boolean;
  /** `row` (default) — a restaurant's menu list. `grid` — a standalone product card, e.g. a future "popular dishes" section. */
  readonly layout?: 'row' | 'grid';
  /**
   * FEAT-041 (SPEC-041-02): a control beside the card — the menu's « + » or « − N + ». It is rendered
   * next to the link, never inside it (a button in a link is invalid and unreachable), on the bottom
   * corner of the picture; its width pushes nothing.
   */
  readonly action?: ReactNode;
  /** FEAT-041: `false` keeps the page where it is when the link opens (the dish's panel over the menu). */
  readonly scroll?: boolean;
  readonly className?: string;
}

/** One product: image, name, description, price, availability. */
export function ProductCard({
  href,
  name,
  description,
  imageUrl,
  priceLabel,
  isAvailable = true,
  hasOptions = false,
  layout = 'row',
  action,
  scroll,
  className,
}: ProductCardProps) {
  const hasAction = action !== undefined && action !== null && action !== false;
  // With an action, the wrapper carries `className`.
  const cardClass = hasAction ? undefined : className;
  // `exactOptionalPropertyTypes`: pass `scroll` only when it has a value.
  const linkScroll = scroll === undefined ? {} : { scroll };

  function renderGrid() {
    return (
      <Link href={href} {...linkScroll} className={cx(styles['productGridCard'], cardClass)}>
        <div className={styles['productImageGrid']}>
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt=""
              fill
              sizes="240px"
              className={styles['image']}
              loading="lazy"
            />
          ) : (
            <div className={styles['imageFallbackIcon']} aria-hidden="true">
              <Icon name="utensils" size={24} />
            </div>
          )}
        </div>
        <div className={styles['productGridBody']}>
          <h3 className={styles['productName']}>{name}</h3>
          {description && <p className={styles['productDesc']}>{description}</p>}
          <p className={styles['productPrice']}>{priceLabel}</p>
          {!isAvailable && (
            <p className={styles['unavailableLabel']}>Indisponible pour le moment</p>
          )}
        </div>
      </Link>
    );
  }

  function renderRow() {
    return (
      <Link
        href={href}
        {...linkScroll}
        className={cx(styles['productRow'], !isAvailable && styles['unavailable'], cardClass)}
      >
        <div className={styles['productText']}>
          <h3 className={styles['productName']}>{name}</h3>
          {description && <p className={styles['productDesc']}>{description}</p>}
          <p className={styles['productPrice']}>
            {priceLabel}
            {hasOptions && <span className={styles['optionsHint']}> · options</span>}
          </p>
          {!isAvailable && (
            <p className={styles['unavailableLabel']}>Indisponible pour le moment</p>
          )}
        </div>
        <div className={styles['productImageRow']}>
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt=""
              fill
              sizes="88px"
              className={styles['image']}
              loading="lazy"
            />
          ) : (
            <div className={styles['imageFallbackIcon']} aria-hidden="true">
              <Icon name="utensils" size={24} />
            </div>
          )}
        </div>
      </Link>
    );
  }

  const card = layout === 'grid' ? renderGrid() : renderRow();
  if (!hasAction) return card;
  return (
    <div className={cx(styles['productItem'], className)} data-layout={layout}>
      {card}
      <div className={styles['productAction']}>{action}</div>
    </div>
  );
}
