import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findEmoji } from '@djafat/tokens/scan';

const SRC = join(process.cwd(), 'src');
const SCREENS = [
  'app/compte/page.tsx',
  'components/account/LoginPanel.tsx',
  'components/account/RegisterPanel.tsx',
  'components/account/CodeStep.tsx',
  'components/account/PasswordField.tsx',
  'components/account/AccountTypeChoice.tsx',
  'components/account/SignupDone.tsx',
  'components/account/NeighbourhoodField.tsx',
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
