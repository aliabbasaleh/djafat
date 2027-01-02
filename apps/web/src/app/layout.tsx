import type { Metadata, Viewport } from 'next';
import { toCssRootBlock } from '@djafat/tokens';
import { brandIcons } from '@djafat/ui';
import { MobileNav, ToastProvider } from '@/components/ui-client';
import { CartBar } from '@/components/site/CartBar';
import { CourierLeftMessage } from '@/components/site/CourierLeftMessage';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SITE_TABS } from '@/components/site/site-tabs';
import { icon, logo } from '@/components/brand';
import { earlySearchScript, prePaintScript } from '@/lib/pre-paint';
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
 * FEAT-031 (SPEC-031-03): the footer is five links, nothing else.
 * FEAT-041: the kit's messages around the site (`useToast`), for « Ajouté au panier ».
 * FEAT-051 (SPEC-051-05): and for « Le livreur est parti avec votre commande ».
 * FEAT-055 (SPEC-055-02): the sign-in card of « Mon compte » shows alone: what is marked
 * `data-site-chrome` steps aside under it.
 * FEAT-043 (SPEC-043-01 v2 point 6): a signed-in visit is marked on `<html>` before the first paint
 * (`lib/pre-paint.ts`), so the home page keeps the greeting's line; the mark is set by that script,
 * not by React, hence `suppressHydrationWarning` on `<html>` (that element only).
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={brandFont.variable} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: toCssRootBlock() }} />
        <script dangerouslySetInnerHTML={{ __html: prePaintScript() }} />
        {/* SPEC-027-02 v4 (R8): a phone's search works before the site's scripts arrive. */}
        <script dangerouslySetInnerHTML={{ __html: earlySearchScript() }} />
      </head>
      <body>
        {/* FEAT-041 (SPEC-041-02 point 4): « Ajouté au panier · Annuler », one at a time. */}
        <ToastProvider placement="end">
          <div data-site-chrome>
            <SiteHeader logoSrc={logo} />
          </div>
          <div id="contenu" tabIndex={-1}>
            {children}
          </div>
          <div data-site-chrome>
            {/* FEAT-031 (SPEC-031-03): five links, nothing else. */}
            <SiteFooter />
            <CartBar />
            <MobileNav items={SITE_TABS} />
          </div>
          <CourierLeftMessage />
        </ToastProvider>
      </body>
    </html>
  );
}
