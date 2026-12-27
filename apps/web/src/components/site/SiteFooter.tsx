import { PageLink as Link } from '@djafat/ui';
import type { Route } from 'next';
import styles from './SiteFooter.module.css';

/**
 * FEAT-031 (SPEC-031-03 R1): the site's footer, a single row of five links —
 * nothing else, so the same pages read well in the phone app (PWA) later.
 */
export const FOOTER_LINKS: ReadonlyArray<{ readonly label: string; readonly href: Route }> = [
  { label: 'Confidentialité', href: '/confidentialite' as Route },
  { label: 'Conditions d’utilisation', href: '/conditions' as Route },
  { label: 'Accessibilité', href: '/accessibilite' as Route },
  { label: 'À propos', href: '/a-propos' as Route },
  { label: 'Contact', href: '/contact' as Route },
];

export function SiteFooter() {
  return (
    <footer className={styles['footer']}>
      <nav aria-label="Informations">
        <ul className={styles['links']}>
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={styles['link']}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
