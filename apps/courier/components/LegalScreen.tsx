import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter, type Href } from 'expo-router';
import { tokens } from '@djafat/tokens';
import {
  LEGAL,
  otherDoc,
  secondColumnFrom,
  typeset,
  type LegalArticle,
  type LegalBlock,
  type LegalDoc,
} from '../lib/legal';
import { ContactDjafat } from './ContactDjafat';
import { Icon } from './Icon';
import { Columns, usePage } from './Page';
import { Screen } from './Screen';

/**
 * FEAT-053 (SPEC-053-02 R1, R3, R4): one of the couriers' two texts, drawn with the app's own views —
 * the kit's `LegalText` is for the browser. Two columns where they fit. « Retour » goes where the
 * courier came from, which kept what was typed; opened at its own address, it goes `home`.
 */
export function LegalScreen({
  doc,
  home,
  otherHref,
}: {
  readonly doc: LegalDoc;
  readonly home: '/login' | '/home';
  /** The other text takes this one's place: « Retour » still leaves both. */
  readonly otherHref: Href;
}) {
  const router = useRouter();
  const { title, lede, version, articles } = LEGAL[doc];
  const other = LEGAL[otherDoc(doc)];
  const second = secondColumnFrom(articles);
  const sheet = (from: number, to: number) => (
    <View style={styles.cards}>
      {articles.slice(from, to).map((article, index) => (
        <Article key={article.title} article={article} number={from + index + 1} />
      ))}
    </View>
  );

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        onPress={() => (router.canGoBack() ? router.back() : router.replace(home))}
        style={styles.back}
      >
        <Icon name="arrow-left" size={20} color={tokens.color.text.brand} />
        <Text style={styles.backText}>Retour</Text>
      </Pressable>
      <View style={styles.intro}>
        <Text accessibilityRole="header" aria-level={1} style={styles.title}>
          {title}
        </Text>
        <Text style={styles.lede}>{typeset(lede)}</Text>
        <Text style={styles.version}>Version du {version}</Text>
      </View>
      <Columns weights={[1, 1]} main={sheet(0, second)} side={sheet(second, articles.length)} />
      <View style={styles.end}>
        <Link href={otherHref} replace asChild>
          <Pressable accessibilityRole="link" style={styles.other}>
            <Text style={styles.otherText}>{typeset(`À lire aussi : ${other.title}`)}</Text>
          </Pressable>
        </Link>
        <ContactDjafat />
      </View>
    </Screen>
  );
}

function Article({ article, number }: { readonly article: LegalArticle; readonly number: number }) {
  return (
    <View style={styles.article}>
      <View style={styles.articleTop}>
        <View style={styles.mark}>
          <Text style={styles.number}>{number}</Text>
        </View>
        <Text accessibilityRole="header" aria-level={2} style={styles.articleTitle}>
          {typeset(article.title)}
        </Text>
      </View>
      <Text style={styles.rule}>{typeset(article.rule)}</Text>
      {article.body?.map((block, index) => <Block key={index} block={block} />)}
    </View>
  );
}

function Block({ block }: { readonly block: LegalBlock }) {
  const { content } = usePage();
  if (typeof block === 'string') return <Text style={styles.text}>{typeset(block)}</Text>;
  if ('points' in block) {
    return (
      <View style={styles.points} role="list">
        {block.points.map((point) => (
          <View key={point} style={styles.point} role="listitem">
            <View style={styles.dot} />
            <Text style={[styles.text, styles.pointText]}>{typeset(point)}</Text>
          </View>
        ))}
      </View>
    );
  }
  // A name beside its text where a line has room for both.
  const beside = content >= 1000 || (content >= 520 && content < 700);
  return (
    <View role="list">
      {block.facts.map((fact) => (
        <View key={fact.name} role="listitem" style={[styles.fact, beside && styles.factBeside]}>
          <Text style={[styles.factName, beside && styles.factNameBeside]}>
            {typeset(fact.name)}
          </Text>
          <Text style={[styles.text, beside && styles.pointText]}>{typeset(fact.text)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['1'],
    minHeight: 48,
    paddingRight: tokens.space['4'],
  },
  backText: { fontSize: tokens.type.size.body, fontWeight: '700', color: tokens.color.text.brand },
  intro: { gap: tokens.space['2'], marginTop: tokens.space['1'], marginBottom: tokens.space['4'] },
  title: { fontSize: tokens.type.size.h1, fontWeight: '800', color: tokens.color.text.primary },
  lede: {
    maxWidth: 620,
    fontSize: 18,
    lineHeight: 26,
    color: tokens.color.text.secondary,
  },
  version: { fontSize: tokens.type.size.caption, color: tokens.color.text.muted },
  // One card for each article, its number in the disc: as on the site and in the restaurants' console.
  cards: { gap: tokens.space['4'] },
  article: {
    gap: tokens.space['3'],
    padding: tokens.space['5'],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surface,
  },
  articleTop: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['3'] },
  articleTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 18,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  mark: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.brand.soft,
  },
  number: { fontSize: tokens.type.size.body, fontWeight: '700', color: tokens.color.text.brand },
  rule: {
    fontSize: tokens.type.size.body,
    lineHeight: 24,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
  text: {
    fontSize: tokens.type.size.body,
    lineHeight: 24,
    color: tokens.color.text.secondary,
  },
  points: { gap: tokens.space['2'] },
  point: { flexDirection: 'row', gap: tokens.space['3'] },
  // Level with the middle of the point's first line.
  dot: {
    width: 6,
    height: 6,
    marginTop: 9,
    borderRadius: 3,
    backgroundColor: tokens.color.text.brand,
  },
  pointText: { flex: 1, minWidth: 0 },
  fact: {
    gap: tokens.space['1'],
    paddingVertical: tokens.space['3'],
    borderTopWidth: 1,
    borderTopColor: tokens.color.border.default,
  },
  factBeside: { flexDirection: 'row', gap: tokens.space['4'] },
  factName: {
    fontSize: tokens.type.size.body,
    lineHeight: 24,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  factNameBeside: { width: 150 },
  end: { gap: tokens.space['3'], marginTop: tokens.space['4'] },
  other: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' },
  otherText: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.brand,
    textDecorationLine: 'underline',
  },
});
