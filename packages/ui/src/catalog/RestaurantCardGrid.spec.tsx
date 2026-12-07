import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Tests run from the package folder (as `brand-invariants.spec.ts`).
const css = readFileSync(join(process.cwd(), 'src', 'catalog', 'Catalog.module.css'), 'utf8');

/** The column count each rule of `.restaurantGrid` sets, keyed by its min-width (0 for the base rule). */
function columns(): Record<number, number> {
  const found: Record<number, number> = {};
  const base = /\.restaurantGrid \{[^}]*grid-template-columns: minmax\(0, 1fr\);/.exec(css);
  if (base) found[0] = 1;
  for (const m of css.matchAll(
    /@media \(min-width: (\d+)px\) \{\s*\.restaurantGrid \{[^}]*grid-template-columns: repeat\((\d), minmax\(0, 1fr\)\);/g,
  )) {
    found[Number(m[1])] = Number(m[2]);
  }
  return found;
}

describe('SPEC-031-02 — la grille des restaurants', () => {
  it('SPEC-031-02-SC01 — une colonne de base, deux dès 360 px, trois dès 600 px, quatre dès 905 px', () => {
    expect(columns()).toEqual({ 0: 1, 360: 2, 600: 3, 905: 4 });
  });
});
