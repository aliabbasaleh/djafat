import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** The console's own files: `apps/admin/src`. */
const SRC = fileURLToPath(new URL('..', import.meta.url));

/**
 * ©, ® and ™ are Extended_Pictographic in Unicode, yet typographic signs shown as text. The
 * greeting's « 👋 » lives in the kit (`@djafat/ui` `Greeting`), not in the console's files. Every
 * other pictograph would be an emoji used as an icon.
 */
const SIGNS = /[©®™]/gu;
const PICTOGRAPH = /\p{Extended_Pictographic}/u;

/** A path from `apps/admin/src`, written with `/` on every system (Windows writes `\`). */
const fromSrc = (file: string) => relative(SRC, file).split(sep).join('/');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    const source = /\.(tsx?|css)$/.test(entry.name) && !/\.(spec|test)\.tsx?$/.test(entry.name);
    return source ? [path] : [];
  });
}

describe('SPEC-034-05 — la console sans émoji servant d’icône', () => {
  it('SPEC-034-05-SC03 — aucun pictogramme émoji dans les fichiers de la console (hors tests)', () => {
    const files = sourceFiles(SRC);
    expect(files.length).toBeGreaterThan(20);
    const found = files.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          PICTOGRAPH.test(line.replace(SIGNS, '')) ? [`${fromSrc(file)}:${index + 1}`] : [],
        ),
    );
    expect(found).toEqual([]);
  });
});
