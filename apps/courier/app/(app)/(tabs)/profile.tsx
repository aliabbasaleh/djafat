import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { tokens } from '@djafat/tokens';
import { whatsappNumberText } from '@djafat/sdk';
import { Columns } from '../../../components/Page';
import { Screen } from '../../../components/Screen';
import { Icon } from '../../../components/Icon';
import { useSupportLinks } from '../../../lib/use-contacts';
import { useAuth } from '../../../lib/auth-context';
import { useCourierLive } from '../../../lib/courier-live';
import { VEHICLE_ICONS, VEHICLE_LABELS } from '../../../lib/application';
import { LEGAL } from '../../../lib/legal';
import { initialsOf } from '../../../lib/tabs';

const LEGAL_ROWS = [
  { doc: 'terms', icon: 'file-text' },
  { doc: 'privacy', icon: 'shield-check' },
] as const;

/**
 * « Profil » (FEAT-026, SPEC-026-04 R5): the person (name or « Livreur », number), « Mes papiers »
 * (FEAT-022, SPEC-022-07 R6: replace a paper once validated), the vehicle of the sign-up when
 * there is one — none for a courier created by the team — and « Déconnexion », moved from the
 * Accueil. FEAT-033 (SPEC-033-07 R1): the person on an identity card, the vehicle with its own
 * icon. FEAT-051 (SPEC-051-02 R2): DJAFAT's phone and WhatsApp, always within reach. FEAT-053
 * (SPEC-053-02 R4): the couriers' terms and privacy, read inside the app.
 */
export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { application } = useCourierLive();
  const name = user?.fullName?.trim() ? user.fullName.trim() : null;
  const letters = initialsOf(name);
  const { call, whatsapp } = useSupportLinks();
  const vehicle = application?.vehicle
    ? { label: VEHICLE_LABELS[application.vehicle], icon: VEHICLE_ICONS[application.vehicle] }
    : null;

  return (
    <Screen tabbed>
      <Text style={styles.title}>Profil</Text>

      <Columns
        main={
          <>
            <View style={styles.who}>
              <View
                style={styles.avatar}
                accessibilityElementsHidden
                importantForAccessibility="no"
              >
                {letters ? (
                  <Text style={styles.letters}>{letters}</Text>
                ) : (
                  <Icon name="user-round" color={tokens.color.text.primary} />
                )}
              </View>
              <View style={styles.whoText}>
                <Text style={styles.name}>{name ?? 'Livreur'}</Text>
                {user?.phone ? (
                  <Text style={styles.sub}>{whatsappNumberText(user.phone)}</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.list}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/papers')}
                style={styles.item}
              >
                <Icon name="file-text" color={tokens.color.text.secondary} />
                <Text style={styles.itemText}>Mes papiers</Text>
                <Icon name="chevron-right" size={20} color={tokens.color.text.secondary} />
              </Pressable>
              {vehicle && (
                <View
                  style={[styles.item, styles.itemNext]}
                  accessible
                  accessibilityLabel={`Véhicule : ${vehicle.label}`}
                >
                  <Icon name={vehicle.icon} color={tokens.color.text.secondary} />
                  <Text style={styles.itemText}>Véhicule</Text>
                  <Text style={styles.value}>{vehicle.label}</Text>
                </View>
              )}
            </View>
          </>
        }
        side={
          <>
            {call || whatsapp ? (
              <View style={styles.list}>
                {call ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void Linking.openURL(call)}
                    style={styles.item}
                  >
                    <Icon name="phone" color={tokens.color.text.secondary} />
                    <Text style={styles.itemText}>Appeler DJAFAT</Text>
                    <Icon name="chevron-right" size={20} color={tokens.color.text.secondary} />
                  </Pressable>
                ) : null}
                {whatsapp ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void Linking.openURL(whatsapp)}
                    style={[styles.item, call ? styles.itemNext : null]}
                  >
                    <Icon name="message-circle" color={tokens.color.text.secondary} />
                    <Text style={styles.itemText}>Écrire à DJAFAT sur WhatsApp</Text>
                    <Icon name="chevron-right" size={20} color={tokens.color.text.secondary} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <View style={styles.list}>
              {LEGAL_ROWS.map(({ doc, icon }, index) => (
                <Pressable
                  key={doc}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/legal', params: { doc } })}
                  style={[styles.item, index > 0 && styles.itemNext]}
                >
                  <Icon name={icon} color={tokens.color.text.secondary} />
                  <Text style={styles.itemText}>{LEGAL[doc].title}</Text>
                  <Icon name="chevron-right" size={20} color={tokens.color.text.secondary} />
                </Pressable>
              ))}
            </View>

            <View style={styles.list}>
              <Pressable
                accessibilityRole="button"
                onPress={() => void signOut()}
                style={styles.item}
              >
                <Icon name="log-out" color={tokens.color.text.secondary} />
                <Text style={styles.itemText}>Déconnexion</Text>
              </Pressable>
            </View>
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: tokens.type.size.h1,
    fontWeight: '700',
    color: tokens.color.text.primary,
    marginBottom: tokens.space['4'],
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surface,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.color.brand.soft,
  },
  letters: { fontSize: 18, fontWeight: '800', color: tokens.color.text.primary },
  whoText: { flex: 1, minWidth: 0 },
  name: { fontSize: 18, fontWeight: '700', color: tokens.color.text.primary },
  sub: { fontSize: 15, color: tokens.color.text.secondary },
  list: {
    backgroundColor: tokens.color.bg.surface,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    borderRadius: tokens.radius.lg,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
    paddingHorizontal: tokens.space['4'],
  },
  itemNext: { borderTopWidth: 1, borderTopColor: tokens.color.border.default },
  itemText: {
    flex: 1,
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
  value: { fontSize: 15, color: tokens.color.text.secondary },
});
