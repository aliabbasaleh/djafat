import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findEmoji } from '@djafat/tokens/scan';

const read = (...parts: string[]) => readFileSync(join(process.cwd(), 'src', ...parts), 'utf8');

describe('SPEC-029-01 — la connexion de la console admin', () => {
  it('SPEC-029-01-SC04 — pas de ligne d’aide sur la console admin', () => {
    expect(read('app', 'login', 'page.tsx')).not.toMatch(/HelpLine|whatsappHelpHref/);
  });

  it('SPEC-029-01-SC05 — aucun émoji dans la connexion ni dans « Confirmez avec votre code »', () => {
    for (const file of [
      ['app', 'login', 'page.tsx'],
      ['components', 'StepUp.tsx'],
    ]) {
      expect(findEmoji(read(...file))).toEqual([]);
    }
  });
});
