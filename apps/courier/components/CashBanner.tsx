import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { HomeCashBanner } from '../lib/cash';
import { BigButton } from './BigButton';
import { Icon } from './Icon';

/**
 * FEAT-035 (SPEC-035-04 SC01, SC02): under the greeting of the Accueil — a red band when offers are
 * paused for the cash held, a softer orange line from 80 % of the ceiling. Icon and words, never the
 * colour alone.
 */
export function CashBanner({
  banner,
  onOpenGains,
}: {
  readonly banner: NonNullable<HomeCashBanner>;
  readonly onOpenGains: () => void;
}) {
  if (banner.kind === 'near') {
    return (
      <View style={[styles.box, styles.near]} accessibilityRole="text">
        <View style={styles.row}>
          <View style={styles.icon}>
            <Icon name="hand-coins" size={20} color={tokens.color.state.warning} />
          </View>
          <Text style={styles.nearText}>{banner.text}</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.box, styles.blocked]} accessibilityLiveRegion="polite" aria-live="polite">
      <View style={styles.row}>
        <View style={styles.icon}>
          <Icon name="triangle-alert" size={24} color={tokens.color.state.danger} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {banner.title}
        </Text>
      </View>
      <Text style={styles.text}>{banner.text}</Text>
      <BigButton label={banner.action} variant="secondary" icon="wallet" onPress={onOpenGains} />
    </View>
  );
}

const styles = StyleSheet.create({
  // A long text beside it must never squash the icon (seen in Chrome at 390 px).
  icon: { flexShrink: 0 },
  box: {
    gap: tokens.space['2'],
    padding: tokens.space['4'],
    marginBottom: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
  },
  blocked: { backgroundColor: tokens.color.state.dangerBg, borderColor: tokens.color.state.danger },
  near: {
    backgroundColor: tokens.color.state.warningBg,
    borderColor: tokens.color.state.warningBg,
    padding: tokens.space['3'],
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['2'] },
  title: { flexShrink: 1, fontSize: 18, fontWeight: '800', color: tokens.color.text.primary },
  text: { fontSize: tokens.type.size.body, color: tokens.color.text.primary },
  nearText: {
    flexShrink: 1,
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
});
