import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import type { Collect } from '../lib/collect';
import { ContactDjafat } from './ContactDjafat';
import { Icon } from './Icon';

const LOOK: Record<Collect['kind'], { icon: IconName; tint: string; fill: string }> = {
  cash: {
    icon: 'banknote',
    tint: tokens.color.state.warning,
    fill: tokens.color.state.warningBg,
  },
  paid: {
    icon: 'circle-check',
    tint: tokens.color.state.success,
    fill: tokens.color.state.successBg,
  },
  declared: {
    icon: 'smartphone',
    tint: tokens.color.state.warning,
    fill: tokens.color.state.warningBg,
  },
  unknown: {
    icon: 'triangle-alert',
    tint: tokens.color.state.danger,
    fill: tokens.color.state.dangerBg,
  },
};

/**
 * FEAT-051 (SPEC-051-01, plan F-53): the money at the customer's door, just above the big action —
 * the amount in large digits, or why there is nothing to take. Words and an icon, never the colour
 * alone; announced when it changes while the courier is there (a transfer the customer declares).
 */
export function CollectBox({ collect }: { readonly collect: Collect }) {
  const look = LOOK[collect.kind];
  return (
    <View
      style={[styles.box, { backgroundColor: look.fill, borderColor: look.tint }]}
      accessibilityLiveRegion="polite"
      aria-live="polite"
    >
      <View style={styles.head}>
        <View style={styles.icon}>
          <Icon name={look.icon} size={24} color={look.tint} />
        </View>
        <Text style={styles.title}>{collect.title}</Text>
      </View>
      {collect.amount ? <Text style={styles.amount}>{collect.amount}</Text> : null}
      <Text style={styles.note}>{collect.note}</Text>
      {collect.callDjafat ? <ContactDjafat /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: tokens.space['2'],
    padding: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 2,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['2'] },
  // A long text beside it must never squash the icon (seen in Chrome at 390 px).
  icon: { flexShrink: 0 },
  title: { flexShrink: 1, fontSize: 18, fontWeight: '800', color: tokens.color.text.primary },
  amount: {
    fontSize: tokens.type.size.h1,
    fontWeight: '800',
    color: tokens.color.text.primary,
    fontVariant: ['tabular-nums'],
  },
  note: { fontSize: tokens.type.size.body, color: tokens.color.text.primary },
});
