import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findBrandPrimaryAsText,
  findEmoji,
  findRetiredColours,
  findTextOnBrandPrimary,
} from '@djafat/tokens/scan';

/**
 * FEAT-025 brand invariants, checked by the site on its OWN files (turbo
 * caches tests per package).
 */
const APP = process.cwd();
const SRC = join(APP, 'src');
const REPO = join(APP, '..', '..');

function files(dir: string, keep: (name: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (['node_modules', '.next', 'dist', '.turbo'].includes(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path, keep);
    return keep(name) ? [path] : [];
  });
}

const isSource = (name: string) => /\.(ts|tsx|css)$/.test(name) && !/\.spec\./.test(name);
const sources = files(SRC, isSource);
const read = (path: string) => readFileSync(path, 'utf8');
const sha256 = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const at = (...parts: string[]) => join(SRC, ...parts);

describe('FEAT-025 — brand invariants of the customer site', () => {
  it('SPEC-025-01-SC02 — aucune ancienne couleur dans les sources du site', () => {
    const found = sources
      .map((file) => ({ file: relative(SRC, file), colours: findRetiredColours(read(file)) }))
      .filter((entry) => entry.colours.length > 0);
    expect(found).toEqual([]);
  });

  it('SPEC-025-01-SC02 — la barre du navigateur mobile est blanche', () => {
    expect(read(at('app', 'layout.tsx'))).toMatch(/themeColor:\s*'#FFFFFF'/);
  });

  it("SPEC-025-01-SC06 — aucun texte écrit avec l'orange de la marque", () => {
    // The spec scopes this to the site's CSS (text colours live there; a `color:`
    // key in TypeScript, like the Leaflet route line, is not a text colour).
    const found = sources
      .filter((file) => file.endsWith('.css'))
      .map((file) => ({ file: relative(SRC, file), uses: findBrandPrimaryAsText(read(file)) }))
      .filter((entry) => entry.uses.length > 0);
    expect(found).toEqual([]);
  });

  it('SPEC-025-01-SC04 — les liens sont en orange foncé et restent soulignés', () => {
    const links = /(?:^|\n)a\s*\{([^}]*)\}/.exec(read(at('app', 'globals.css')))?.[1] ?? '';
    expect(links).toMatch(/color:\s*var\(--djafat-color-text-brand/);
    expect(links).not.toMatch(/text-decoration:\s*none/);
  });

  it('SPEC-025-01-SC09 — la carte, le marqueur du livreur et le panier vide lisent les jetons', () => {
    expect(read(at('components', 'LiveMap.tsx'))).toMatch(/color:\s*tokens\.color\.brand\.primary/);
    expect(read(at('components', 'courier-rider-icon.ts'))).toMatch(
      /tokens\.color\.brand\.primary/,
    );
    expect(read(at('app', 'panier', 'page.module.css'))).toMatch(
      /border:\s*1px dashed var\(--djafat-color-border-strong\)/,
    );
  });

  it('SPEC-055-02-SC02, SPEC-025-02-SC04 — « Mon compte » : le logo de la carte, celui de l’en-tête caché avec lui', () => {
    expect(read(at('app', 'compte', 'page.tsx'))).toMatch(/<AuthScreen\s+logo=\{logo\}/);
    expect(read(at('app', 'globals.css'))).toMatch(
      /html\[data-auth-page\] \[data-site-chrome\] \{\s*display: none;/,
    );
  });

  it("SPEC-025-01-SC11 — un texte posé sur l'orange de la marque est bleu marine", () => {
    const found = sources
      .filter((file) => file.endsWith('.css'))
      .map((file) => ({ file: relative(SRC, file), rules: findTextOnBrandPrimary(read(file)) }))
      .filter((entry) => entry.rules.length > 0);
    expect(found).toEqual([]);
  });

  it('SPEC-025-03-SC07 — les boutons et les champs natifs prennent la police de la page', () => {
    expect(read(at('app', 'globals.css'))).toMatch(
      /button,\s*input,\s*select,\s*textarea\s*\{\s*font-family:\s*inherit;/,
    );
  });

  it('SPEC-025-03 R2 — la police se charge en « optional », avec la police de repli ajustée de next/font', () => {
    const fonts = read(at('app', 'fonts.ts'));
    expect(fonts).toMatch(/display: 'optional'/);
    expect(fonts).toMatch(/adjustFontFallback: 'Arial'/);
  });

  it("SPEC-025-02-SC05 — aucune copie du logo ni de l'icône ; le site les importe depuis djafat/", () => {
    const brand = new Set([
      sha256(join(REPO, 'djafat', 'logo.png')),
      sha256(join(REPO, 'djafat', 'icon.png')),
    ]);
    const copies = files(APP, (name) => /\.(png|jpe?g|webp|ico|gif|avif)$/i.test(name))
      .filter((file) => brand.has(sha256(file)))
      .map((file) => relative(APP, file));
    expect(copies).toEqual([]);
    const brandModule = read(at('components', 'brand.ts'));
    expect(brandModule).toContain("from '../../../../djafat/logo.png'");
    expect(brandModule).toContain("from '../../../../djafat/icon.png'");
  });

  it("SPEC-025-02-SC07 — l'ancienne icône est supprimée ; l'icône d'onglet vient de djafat/icon.png", () => {
    expect(existsSync(at('app', 'icon.png'))).toBe(false);
    expect(read(at('app', 'layout.tsx'))).toMatch(/icons:\s*brandIcons\(icon\)/);
  });

  it('SPEC-025-04-SC02 — aucun emoji dans la structure des pages du site', () => {
    for (const file of [at('app', 'layout.tsx'), at('components', 'CartIndicator.tsx')]) {
      expect({ file: relative(SRC, file), emoji: findEmoji(read(file)) }).toEqual({
        file: relative(SRC, file),
        emoji: [],
      });
    }
  });

  it('SPEC-025-05-SC04 — aucun lien vers /galerie depuis le site', () => {
    const gallery = `${sep}galerie${sep}`;
    const linking = sources
      .filter((file) => !file.includes(gallery))
      .filter((file) => /['"`]\/galerie['"`?#/]/.test(read(file)))
      .map((file) => relative(SRC, file));
    expect(linking).toEqual([]);
  });
});
