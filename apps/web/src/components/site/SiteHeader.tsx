'use client';

import { PageLink as Link } from '@djafat/ui';
import { usePathname } from 'next/navigation';
import { BrandLogo, type BrandImageSource } from '@djafat/ui';
import { CartIndicator } from '@/components/CartIndicator';
import { AccountMenu } from './AccountMenu';
import { AddressChip } from './AddressChip';
import { NotificationBell } from './NotificationBell';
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
 */
export function SiteHeader({ logoSrc }: { readonly logoSrc: BrandImageSource }) {
  const pathname = usePathname();
  const session = useSession();

  return (
    <>
      <a href="#contenu" className={styles['skip']}>
        Aller au contenu
      </a>
      <header className={styles['bar']}>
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
      </header>
    </>
  );
}
