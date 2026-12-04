import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  RETIRED_COLOURS,
  findBrandPrimaryAsText,
  findEmoji,
  findRetiredColours,
  findTextOnBrandPrimary,
} from './brand-scan.js';

describe('brand-scan helpers', () => {
  it('finds each retired colour, whatever its case', () => {
    expect(findRetiredColours('a { color: #e8531b; background:#0E7C66 }')).toEqual([
      '#E8531B',
      '#0E7C66',
    ]);
    expect(findRetiredColours("const c = '#FD6901';")).toEqual([]);
    expect(RETIRED_COLOURS).toContain('#C9BFB3');
  });

  it('only flags brand-primary used as a TEXT colour (CSS and React Native styles)', () => {
    expect(findBrandPrimaryAsText('.a { color: var(--djafat-color-brand-primary); }')).toHaveLength(
      1,
    );
    expect(
      findBrandPrimaryAsText('.a {\n  color:var(--djafat-color-brand-primary)\n}'),
    ).toHaveLength(1);
    expect(
      findBrandPrimaryAsText('.a { border-color: var(--djafat-color-brand-primary); }'),
    ).toEqual([]);
    expect(
      findBrandPrimaryAsText('.a { accent-color: var(--djafat-color-brand-primary); }'),
    ).toEqual([]);
    expect(findBrandPrimaryAsText('.a { background: var(--djafat-color-brand-primary); }')).toEqual(
      [],
    );
    expect(findBrandPrimaryAsText('link: { color: tokens.color.brand.primary },')).toHaveLength(1);
    expect(findBrandPrimaryAsText('{ borderColor: tokens.color.brand.primary }')).toEqual([]);
    expect(findBrandPrimaryAsText('{ backgroundColor: tokens.color.brand.primary }')).toEqual([]);
    expect(findBrandPrimaryAsText('.a { color: var(--djafat-color-text-brand); }')).toEqual([]);
  });

  it('finds emoji, but not ©, ®, ™, accented letters or typographic quotes', () => {
    expect(findEmoji('<span>🏠</span> Accueil ⭐ 4,6')).toEqual(['🏠', '⭐']);
    expect(findEmoji("const ICON = { info: 'ℹ️' };")).toEqual(['ℹ']);
    expect(findEmoji('© 2026 DJAFAT — N’Djamena, « Tchad » ® ™ é à ç œ')).toEqual([]);
  });
});

/** Source files of this package, tests and the helper's own list excluded. */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    if (!/\.(ts|tsx|css|json)$/.test(name) || /\.spec\./.test(name)) return [];
    return name === 'brand-scan.ts' ? [] : [path];
  });
}

describe('SPEC-025-01 — @djafat/tokens', () => {
  it('SPEC-025-01-SC02 — aucune ancienne couleur dans les sources du paquet', () => {
    const root = join(process.cwd(), 'src');
    const found = sources(root)
      .map((file) => ({
        file: relative(root, file),
        colours: findRetiredColours(readFileSync(file, 'utf8')),
      }))
      .filter((entry) => entry.colours.length > 0);
    expect(found).toEqual([]);
  });
});

describe('findTextOnBrandPrimary', () => {
  it("SPEC-025-01-SC11 — signale un texte blanc posé sur l'orange de la marque", () => {
    const css = `.tracker {\n  color: #fff;\n  background: var(--djafat-color-brand-primary);\n}`;
    expect(findTextOnBrandPrimary(css)).toEqual(['.tracker']);
  });

  it('SPEC-025-01-SC11 — accepte le bleu marine, et une règle sans couleur de texte', () => {
    const css = [
      '.primary { background: var(--djafat-color-brand-primary); color: var(--djafat-color-brand-on-primary); }',
      '.primary:hover { background: var(--djafat-color-brand-primary-hover); color: #fff; }',
      '.bar::before { content: ""; background: var(--djafat-color-brand-primary); }',
      '.outline { border-color: var(--djafat-color-brand-primary); color: #fff; }',
    ].join('\n');
    expect(findTextOnBrandPrimary(css)).toEqual([]);
  });
});
