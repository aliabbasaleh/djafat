import type { Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { StepView } from '../lib/steps';

/**
 * FEAT-033 (SPEC-033-04 R1): « Étape N sur 4 », the step's name, and four segments — read as one:
 * « Étape 2 sur 4, Récupérer la commande ». FEAT-046 (SPEC-046-01 R2, R3): the sign-up's two
 * steps, with `count` 2 — the screen gives it the focus when its step opens (`ref`).
 */
export function StepBar({
  view,
  count = 4,
  inCard = false,
  ref,
}: {
  view: Pick<StepView, 'step' | 'progress' | 'title' | 'label'>;
  count?: number;
  /** FEAT-055 (SPEC-055-01 R8): the sign-up's: the title, then « Étape 1 sur 2 » on its line. */
  inCard?: boolean;
  ref?: Ref<View>;
}) {
  return (
    <View
      ref={ref}
      accessible
      accessibilityRole="header"
      accessibilityLabel={view.label}
      style={styles.wrap}
    >
      {inCard ? (
        <View style={styles.cardRow}>
          <Text style={styles.cardTitle}>{view.title}</Text>
          <Text style={styles.cardProgress}>{view.progress}</Text>
        </View>
      ) : (
        <>
          <Text style={styles.progress}>{view.progress}</Text>
          <Text style={styles.title}>{view.title}</Text>
        </>
      )}
      <View style={styles.segments}>
        {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
          <View
            key={n}
            style={[
              styles.segment,
              n < view.step && (inCard ? styles.current : styles.done),
              n === view.step && styles.current,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  progress: {
    fontSize: tokens.type.size.label,
    fontWeight: '700',
    color: tokens.color.text.brand,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: { fontSize: tokens.type.size.h1, fontWeight: '800', color: tokens.color.text.primary },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.space['2'],
  },
  cardTitle: {
    flexShrink: 1,
    fontSize: tokens.type.size.h2,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  cardProgress: {
    fontSize: tokens.type.size.label,
    fontWeight: '700',
    color: tokens.color.text.secondary,
  },
  segments: { flexDirection: 'row', gap: 6, marginTop: 6 },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: tokens.color.bg.surfaceAlt,
  },
  done: { backgroundColor: tokens.color.text.primary },
  current: { backgroundColor: tokens.color.brand.primary },
});
