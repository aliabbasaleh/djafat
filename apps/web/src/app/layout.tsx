import type { Metadata, Viewport } from 'next';
import { toCssRootBlock } from '@djafat/tokens';
import { Header, Footer, Icon, brandIcons } from '@djafat/ui';
import { MobileNav } from '@/components/ui-client';
import { CartIndicator } from '@/components/CartIndicator';
import { icon, logo } from '@/components/brand';
import { brandFont } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'DJAFAT', template: '%s' },
  description: 'Livraison de repas à N’Djamena.',
  applicationName: 'DJAFAT',
  // FEAT-025 (SPEC-025-02 R10): djafat/icon.png, sent at 48 and 256 px.
  icons: brandIcons(icon),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // FEAT-025: the browser bar takes the white of the header that carries the logo.
  themeColor: '#FFFFFF',
};

/**
 * The app shell (docs/21 §6-§8): one `Header`/`MobileNav`/`Footer` for
 * every route, from `@djafat/ui` — a page never builds its own header. The
 * header's `search` slot is deliberately left empty here: each catalogue
 * page (`/`, `/restaurants`) already carries its own prominent search box
 * per the Bloc 2 mockup, and a second search field in the sticky header
 * would just be visual noise without adding capability yet (docs/21 §17.1).
 *
 * FEAT-025: the logo and icon from `djafat/`, the brand font, drawn icons.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={brandFont.variable}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: toCssRootBlock() }} />
      </head>
      <body>
        <Header
          logoSrc={logo}
          locationLabel="N’Djamena"
          navItems={[{ label: 'Mes adresses', href: '/adresses' }]}
          actions={<CartIndicator />}
        />
        {children}
        <Footer
          logoSrc={logo}
          tagline="Livraison de repas à N’Djamena, pensée pour l’Afrique."
          columns={[
            {
              title: 'Découvrir',
              items: [
                { label: 'Restaurants', href: '/restaurants' },
                { label: 'À propos', soon: true },
                { label: 'Aide', soon: true },
              ],
            },
            {
              title: 'Partenaires',
              items: [
                // FEAT-022 (SPEC-022-01 R4): straight to the right sign-up form.
                { label: 'Devenir livreur', href: '/compte?inscription=livreur' },
                { label: 'Devenir restaurant', href: '/compte?inscription=restaurant' },
              ],
            },
            {
              title: 'Légal',
              items: [
                { label: "Conditions d'utilisation", href: '/conditions' },
                { label: 'Confidentialité', soon: true },
                { label: 'Contact', soon: true },
              ],
            },
          ]}
          bottomNote="© 2026 DJAFAT — N’Djamena, Tchad."
        />
        <MobileNav
          items={[
            { label: 'Accueil', icon: <Icon name="house" />, href: '/' },
            { label: 'Restaurants', icon: <Icon name="utensils" />, href: '/restaurants' },
            { label: 'Panier', icon: <Icon name="shopping-bag" />, href: '/panier' },
            { label: 'Adresses', icon: <Icon name="map-pin" />, href: '/adresses' },
            { label: 'Profil', icon: <Icon name="user" />, href: '/profil' },
          ]}
        />
      </body>
    </html>
  );
}
