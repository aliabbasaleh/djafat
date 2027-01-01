import { Linking, StyleSheet, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import { SUPPORT_LINKS } from '../lib/api';
import { BigButton } from './BigButton';

/**
 * FEAT-051 (SPEC-051-02 R2): the ways to reach DJAFAT, wherever the app says « appelez DJAFAT » —
 * the phone first, then WhatsApp. A way without a number in the build is not shown.
 */
export function ContactDjafat() {
  const { call, whatsapp } = SUPPORT_LINKS;
  if (!call && !whatsapp) return null;
  return (
    <View style={styles.ways}>
      {call ? (
        <BigButton
          label="Appeler DJAFAT"
          icon="phone"
          variant="secondary"
          onPress={() => void Linking.openURL(call)}
        />
      ) : null}
      {whatsapp ? (
        <BigButton
          label="Écrire sur WhatsApp"
          icon="message-circle"
          variant="secondary"
          onPress={() => void Linking.openURL(whatsapp)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ways: { gap: tokens.space['2'] },
});
