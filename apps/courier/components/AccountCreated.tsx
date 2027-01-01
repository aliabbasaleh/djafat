import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { CourierVehicle } from '@djafat/core';
import { welcomeView } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import { VEHICLE_ICONS } from '../lib/application';
import { useAuth } from '../lib/auth-context';
import { ACCOUNT_CREATED_TITLE, COMPLETE_DOSSIER, accountCreatedText } from '../lib/signup';
import { takeFocus } from '../lib/take-focus';
import { BigButton } from './BigButton';
import { Icon } from './Icon';

/**
 * FEAT-046 (SPEC-046-01 R5, SPEC-046-02 R4): « Compte livreur créé » — a drawn tick (never an
 * emoji, SPEC-033-07), what remains for the vehicle chosen, and « Compléter mon dossier », which
 * opens the dossier (« Avant votre première course »). The title takes the screen reader's focus.
 *
 * FEAT-052 (SPEC-052-02): a welcome — the vehicle chosen, the person greeted by their first name,
 * and what comes next in three steps, as in the restaurant's console.
 */
export function AccountCreated({
  vehicle,
  onComplete,
}: {
  readonly vehicle: CourierVehicle;
  readonly onComplete: () => void;
}) {
  const { user } = useAuth();
  const view = welcomeView('courier', user?.fullName);
  const title = useRef<Text>(null);
  // The title takes the focus when the screen opens: the screen reader's on a phone, the
  // browser's on the web (`takeFocus`; react-native-web has no `sendAccessibilityEvent`).
  useEffect(() => {
    takeFocus(title.current);
  }, []);
  return (
    <View style={styles.done}>
      <View style={styles.seal}>
        <Icon name={VEHICLE_ICONS[vehicle]} color={tokens.color.text.brand} size={24} />
      </View>
      <View style={styles.heading}>
        <Icon name="circle-check" color={tokens.color.state.success} size={24} />
        <Text ref={title} style={styles.title} accessibilityRole="header">
          {ACCOUNT_CREATED_TITLE}
        </Text>
      </View>
      <Text style={styles.greeting}>{view.greeting}</Text>
      <Text style={styles.text}>{accountCreatedText(vehicle)}</Text>
      <View style={styles.steps} role="list" aria-label="Et maintenant">
        {view.steps.map((step, index) => (
          <View key={step.title} style={styles.step} role="listitem">
            <View style={styles.number} aria-hidden importantForAccessibility="no-hide-descendants">
              <Text style={styles.numberText}>{index + 1}</Text>
            </View>
            <View style={styles.stepBody}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepText}>{step.text}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.action}>
        <BigButton label={COMPLETE_DOSSIER} onPress={onComplete} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  done: { alignItems: 'center', gap: tokens.space['3'] },
  seal: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: tokens.color.brand.soft,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.space['2'],
  },
  title: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: '700',
    color: tokens.color.state.success,
  },
  greeting: {
    fontSize: tokens.type.size.h1,
    fontWeight: '800',
    textAlign: 'center',
    color: tokens.color.text.primary,
  },
  text: {
    fontSize: tokens.type.size.body,
    lineHeight: 24,
    textAlign: 'center',
    color: tokens.color.text.secondary,
  },
  steps: {
    alignSelf: 'stretch',
    gap: tokens.space['3'],
    padding: tokens.space['4'],
    marginTop: tokens.space['2'],
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.color.bg.canvas,
  },
  step: { flexDirection: 'row', gap: tokens.space['3'] },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: tokens.color.text.primary,
  },
  numberText: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.inverse,
  },
  stepBody: { flex: 1, minWidth: 0, gap: 2 },
  stepTitle: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  stepText: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  action: { alignSelf: 'stretch', marginTop: tokens.space['2'] },
});
