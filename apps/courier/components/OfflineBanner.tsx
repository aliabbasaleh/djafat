import { StyleSheet, Text, View } from 'react-native';
import type { Connectivity } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import { BACK_TEXT, OFFLINE_TEXT } from '../lib/connectivity';
import { Icon } from './Icon';

/**
 * FEAT-046 (SPEC-046-05 R4, R5, R8): at the top of every signed-in screen, « Hors connexion :
 * aucune course ne peut vous arriver. Vérifiez votre connexion. » while DJAFAT cannot be reached,
 * then « De nouveau en ligne » for 3 s. The status region is always there (empty when online), so
 * both messages are read out. It takes the phone's top inset (the clock's zone): the screens below
 * get none while it shows (`app/(app)/_layout.tsx`). Nothing is replayed (F-82 is the owner's).
 */
export function OfflineBanner({
  state,
  topInset,
}: {
  readonly state: Connectivity;
  readonly topInset: number;
}) {
  const offline = state === 'offline';
  return (
    <View role="status" aria-live="polite" accessibilityLiveRegion="polite">
      {state !== 'online' ? (
        <View
          style={[
            styles.banner,
            offline ? styles.offline : styles.back,
            { paddingTop: topInset + tokens.space['3'] },
          ]}
        >
          <Icon
            name={offline ? 'wifi-off' : 'circle-check'}
            size={20}
            color={offline ? tokens.color.state.warning : tokens.color.state.success}
          />
          <Text style={[styles.text, offline ? styles.offlineText : styles.backText]}>
            {offline ? OFFLINE_TEXT : BACK_TEXT}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: tokens.space['2'],
    paddingHorizontal: tokens.space['4'],
    paddingBottom: tokens.space['3'],
  },
  offline: { backgroundColor: tokens.color.state.warningBg },
  back: { backgroundColor: tokens.color.state.successBg },
  text: { flex: 1, fontSize: tokens.type.size.body, fontWeight: '600' },
  offlineText: { color: tokens.color.state.warning },
  backText: { color: tokens.color.state.success },
});
