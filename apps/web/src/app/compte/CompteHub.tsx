'use client';

import type { Route } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { useRouter } from 'next/navigation';
import { whatsappNumberText } from '@djafat/sdk';
import { Container, Heading, cx } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { initialsOf } from '@/components/site/AccountMenu';
import type { StoredUser } from '@/lib/auth-storage';
import { signOut } from '@/lib/session';
import styles from './CompteHub.module.css';

const LINKS = [
  { href: '/adresses', label: 'Mes adresses', icon: 'map-pin' },
  { href: '/profil', label: 'Mon profil', icon: 'user-round' },
  { href: '/conditions', label: 'Conditions d’utilisation', icon: 'file-text' },
] as const;

/**
 * FEAT-027 (SPEC-027-01 R6, VIS04): the Compte page of a signed-in customer — their initials, their
 * name (or « Mon compte »), their number written to be read, then Mes adresses, Mon profil,
 * Conditions d'utilisation, and Déconnexion, which closes the session and opens the home page.
 */
export function CompteHub({ user }: { readonly user: StoredUser | null }) {
  const router = useRouter();
  const name = user?.fullName?.trim() || 'Mon compte';
  const initials = initialsOf(user?.fullName);

  async function leave() {
    await signOut();
    router.push('/' as Route);
  }

  return (
    <Container as="main" maxWidth={560} className={cx(styles['main'])}>
      <Heading level={1}>Compte</Heading>
      <div className={styles['who']}>
        <span className={styles['avatar']} aria-hidden="true">
          {initials ?? <Icon name="user-round" size={24} />}
        </span>
        <div className={styles['whoText']}>
          <p className={styles['name']}>{name}</p>
          {user?.phone && <p className={styles['phone']}>{whatsappNumberText(user.phone)}</p>}
        </div>
      </div>

      <nav className={styles['links']} aria-label="Mon compte">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href as Route} className={styles['row']}>
            <span className={styles['rowIcon']} aria-hidden="true">
              <Icon name={link.icon} size={20} />
            </span>
            <span className={styles['rowLabel']}>{link.label}</span>
            <span className={styles['rowChevron']} aria-hidden="true">
              <Icon name="chevron-right" size={20} />
            </span>
          </Link>
        ))}
      </nav>

      <button type="button" className={styles['signOut']} onClick={() => void leave()}>
        <Icon name="log-out" size={20} />
        Déconnexion
      </button>
    </Container>
  );
}
