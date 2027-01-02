import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findEmoji } from '@djafat/tokens/scan';

const read = (...parts: string[]) => readFileSync(join(process.cwd(), ...parts), 'utf8');

describe('SPEC-029-01 — la connexion de l’application livreur', () => {
  it('SPEC-029-01-SC05 — aucun émoji dans la connexion et ses éléments', () => {
    for (const file of [
      ['app', '(auth)', 'login.tsx'],
      ['components', 'AuthFrame.tsx'],
      ['components', 'PasswordBox.tsx'],
      ['components', 'CodeBoxes.tsx'],
      ['components', 'FormBits.tsx'],
    ]) {
      expect({ file: file.join('/'), emoji: findEmoji(read(...file)) }).toEqual({
        file: file.join('/'),
        emoji: [],
      });
    }
  });

  it('SPEC-029-01 R4 — la ligne d’aide lit le numéro des commandes de la construction', () => {
    expect(read('lib', 'api.ts')).toMatch(/whatsappHelpHref\(/);
    expect(read('app.config.ts')).toMatch(
      /orderNumber: process\.env\['EXPO_PUBLIC_DJAFAT_ORDER_NUMBER'\]/,
    );
  });
});
