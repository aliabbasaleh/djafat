import { useEffect, type ComponentProps } from 'react';
import {
  AccessibilityInfo,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import { useRouter, type Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@djafat/tokens';
import logo from '../../../djafat/logo.png';
import { Icon } from './Icon';
import { useCourierLive } from '../lib/courier-live';
import { MENU_WIDTH, RAIL_WIDTH, navKind, type NavKind } from '../lib/layout';
import { COURIER_TABS, liveBar, type CourierTab, type LiveBar } from '../lib/tabs';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/**
 * The courier app's bottom bar (FEAT-026, SPEC-026-04): the bar that keeps the delivery in
 * progress in view (R6), then the four tabs (R1) — the active one navy and bold with an orange
 * mark on top. An offer makes no bar and no dot since v3: it covers the whole screen (FEAT-033,
 * SPEC-033-02). Drawn here rather than by the navigation library so it matches the confirmed
 * mock-up (FEAT-026-VIS06).
 *
 * FEAT-052 (SPEC-052-05 R1): from 905 px the same tabs stand at the left — a narrow column, then the
 * whole menu from 1240 px, like the consoles' (SPEC-026-01) — with the delivery in progress under
 * them. `app/(app)/(tabs)/_layout.tsx` puts the bar at the bottom or at the left.
 */
export function CourierTabBar({ state, navigation }: TabBarProps) {
  const live = useCourierLive();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const kind = navKind(useWindowDimensions().width);
  const beside = kind !== 'tabs';
  const current = (state.routes[state.index]?.name ?? 'home') as CourierTab;
  // SPEC-026-04 « Erreurs et cas limites »: when the data could not be read, no bar (the Accueil
  // shows its error and « Réessayer »), even if an earlier read had found a course.
  const ready = live.state === 'ready';
  const bar = liveBar(current, ready ? live.activeDelivery : null);

  // Announced once when it appears. iOS has no live region: it is told directly; Android and the
  // web read the hidden live text below.
  const announcement = bar ? `${bar.title}, ${bar.restaurant}` : '';
  useEffect(() => {
    if (announcement && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  }, [announcement]);

  function open(tab: CourierTab) {
    const route = state.routes.find((r) => r.name === tab);
    if (!route) return;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (current !== tab && !event.defaultPrevented) navigation.navigate(route.name);
  }

  const tabs = (
    <View
      accessibilityRole="tablist"
      style={beside ? styles.sideTabs : [styles.tabs, { paddingBottom: insets.bottom }]}
    >
      {COURIER_TABS.map((tab) => {
        const focused = current === tab.name;
        const tint = focused && beside ? tokens.color.text.brand : tokens.color.text.primary;
        return (
          <Pressable
            key={tab.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            // FEAT-046: react-native-web ignores `accessibilityState`: `aria-selected` is what
            // tells a browser's screen reader which tab is open (found by SPEC-046-05-SC04).
            aria-selected={focused}
            accessibilityLabel={tab.label}
            onPress={() => open(tab.name)}
            style={[TAB_STYLE[kind], beside && focused && styles.sideTabActive]}
          >
            {focused && <View style={beside ? styles.sideMark : styles.mark} />}
            <Icon name={tab.icon} color={focused ? tint : tokens.color.text.muted} />
            <Text
              style={[
                kind === 'menu' ? styles.menuLabel : styles.label,
                focused && styles.labelActive,
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
  const resume = () => router.push('/delivery');

  return (
    <View
      style={beside && [styles.side, kind === 'menu' ? styles.menu : styles.rail]}
      {...(beside ? { role: 'navigation' as const, 'aria-label': 'Navigation principale' } : {})}
    >
      <Text aria-live="polite" style={styles.announcer}>
        {announcement}
      </Text>
      {beside ? (
        <View style={[styles.brand, kind === 'rail' && styles.brandRail]}>
          <Image
            source={logo}
            style={kind === 'menu' ? styles.logo : styles.logoRail}
            resizeMode="contain"
            accessibilityLabel="DJAFAT"
          />
          {kind === 'menu' ? <View style={styles.separator} /> : null}
          <Text style={kind === 'menu' ? styles.appName : styles.appNameRail}>Livreur</Text>
        </View>
      ) : bar ? (
        <LiveBarView bar={bar} onPress={resume} />
      ) : null}
      {tabs}
      {beside && bar ? <LiveCard bar={bar} kind={kind} onPress={resume} /> : null}
    </View>
  );
}

const whereOf = (bar: LiveBar) => (bar.place ? `${bar.restaurant} → ${bar.place}` : bar.restaurant);

/** The delivery in progress under the side menu: a card, or one button in the narrow column. */
function LiveCard({ bar, kind, onPress }: { bar: LiveBar; kind: NavKind; onPress: () => void }) {
  const where = whereOf(bar);
  if (kind === 'rail') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${bar.action} : ${bar.title}${where ? `, ${where}` : ''}`}
        onPress={onPress}
        style={styles.railAction}
      >
        <Icon name="route" color={tokens.color.brand.onPrimary} />
        <Text style={styles.railActionText} numberOfLines={1}>
          {bar.action}
        </Text>
      </Pressable>
    );
  }
  return (
    <View style={styles.sideCard}>
      <Text style={styles.barTitle}>{bar.title}</Text>
      {where ? <Text style={styles.barWhere}>{where}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Ouvre la livraison"
        onPress={onPress}
        style={[styles.barAction, styles.sideAction]}
      >
        <Text style={styles.barActionText}>{bar.action}</Text>
      </Pressable>
    </View>
  );
}

function LiveBarView({ bar, onPress }: { bar: LiveBar; onPress: () => void }) {
  const where = whereOf(bar);
  return (
    <View style={styles.bar}>
      <View style={styles.barText}>
        <Text style={styles.barTitle}>{bar.title}</Text>
        {where ? (
          <Text style={styles.barWhere} numberOfLines={1}>
            {where}
          </Text>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Ouvre la livraison"
        onPress={onPress}
        style={styles.barAction}
      >
        <Text style={styles.barActionText}>{bar.action}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  announcer: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: tokens.color.bg.surface,
    borderTopWidth: 1,
    borderTopColor: tokens.color.border.default,
  },
  tab: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 10,
    paddingBottom: 8,
  },
  mark: {
    position: 'absolute',
    top: 0,
    left: '30%',
    right: '30%',
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: tokens.color.brand.primary,
  },
  label: {
    fontSize: tokens.type.size.caption,
    fontWeight: '600',
    color: tokens.color.text.muted,
  },
  labelActive: { fontWeight: '700', color: tokens.color.text.primary },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    minHeight: 56,
    marginHorizontal: tokens.space['3'],
    marginBottom: 10,
    paddingVertical: 10,
    paddingLeft: tokens.space['4'],
    paddingRight: 10,
    borderRadius: 14,
    backgroundColor: tokens.color.text.primary,
  },
  barText: { flex: 1, minWidth: 0 },
  barTitle: { fontSize: 15, fontWeight: '600', color: tokens.color.text.inverse },
  barWhere: { fontSize: 13, color: tokens.color.text.inverse, opacity: 0.85 },
  barAction: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    paddingHorizontal: tokens.space['4'],
    borderRadius: 10,
    backgroundColor: tokens.color.brand.primary,
  },
  barActionText: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.brand.onPrimary,
  },

  // FEAT-052: the consoles' side menu, at their sizes (packages/ui AppShell).
  side: {
    gap: tokens.space['3'],
    paddingVertical: tokens.space['4'],
    backgroundColor: tokens.color.bg.surface,
    borderRightWidth: 1,
    borderRightColor: tokens.color.border.default,
  },
  menu: { width: MENU_WIDTH, paddingHorizontal: tokens.space['3'] },
  rail: { width: RAIL_WIDTH, paddingHorizontal: tokens.space['2'] },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    minHeight: 44,
    paddingHorizontal: tokens.space['3'],
  },
  brandRail: { flexDirection: 'column', gap: tokens.space['1'], paddingHorizontal: 0 },
  // djafat/logo.png is 2023 × 777, drawn as it is.
  logo: { height: 32, width: Math.round((32 * 2023) / 777) },
  logoRail: { height: 28, width: Math.round((28 * 2023) / 777) },
  separator: { width: 1, height: 24, backgroundColor: tokens.color.border.default },
  appName: { fontSize: tokens.type.size.body, fontWeight: '700', color: tokens.color.text.primary },
  appNameRail: {
    fontSize: tokens.type.size.caption,
    fontWeight: '700',
    color: tokens.color.text.secondary,
  },
  sideTabs: { flex: 1, gap: tokens.space['1'] },
  menuTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    minHeight: 48,
    paddingHorizontal: tokens.space['3'],
    borderRadius: tokens.radius.md,
  },
  railTab: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: tokens.radius.md,
  },
  sideTabActive: { backgroundColor: tokens.color.brand.soft },
  sideMark: {
    position: 'absolute',
    left: 0,
    top: 8,
    bottom: 8,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: tokens.color.brand.primary,
  },
  menuLabel: {
    flexShrink: 1,
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
  sideCard: {
    gap: tokens.space['2'],
    padding: tokens.space['4'],
    borderRadius: 14,
    backgroundColor: tokens.color.text.primary,
  },
  sideAction: { alignItems: 'center', marginTop: tokens.space['1'] },
  railAction: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 64,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.brand.primary,
  },
  railActionText: {
    fontSize: tokens.type.size.caption,
    fontWeight: '700',
    color: tokens.color.brand.onPrimary,
  },
});

const TAB_STYLE: Readonly<Record<NavKind, ViewStyle>> = {
  tabs: styles.tab,
  rail: styles.railTab,
  menu: styles.menuTab,
};
