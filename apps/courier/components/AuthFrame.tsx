import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import connexionPhoto from '../../../djafat/connexion.jpg';

/** FEAT-029 (SPEC-029-01 R1): from this width (the web version on a computer), the photo shows. */
export const WIDE = 905;

/**
 * SPEC-029-01 R1: a wide window — the photo with its sentence on the left, the screen on the
 * right, the two panes filling the window; a narrower one, the screen alone. Shared by the
 * sign-in and, since FEAT-046 (SPEC-046-01 R7), the sign-up; each screen keeps its own white
 * `Screen` inside. The screen stays at the same place at every width (FEAT-046-Q36): a window
 * resized across 905 px, or a tablet turned, keeps the step on show and everything typed.
 */
export function AuthSplit({
  wide,
  children,
}: {
  readonly wide: boolean;
  readonly children: ReactNode;
}) {
  return (
    <View style={styles.split}>
      {wide ? (
        <View style={styles.photoPane}>
          <Image
            source={connexionPhoto}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessible={false}
          />
          <View style={styles.caption}>
            <Text style={styles.captionTitle}>DJAFAT · Livreur</Text>
            <Text style={styles.captionText}>Vos courses et vos gains, au même endroit</Text>
          </View>
        </View>
      ) : null}
      <View style={styles.formPane}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flex: 1, flexDirection: 'row', backgroundColor: tokens.color.bg.surface },
  photoPane: { flex: 1, backgroundColor: tokens.color.text.primary, overflow: 'hidden' },
  caption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: tokens.space['2'],
    padding: tokens.space['8'],
    backgroundColor: 'rgba(5, 28, 60, 0.72)',
  },
  captionTitle: { color: tokens.color.text.inverse, fontSize: 26, fontWeight: '800' },
  captionText: { color: tokens.color.text.inverse, fontSize: tokens.type.size.body },
  formPane: { flex: 1 },
});
