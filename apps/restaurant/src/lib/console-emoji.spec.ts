import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** The console's own files: `apps/restaurant/src`. */
const SRC = fileURLToPath(new URL('..', import.meta.url));

/**
 * ©, ® and ™ are Extended_Pictographic in Unicode, yet typographic signs shown as text — the map's required
 * « © OpenStreetMap » credit is one. Every other pictograph counts as an emoji.
 */
const TEXT_SIGNS = /[©®™]/gu;
const PICTOGRAPH = /\p{Extended_Pictographic}/u;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    const source = /\.(tsx?|css)$/.test(entry.name) && !/\.(spec|test)\.tsx?$/.test(entry.name);
    return source ? [path] : [];
  });
}

describe('SPEC-032-08 — la console sans émoji', () => {
  it('SPEC-032-08-SC02 — aucun pictogramme émoji dans les fichiers de la console (hors tests)', () => {
    const files = sourceFiles(SRC);
    expect(files.length).toBeGreaterThan(20);
    const found = files.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          PICTOGRAPH.test(line.replace(TEXT_SIGNS, ''))
            ? [`${file.slice(SRC.length)}:${index + 1}`]
            : [],
        ),
    );
    expect(found).toEqual([]);
  });

  it('SPEC-032-08-SC02 — le contrôle voit bien un émoji quand il y en a un', () => {
    expect(PICTOGRAPH.test('Validé ✅'.replace(TEXT_SIGNS, ''))).toBe(true);
    expect(PICTOGRAPH.test('icon="🍽️"'.replace(TEXT_SIGNS, ''))).toBe(true);
    expect(PICTOGRAPH.test('© OpenStreetMap'.replace(TEXT_SIGNS, ''))).toBe(false);
  });
});
