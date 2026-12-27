import { readFileSync } from 'node:fs';
import type { Route } from 'next';
import { describe, expect, it } from 'vitest';

const web = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

/**
 * FEAT-045 (SPEC-045-04 R4, audit FE-07): a guard on the typecheck itself. The site's links are
 * checked against its pages only when Next's route types are loaded (`next typegen`, then `tsc`):
 * were they ever left out again, `Route` would accept any text, the directive below would find no
 * error, and the typecheck would fail on it.
 */
describe('SPEC-045-04 — les liens du site sont vérifiés', () => {
  it('SPEC-045-04-SC02 — `/nope` n’est pas un lien du site ; `/restaurants` l’est', () => {
    const page: Route = '/restaurants';
    // @ts-expect-error — no page answers `/nope`.
    const unknown: Route = '/nope';
    expect([page, unknown]).toEqual(['/restaurants', '/nope']);
  });
});

describe('SPEC-045-04 R1, R2 — la vérification des types charge les types des routes', () => {
  it('SPEC-045-04-SC01 — `.next` n’est plus exclu ; le script efface `.next/types`, lance `next typegen`, puis `tsc`', () => {
    const tsconfig = JSON.parse(web('tsconfig.json')) as { include: string[]; exclude: string[] };
    expect(tsconfig.include).toContain('.next/types/**/*.ts');
    expect(tsconfig.exclude).toEqual(['node_modules']);

    const { scripts } = JSON.parse(web('package.json')) as { scripts: Record<string, string> };
    const steps = (scripts['typecheck'] ?? '').split('&&').map((step) => step.trim());
    expect(steps).toHaveLength(3);
    expect(steps[0]).toMatch(/rmSync\('\.next\/types'/);
    expect(steps[1]).toBe('next typegen');
    expect(steps[2]).toBe('tsc -p tsconfig.json --noEmit');
  });
});
