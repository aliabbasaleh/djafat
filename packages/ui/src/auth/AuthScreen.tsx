'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { BrandLogo, type BrandImageSource } from '../brand/BrandLogo.js';
import { PageLink } from '../navigation/PageLink.js';
import { Tabs } from '../navigation/Tabs.js';
import { cx } from '../utils/cx.js';
import styles from './Auth.module.css';

/** « Se connecter » or « Créer un compte ». */
export type AuthMode = 'signin' | 'signup';

/** The switch's words: the same on every portal (SPEC-055-01 R4). */
export const AUTH_SWITCH_LABELS: Readonly<Record<AuthMode, string>> = {
  signin: 'Se connecter',
  signup: 'Créer un compte',
};

/** The site keeps both forms in one page: its tabs and their panels carry these ids. */
export const AUTH_TAB_IDS: Readonly<Record<AuthMode, string>> = {
  signin: 'connexion',
  signup: 'inscription',
};

export interface AuthScreenProps {
  /** `djafat/logo.png`, imported by the application. */
  readonly logo: BrandImageSource;
  /** Where the logo leads (the customer site's home page); nowhere on a console. */
  readonly logoHref?: string;
  /** The screen's level-1 heading: « Admin », « Restaurant », « Mon compte ». */
  readonly portal: string;
  readonly current: AuthMode;
  /** The two pages of a console, or, on the site, what changes the form of the page. */
  readonly switcher:
    | { readonly signin: string; readonly signup: string }
    | { readonly onChange: (mode: AuthMode) => void };
  readonly children: ReactNode;
}

/**
 * The form last on show in this tab. A console's two forms are two pages: thanks to it the switch
 * slides from one to the other and the route is drawn once, as on the site. Written by effects
 * only, so the server always renders the first visit.
 */
let lastShown: AuthMode | null = null;

/**
 * FEAT-055 (SPEC-055-01): the one sign-in and sign-up screen of DJAFAT — a white card in the middle
 * of the brand's navy, the delivery route behind it from 905 px. The site and the two consoles use
 * it; the courier app draws the same (`apps/courier/components/AuthFrame.tsx`). No photo of a dish:
 * DJAFAT delivers every restaurant, and shows none rather than one.
 */
export function AuthScreen({
  logo,
  logoHref,
  portal,
  current,
  switcher,
  children,
}: AuthScreenProps) {
  const [from] = useState(() => lastShown);
  const [arrivedOn] = useState(current);
  useEffect(() => {
    lastShown = current;
  }, [current]);

  const image = <BrandLogo src={logo} height={44} priority />;
  return (
    <div className={styles['screen']}>
      <div
        className={cx(styles['route'], from === null && styles['routeDrawn'])}
        aria-hidden="true"
      >
        <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" focusable="false">
          <path
            d="M80 760C260 1040 340 560 500 500S760 420 910 220"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className={styles['routeStart']} />
        <span className={styles['routeEnd']} />
      </div>
      <div className={styles['card']}>
        <div className={styles['head']}>
          {logoHref ? (
            <PageLink href={logoHref} className={styles['home']} aria-label="DJAFAT, accueil">
              {image}
            </PageLink>
          ) : (
            image
          )}
          <h1 className={styles['portal']}>{portal}</h1>
        </div>
        <div
          className={styles['switch']}
          data-current={current}
          data-from={from !== null && from !== arrivedOn ? from : undefined}
        >
          {'onChange' in switcher ? (
            <Tabs
              aria-label={portal}
              className={styles['switchList'] ?? ''}
              items={[
                { id: AUTH_TAB_IDS.signin, label: AUTH_SWITCH_LABELS.signin },
                { id: AUTH_TAB_IDS.signup, label: AUTH_SWITCH_LABELS.signup },
              ]}
              activeId={AUTH_TAB_IDS[current]}
              onChange={(id) => switcher.onChange(id === AUTH_TAB_IDS.signup ? 'signup' : 'signin')}
            />
          ) : (
            <nav aria-label="Connexion ou inscription" className={styles['switchList']}>
              {(['signin', 'signup'] as const).map((mode) => (
                <PageLink
                  key={mode}
                  href={switcher[mode]}
                  aria-current={mode === current ? 'page' : undefined}
                >
                  {AUTH_SWITCH_LABELS[mode]}
                </PageLink>
              ))}
            </nav>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * The card before its form is there: the site's page reads its address in the browser, so the server
 * sends this meanwhile — the brand on navy rather than a white page on a slow network.
 */
export function AuthScreenPending({ logo, portal }: Pick<AuthScreenProps, 'logo' | 'portal'>) {
  return (
    <div className={styles['screen']} aria-busy="true">
      <div className={cx(styles['card'], styles['cardPending'])}>
        <div className={styles['head']}>
          <BrandLogo src={logo} height={44} priority />
          <p className={styles['portal']}>{portal}</p>
        </div>
      </div>
    </div>
  );
}
