import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';

/** At the top of the card's form: what went wrong, or else what has just happened. */
export function AuthNotice({
  error,
  notice,
}: {
  readonly error: string | null;
  readonly notice: string | null;
}) {
  if (error) {
    return (
      <View
        style={[styles.box, styles.error]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }
  return notice ? (
    <View style={[styles.box, styles.notice]}>
      <Text style={styles.noticeText}>{notice}</Text>
    </View>
  ) : null;
}

const styles = StyleSheet.create({
  box: {
    borderRadius: tokens.radius.md,
    padding: tokens.space['3'],
    marginBottom: tokens.space['4'],
  },
  notice: { backgroundColor: tokens.color.state.infoBg },
  noticeText: { color: tokens.color.state.info, fontSize: tokens.type.size.body },
  error: { backgroundColor: tokens.color.state.dangerBg },
  errorText: { color: tokens.color.state.danger, fontSize: tokens.type.size.body },
});
