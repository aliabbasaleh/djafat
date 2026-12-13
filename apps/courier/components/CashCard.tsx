import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { GainsCashCard } from '../lib/cash';
import { Icon } from './Icon';

const FILL: Record<GainsCashCard['tone'], string> = {
  neutral: tokens.color.text.muted,
  warning: tokens.color.state.warning,
  danger: tokens.color.state.danger,
};

/**
 * FEAT-035 (SPEC-035-04 SC04): « Espèces sur vous » in Gains — the amount, the ceiling, a bar that
 * fills up (grey, orange from 80 %, red once blocked) read as a sentence by a screen reader, and how
 * to send the cash to DJAFAT.
 */
export function CashCard({ card }: { readonly card: GainsCashCard }) {
  return (
    <View style={styles.card}>
      {card.blockedLine ? (
        <View style={styles.row}>
          <View style={styles.icon}>
            <Icon name="triangle-alert" size={20} color={tokens.color.state.danger} />
          </View>
          <Text style={styles.blocked}>{card.blockedLine}</Text>
        </View>
      ) : null}
      <View style={styles.between}>
        <Text style={styles.title} accessibilityRole="header">
          {card.title}
        </Text>
        <Text style={styles.amount}>{card.amount}</Text>
      </View>
      {card.percent !== null ? (
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel={card.a11y}
          accessibilityValue={{ min: 0, max: 100, now: card.percent }}
          aria-label={card.a11y}
        >
          <View
            style={[styles.fill, { width: `${card.percent}%`, backgroundColor: FILL[card.tone] }]}
          />
        </View>
      ) : null}
      {card.ceiling ? <Text style={styles.ceiling}>{card.ceiling}</Text> : null}
      <Text style={styles.instruction}>{card.instruction}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // A long text beside it must never squash the icon (seen in Chrome at 390 px).
  icon: { flexShrink: 0 },
  card: {
    backgroundColor: tokens.color.bg.surface,
    borderRadius: tokens.radius.lg,
    padding: tokens.space['5'],
    marginBottom: tokens.space['3'],
    gap: tokens.space['2'],
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['2'] },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.space['2'],
  },
  blocked: {
    flexShrink: 1,
    fontSize: tokens.type.size.body,
    fontWeight: '800',
    color: tokens.color.state.danger,
  },
  title: { fontSize: 18, fontWeight: '700', color: tokens.color.text.primary },
  amount: {
    fontSize: tokens.type.size.h2,
    fontWeight: '800',
    color: tokens.color.text.primary,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: tokens.color.border.default,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 5 },
  ceiling: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  instruction: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
});
