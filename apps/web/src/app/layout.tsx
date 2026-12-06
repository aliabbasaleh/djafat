import type { Metadata, Viewport } from 'next';
import { toCssRootBlock } from '@djafat/tokens';
import { Footer, brandIcons } from '@djafat/ui';
import { MobileNav } from '@/components/ui-client';
import { CartBar } from '@/components/site/CartBar';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SITE_TABS } from '@/components/site/site-tabs';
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
 * The app shell (docs/21 §6-§8): one bar, `MobileNav` and `Footer` for every
 * route — a page never builds its own header.
 *
 * FEAT-025: the logo and icon from `djafat/`, the brand font, drawn icons.
 * FEAT-027 (SPEC-027-01): the site's own bar (« Livrer à », the search with
 * suggestions, the bell, the counted cart, the account menu) and four tabs;
 * « Aller au contenu » lands on the page; « Voir le panier » (SPEC-027-04 R6)
 * comes after the footer, so the room it keeps is the end of the document.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={brandFont.variable}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: toCssRootBlock() }} />
      </head>
      <body>
        <SiteHeader logoSrc={logo} />
        <div id="contenu" tabIndex={-1}>
          {children}
        </div>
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
        <CartBar />
        <MobileNav items={SITE_TABS} />
      </body>
    </html>
  );
}
