import { describe, expect, it } from 'vitest';
import { findKitOverrides, longhands, singleClassRules } from './kit-overrides.js';

/** A stand-in for the kit's CSS modules, with the rules the checks need. */
const KIT: Record<string, string> = {
  'foundations/Foundations.module.css': `
.container { width: 100%; max-width: 1180px; margin-inline: auto; padding-inline: 16px; }
@media (min-width: 600px) { .container { padding-inline: 24px; } }
.inline { display: flex; gap: 8px; }
.inline.wrap { flex-wrap: wrap; }`,
  'typography/Typography.module.css': `
.text { margin: 0; }
.text.body { font-size: 16px; }
.weight-bold { font-weight: 700; }
.clamp { display: -webkit-box; overflow: hidden; }`,
};
const kitCss = (file: string) => KIT[file] ?? '';
const check = (tsx: string, css: string) =>
  findKitOverrides(tsx, new Map([['styles', css]]), kitCss);

describe('findKitOverrides (SPEC-025-06 R8)', () => {
  it('SPEC-025-06-SC06 — signale un `padding: 24px 0` posé sur Container', () => {
    expect(
      check(
        `<Container as="main" className={cx(styles['main'])}>`,
        '.main { padding: 24px 0 40px; }',
      ),
    ).toEqual(['1 <Container> .main: padding-right, padding-left']);
  });

  it('SPEC-025-06-SC06 — accepte la classe doublée, ou des retraits verticaux seuls', () => {
    const tsx = `<Container as="main" className={cx(styles['main'])}>`;
    expect(check(tsx, '.main.main { padding: 24px 0 40px; }')).toEqual([]);
    expect(check(tsx, '.main { padding-block: 24px 40px; }')).toEqual([]);
  });

  it('SPEC-025-06-SC06 — voit aussi les règles de modification du composant (weight-*) et Inline', () => {
    expect(
      check(`<Text weight="bold" className={styles.price}>`, '.price { font-weight: 600; }'),
    ).toEqual(['1 <Text> .price: font-weight']);
    expect(check(`<Inline\n  gap="sm"\n  className={styles.row}>`, '.row { gap: 4px; }')).toEqual([
      '1 <Inline> .row: row-gap, column-gap',
    ]);
    expect(check(`<Text className={styles.size}>`, '.size { font-size: 20px; }')).toEqual([]);
  });

  it("SPEC-025-06-SC06 — une règle de modification ne compte que si le composant l'applique", () => {
    const css = '.count { display: block; }';
    expect(check(`<Text tone="secondary" className={cx(styles['count'])}>`, css)).toEqual([]);
    expect(check(`<Text clampLines={2} className={cx(styles['count'])}>`, css)).toEqual([
      '1 <Text> .count: display',
    ]);
    expect(
      check(`<Text\n  onClick={() => a > b}\n  className={styles.count}\n  clampLines={2}\n>`, css),
    ).toEqual(['1 <Text> .count: display']);
  });

  it('lit les côtés logiques et les raccourcis', () => {
    expect(longhands('padding-inline-start')).toEqual(['padding-left']);
    expect(longhands('margin-block')).toEqual(['margin-top', 'margin-bottom']);
    expect(longhands('flex-flow')).toEqual(['flex-direction', 'flex-wrap']);
    expect([
      ...(singleClassRules(KIT['foundations/Foundations.module.css'] ?? '').get('container') ?? []),
    ]).toEqual(
      expect.arrayContaining(['padding-left', 'padding-right', 'margin-left', 'max-width']),
    );
  });
});
