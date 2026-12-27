import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findEmoji } from '@djafat/tokens/scan';

const SRC = join(process.cwd(), 'src');
const SCREENS = [
  'app/compte/page.tsx',
  'components/account/LoginPanel.tsx',
  'components/account/RegisterPanel.tsx',
  'components/account/CodeStep.tsx',
  'components/account/PasswordField.tsx',
];

describe('SPEC-029-01 — les écrans de connexion et d’inscription du site', () => {
  it('SPEC-029-01-SC05 — aucun émoji dans leurs sources', () => {
    for (const file of SCREENS) {
      expect({ file, emoji: findEmoji(readFileSync(join(SRC, file), 'utf8')) }).toEqual({
        file,
        emoji: [],
      });
    }
  });
});

/** The site's own sources: `src`, tests and their support (`src/test`) left out. */
function siteSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return path === join(SRC, 'test') ? [] : siteSources(path);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.spec\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

describe('SPEC-046-03 — le site sans formulaire de livreur', () => {
  it('SPEC-046-03-SC05 — ni `becomeCourier`, ni `validateCourierFields`, ni `VEHICLE_CHOICES`, ni « Votre activité »', () => {
    const files = siteSources(SRC);
    expect(files.length).toBeGreaterThan(50);
    const found = files.flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      return ['becomeCourier', 'validateCourierFields', 'VEHICLE_CHOICES', 'Votre activité']
        .filter((name) => text.includes(name))
        .map((name) => `${relative(SRC, file)} : ${name}`);
    });
    expect(found).toEqual([]);
  });
});

describe('SPEC-048-03 — le site sans formulaire de restaurant', () => {
  it('SPEC-048-03-SC04 — ni l’inscription d’un restaurant, ni ses mots, dans les sources du site', () => {
    const files = siteSources(SRC);
    expect(files.length).toBeGreaterThan(50);
    const found = files.flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      return [
        'registerRestaurant',
        'validateRestaurantFields',
        'restaurantSignupFields',
        'Compte restaurant créé',
        'Inscrire mon restaurant',
      ]
        .filter((name) => text.includes(name))
        .map((name) => `${relative(SRC, file)} : ${name}`);
    });
    expect(found).toEqual([]);
  });
});
