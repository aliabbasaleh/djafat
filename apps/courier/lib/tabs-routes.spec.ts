import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * FEAT-026 (SPEC-026-04): expo-router builds the navigation from the files — a screen is a tab
 * when it sits in `app/(app)/(tabs)/`, full screen when it sits beside that folder. These checks
 * read the routes the way the router does.
 */
const APP = join(process.cwd(), 'app', '(app)');
const read = (...parts: string[]) => readFileSync(join(APP, ...parts), 'utf8');

describe('les écrans de l’application livreur (FEAT-026)', () => {
  it('SPEC-026-04-SC01 — le groupe d’onglets : Accueil, Courses, Gains et Profil, dans cet ordre', () => {
    expect(readdirSync(join(APP, '(tabs)')).sort()).toEqual([
      '_layout.tsx',
      'earnings.tsx',
      'home.tsx',
      'profile.tsx',
      'trips.tsx',
    ]);
    const screens = [...read('(tabs)', '_layout.tsx').matchAll(/<Tabs\.Screen name="(\w+)"/g)];
    expect(screens.map((match) => match[1])).toEqual(['home', 'trips', 'earnings', 'profile']);
  });

  it('SPEC-026-04-SC08 — la livraison, les papiers, l’inscription à terminer et les textes (SPEC-053-02 R4) restent hors des onglets', () => {
    const fullScreen = readdirSync(APP).filter((name) => name.endsWith('.tsx'));
    expect(fullScreen.sort()).toEqual([
      '_layout.tsx',
      'delivery.tsx',
      'legal.tsx',
      'onboarding.tsx',
      'papers.tsx',
    ]);
  });

  it('SPEC-026-04-SC03 — Gains ne répète pas la liste des courses, qui est dans Courses', () => {
    expect(read('(tabs)', 'earnings.tsx')).not.toContain('Mes courses');
    expect(read('(tabs)', 'earnings.tsx')).not.toMatch(/deliveredAt/);
    expect(read('(tabs)', 'trips.tsx')).toContain('Mes courses');
  });
});
