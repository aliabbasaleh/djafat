import { Children, createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GAP, TABLET_FROM, pageLayout, type PageLayout } from '../lib/layout';

/**
 * FEAT-052 (SPEC-052-05 R2): the page's width, given by `Screen` to what it holds. The same views are
 * drawn at every width — only their styles change — so a window resized, or a tablet turned, keeps
 * what is typed and what is open (the rule of the sign-in, FEAT-046-Q36).
 */
export const PageContext = createContext<PageLayout>(pageLayout(390));

export const usePage = (): PageLayout => useContext(PageContext);

/** Two groups of cards: side by side when they fit, else one under the other, in reading order. */
export function Columns({
  main,
  side,
  weights = [3, 2],
}: {
  readonly main: ReactNode;
  readonly side: ReactNode;
  readonly weights?: readonly [number, number];
}) {
  const { split } = usePage();
  return (
    <View style={split ? styles.split : styles.stack}>
      <View style={[styles.stack, split && [styles.column, { flex: weights[0] }]]}>{main}</View>
      <View style={[styles.stack, split && [styles.column, { flex: weights[1] }]]}>{side}</View>
    </View>
  );
}

/** Cards on lines of one, two or three, all of a line as tall as its tallest. */
export function CardGrid({ children }: { readonly children: ReactNode }) {
  const { cards } = usePage();
  const width = cards === 3 ? '33.3333%' : cards === 2 ? '50%' : '100%';
  return (
    <View style={styles.grid}>
      {Children.map(children, (child) =>
        child ? <View style={[styles.cell, { width }]}>{child}</View> : null,
      )}
    </View>
  );
}

/**
 * R4: a sheet rises from the bottom of a phone; on a wider screen it is a box in the middle. The
 * styles for the veil behind it and for the sheet itself.
 */
export function sheetStyles(windowWidth: number): {
  readonly veil: StyleProp<ViewStyle>;
  readonly sheet: StyleProp<ViewStyle>;
} {
  return windowWidth >= TABLET_FROM
    ? { veil: styles.veilWide, sheet: styles.sheetWide }
    : { veil: null, sheet: null };
}

const styles = StyleSheet.create({
  stack: { gap: GAP },
  split: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  column: { minWidth: 0 },
  // The gap is the cells' own padding, taken back at the edges: their widths stay whole shares.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -GAP / 2,
    rowGap: GAP,
  },
  cell: { paddingHorizontal: GAP / 2 },
  veilWide: { justifyContent: 'center', padding: 24 },
  sheetWide: { width: '100%', maxWidth: 560, alignSelf: 'center', borderRadius: 20 },
});
