import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findBrandPrimaryAsText,
  findRetiredColours,
  findTextOnBrandPrimary,
} from '@djafat/tokens/scan';

/**
 * FEAT-025 brand invariants, checked by the restaurant console on its OWN files
 * (turbo caches tests per package).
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

describe('FEAT-025 — brand invariants of the restaurant console', () => {
  it('SPEC-025-01-SC02 — aucune ancienne couleur dans les sources de la console', () => {
    const found = sources
      .map((file) => ({ file: relative(SRC, file), colours: findRetiredColours(read(file)) }))
      .filter((entry) => entry.colours.length > 0);
    expect(found).toEqual([]);
  });

  it("SPEC-025-01-SC06 — aucun texte écrit avec l'orange de la marque dans les CSS", () => {
    const found = sources
      .filter((file) => file.endsWith('.css'))
      .map((file) => ({ file: relative(SRC, file), uses: findBrandPrimaryAsText(read(file)) }))
      .filter((entry) => entry.uses.length > 0);
    expect(found).toEqual([]);
  });

  it('SPEC-025-02-SC02 — en-tête : le logo puis « Restaurant », vers /restaurant', () => {
    const layout = read(at('app', 'restaurant', 'layout.tsx'));
    expect(layout).toMatch(/logoSrc=\{logo\}/);
    expect(layout).toMatch(/appName="Restaurant"/);
    // FEAT-026: the header is now the kit's `AppShell`; the logo's link to the home page is `homeHref`.
    expect(layout).toContain('homeHref="/restaurant"');
    expect(layout).not.toMatch(/wordmark=/);
  });

  it('SPEC-055-01-SC01, SPEC-025-02-SC03 — connexion et inscription : la carte commune, son logo et le titre « Restaurant »', () => {
    for (const [folder, current] of [
      ['login', 'signin'],
      ['signup', 'signup'],
    ] as const) {
      const page = read(at('app', folder, 'page.tsx'));
      expect(page).toMatch(
        new RegExp(`<AuthScreen\\s+logo=\\{logo\\}\\s+portal="Restaurant"\\s+current="${current}"`),
      );
      expect(page).toContain('switcher={{ signin: LOGIN_PATH, signup: SIGNUP_PATH }}');
      expect(page).not.toMatch(/DJAFAT Restaurant</);
    }
  });

  it("SPEC-025-01-SC11 — un texte posé sur l'orange de la marque est bleu marine", () => {
    const found = sources
      .filter((file) => file.endsWith('.css'))
      .map((file) => ({ file: relative(SRC, file), rules: findTextOnBrandPrimary(read(file)) }))
      .filter((entry) => entry.rules.length > 0);
    expect(found).toEqual([]);
  });

  it('SPEC-025-03-SC07 — les boutons et les champs natifs prennent la police de la page', () => {
    expect(read(at('app', 'layout.tsx'))).toContain(
      'button,input,select,textarea{font-family:inherit}',
    );
  });

  it('SPEC-025-03 R2 — la police se charge en « optional », avec la police de repli ajustée de next/font', () => {
    const fonts = read(at('app', 'fonts.ts'));
    expect(fonts).toMatch(/display: 'optional'/);
    expect(fonts).toMatch(/adjustFontFallback: 'Arial'/);
  });

  it('SPEC-025-01 R4 — les liens de la console sont en orange foncé (text.brand), comme ceux du site', () => {
    expect(read(at('app', 'layout.tsx'))).toContain('a{color:var(--djafat-color-text-brand)}');
  });

  it("SPEC-025-02-SC05 — aucune copie du logo ni de l'icône ; la console les importe depuis djafat/", () => {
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
});
