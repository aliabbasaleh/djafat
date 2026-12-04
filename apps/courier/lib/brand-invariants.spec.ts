import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findBrandPrimaryAsText, findRetiredColours } from '@djafat/tokens/scan';
import config from '../app.config';

/**
 * FEAT-025 brand invariants, checked by the courier app on its OWN files
 * (turbo caches tests per package).
 */
const APP = process.cwd();
const REPO = join(APP, '..', '..');
const SKIP = ['node_modules', 'dist', 'dist-web', '.expo', '.turbo'];

function files(dir: string, keep: (name: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.includes(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path, keep);
    return keep(name) ? [path] : [];
  });
}

const isSource = (name: string) => /\.(ts|tsx)$/.test(name) && !/\.spec\./.test(name);
const sources = ['app', 'components', 'lib'].flatMap((dir) => files(join(APP, dir), isSource));
const read = (path: string) => readFileSync(path, 'utf8');
const sha256 = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

/** Width and height of a PNG file, read from its IHDR header. */
function pngSize(path: string): { width: number; height: number } {
  const header = readFileSync(path);
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

describe('FEAT-025 — brand invariants of the courier app', () => {
  it("SPEC-025-01-SC02 — aucune ancienne couleur dans les sources de l'application", () => {
    const found = sources
      .map((file) => ({ file: relative(APP, file), colours: findRetiredColours(read(file)) }))
      .filter((entry) => entry.colours.length > 0);
    expect(found).toEqual([]);
  });

  it("SPEC-025-01-SC06 — aucun texte écrit avec l'orange de la marque dans les styles", () => {
    const found = sources
      .map((file) => ({ file: relative(APP, file), uses: findBrandPrimaryAsText(read(file)) }))
      .filter((entry) => entry.uses.length > 0);
    expect(found).toEqual([]);
  });

  it("SPEC-025-01-SC12 — l'état choisi d'un contrôle de sélection prend text.brand, avec du blanc dessus", () => {
    const blocks = sources.flatMap((file) =>
      [...read(file).matchAll(/^\s+(\w+(?:Selected|Checked|On))\s*:\s*\{([^}]*)\}/gm)].map(
        ([, name = '', body = '']) => ({ at: `${relative(APP, file)} ${name}`, name, body }),
      ),
    );
    expect(blocks.length).toBeGreaterThan(0);
    expect(
      blocks.filter((b) => /tokens\.color\.brand\.primary\b/.test(b.body)).map((b) => b.at),
    ).toEqual([]);
    const labels = blocks.filter((b) => b.name.includes('Label') && /\bcolor\s*:/.test(b.body));
    expect(
      labels
        .filter((b) => !/\bcolor\s*:\s*tokens\.color\.text\.inverse\b/.test(b.body))
        .map((b) => b.at),
    ).toEqual([]);
  });

  it("SPEC-025-02-SC05 — aucune copie du logo ni de l'icône dans l'application", () => {
    const brand = new Set([
      sha256(join(REPO, 'djafat', 'logo.png')),
      sha256(join(REPO, 'djafat', 'icon.png')),
    ]);
    const copies = files(APP, (name) => /\.(png|jpe?g|webp|ico|gif|avif)$/i.test(name))
      .filter((file) => brand.has(sha256(file)))
      .map((file) => relative(APP, file));
    expect(copies).toEqual([]);
  });

  it('SPEC-025-02-SC08 — icône et écran de démarrage : djafat/icon.png sur fond blanc, sans icône adaptative', () => {
    expect(config.icon).toBe('../../djafat/icon.png');
    expect(config.splash).toEqual({
      image: '../../djafat/icon.png',
      resizeMode: 'contain',
      backgroundColor: '#FFFFFF',
    });
    expect(config.android?.adaptiveIcon).toBeUndefined();
  });

  it('SPEC-025-02-SC08 — la version navigateur prend djafat/icon.png comme icône d’onglet', () => {
    expect(config.web?.favicon).toBe('../../djafat/icon.png');
  });

  it('SPEC-025-02-SC03 — connexion : le logo de djafat/ au-dessus du titre « Livreur », sur fond blanc', () => {
    const login = read(join(APP, 'app', '(auth)', 'login.tsx'));
    expect(login).toContain("from '../../../../djafat/logo.png'");
    expect(login).toMatch(/accessibilityLabel="DJAFAT"/);
    expect(login).toMatch(/>\s*Livreur\s*</);
    expect(login).not.toMatch(/DJAFAT Livreur</);
    expect(login).toMatch(/<Screen background="surface">/);
  });

  it('SPEC-025-02 R2 — le logo de la connexion garde les proportions réelles de djafat/logo.png', () => {
    const { width, height } = pngSize(join(REPO, 'djafat', 'logo.png'));
    expect(read(join(APP, 'app', '(auth)', 'login.tsx'))).toContain(
      `width: Math.round((40 * ${width}) / ${height})`,
    );
  });
});
