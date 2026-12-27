'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, codeFromInput, type MfaEnrolment, type MfaStatus } from '@djafat/sdk';
import { Badge, ErrorState, Heading, Inline, Skeleton, Stack, Text } from '@djafat/ui';
import { Alert, Button, CodeInput, Input, Modal } from '@/components/ui-client';
import { api } from '@/lib/api';
import { clearSession, getStoredUser } from '@/lib/auth-storage';
import {
  SECURITY_TEXTS,
  SIGNED_OUT_EVERYWHERE_HREF,
  disableMfa,
  securityParts,
  signOutEverywhere,
  type SecurityParts,
} from '@/lib/security';

/** The base32 key in groups of four, easier to type into an authenticator app. */
function grouped(secret: string): string {
  return secret.replace(/(.{4})/g, '$1 ').trim();
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

const SIX_DIGITS = /^\d{6}$/;

/**
 * Audit ADM-03: the console had no MFA screen, so every action that needs a
 * second factor (roles, account status, refunds, order cancellation) failed.
 * Here a staff member (admin, super_admin, finance) turns MFA on: the API
 * gives a key once, the authenticator app (Google Authenticator, Microsoft
 * Authenticator…) turns it into 6-digit codes, and the first code confirms.
 *
 * FEAT-047 (SPEC-047-03, F-36): « Sécurité » for the whole team. « Vos
 * sessions » closes every session of the account (R2 to R5); the support sees
 * only that part and its MFA status is never read (R1). Administrators and
 * finance can also turn the second factor off with a code, always asked (R6 to R9).
 */
export default function SecurityPage() {
  const router = useRouter();
  const [parts, setParts] = useState<SecurityParts | null>(null);
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [enrolment, setEnrolment] = useState<MfaEnrolment | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  // R3 to R5: « Se déconnecter de tous les appareils ? »
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [sessionsBusy, setSessionsBusy] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  // R7 to R9: « Désactiver la double authentification ? »
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableCode, setDisableCode] = useState('');
  const [disableBusy, setDisableBusy] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);
  /** A wrong code is cleared and the focus goes back to the boxes (« Erreurs et cas limites »). */
  const [refocusCode, setRefocusCode] = useState(0);
  const disableBox = useRef<HTMLDivElement>(null);

  /** R5: a session already over — cleared, then the sign-in, as everywhere in the console. */
  const expired = useCallback(() => {
    clearSession();
    router.replace('/login');
  }, [router]);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      setStatus(await api.auth.mfaStatus());
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        expired();
        return;
      }
      setLoadError(true);
    }
  }, [expired]);

  useEffect(() => {
    const visible = securityParts(getStoredUser());
    setParts(visible);
    // R1: the support's MFA status is never read — the route would answer 403.
    if (visible.mfa) void load();
  }, [load]);

  useEffect(() => {
    if (refocusCode > 0) disableBox.current?.querySelector<HTMLElement>('input')?.focus();
  }, [refocusCode]);

  async function start() {
    setBusy(true);
    setMessage(null);
    try {
      setEnrolment(await api.auth.mfaSetup());
      setCode('');
    } catch (err) {
      setMessage({
        tone: 'danger',
        text: err instanceof ApiClientError ? err.message : 'Impossible de démarrer l’activation.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setMessage(null);
    try {
      const result = await api.auth.mfaVerify(code);
      setEnrolment(null);
      setCode('');
      setMessage({
        tone: 'success',
        text: result.justEnabled
          ? 'Double authentification activée. Vous pouvez faire les actions protégées pendant 10 minutes.'
          : 'Code vérifié : les actions protégées sont ouvertes pendant 10 minutes.',
      });
      await load();
    } catch (err) {
      setMessage({
        tone: 'danger',
        text:
          err instanceof ApiClientError && err.code === 'MFA_INVALID'
            ? SECURITY_TEXTS.invalidCode
            : err instanceof ApiClientError
              ? err.message
              : 'La vérification n’a pas abouti.',
      });
    } finally {
      setBusy(false);
    }
  }

  function openSessions() {
    setSessionsError(null);
    setSessionsOpen(true);
  }

  /** R3: « Annuler » or Échap changes nothing — but a closing on its way is not interrupted. */
  function closeSessions() {
    if (!sessionsBusy) setSessionsOpen(false);
  }

  /** R4, R5: `POST /auth/logout-all` once; answered, the sign-in and its notice. */
  async function signOutEverywhereNow() {
    if (sessionsBusy) return;
    setSessionsBusy(true);
    setSessionsError(null);
    const outcome = await signOutEverywhere({
      logoutAll: () => api.auth.logoutAll(),
      clearSession,
    });
    setSessionsBusy(false);
    if (outcome.kind === 'signed-out') router.replace(SIGNED_OUT_EVERYWHERE_HREF);
    else if (outcome.kind === 'expired') router.replace('/login');
    else setSessionsError(outcome.message);
  }

  function openDisable() {
    setDisableCode('');
    setDisableError(null);
    setDisableOpen(true);
  }

  function closeDisable() {
    if (!disableBusy) setDisableOpen(false);
  }

  /** R8, R9: the code checked first, then off; refused, said in the window, which stays. */
  async function disableNow() {
    if (disableBusy || !SIX_DIGITS.test(disableCode)) return;
    setDisableBusy(true);
    setDisableError(null);
    const outcome = await disableMfa(disableCode, {
      verify: (typed) => api.auth.mfaVerify(typed),
      disable: () => api.auth.mfaDisable(),
      clearSession,
    });
    setDisableBusy(false);
    if (outcome.kind === 'expired') {
      router.replace('/login');
      return;
    }
    if (outcome.kind === 'failed') {
      setDisableError(outcome.message);
      if (outcome.clearCode) {
        setDisableCode('');
        setRefocusCode((n) => n + 1);
      }
      return;
    }
    setDisableOpen(false);
    // The 204 stands: « pas activée » even if reading the state again fails (« Réessayer » rereads).
    setStatus({ enabled: false, stepUpValidUntil: null });
    setEnrolment(null);
    setMessage({ tone: 'success', text: SECURITY_TEXTS.disabled });
    void load();
  }

  const codeField = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void confirm();
      }}
    >
      <Stack gap="sm">
        <Input
          label="Code à 6 chiffres"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
        />
        <div>
          <Button type="submit" loading={busy} disabled={!SIX_DIGITS.test(code)}>
            Confirmer
          </Button>
        </div>
      </Stack>
    </form>
  );

  return (
    <Stack gap="lg">
      <Heading level={1}>Sécurité</Heading>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      {parts?.sessions && (
        <section aria-labelledby="security-sessions">
          <Stack gap="sm">
            <Heading level={2} id="security-sessions">
              {SECURITY_TEXTS.sessionsHeading}
            </Heading>
            <Text tone="secondary">{SECURITY_TEXTS.sessionsIntro}</Text>
            <div>
              <Button variant="secondary" onClick={openSessions}>
                {SECURITY_TEXTS.sessionsButton}
              </Button>
            </div>
          </Stack>
        </section>
      )}

      {parts?.mfa && (
        <section aria-labelledby="security-mfa">
          <Stack gap="md">
            <Heading level={2} id="security-mfa">
              Double authentification
            </Heading>
            {loadError && (
              <ErrorState
                title="Impossible de lire l’état de la double authentification"
                action={<Button onClick={() => void load()}>Réessayer</Button>}
              />
            )}
            {!status && !loadError && <Skeleton height={120} radius="8px" />}

            {status?.enabled && (
              <Stack gap="md">
                <Text>
                  État : <Badge tone="success">activée</Badge>
                </Text>
                <Text tone="secondary">
                  {status.stepUpValidUntil
                    ? `Actions protégées ouvertes jusqu’à ${formatTime(status.stepUpValidUntil)}.`
                    : 'Les actions protégées vous demanderont un code. Vous pouvez aussi le saisir maintenant.'}
                </Text>
                {codeField}
                {/* R6: to change phones, off with the old one, then on with the new one. */}
                <Text tone="secondary">{SECURITY_TEXTS.disableIntro}</Text>
                <div>
                  <Button variant="secondary" onClick={openDisable}>
                    {SECURITY_TEXTS.disableButton}
                  </Button>
                </div>
              </Stack>
            )}

            {status && !status.enabled && !enrolment && (
              <Stack gap="md">
                <Text>
                  État : <Badge tone="warning">pas activée</Badge>
                </Text>
                <Text tone="secondary">
                  Les rôles, la suspension d’un compte, les remboursements et l’annulation d’une
                  commande demandent un code à 6 chiffres. Installez une application
                  d’authentification (Google Authenticator, Microsoft Authenticator…) sur votre
                  téléphone, puis activez.
                </Text>
                <div>
                  <Button onClick={() => void start()} loading={busy}>
                    Activer la double authentification
                  </Button>
                </div>
              </Stack>
            )}

            {enrolment && (
              <Stack gap="md">
                <Text weight="bold">1. Ajoutez DJAFAT à votre application d’authentification</Text>
                <Text>
                  Sur votre téléphone :{' '}
                  <a href={enrolment.enrollmentUri}>ouvrir dans l’application</a>. Sinon, choisissez
                  « Saisir une clé de configuration » et tapez cette clé :
                </Text>
                <Text as="p" weight="bold">
                  <code>{grouped(enrolment.secretBase32)}</code>
                </Text>
                <Text tone="secondary" size="small">
                  Cette clé ne s’affiche qu’une fois. Ne la partagez avec personne.
                </Text>
                <Text weight="bold">2. Saisissez le code affiché par l’application</Text>
                {codeField}
              </Stack>
            )}
          </Stack>
        </section>
      )}

      <Modal open={sessionsOpen} onClose={closeSessions} title={SECURITY_TEXTS.sessionsTitle}>
        <Stack gap="md">
          <Text>{SECURITY_TEXTS.sessionsBody}</Text>
          {sessionsError && <Alert tone="danger">{sessionsError}</Alert>}
          <Inline gap="sm">
            <Button
              variant="danger"
              loading={sessionsBusy}
              onClick={() => void signOutEverywhereNow()}
            >
              {SECURITY_TEXTS.sessionsConfirm}
            </Button>
            <Button variant="secondary" onClick={closeSessions}>
              Annuler
            </Button>
          </Inline>
        </Stack>
      </Modal>

      <Modal open={disableOpen} onClose={closeDisable} title={SECURITY_TEXTS.disableTitle}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void disableNow();
          }}
        >
          <Stack gap="md">
            <Text>{SECURITY_TEXTS.disableBody}</Text>
            {disableError && <Alert tone="danger">{disableError}</Alert>}
            {/* R7: always asked, even with the protected actions open; sent by « Désactiver » only. */}
            <div ref={disableBox}>
              <CodeInput
                label="Code à 6 chiffres"
                value={disableCode}
                onChange={(typed) => {
                  setDisableCode(codeFromInput(typed));
                  setDisableError(null);
                }}
                autoFocus
              />
            </div>
            <Inline gap="sm">
              <Button
                type="submit"
                variant="danger"
                loading={disableBusy}
                disabled={!SIX_DIGITS.test(disableCode)}
              >
                {SECURITY_TEXTS.disableConfirm}
              </Button>
              <Button type="button" variant="secondary" onClick={closeDisable}>
                Annuler
              </Button>
            </Inline>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}
