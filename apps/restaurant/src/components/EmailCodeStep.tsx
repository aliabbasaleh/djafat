'use client';

import { useEffect, useRef, useState } from 'react';
import {
  RESEND_COOLDOWN_SECONDS,
  accountErrorMessage,
  codeFromInput,
  type codeCheckError,
} from '@djafat/sdk';
import { Heading, Stack, Text } from '@djafat/ui';
import { Alert, Button, CodeInput } from '@/components/ui-client';
import { SIGNUP_TEXTS, codeIntro } from '@/lib/signup';

const INTRO_ID = 'email-code-intro';

/**
 * FEAT-048 (SPEC-048-01 R6, SPEC-048-02 R2): « Vérifiez votre e-mail » — the six boxes, checked at
 * the sixth digit; a wrong or spent code under them, emptied; the network or the server at the
 * top; « Renvoyer le code » after 60 s; « Modifier l’adresse e-mail » goes back.
 */
export function EmailCodeStep({
  email,
  onVerify,
  onResend,
  onChangeEmail,
}: {
  readonly email: string;
  /**
   * Checks the code; null when the parent goes on (or back) by itself, else what to say here. It
   * never throws.
   */
  readonly onVerify: (code: string) => Promise<ReturnType<typeof codeCheckError> | null>;
  readonly onResend: () => Promise<void>;
  readonly onChangeEmail: () => void;
}) {
  const [code, setCode] = useState('');
  const [underCode, setUnderCode] = useState<string | null>(null);
  const [general, setGeneral] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_COOLDOWN_SECONDS);
  /** One request at a time: a code sent at its sixth digit is not sent again by Enter. */
  const sending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const [refusals, setRefusals] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // A refused code: the boxes, emptied, take the focus back.
  useEffect(() => {
    if (refusals > 0) {
      form.current?.querySelector<HTMLElement>('input[autocomplete="one-time-code"]')?.focus();
    }
  }, [refusals]);

  async function verify(typed: string) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setGeneral(null);
    setNotice(null);
    setUnderCode(null);
    const problem = await onVerify(typed);
    sending.current = false;
    // Null: the parent shows another step, this one is gone or going.
    if (!problem) return;
    setBusy(false);
    setUnderCode(problem.underCode);
    setGeneral(problem.general);
    if (problem.underCode) {
      setCode('');
      setRefusals((n) => n + 1);
    }
  }

  async function resend() {
    if (wait > 0 || sending.current) return;
    sending.current = true;
    setGeneral(null);
    setNotice(null);
    try {
      await onResend();
      setWait(RESEND_COOLDOWN_SECONDS);
      setNotice(SIGNUP_TEXTS.resent);
    } catch (err) {
      setGeneral(accountErrorMessage(err, SIGNUP_TEXTS.codeFailed));
    } finally {
      sending.current = false;
    }
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void verify(code);
      }}
    >
      <Stack gap="md">
        <Stack gap="xs">
          <Heading level={2}>{SIGNUP_TEXTS.codeTitle}</Heading>
          <Text tone="secondary">
            <span id={INTRO_ID}>{codeIntro(email)}</span>
          </Text>
        </Stack>
        {notice && !general && <Alert tone="info">{notice}</Alert>}
        {general && <Alert tone="danger">{general}</Alert>}
        <CodeInput
          label="Code à 6 chiffres"
          value={code}
          onChange={(typed) => {
            setCode(codeFromInput(typed));
            setUnderCode(null);
          }}
          onComplete={(full) => void verify(full)}
          error={underCode ?? undefined}
          describedBy={INTRO_ID}
          autoFocus
        />
        <Button type="submit" loading={busy} fullWidth>
          {SIGNUP_TEXTS.verify}
        </Button>
        <Button
          type="button"
          variant="ghost"
          fullWidth
          disabled={wait > 0 || busy}
          onClick={() => void resend()}
        >
          {wait > 0 ? SIGNUP_TEXTS.resendIn(wait) : SIGNUP_TEXTS.resend}
        </Button>
        <Button type="button" variant="ghost" fullWidth disabled={busy} onClick={onChangeEmail}>
          {SIGNUP_TEXTS.changeEmail}
        </Button>
      </Stack>
    </form>
  );
}
