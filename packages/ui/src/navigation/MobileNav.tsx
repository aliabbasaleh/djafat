'use client';

import type { ReactNode } from 'react';
import { PageLink as Link } from './PageLink.js';
import { usePathname } from 'next/navigation';
import { cx } from '../utils/cx.js';
import styles from './Navigation.module.css';

export interface MobileNavItem {
  readonly label: string;
  /** A drawn icon (`<Icon name=… />` of `@djafat/ui`), decorative: the label names the tab. */
  readonly icon: ReactNode;
  readonly href?: string;
  /** An item that isn't built yet — rendered inert with a "Bientôt" tag rather than a dead link (docs/21 §8). */
  readonly soon?: boolean;
  /** FEAT-027: other pages that light this tab (« Compte » on `/profil` and `/adresses`), and their sub-pages. */
  readonly activePaths?: readonly string[];
}

export interface MobileNavProps {
  readonly items: readonly MobileNavItem[];
}

/** The mobile bottom tab bar. Hidden at the `lg` breakpoint — desktop uses the header's nav links instead. */
export function MobileNav({ items }: MobileNavProps) {
  const pathname = usePathname();

  return (
    <nav className={styles['mobileNav']} aria-label="Navigation">
      {items.map((item) => {
        if (item.soon || !item.href) {
          return (
            <button
              key={item.label}
              type="button"
              className={cx(styles['mobileNavItem'], styles['soon'])}
              disabled
              aria-label={`${item.label} — bientôt disponible`}
            >
              <span className={styles['mobileNavIcon']} aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </button>
          );
        }
        const active =
          pathname === item.href ||
          (item.href !== '/' && pathname.startsWith(item.href)) ||
          (item.activePaths ?? []).some(
            (path) => pathname === path || pathname.startsWith(`${path}/`),
          );
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cx(styles['mobileNavItem'], active && styles['active'])}
            aria-current={active ? 'page' : undefined}
          >
            <span className={styles['mobileNavIcon']} aria-hidden="true">
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
