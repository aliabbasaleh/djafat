import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { CourierVehicle } from '@djafat/core';
import { tokens } from '@djafat/tokens';
import { ACCOUNT_CREATED_TITLE, COMPLETE_DOSSIER, accountCreatedText } from '../lib/signup';
import { takeFocus } from '../lib/take-focus';
import { BigButton } from './BigButton';
import { Icon } from './Icon';

/**
 * FEAT-046 (SPEC-046-01 R5, SPEC-046-02 R4): « Compte livreur créé » — a drawn tick (never an
 * emoji, SPEC-033-07), what remains for the vehicle chosen, and « Compléter mon dossier », which
 * opens the dossier (« Avant votre première course »). The title takes the screen reader's focus.
 */
export function AccountCreated({
  vehicle,
  onComplete,
}: {
  readonly vehicle: CourierVehicle;
  readonly onComplete: () => void;
}) {
  const title = useRef<Text>(null);
  // The title takes the focus when the screen opens: the screen reader's on a phone, the
  // browser's on the web (`takeFocus`; react-native-web has no `sendAccessibilityEvent`).
  useEffect(() => {
    takeFocus(title.current);
  }, []);
  return (
    <View style={styles.done}>
      <View style={styles.heading}>
        <Icon name="circle-check" color={tokens.color.state.success} size={24} />
        <Text ref={title} style={styles.title} accessibilityRole="header">
          {ACCOUNT_CREATED_TITLE}
        </Text>
      </View>
      <Text style={styles.text}>{accountCreatedText(vehicle)}</Text>
      <BigButton label={COMPLETE_DOSSIER} onPress={onComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  done: { gap: tokens.space['4'] },
  heading: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['3'] },
  title: {
    flex: 1,
    fontSize: tokens.type.size.h1,
    fontWeight: '800',
    color: tokens.color.text.primary,
  },
  text: { fontSize: tokens.type.size.body, lineHeight: 24, color: tokens.color.text.primary },
});
