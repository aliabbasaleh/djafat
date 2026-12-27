'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { phoneFieldValue, type SignedIn } from '@djafat/sdk';
import { AuthScreen, Container, Heading, HelpLine, Stack, cx } from '@djafat/ui';
import { Tabs } from '@/components/ui-client';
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
import { connexionPhoto } from '@/components/brand';
import { CompteHub } from './CompteHub';
import styles from './page.module.css';

type TabId = 'connexion' | 'inscription';

/** FEAT-029 (SPEC-029-01 R4): the help line's WhatsApp link, DJAFAT's order number (FEAT-017). */
const HELP_HREF = whatsappHelpHref(process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER']);

/**
 * « Mon compte » (FEAT-020, SPEC-020-07, SPEC-020-10): the header's « Compte »
 * leads here. Two tabs — « Se connecter » (default) and « Créer un compte »
 * (`?onglet=inscription`), a customer's account (FEAT-045, SPEC-045-01 R2).
 * `?inscription=restaurant` opens the restaurant's form instead (FEAT-022): the
 * restaurant console's link, which the site itself does not show. After logging
 * in, back to `redirect` (internal paths only) or the home page — from that
 * link, « Mon profil » with that form open (SPEC-045-01-SC08). FEAT-046
 * (SPEC-046-03): `?inscription=livreur`, the courier app's old link, is a
 * customer's « Créer un compte » — the courier signs up in the courier app.
 *
 * FEAT-027 (SPEC-027-01 R6): a customer already signed in who opens `/compte`
 * without `redirect` or `inscription` gets the Compte page (`CompteHub`); with
 * either, the page does what it did before.
 *
 * FEAT-029 (SPEC-029-01): from 905 px a card of two panels — the photo and its
 * sentence, then « Mon compte » — and the help line under the form; the site
 * bar keeps the only logo (SPEC-025-02-SC04).
 */
export default function ComptePage() {
  return (
    <Suspense fallback={null}>
      <Compte />
    </Suspense>
  );
}

function Compte() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = safeRedirect(params.get('redirect'));
  // FEAT-022 (SPEC-022-01 R6, v5): `?inscription=…` opens « Créer un compte » — the restaurant
  // console's link (`restaurant`) on its form, any other value (`livreur` included, FEAT-046) on the
  // customer's.
  const signupType = params.get('inscription');
  const role = signupType === 'restaurant' ? signupType : null;
  // SPEC-022-08 R4 v8, SPEC-045-01-SC08 (review FEAT-045 S1): signed in from that link — already, or
  // on this page — the account goes on to « Mon profil », the restaurant's form open; else to
  // `redirect` (SPEC-046-03 R2: never to a courier's form).
  const signedInTo = role ? `/profil?devenir=${role}` : redirectTo;
  const [tab, setTab] = useState<TabId>(
    params.get('onglet') === 'inscription' || signupType ? 'inscription' : 'connexion',
  );
  // undefined while loading, null when the call failed (only the e-mail is offered then).
  const [methods, setMethods] = useState<AuthMethods | undefined>(undefined);
  /** FEAT-023 (SPEC-023-05 R4): « Créer un compte » after WhatsApp, the number that wrote filled in. */
  const [prefillPhone, setPrefillPhone] = useState<string | null>(null);
  /** FEAT-027: decided once, on arrival — a session opened on this page keeps its own screens. */
  const [hub, setHub] = useState<{ readonly user: StoredUser | null } | null>(null);

  // Only on arrival: a sign-up that just opened a session stays on its « what next » screen.
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current) return;
    arrived.current = true;
    if (!isAuthenticated()) return;
    if (!params.has('redirect') && !role) {
      setHub({ user: getStoredUser() });
      return;
    }
    // SPEC-022-08: signed in already, « Inscrire mon restaurant » adds the role in « Mon profil ».
    router.replace(signedInTo as Route);
  }, [router, signedInTo, role, params]);

  useEffect(() => {
    api.auth
      .methods()
      .then((res) => setMethods(res.methods))
      .catch(() => setMethods(null));
  }, []);

  /** The session of a new restaurant: kept, the « what next » screen stays (SPEC-022-03 R4). */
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
    router.push(signedInTo as Route);
  }

  if (hub) return <CompteHub user={hub.user} />;

  return (
    <Container as="main" className={cx(styles['main'])}>
      <AuthScreen
        variant="embedded"
        photo={
          <Image
            src={connexionPhoto}
            alt=""
            fill
            sizes="(min-width: 905px) 560px, 1px"
            className={cx(styles['photo'])}
          />
        }
        caption={{
          title: 'Vos plats préférés de N’Djamena, livrés chez vous.',
          text: 'Espèces ou mobile money · suivi de la commande en direct',
        }}
      >
        <Stack gap="lg">
          <Heading level={1}>Mon compte</Heading>
          <Tabs
            aria-label="Mon compte"
            items={[
              { id: 'connexion', label: 'Se connecter' },
              { id: 'inscription', label: 'Créer un compte' },
            ]}
            activeId={tab}
            onChange={(id) => setTab(id === 'inscription' ? 'inscription' : 'connexion')}
          />
          <div role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === 'connexion' ? (
              <LoginPanel
                methods={methods ?? null}
                onSignedIn={onSignedIn}
                onCreateAccount={(phone) => {
                  setPrefillPhone(phoneFieldValue(phone));
                  setTab('inscription');
                }}
              />
            ) : (
              <RegisterPanel
                onSignedIn={onSignedIn}
                onSignedUp={keepSession}
                onGoToLogin={() => setTab('connexion')}
                // SPEC-023-05 R4 v3, SPEC-045-01-SC09 (review FEAT-045 S2): after WhatsApp, the
                // link's form with the number filled in; without the link, the customer's.
                initialType={role}
                initialPhone={prefillPhone}
                methods={methods ?? null}
              />
            )}
          </div>
        </Stack>
        <HelpLine href={HELP_HREF} />
      </AuthScreen>
    </Container>
  );
}
