'use client';

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { phoneFieldValue, type SignedIn } from '@djafat/sdk';
import { HelpLine } from '@/components/HelpLine';
import { AUTH_TAB_IDS, AuthScreen, AuthScreenPending, type AuthMode } from '@/components/ui-client';
import { LoginPanel, type AuthMethods } from '@/components/account/LoginPanel';
import { RegisterPanel } from '@/components/account/RegisterPanel';
import { api } from '@/lib/api';
import {
  getStoredUser,
  isAuthenticated,
  setDeviceToken,
  setSession,
  type StoredUser,
} from '@/lib/auth-storage';
import { safeRedirect, whatsappHelpHref } from '@/lib/account';
import { setAuthPage } from '@/lib/auth-page';
import { logo } from '@/components/brand';
import { CompteHub } from './CompteHub';

/** FEAT-029 (SPEC-029-01 R4): the help line's WhatsApp link, DJAFAT's order number (FEAT-017). */
const HELP_HREF = whatsappHelpHref(process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER']);

/**
 * « Mon compte » (FEAT-020, SPEC-020-07, SPEC-020-10): the header's « Compte »
 * leads here. Two tabs — « Se connecter » (default) and « Créer un compte »
 * (`?onglet=inscription`), a customer's account (FEAT-045, SPEC-045-01 R2).
 * After logging in, back to `redirect` (internal paths only) or the home page.
 * FEAT-046, FEAT-048 (SPEC-046-03, SPEC-048-03): `?inscription=livreur` and
 * `?inscription=restaurant`, the old links of the courier app and the
 * restaurant console, are a customer's « Créer un compte » — a courier signs up
 * in the courier app, a restaurant in its console.
 *
 * FEAT-027 (SPEC-027-01 R6): a customer already signed in who opens `/compte`
 * without `redirect` gets the Compte page (`CompteHub`); with it, that page.
 *
 * FEAT-055 (SPEC-055-01, SPEC-055-02): the same card as the other portals, on the navy page; while
 * it shows, the site's bar, footer and tabs step aside — the logo leads back to the home page.
 */
export default function ComptePage() {
  return (
    <Suspense
      fallback={
        // Hidden for a signed-in customer (`globals.css`): the mark is set before the first paint.
        <div data-auth-pending="">
          <AuthScreenPending logo={logo} portal="Mon compte" />
        </div>
      }
    >
      <Compte />
    </Suspense>
  );
}

function Compte() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = safeRedirect(params.get('redirect'));
  const [mode, setMode] = useState<AuthMode>(
    params.get('onglet') === 'inscription' || params.get('inscription') ? 'signup' : 'signin',
  );
  // undefined while loading, null when the call failed (only the e-mail is offered then).
  const [methods, setMethods] = useState<AuthMethods | undefined>(undefined);
  /** FEAT-023 (SPEC-023-05 R4): « Créer un compte » after WhatsApp, the number that wrote filled in. */
  const [prefillPhone, setPrefillPhone] = useState<string | null>(null);
  /** FEAT-027: decided once, on arrival — a session opened on this page keeps its own screens. */
  const [hub, setHub] = useState<{ readonly user: StoredUser | null } | null>(null);
  /** FEAT-055: signed in on arrival, the page goes on to the hub or to `redirect` — no card meanwhile. */
  const [alreadyIn] = useState(isAuthenticated);
  const card = !alreadyIn;

  // Only on arrival: a sign-up that just opened a session stays on its own screens.
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current) return;
    arrived.current = true;
    if (!isAuthenticated()) return;
    if (!params.has('redirect')) {
      setHub({ user: getStoredUser() });
      return;
    }
    router.replace(redirectTo as Route);
  }, [router, redirectTo, params]);

  // SPEC-055-02 R1: the site's bar, footer and tabs are away exactly while the card shows.
  useLayoutEffect(() => {
    setAuthPage(card);
    return () => setAuthPage(false);
  }, [card]);

  useEffect(() => {
    api.auth
      .methods()
      .then((res) => setMethods(res.methods))
      .catch(() => setMethods(null));
  }, []);

  /** The session just opened: kept, the screen on show stays (SPEC-023-06 R6). */
  function keepSession(result: SignedIn) {
    setSession({
      access: result.access,
      refresh: result.refresh,
      user: {
        id: result.user.id,
        phone: result.user.phone,
        fullName: result.user.fullName,
        roles: result.user.roles,
      },
    });
    if (result.deviceToken) setDeviceToken(result.deviceToken);
  }

  function onSignedIn(result: SignedIn) {
    keepSession(result);
    router.push(redirectTo as Route);
  }

  if (hub) return <CompteHub user={hub.user} />;
  if (!card) return null;

  const id = AUTH_TAB_IDS[mode];
  return (
    <main>
      <AuthScreen
        logo={logo}
        logoHref="/"
        portal="Mon compte"
        current={mode}
        switcher={{ onChange: setMode }}
      >
        <div role="tabpanel" id={`tabpanel-${id}`} aria-labelledby={`tab-${id}`}>
          {mode === 'signin' ? (
            <LoginPanel
              methods={methods ?? null}
              onSignedIn={onSignedIn}
              onCreateAccount={(phone) => {
                setPrefillPhone(phoneFieldValue(phone));
                setMode('signup');
              }}
            />
          ) : (
            <RegisterPanel
              onSignedIn={onSignedIn}
              onSignedUp={keepSession}
              onGoToLogin={() => setMode('signin')}
              // SPEC-023-05 R4: after WhatsApp, the number that wrote filled in.
              initialPhone={prefillPhone}
              methods={methods ?? null}
            />
          )}
        </div>
        <HelpLine href={HELP_HREF} />
      </AuthScreen>
    </main>
  );
}
