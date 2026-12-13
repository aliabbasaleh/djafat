import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';

/**
 * FEAT-033 (SPEC-033-01 R1, R4, R5): the Accueil's big switch. It says its state in words — « En
 * ligne » (on, green) or « Hors ligne » — and that is its name, like the restaurant console's state
 * switch (FEAT-032); colour is never the only signal. Inactive during a delivery or for a
 * suspended account, with the sentence that says why under it.
 */
export function OnlineSwitch({
  on,
  label,
  enabled,
  busy,
  note,
  onToggle,
}: {
  on: boolean;
  label: string;
  enabled: boolean;
  busy: boolean;
  note: string | null;
  onToggle: () => void;
}) {
  const inactive = !enabled || busy;
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: on, disabled: inactive, busy }}
        aria-checked={on}
        // Why it does not move is read with it (the note under it).
        accessibilityHint={note ?? undefined}
        aria-describedby={note ? 'online-switch-note' : undefined}
        disabled={inactive}
        onPress={onToggle}
        style={({ pressed }) => [
          styles.card,
          on && styles.cardOn,
          !enabled && styles.cardDisabled,
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.lamp, on && styles.lampOn]} />
        <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
        {busy ? (
          <ActivityIndicator color={tokens.color.text.primary} />
        ) : (
          <View style={[styles.track, on && styles.trackOn]}>
            <View style={[styles.knob, on && styles.knobOn]} />
          </View>
        )}
      </Pressable>
      {note ? (
        <Text nativeID="online-switch-note" style={styles.note}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: tokens.space['2'] },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    minHeight: 72,
    paddingHorizontal: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 2,
    borderColor: tokens.color.border.strong,
    backgroundColor: tokens.color.bg.surface,
  },
  cardOn: {
    borderColor: tokens.color.state.success,
    backgroundColor: tokens.color.state.successBg,
  },
  cardDisabled: { opacity: 0.6 },
  pressed: { opacity: 0.85 },
  lamp: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: tokens.color.text.muted,
  },
  lampOn: { backgroundColor: tokens.color.state.success },
  label: {
    flex: 1,
    fontSize: tokens.type.size.h2,
    fontWeight: '800',
    color: tokens.color.text.primary,
  },
  labelOn: { color: tokens.color.state.success },
  track: {
    width: 60,
    height: 34,
    borderRadius: 17,
    padding: 3,
    backgroundColor: tokens.color.border.strong,
  },
  trackOn: { backgroundColor: tokens.color.state.success },
  knob: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: tokens.color.bg.surface,
  },
  knobOn: { transform: [{ translateX: 26 }] },
  note: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
});
