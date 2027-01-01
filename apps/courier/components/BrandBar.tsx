import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@djafat/tokens';
import logo from '../../../djafat/logo.png';

/** Narrower, with a phone's own wide font, « Déconnexion » would be cut: the logo stands alone. */
const NAME_FROM = 360;

/**
 * FEAT-052 (SPEC-052-05 R3): the white bar over the dossier — the DJAFAT logo as it is, « Livreur »,
 * and « Déconnexion »: a courier not validated yet has no tabs, so no other way out.
 */
export function BrandBar({ onSignOut }: { readonly onSignOut: () => void }) {
  const insets = useSafeAreaInsets();
  const named = useWindowDimensions().width >= NAME_FROM;
  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityLabel="DJAFAT" />
      {named && <View style={styles.separator} />}
      <Text style={styles.name} numberOfLines={1}>
        {named ? 'Livreur' : ''}
      </Text>
      <Pressable accessibilityRole="button" onPress={onSignOut} style={styles.out}>
        <Text style={styles.outText}>Déconnexion</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    paddingLeft: tokens.space['4'],
    backgroundColor: tokens.color.bg.surface,
    borderBottomWidth: 1,
    borderBottomColor: tokens.color.border.default,
  },
  // djafat/logo.png is 2023 × 777, drawn as it is.
  logo: { height: 28, width: Math.round((28 * 2023) / 777) },
  separator: { width: 1, height: 24, backgroundColor: tokens.color.border.default },
  name: {
    flex: 1,
    minWidth: 0,
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  // A 44 px target and more.
  out: { minHeight: 56, justifyContent: 'center', paddingHorizontal: tokens.space['4'] },
  outText: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.brand,
  },
});
