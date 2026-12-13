import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';

/**
 * FEAT-033 (SPEC-033-01 R3, SPEC-033-06 R1): one figure of the day or the week, read in one go
 * (« Aujourd'hui, 2 000 FCFA, 2 courses »).
 */
export function StatTile({
  label,
  value,
  sub,
  a11y,
}: {
  label: string;
  value: string;
  sub?: string | null;
  a11y?: string;
}) {
  return (
    <View
      style={styles.tile}
      accessible
      accessibilityLabel={a11y ?? `${label}, ${value}${sub ? `, ${sub}` : ''}`}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? <Text style={styles.sub}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 0,
    gap: 2,
    padding: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surface,
  },
  label: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: tokens.color.text.primary,
    fontVariant: ['tabular-nums'],
  },
  sub: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
});
