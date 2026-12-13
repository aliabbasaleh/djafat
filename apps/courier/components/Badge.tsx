import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import { Icon } from './Icon';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_BG: Record<BadgeTone, string> = {
  success: tokens.color.state.successBg,
  warning: tokens.color.state.warningBg,
  danger: tokens.color.state.dangerBg,
  info: tokens.color.state.infoBg,
  neutral: tokens.color.bg.surfaceAlt,
};
const TONE_TEXT: Record<BadgeTone, string> = {
  success: tokens.color.state.success,
  warning: tokens.color.state.warning,
  danger: tokens.color.state.danger,
  info: tokens.color.state.info,
  neutral: tokens.color.text.secondary,
};

/**
 * Same "colour is never the only signal" rule as `@djafat/ui`'s web `Badge` — always paired with
 * text. FEAT-033 (SPEC-033-07 R2): an optional drawn icon before the words, decoration only.
 */
export function Badge({
  tone = 'neutral',
  label,
  icon,
}: {
  tone?: BadgeTone;
  label: string;
  icon?: IconName;
}) {
  return (
    <View style={[styles.badge, icon && styles.withIcon, { backgroundColor: TONE_BG[tone] }]}>
      {icon ? <Icon name={icon} size={16} color={TONE_TEXT[tone]} /> : null}
      <Text style={[styles.label, icon && styles.labelBesideIcon, { color: TONE_TEXT[tone] }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: tokens.space['3'],
    paddingVertical: tokens.space['1'],
    borderRadius: tokens.radius.pill,
  },
  label: {
    fontSize: tokens.type.size.small,
    fontWeight: '600',
  },
  withIcon: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  labelBesideIcon: { flexShrink: 1 },
});
