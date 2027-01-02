import { createContext, useContext } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import { VARIANT_BG, VARIANT_TEXT, type BigButtonVariant } from '../lib/button-colours';
import { Icon } from './Icon';

export type { BigButtonVariant } from '../lib/button-colours';

export interface BigButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: BigButtonVariant;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  /** Why it does what it does — or why it is unavailable — read after the label. */
  readonly hint?: string;
  /** `nativeID` of a visible text that explains it (the browser reads it as aria-describedby). */
  readonly describedBy?: string;
  /**
   * A drawn icon in front of the label, as decoration (FEAT-023-VIS02, « Ouvrir
   * WhatsApp » — an emoji until FEAT-033, SPEC-033-07 R3): hidden from screen
   * readers, which say the label alone.
   */
  readonly icon?: IconName;
}

/**
 * FEAT-055 (SPEC-055-01 R6): on the sign-in card (`AuthFrame`) the buttons take the size of the
 * site's and the consoles', 50 px; everywhere else the courier's own 56 px, for outdoors.
 */
export const CardButtons = createContext(false);

/**
 * The ONE button component for the courier app (Bloc 11, docs/04 §4.7 "gros
 * boutons, peu de texte... contraste élevé (usage en extérieur, plein
 * soleil)") — large touch target (56px min height), high-contrast fill,
 * never a subtle text link for a primary action.
 */
export function BigButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  hint,
  describedBy,
  icon,
}: BigButtonProps) {
  const isDisabled = disabled || loading;
  const onCard = useContext(CardButtons);
  const text = { color: VARIANT_TEXT[variant] };
  return (
    <Pressable
      accessibilityRole="button"
      // The name is the label alone: with a picture (a name is otherwise made of all its
      // texts), and while loading, when the spinner replaces the words (FEAT-033 review).
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      // react-native-web ignores `accessibilityState`: `disabled` is what says « indisponible »
      // in the browser (aria-disabled) — found by FEAT-022's run of the app in the browser.
      disabled={isDisabled}
      accessibilityHint={hint}
      aria-describedby={describedBy}
      onPress={isDisabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        onCard && styles.card,
        { backgroundColor: VARIANT_BG[variant] },
        variant === 'secondary' && styles.secondaryBorder,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={VARIANT_TEXT[variant]} />
      ) : icon ? (
        <View style={styles.withIcon}>
          <Icon name={icon} color={VARIANT_TEXT[variant]} />
          <Text style={[styles.label, onCard && styles.cardLabel, styles.labelBesideIcon, text]}>
            {label}
          </Text>
        </View>
      ) : (
        <Text style={[styles.label, onCard && styles.cardLabel, text]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: tokens.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: tokens.space['6'],
  },
  card: { minHeight: 50 },
  cardLabel: { fontSize: 15, fontWeight: '600' },
  withIcon: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['2'] },
  labelBesideIcon: { flexShrink: 1 },
  secondaryBorder: {
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    fontSize: tokens.type.size.h2,
    fontWeight: '700',
  },
});
