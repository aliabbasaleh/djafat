import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * FEAT-041 (SPEC-041-04-SC01, FEAT-041-Q19): no emoji on a restaurant's page, a dish's page or
 * panel, the cart and the pieces they are made of — drawn icons only. Comments may quote one.
 */
const SRC = fileURLToPath(new URL('..', import.meta.url));
const SCOPE = [
  'app/restaurants/[slug]',
  'app/panier',
  'components/menu',
  'components/cart',
  'components/ProductOptionsForm.tsx',
  'components/CartIndicator.tsx',
];

function sources(path: string): string[] {
  if (statSync(path).isFile()) return /\.(tsx?|css)$/.test(path) ? [path] : [];
  return readdirSync(path).flatMap((name) => sources(join(path, name)));
}

/** The code without its comments (`/* … *\/`, `{/* … *\/}`, `// …`). */
function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

describe('site-emoji — aucun émoji sur la page d’un restaurant et le panier (FEAT-041)', () => {
  it('SPEC-041-04-SC01 — aucun émoji hors commentaires dans les fichiers de ces pages', () => {
    const files = SCOPE.flatMap((path) => sources(join(SRC, path))).filter(
      (file) => !/\.spec\.tsx?$/.test(file),
    );
    expect(files.length).toBeGreaterThan(20);
    const found = files.flatMap((file) => {
      const emoji = withoutComments(readFileSync(file, 'utf8')).match(
        /\p{Extended_Pictographic}/gu,
      );
      return emoji ? [`${relative(SRC, file)}: ${emoji.join(' ')}`] : [];
    });
    expect(found).toEqual([]);
  });
});
