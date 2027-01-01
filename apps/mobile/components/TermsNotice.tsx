import { Linking, StyleSheet, Text } from 'react-native';
import { tokens } from '@djafat/tokens';
import { SITE_URL } from '../lib/api';
import { termsNotice, type TermsAct } from '../lib/terms';

/**
 * FEAT-051 (SPEC-051-11 R6): under « Créer mon compte » and « Commander », what continuing accepts,
 * with the two texts. They open in the phone's browser: the app stays behind, as it was left.
 */
export function TermsNotice({ act }: { readonly act: TermsAct }) {
  return (
    <Text style={styles.notice}>
      {termsNotice(act, SITE_URL).map(({ text, url }) =>
        url ? (
          <Text
            key={text}
            accessibilityRole="link"
            onPress={() => void Linking.openURL(url)}
            style={styles.link}
          >
            {text}
          </Text>
        ) : (
          text
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  notice: {
    fontSize: tokens.type.size.small,
    lineHeight: 20,
    color: tokens.color.text.secondary,
  },
  link: { color: tokens.color.text.brand, textDecorationLine: 'underline' },
});
