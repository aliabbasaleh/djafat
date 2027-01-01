import type { ReactNode } from 'react';
import { PageLink as Link } from '../navigation/PageLink.js';
import { cx } from '../utils/cx.js';
import styles from './Catalog.module.css';

export interface CategoryChipProps {
  readonly label: string;
  readonly href: string;
  /** FEAT-052: the category's own icon before its name — decoration, the name says it. */
  readonly icon?: ReactNode;
  readonly selected?: boolean;
  readonly className?: string;
}

/** A single category pill — used for browse-by-category and as an active filter indicator. */
export function CategoryChip({
  label,
  href,
  icon,
  selected = false,
  className,
}: CategoryChipProps) {
  return (
    <Link
      href={href}
      className={cx(styles['chip'], selected && styles['selected'], className)}
      aria-current={selected ? 'true' : undefined}
    >
      {icon}
      {label}
    </Link>
  );
}
