'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { phoneFieldValue, type SignedIn } from '@djafat/sdk';
import { AuthScreen, Container, Heading, Stack, cx } from '@djafat/ui';
import { HelpLine } from '@/components/HelpLine';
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
 * After logging in, back to `redirect` (internal paths only) or the home page.
 * FEAT-046, FEAT-048 (SPEC-046-03, SPEC-048-03): `?inscription=livreur` and
 * `?inscription=restaurant`, the old links of the courier app and the
 * restaurant console, are a customer's « Créer un compte » — a courier signs up
 * in the courier app, a restaurant in its console.
 *
 * FEAT-027 (SPEC-027-01 R6): a customer already signed in who opens `/compte`
 * without `redirect` gets the Compte page (`CompteHub`); with it, that page.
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
  const [tab, setTab] = useState<TabId>(
    params.get('onglet') === 'inscription' || params.get('inscription')
      ? 'inscription'
      : 'connexion',
  );
  // undefined while loading, null when the call failed (only the e-mail is offered then).
  const [methods, setMethods] = useState<AuthMethods | undefined>(undefined);
  /** FEAT-023 (SPEC-023-05 R4): « Créer un compte » after WhatsApp, the number that wrote filled in. */
  const [prefillPhone, setPrefillPhone] = useState<string | null>(null);
  /** FEAT-027: decided once, on arrival — a session opened on this page keeps its own screens. */
  const [hub, setHub] = useState<{ readonly user: StoredUser | null } | null>(null);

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
                // SPEC-023-05 R4: after WhatsApp, the number that wrote filled in.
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
