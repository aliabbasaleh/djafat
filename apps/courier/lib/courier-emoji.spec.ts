import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** The courier app's own files: `apps/courier/{app,components,lib}`. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIRS = ['app', 'components', 'lib'];

/**
 * ©, ® and ™ are Extended_Pictographic in Unicode, yet typographic signs shown as text — the
 * map's « © OpenStreetMap » credit is one. The greeting's « 👋 » stays: friendly formulas keep
 * their emoji (FEAT-025, FEAT-033-Q21). Every other pictograph would be an emoji used as an icon.
 */
const SIGNS = /[©®™]/gu;
/** The one file where « 👋 » belongs: the Accueil's greeting. */
const GREETING_FILE = 'app/(app)/(tabs)/home.tsx';

/** A file's path from `apps/courier`, written with `/` on every system (Windows writes `\`). */
const fromRoot = (file: string) => relative(ROOT, file).split(sep).join('/');
const PICTOGRAPH = /\p{Extended_Pictographic}/u;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    const source = /\.tsx?$/.test(entry.name) && !/\.(spec|test)\.tsx?$/.test(entry.name);
    return source ? [path] : [];
  });
}

const files = DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir)));

describe('SPEC-033-07 — l’application livreur sans émoji servant d’icône', () => {
  it('SPEC-033-07-SC01 — aucun pictogramme émoji (hors tests), sauf le salut « 👋 »', () => {
    expect(files.length).toBeGreaterThan(30);
    const found = files.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          PICTOGRAPH.test(
            line
              .replace(SIGNS, '')
              .replace(fromRoot(file) === GREETING_FILE ? /👋/gu : /(?!)/gu, ''),
          )
            ? [`${fromRoot(file)}:${index + 1}`]
            : [],
        ),
    );
    expect(found).toEqual([]);
  });

  it('SPEC-033-07-SC01 — les images de la connexion WhatsApp (`WHATSAPP_ICON` du SDK) ne sont plus lues', () => {
    const readers = files.filter((file) => readFileSync(file, 'utf8').includes('WHATSAPP_ICON'));
    expect(readers.map(fromRoot)).toEqual([]);
  });
});
