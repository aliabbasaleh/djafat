import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@djafat/tokens';

/**
 * The one screen wrapper every route uses (Bloc 11, docs/04 §4.4 safe-area
 * discipline). `scroll=false` for screens whose single action must stay
 * pinned (the online/offline toggle, an active delivery's primary button) —
 * "gros boutons, une action principale par écran" (docs/04 §4.7) reads
 * worse inside a ScrollView that can hide the button below the fold.
 */
export function Screen({
  children,
  scroll = true,
  background = 'canvas',
  tabbed = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  /** `surface` (white) where the DJAFAT logo sits: its file has a white background (FEAT-025). */
  background?: 'canvas' | 'surface';
  /** A tab's screen (FEAT-026): the tab bar below already keeps the phone's bottom safe area. */
  tabbed?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + tokens.space['4'],
    paddingBottom: (tabbed ? 0 : insets.bottom) + tokens.space['4'],
    paddingHorizontal: tokens.space['4'],
  };

  if (!scroll) {
    return (
      <View style={[styles.root, background === 'surface' && styles.surface, padding]}>
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      style={[styles.root, background === 'surface' && styles.surface]}
      contentContainerStyle={padding}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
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
});
