import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findBrandPrimaryAsText,
  findEmoji,
  findRetiredColours,
  findTextOnBrandPrimary,
} from '@djafat/tokens/scan';
import { LOGO_RATIO } from './brand/BrandLogo.js';

/**
 * FEAT-025 brand invariants, checked by this package on its OWN files (turbo
 * caches tests per package, so a repo-wide scan from here would go stale).
 */
const PACKAGE = process.cwd();
const SRC = join(PACKAGE, 'src');
const REPO = join(PACKAGE, '..', '..');

function files(dir: string, keep: (name: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path, keep);
    return keep(name) ? [path] : [];
  });
}

const isSource = (name: string) =>
  /\.(ts|tsx|css)$/.test(name) && !/\.spec\./.test(name) && name !== 'setupTests.ts';
const sha256 = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const sources = files(SRC, isSource);
const read = (path: string) => readFileSync(path, 'utf8');

/** Width and height of a PNG file, read from its IHDR header. */
function pngSize(path: string): { width: number; height: number } {
  const header = readFileSync(path);
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

describe('FEAT-025 — brand invariants of @djafat/ui', () => {
  it('SPEC-025-04-SC01 — le seul emoji qui reste est le « 👋 » du salut', () => {
    const found = Object.fromEntries(
      sources
        .map((file) => [relative(SRC, file), findEmoji(read(file))] as const)
        .filter(([, emoji]) => emoji.length > 0),
    );
    expect(found).toEqual({ [join('feedback', 'Greeting.tsx')]: ['👋'] });
  });

  it('SPEC-025-01-SC02 — aucune ancienne couleur dans les sources du kit', () => {
    const found = sources
      .map((file) => ({ file: relative(SRC, file), colours: findRetiredColours(read(file)) }))
      .filter((entry) => entry.colours.length > 0);
    expect(found).toEqual([]);
  });

  it("SPEC-025-01-SC06 — aucun texte écrit avec l'orange de la marque", () => {
    const found = sources
      .map((file) => ({ file: relative(SRC, file), uses: findBrandPrimaryAsText(read(file)) }))
      .filter((entry) => entry.uses.length > 0);
    expect(found).toEqual([]);
  });

  it("SPEC-025-01-SC11 — un texte posé sur l'orange de la marque est bleu marine", () => {
    const found = sources
      .filter((file) => file.endsWith('.css'))
      .map((file) => ({ file: relative(SRC, file), rules: findTextOnBrandPrimary(read(file)) }))
      .filter((entry) => entry.rules.length > 0);
    expect(found).toEqual([]);
  });

  it('SPEC-025-02 R2 — LOGO_RATIO (logo donné par une adresse) est le rapport réel de djafat/logo.png', () => {
    const { width, height } = pngSize(join(REPO, 'djafat', 'logo.png'));
    expect(LOGO_RATIO).toBeCloseTo(width / height, 10);
  });

  it('SPEC-025-02-SC05 — aucune copie de djafat/logo.png ni de djafat/icon.png dans le paquet', () => {
    const brand = new Set([
      sha256(join(REPO, 'djafat', 'logo.png')),
      sha256(join(REPO, 'djafat', 'icon.png')),
    ]);
    const copies = files(PACKAGE, (name) => /\.(png|jpe?g|webp|ico|gif|avif)$/i.test(name))
      .filter((file) => brand.has(sha256(file)))
      .map((file) => relative(PACKAGE, file));
    expect(copies).toEqual([]);
  });

  it('SPEC-025-03-SC02 — la police est rangée dans le dépôt avec sa licence', () => {
    const fonts = join(PACKAGE, 'assets', 'fonts', 'plus-jakarta-sans');
    const names = readdirSync(fonts);
    expect(names.some((name) => name.endsWith('.woff2'))).toBe(true);
    expect(read(join(fonts, 'OFL.txt'))).toContain('SIL Open Font License');
  });

  it('SPEC-038-02-SC01 — la version réduite de la police est là, plus légère, et dit comment la refaire', () => {
    const fonts = join(PACKAGE, 'assets', 'fonts', 'plus-jakarta-sans');
    const full = statSync(join(fonts, 'PlusJakartaSans-Variable.woff2')).size;
    const latin = statSync(join(fonts, 'PlusJakartaSans-Variable-latin.woff2')).size;
    expect(latin).toBeLessThan(full * 0.7);
    expect(read(join(fonts, 'SUBSET.md'))).toContain('pyftsubset');
  });

  it('SPEC-038-02-SC02 — le site et la console restaurant la chargent, la console admin garde le fichier complet', () => {
    const src = (app: string) => read(join(REPO, 'apps', app, 'src', 'app', 'fonts.ts'));
    expect(src('web')).toContain('PlusJakartaSans-Variable-latin.woff2');
    expect(src('restaurant')).toContain('PlusJakartaSans-Variable-latin.woff2');
    expect(src('admin')).toContain('PlusJakartaSans-Variable.woff2');
  });
});
