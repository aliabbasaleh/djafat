import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import type { ChannelButton } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import logo from '../../../djafat/logo.png';
import {
  AUTH_ROUTE_FROM,
  ROUTE_DRAW_CURVE,
  ROUTE_DRAW_MS,
  authLayout,
  routePath,
} from '../lib/auth-layout';
import { CardButtons } from './BigButton';
import { ChannelIcon } from './ChannelIcon';

export type AuthMode = 'signin' | 'signup';
const PAGES = { signin: '/login', signup: '/signup' } as const;
const LABELS: Readonly<Record<AuthMode, string>> = {
  signin: 'Se connecter',
  signup: 'Créer un compte',
};

/** The form last on show: the switch slides from it, as in the kit's `AuthScreen`. */
let lastShown: AuthMode | null = null;

/**
 * FEAT-055 (SPEC-055-01): the sign-in and sign-up card of every DJAFAT portal, as the site and the
 * consoles show it (`AuthScreen` in `@djafat/ui`): white, in the middle of the brand's navy, the
 * delivery route behind it from 905 px. One tree at every width (FEAT-046-Q36): a window resized or
 * a tablet turned keeps the step on show and everything typed.
 */
export function AuthFrame({
  current,
  later,
  children,
}: {
  readonly current: AuthMode;
  /** A step after the first one: the switch steps aside (SPEC-055-01 R5). */
  readonly later: boolean;
  readonly children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const box = authLayout(width);
  /** The first page opened draws the route; going from one form to the other does not (as the kit). */
  const [first] = useState(() => lastShown === null);
  return (
    <View style={styles.page}>
      {width >= AUTH_ROUTE_FROM ? <Route width={width} height={height} drawn={first} /> : null}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            justifyContent: box.centred ? 'center' : 'flex-start',
            paddingTop: insets.top + box.margin,
            paddingBottom: insets.bottom + box.margin,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.card,
            {
              paddingTop: box.padding[0],
              paddingHorizontal: box.padding[1],
              paddingBottom: box.padding[2],
              borderRadius: box.radius,
            },
          ]}
        >
          <View style={styles.head}>
            {/* FEAT-025 (SPEC-025-02 R12): the logo from djafat/, as it is, on white. */}
            <Image
              source={logo}
              style={styles.logo}
              resizeMode="contain"
              accessible
              accessibilityLabel="DJAFAT"
            />
            <Text style={styles.portal} accessibilityRole="header">
              Livreur
            </Text>
          </View>
          {later ? null : <AuthSwitch current={current} />}
          <CardButtons.Provider value>{children}</CardButtons.Provider>
        </View>
      </ScrollView>
    </View>
  );
}

/** From the restaurant to the door: drawn for the eye only, from left to right when `drawn`. */
function Route({
  width,
  height,
  drawn,
}: {
  readonly width: number;
  readonly height: number;
  readonly drawn: boolean;
}) {
  const orange = tokens.color.brand.primary;
  const [shown] = useState(() => new Animated.Value(drawn ? 0 : 1));
  useEffect(() => {
    if (!drawn) return undefined;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) shown.setValue(1);
      else {
        Animated.timing(shown, {
          toValue: 1,
          duration: ROUTE_DRAW_MS,
          easing: Easing.bezier(...ROUTE_DRAW_CURVE),
          // A width, which the native driver cannot move.
          useNativeDriver: false,
        }).start();
      }
    });
    return () => {
      cancelled = true;
      shown.stopAnimation();
    };
  }, [drawn, shown]);
  return (
    <Animated.View
      style={[
        styles.route,
        { width: shown.interpolate({ inputRange: [0, 1], outputRange: [0, width] }) },
      ]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Svg width={width} height={height}>
        <Path
          d={routePath(width, height)}
          stroke={orange}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={width * 0.08} cy={height * 0.76} r={17} fill={orange} />
        <Circle
          cx={width * 0.91}
          cy={height * 0.22}
          r={25}
          stroke={orange}
          strokeWidth={14}
          fill={tokens.color.bg.surface}
        />
      </Svg>
    </Animated.View>
  );
}

/** « Se connecter | Créer un compte »: the navy part slides under the chosen one. */
function AuthSwitch({ current }: { readonly current: AuthMode }) {
  const router = useRouter();
  const [room, setRoom] = useState(0);
  const [side] = useState(() => new Animated.Value((lastShown ?? current) === 'signup' ? 1 : 0));
  // Each time its screen comes to the front: « Créer un compte » opens over the sign-in, which is
  // still there underneath when one comes back to it.
  useFocusEffect(
    useCallback(() => {
      side.setValue((lastShown ?? current) === 'signup' ? 1 : 0);
      lastShown = current;
      const to = current === 'signup' ? 1 : 0;
      let cancelled = false;
      void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
        if (cancelled) return;
        if (reduce) side.setValue(to);
        else Animated.timing(side, { toValue: to, duration: 260, useNativeDriver: true }).start();
      });
      return () => {
        cancelled = true;
      };
    }, [current, side]),
  );

  /**
   * The phone's back button goes from the sign-up to the sign-in (SPEC-046-01 R8): one opens over
   * the other, and « Se connecter » goes back to the one underneath when there is one.
   */
  function press(mode: AuthMode, event: { preventDefault(): void }) {
    if (mode === current) event.preventDefault();
    else if (mode === 'signin' && router.canGoBack()) {
      event.preventDefault();
      router.back();
    }
  }

  /** « Créer un compte » on one line on the narrowest phones. */
  const narrow = useWindowDimensions().width < 360;
  const half = Math.max(0, (room - 8) / 2);
  return (
    <View style={styles.switch} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
      {half > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            {
              width: half,
              transform: [
                { translateX: side.interpolate({ inputRange: [0, 1], outputRange: [0, half] }) },
              ],
            },
          ]}
        />
      ) : null}
      {(['signin', 'signup'] as const).map((mode) => (
        <Link
          key={mode}
          href={PAGES[mode]}
          push={mode === 'signup'}
          replace={mode === 'signin'}
          asChild
        >
          <Pressable
            // Here, not on `Link`: there it replaces the router's own press, and a browser then
            // loads the page again. Here it comes first, and the router's follows.
            onPress={(event) => press(mode, event)}
            accessibilityRole="link"
            accessibilityLabel={LABELS[mode]}
            accessibilityState={{ selected: mode === current }}
            aria-current={mode === current ? 'page' : undefined}
            style={styles.choice}
          >
            <Text
              style={[
                styles.choiceText,
                narrow && styles.choiceNarrow,
                mode === current && styles.choiceOn,
              ]}
            >
              {LABELS[mode]}
            </Text>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

/** Two short fields side by side when the card has the room, one under the other on a phone. */
export function AuthPair({ children }: { readonly children: readonly [ReactNode, ReactNode] }) {
  const { width } = useWindowDimensions();
  const beside = authLayout(width).pairs;
  return (
    <View style={beside ? styles.beside : styles.stacked}>
      <View style={beside ? styles.cell : null}>{children[0]}</View>
      <View style={beside ? styles.cell : null}>{children[1]}</View>
    </View>
  );
}

/** E-mail, WhatsApp, SMS: the kit's `ChannelRow`. « Bientôt disponible » in words, not only in grey. */
export function ChannelRow({
  buttons,
  onSelect,
}: {
  readonly buttons: readonly ChannelButton[];
  readonly onSelect: (button: ChannelButton) => void;
}) {
  const { width } = useWindowDimensions();
  /** As the kit: three side by side have smaller words on a phone, and go one per line on the narrowest. */
  const three = buttons.length > 2;
  const small = three && width < 480;
  const stacked = three && width < 380;
  return (
    <View
      role="group"
      aria-label="Recevoir un code par"
      style={[styles.channels, stacked && styles.channelsStacked]}
    >
      {buttons.map((button) => {
        const color = button.enabled ? tokens.color.text.primary : tokens.color.text.disabled;
        return (
          <Pressable
            key={button.id}
            accessibilityRole="button"
            accessibilityState={{ disabled: !button.enabled }}
            accessibilityLabel={button.note ? `${button.label}, ${button.note}` : undefined}
            disabled={!button.enabled}
            onPress={() => onSelect(button)}
            style={[
              styles.channel,
              stacked && styles.channelStacked,
              !button.enabled && styles.channelOff,
            ]}
          >
            <View style={[styles.channelName, small && styles.channelNameSmall]}>
              <ChannelIcon id={button.id} color={color} />
              <Text style={[styles.channelText, small && styles.channelTextSmall, { color }]}>
                {button.label}
              </Text>
            </View>
            {button.note ? (
              <Text style={[styles.channelNote, { color }]}>{button.note}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** « ou recevoir un code », a line on each side. */
export function AuthSeparator({ children }: { readonly children: string }) {
  return (
    <View style={styles.separator}>
      <View style={styles.line} />
      <Text style={styles.separatorText}>{children}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.color.text.primary },
  route: { position: 'absolute', top: 0, bottom: 0, left: 0, overflow: 'hidden' },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: tokens.space['3'] },
  card: { width: '100%', maxWidth: 520, backgroundColor: tokens.color.bg.surface },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.space['3'],
    marginBottom: tokens.space['5'],
  },
  // djafat/logo.png is 2023 × 777: 44 px tall keeps its proportions.
  logo: { height: 44, width: Math.round((44 * 2023) / 777) },
  portal: { flexShrink: 1, fontSize: 20, fontWeight: '700', color: tokens.color.text.primary },
  switch: {
    flexDirection: 'row',
    marginBottom: tokens.space['5'],
    padding: 4,
    borderRadius: 14,
    backgroundColor: tokens.color.bg.surfaceAlt,
  },
  thumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 11,
    backgroundColor: tokens.color.text.primary,
  },
  choice: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  choiceText: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.secondary,
  },
  choiceNarrow: { fontSize: 14 },
  choiceOn: { color: tokens.color.text.inverse },
  beside: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.space['3'] },
  stacked: { gap: tokens.space['4'] },
  cell: { flex: 1, minWidth: 0 },
  channels: { flexDirection: 'row', gap: tokens.space['2'] },
  channel: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: 6,
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.bg.surface,
  },
  channelsStacked: { flexDirection: 'column' },
  channelStacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  channelNameSmall: { gap: 4 },
  channelTextSmall: { fontSize: tokens.type.size.label, lineHeight: 20 },
  channelOff: {
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surfaceAlt,
  },
  channelName: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  // The kit's line heights, written down: the phone's own are shorter, and the row sat higher.
  channelText: { fontSize: tokens.type.size.body, lineHeight: 24, fontWeight: '700' },
  channelNote: { fontSize: 11, lineHeight: 14, fontWeight: '600', textAlign: 'center' },
  separator: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['3'] },
  separatorText: {
    fontSize: tokens.type.size.label,
    lineHeight: 20,
    color: tokens.color.text.secondary,
  },
  line: { flex: 1, height: 1, backgroundColor: tokens.color.border.default },
});
