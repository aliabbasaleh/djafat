import { Icon, type MobileNavItem } from '@djafat/ui';

/**
 * FEAT-027 (SPEC-027-01 R2): the site's four tabs, under 905 px. Restaurants is lit under
 * `/restaurants/…`, Commandes under `/commandes/…`, Compte on `/compte`, `/profil` and `/adresses`.
 */
export const SITE_TABS: readonly MobileNavItem[] = [
  { label: 'Accueil', icon: <Icon name="house" />, href: '/' },
  { label: 'Restaurants', icon: <Icon name="utensils" />, href: '/restaurants' },
  { label: 'Commandes', icon: <Icon name="receipt-text" />, href: '/commandes' },
  {
    label: 'Compte',
    icon: <Icon name="user-round" />,
    href: '/compte',
    activePaths: ['/profil', '/adresses'],
  },
];
