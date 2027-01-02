import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AUTH_ROOMY_FROM,
  AUTH_ROUTE_FROM,
  ROUTE_DRAW_CURVE,
  ROUTE_DRAW_MS,
  authLayout,
  routePath,
} from './auth-layout';

const kit = (file: string) =>
  readFileSync(join(process.cwd(), '..', '..', 'packages', 'ui', 'src', 'auth', file), 'utf8');

describe('SPEC-055-01 — la carte de l’application livreur, celle du kit', () => {
  it('SPEC-055-01-SC01 — au milieu et sur deux colonnes dès 600 px, en haut et sur une seule avant', () => {
    expect(authLayout(390)).toMatchObject({ centred: false, pairs: false, radius: 20 });
    expect(authLayout(599)).toEqual(authLayout(320));
    expect(authLayout(600)).toMatchObject({ centred: true, pairs: true, radius: 24 });
    expect(authLayout(1920)).toEqual(authLayout(600));
  });

  it('SPEC-055-01-SC01 — les mêmes largeurs et la même route que la feuille de style du kit', () => {
    const css = kit('Auth.module.css');
    expect(css).toMatch(new RegExp(`@media \\(min-width: ${AUTH_ROUTE_FROM}px\\) \\{\\s*\\.route`));
    expect(css).toMatch(
      new RegExp(`@media \\(min-width: ${AUTH_ROOMY_FROM}px\\) \\{\\s*\\.screen`),
    );
    // `padding: space-8 36px 28px`: 32, 36 and 28 px, as the kit.
    expect(authLayout(600).padding).toEqual([32, 36, 28]);
    expect(css).toMatch(/padding: calc\(var\(--djafat-space-8\) \* 1px\) 36px 28px;/);
    const points = (path: string) => path.match(/\d+/g);
    const drawn = /d="(M80 [^"]+)"/.exec(kit('AuthScreen.tsx'))?.[1] ?? '';
    expect(points(routePath(1000, 1000))).toEqual(points(drawn));
  });

  it('SPEC-055-01-SC04 — la route se dessine dans le même temps et au même rythme que celle du kit', () => {
    expect(kit('Auth.module.css')).toContain(
      `animation: djafat-route ${ROUTE_DRAW_MS}ms cubic-bezier(${ROUTE_DRAW_CURVE.join(', ')});`,
    );
  });
});
