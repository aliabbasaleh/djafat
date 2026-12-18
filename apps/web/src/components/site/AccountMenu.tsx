'use client';

import { useCallback, useState } from 'react';
import type { Route } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { useRouter } from 'next/navigation';
import { Popover, cx } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import type { StoredUser } from '@/lib/auth-storage';
import { signOut } from '@/lib/session';
import styles from './SiteHeader.module.css';

/** « Hawa Oumar » → « HO »; no name: none. */
export function initialsOf(fullName: string | null | undefined): string | null {
  const words = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const letters = words.length === 1 ? [words[0]!] : [words[0]!, words[words.length - 1]!];
  return letters.map((word) => word.charAt(0).toLocaleUpperCase('fr')).join('');
}

/**
 * FEAT-027 (SPEC-027-01 R3): from 905 px, the signed-in customer's initials open Mon profil,
 * Mes adresses and Déconnexion, which closes the session and opens the home page.
 */
export function AccountMenu({ user }: { readonly user: StoredUser | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const initials = initialsOf(user?.fullName);
  const name = user?.fullName?.trim() || 'Mon compte';

  async function leave() {
    close();
    await signOut();
    router.push('/' as Route);
  }

  return (
    <div className={styles['account']}>
      <Popover
        open={open}
        onClose={close}
        label="Mon compte"
        className={cx(styles['panel'], styles['panelEnd'])}
        trigger={
          <button
            type="button"
            className={styles['accountButton']}
            aria-label={`Mon compte, ${name}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => (open ? close() : setOpen(true))}
          >
            <span className={styles['avatar']} aria-hidden="true">
              {initials ?? <Icon name="user-round" size={20} />}
            </span>
            <Icon name="chevron-down" size={16} />
          </button>
        }
      >
        <h2 className={styles['panelTitle']}>{name}</h2>
        <Link href="/profil" className={styles['panelRow']} onClick={close}>
          <span className={styles['panelIcon']} aria-hidden="true">
            <Icon name="user-round" size={20} />
          </span>
          <span className={styles['panelMeta']}>
            <strong>Mon profil</strong>
          </span>
        </Link>
        <Link href="/adresses" className={styles['panelRow']} onClick={close}>
          <span className={styles['panelIcon']} aria-hidden="true">
            <Icon name="map-pin" size={20} />
          </span>
          <span className={styles['panelMeta']}>
            <strong>Mes adresses</strong>
          </span>
        </Link>
        <button type="button" className={styles['panelRow']} onClick={() => void leave()}>
          <span className={styles['panelIcon']} aria-hidden="true">
            <Icon name="log-out" size={20} />
          </span>
          <span className={styles['panelMeta']}>
            <strong>Déconnexion</strong>
          </span>
        </button>
      </Popover>
    </div>
  );
}
