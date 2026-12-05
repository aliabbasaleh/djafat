import { useEffect, type ComponentProps } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@djafat/tokens';
import { Icon } from './Icon';
import { useCourierLive } from '../lib/courier-live';
import {
  COURIER_TABS,
  homeTabLabel,
  liveBar,
  offerWaiting,
  type CourierTab,
  type LiveBar,
} from '../lib/tabs';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/**
 * The courier app's bottom bar (FEAT-026, SPEC-026-04): the bar that keeps a course in view (R6),
 * then the four tabs (R1) — the active one navy and bold with an orange mark on top, the Accueil
 * with an orange dot while an offer waits (R7). Drawn here rather than by the navigation library
 * so it matches the confirmed mock-up (FEAT-026-VIS06).
 */
export function CourierTabBar({ state, navigation }: TabBarProps) {
  const live = useCourierLive();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const current = (state.routes[state.index]?.name ?? 'home') as CourierTab;
  // SPEC-026-04 « Erreurs et cas limites »: when the data could not be read, no bar and no marker
  // (the Accueil shows its error and « Réessayer »), even if an earlier read had found a course.
  const ready = live.state === 'ready';
  const offer = ready ? live.offer : null;
  const bar = liveBar(current, offer, ready ? live.activeDelivery : null, live.now);
  const waiting = offerWaiting(offer, live.now);

  // Announced once when it appears — never every second of the countdown. iOS has no live
  // region: it is told directly; Android and the web read the hidden live text below.
  const announcement = bar
    ? `${bar.kind === 'offer' ? 'Nouvelle course' : 'Livraison en cours'}, ${bar.restaurant}`
    : '';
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

  return (
    <View>
      <Text aria-live="polite" style={styles.announcer}>
        {announcement}
      </Text>
      {bar && (
        <LiveBarView
          bar={bar}
          onPress={() => (bar.kind === 'offer' ? open('home') : router.push('/delivery'))}
        />
      )}
      <View accessibilityRole="tablist" style={[styles.tabs, { paddingBottom: insets.bottom }]}>
        {COURIER_TABS.map((tab) => {
          const focused = current === tab.name;
          const marked = tab.name === 'home' && waiting;
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.name === 'home' ? homeTabLabel(waiting) : tab.label}
              onPress={() => open(tab.name)}
              style={styles.tab}
            >
              {focused && <View style={styles.mark} />}
              <View>
                <Icon
                  name={tab.icon}
                  color={focused ? tokens.color.text.primary : tokens.color.text.muted}
                />
                {marked && <View style={styles.dot} />}
              </View>
              <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function LiveBarView({ bar, onPress }: { bar: LiveBar; onPress: () => void }) {
  const where = bar.place ? `${bar.restaurant} → ${bar.place}` : bar.restaurant;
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
        accessibilityHint={bar.kind === 'offer' ? 'Ouvre l’Accueil' : 'Ouvre la livraison'}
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
  dot: {
    position: 'absolute',
    top: -3,
    right: -5,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: tokens.color.bg.surface,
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
});
