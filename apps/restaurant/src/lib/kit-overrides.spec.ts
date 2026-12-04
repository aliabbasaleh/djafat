import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findKitOverrides } from '@djafat/tokens/scan';

/**
 * FEAT-025 — SPEC-025-06 R8, checked by the restaurant console on its OWN files (turbo caches tests per
 * package). The checker itself (and its own tests) is in `@djafat/tokens/scan`.
 */
const SRC = join(process.cwd(), 'src');
const KIT = join(process.cwd(), '..', '..', 'packages', 'ui', 'src');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return name.endsWith('.tsx') && !name.includes('.spec.') ? [path] : [];
  });
}

const kitCss = (file: string) => readFileSync(join(KIT, file), 'utf8');

describe('FEAT-025 — classes de page sur les composants du kit (SPEC-025-06 R8)', () => {
  it("SPEC-025-06-SC06 — aucune classe de page de la console restaurant ne dépend de l'ordre des feuilles de style", () => {
    const found = tsxFiles(SRC).flatMap((file) => {
      const tsx = readFileSync(file, 'utf8');
      const modules = new Map(
        [...tsx.matchAll(/import\s+(\w+)\s+from\s+'(\.{1,2}\/[^']+\.module\.css)'/g)].map(
          ([, name = '', path = '']) => [name, readFileSync(join(dirname(file), path), 'utf8')],
        ),
      );
      return findKitOverrides(tsx, modules, kitCss).map(
        (conflict) => `${relative(SRC, file)}:${conflict}`,
      );
    });
    expect(found).toEqual([]);
  });
});
