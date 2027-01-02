import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RESEND_COOLDOWN_SECONDS } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import { BigButton } from './BigButton';
import { CodeBoxes } from './CodeBoxes';
import { FieldMessage } from './FormBits';

/**
 * FEAT-046 (SPEC-046-01 R4, SPEC-046-02 R2): the code sent to an e-mail address — the six boxes
 * (the sixth digit sends), « Vérifier », « Renvoyer le code » after 60 s and « Modifier l’adresse
 * e-mail ». A refused code shows under the boxes (`codeCheckError`); the rest at the top of the
 * screen, which owns the calls.
 */
export function EmailCodeStep({
  title,
  intro,
  code,
  onCodeChange,
  onVerify,
  onResend,
  onEditEmail,
  busy,
  codeError,
  sentAt,
}: {
  readonly title: string;
  readonly intro: string;
  readonly code: string;
  readonly onCodeChange: (code: string) => void;
  readonly onVerify: (code: string) => void;
  readonly onResend: () => void;
  readonly onEditEmail: () => void;
  readonly busy: boolean;
  readonly codeError: string | null;
  /** When the last code left: the 60 s count starts again from it. */
  readonly sentAt: number;
}) {
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  useEffect(() => {
    setCooldown(RESEND_COOLDOWN_SECONDS);
  }, [sentAt]);
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  return (
    <View style={styles.step}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header" aria-level={2}>
          {title}
        </Text>
        <Text style={styles.intro}>{intro}</Text>
      </View>
      <CodeBoxes value={code} onChange={onCodeChange} onComplete={onVerify} autoFocus />
      <FieldMessage message={codeError} />
      <BigButton label="Vérifier" onPress={() => onVerify(code)} loading={busy} />
      <BigButton
        label={cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : 'Renvoyer le code'}
        variant="ghost"
        disabled={cooldown > 0 || busy}
        onPress={onResend}
      />
      <BigButton label="Modifier l’adresse e-mail" variant="ghost" onPress={onEditEmail} />
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: tokens.space['4'] },
  head: { gap: tokens.space['1'] },
  title: { fontSize: tokens.type.size.h2, fontWeight: '700', color: tokens.color.text.primary },
  intro: { fontSize: tokens.type.size.body, lineHeight: 24, color: tokens.color.text.secondary },
});
