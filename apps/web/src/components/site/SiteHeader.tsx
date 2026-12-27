'use client';

import { useEffect, useRef } from 'react';
import { PageLink as Link } from '@djafat/ui';
import { usePathname } from 'next/navigation';
import { BrandLogo, type BrandImageSource } from '@djafat/ui';
import { CartIndicator } from '@/components/CartIndicator';
import { AccountMenu } from './AccountMenu';
import { AddressChip } from './AddressChip';
import { NotificationBell } from './NotificationBell';
import { OfflineBanner } from './OfflineBanner';
import { OrderBar } from './OrderBar';
import { SiteSearch } from './SiteSearch';
import { useSession } from './useSession';
import styles from './SiteHeader.module.css';

/** R3: the computer's links, lit on their page and its sub-pages. */
const LINKS = [
  { href: '/restaurants', label: 'Restaurants' },
  { href: '/commandes', label: 'Mes commandes' },
] as const;

function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * FEAT-027 (SPEC-027-01): the customer site's bar, one for every page. Under 905 px: the logo,
 * « Livrer à », the magnifier, the bell (signed in) and the cart; the tabs are the kit's bottom bar.
 * From 905 px, one full bar: the same with the links, the search field and the account menu.
 *
 * FEAT-042: under its row, the offline banner (SPEC-042-03) and, from 905 px, the « Commande en
 * cours » strip (SPEC-042-02; on a phone the same bar is fixed above the tabs). Both are inside the
 * `<header>`, so its measured height follows them.
 */
export function SiteHeader({ logoSrc }: { readonly logoSrc: BrandImageSource }) {
  const pathname = usePathname();
  const session = useSession();
  const barRef = useRef<HTMLElement>(null);

  // FEAT-041 (review #11): what sticks under the bar (a menu's category row, the cart column) follows
  // its real height — enlarged text makes it taller than `globals.css`'s 57 / 69 px, kept for the
  // first paint.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === 'undefined') return;
    const root = document.documentElement;
    const write = () =>
      root.style.setProperty('--djafat-site-header-height', `${bar.offsetHeight}px`);
    write();
    const observer = new ResizeObserver(write);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--djafat-site-header-height');
    };
  }, []);

  return (
    <>
      <a href="#contenu" className={styles['skip']}>
        Aller au contenu
      </a>
      <header ref={barRef} className={styles['bar']}>
        <div className={styles['inner']}>
          <Link href="/" className={styles['brand']} aria-label="DJAFAT — accueil">
            <BrandLogo src={logoSrc} height={32} priority className={styles['brandLogo']} />
          </Link>

          <AddressChip authed={session.authed} />

          <nav className={styles['links']} aria-label="Navigation principale">
            {LINKS.map((link) => {
              const current = isCurrent(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={styles['link']}
                  aria-current={current ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <SiteSearch />

          {session.authed && <NotificationBell />}

          <CartIndicator />

          {session.authed ? (
            <AccountMenu user={session.user} />
          ) : (
            <Link href="/compte" className={styles['accountLink']}>
              Compte
            </Link>
          )}
        </div>
        <OfflineBanner />
        <OrderBar />
      </header>
    </>
  );
}
