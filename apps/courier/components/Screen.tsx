import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@djafat/tokens';
import { PAGE_MAX, navWidth, pageLayout } from '../lib/layout';
import { PageContext } from './Page';

/** A screen that only says one thing (« Chargement… », an error) keeps a phone's width. */
const MESSAGE_MAX = 480;

/**
 * The one screen wrapper every route uses (Bloc 11, docs/04 §4.4 safe-area
 * discipline). `scroll=false` for screens whose single action must stay
 * pinned (the online/offline toggle, an active delivery's primary button) —
 * "gros boutons, une action principale par écran" (docs/04 §4.7) reads
 * worse inside a ScrollView that can hide the button below the fold.
 *
 * FEAT-052 (SPEC-052-05 R2): it fills the window — a phone, a tablet, a computer beside its menu —
 * and tells what it holds how much room there is (`usePage`). Until then a wide browser showed a
 * column of 480 px (SPEC-026-04 R10).
 */
export function Screen({
  children,
  scroll = true,
  background = 'canvas',
  tabbed = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  /**
   * `surface` (white) where the DJAFAT logo sits: its file has a white background (FEAT-025) — the
   * sign-in and the sign-up, half of the window beside the photo: a phone's margins at every width.
   */
  background?: 'canvas' | 'surface';
  /** A tab's screen (FEAT-026): the tab bar below already keeps the phone's bottom safe area. */
  tabbed?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pane = background === 'surface';
  const page = pageLayout(width, tabbed ? navWidth(width) : 0);
  const gutter = pane ? tokens.space['4'] : page.gutter;
  const box = {
    paddingTop: insets.top + (pane ? tokens.space['4'] : Math.max(tokens.space['4'], gutter - 8)),
    paddingBottom: (tabbed ? 0 : insets.bottom) + gutter,
    paddingHorizontal: gutter,
    ...(pane ? {} : { maxWidth: (scroll ? PAGE_MAX : MESSAGE_MAX) + 2 * gutter }),
  };

  return (
    <PageContext.Provider value={page}>
      {scroll ? (
        <ScrollView
          style={[styles.root, background === 'surface' && styles.surface]}
          contentContainerStyle={[styles.content, box]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.root, background === 'surface' && styles.surface]}>
          <View style={[styles.content, styles.message, box]}>{children}</View>
        </View>
      )}
    </PageContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: tokens.color.bg.canvas,
  },
  surface: {
    backgroundColor: tokens.color.bg.surface,
  },
  content: { width: '100%', alignSelf: 'center' },
  message: { flex: 1, gap: tokens.space['3'] },
});
