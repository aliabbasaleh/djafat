import { Linking, StyleSheet, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import { useSupportLinks } from '../lib/use-contacts';
import { BigButton } from './BigButton';

/**
 * FEAT-051 (SPEC-051-02 R2): the ways to reach DJAFAT, wherever the app says « appelez DJAFAT » —
 * the phone first, then WhatsApp. A way without a number in the build is not shown.
 */
export function ContactDjafat() {
  const { call, whatsapp } = useSupportLinks();
  if (!call && !whatsapp) return null;
  return (
    <View style={styles.ways}>
      {call ? (
        <View style={styles.way}>
          <BigButton
            label="Appeler DJAFAT"
            icon="phone"
            variant="secondary"
            onPress={() => void Linking.openURL(call)}
          />
        </View>
      ) : null}
      {whatsapp ? (
        <View style={styles.way}>
          <BigButton
            label="Écrire sur WhatsApp"
            icon="message-circle"
            variant="secondary"
            onPress={() => void Linking.openURL(whatsapp)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // One under the other on a phone, side by side where both fit.
  ways: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space['2'] },
  way: { flexGrow: 1, flexBasis: 240 },
});
