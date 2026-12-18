import type { ReactNode } from 'react';
import { PageLink as Link } from './PageLink.js';
import { BrandLogo, type BrandImageSource } from '../brand/BrandLogo.js';
import { Icon } from '../icons/Icon.js';
import styles from './Navigation.module.css';

export interface HeaderNavItem {
  readonly label: string;
  readonly href: string;
}

export interface HeaderProps {
  /** `djafat/logo.png`, imported by the application (FEAT-025) — shown as is, on the header's white surface. */
  readonly logoSrc: BrandImageSource;
  /** The console's name after the logo (« Admin », « Restaurant ») ; none on the customer site. */
  readonly appName?: string;
  readonly logoHref?: string;
  readonly locationLabel?: string;
  /** Rendered full-width below the logo row on mobile, inline on desktop — typically a `SearchInput` inside a `<form>`. */
  readonly search?: ReactNode;
  readonly navItems?: readonly HeaderNavItem[];
  /** Login/account/cart affordances — visual only where the underlying feature isn't built yet (docs/21 §7). */
  readonly actions?: ReactNode;
}

/**
 * The app shell header. A real layout change between mobile (stacked rows)
 * and desktop (one row) — not the same markup shrunk down (docs/21 §6, §10).
 * No client state of its own; interactive children (a mobile menu toggle, a
 * search field) bring their own `'use client'` boundary.
 *
 * FEAT-025: the logo from `djafat/` replaces the typed word (SPEC-025-02),
 * and a header without a search no longer reserves a column for one
 * (`data-search`, SPEC-025-06 R7).
 */
export function Header({
  logoSrc,
  appName,
  logoHref = '/',
  locationLabel,
  search,
  navItems,
  actions,
}: HeaderProps) {
  const homeLabel = `${appName ? `DJAFAT ${appName}` : 'DJAFAT'} — accueil`;
  return (
    <header className={styles['header']} data-search={search ? 'present' : 'absent'}>
      <div className={styles['headerInner']}>
        <div className={styles['headerLogo']}>
          <Link href={logoHref} className={styles['brandLink']} aria-label={homeLabel}>
            <BrandLogo src={logoSrc} height={32} priority className={styles['headerLogoImage']} />
            {appName && <span className={styles['appName']}>{appName}</span>}
          </Link>
        </div>

        {locationLabel && (
          <div className={styles['headerLocation']}>
            <span className={styles['locationPill']}>
              <Icon name="map-pin" size={16} />
              {locationLabel}
            </span>
          </div>
        )}

        {search && <div className={styles['headerSearch']}>{search}</div>}

        {navItems && navItems.length > 0 && (
          <nav className={styles['headerNav']} aria-label="Navigation principale">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className={styles['navLink']}>
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        {actions && <div className={styles['headerActions']}>{actions}</div>}
      </div>
    </header>
  );
}
