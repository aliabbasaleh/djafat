import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findEmoji } from '@djafat/tokens/scan';

const login = readFileSync(join(process.cwd(), 'src', 'app', 'login', 'page.tsx'), 'utf8');

describe('SPEC-029-01 — la connexion de la console restaurant', () => {
  it('SPEC-029-01 R4 — la ligne d’aide, avec le numéro des commandes', () => {
    expect(login).toMatch(/<HelpLine href=\{HELP_HREF\} \/>/);
    expect(login).toMatch(/whatsappHelpHref\(process\.env\['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'\]\)/);
  });

  it('SPEC-029-01-SC05 — aucun émoji dans la connexion', () => {
    expect(findEmoji(login)).toEqual([]);
  });
});
