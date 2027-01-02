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

/** FEAT-048: the console's sign-up and « … avec ce compte », and the pieces they are made of. */
const SIGNUP_SOURCES = [
  ['app', 'signup', 'page.tsx'],
  ['components', 'AccountFields.tsx'],
  ['components', 'BecomeRestaurant.tsx'],
  ['components', 'EmailCodeStep.tsx'],
  ['components', 'OfflineBanner.tsx'],
  ['components', 'RestaurantCreated.tsx'],
  ['components', 'RestaurantDetailsFields.tsx'],
  ['lib', 'signup.ts'],
].map((path) => ({
  name: path.join('/'),
  text: readFileSync(join(process.cwd(), 'src', ...path), 'utf8'),
}));

describe('SPEC-048-01 — l’inscription dans la console', () => {
  it('SPEC-048-01-SC08, SPEC-053-02-SC03 — la connexion et l’inscription restent dans la console, sauf l’aide ; les deux textes s’ouvrent dans un autre onglet', () => {
    expect(login).toMatch(/switcher=\{\{ signin: LOGIN_PATH, signup: SIGNUP_PATH \}\}/);
    for (const { name, text } of [{ name: 'login', text: login }, ...SIGNUP_SOURCES]) {
      expect(text, name).not.toMatch(/inscription=|signupUrl|RESTAURANT_SIGNUP_URL|\/compte\b/);
      expect(text, name).not.toMatch(/https?:\/\//);
    }
    const leaving = SIGNUP_SOURCES.filter(({ text }) => /target="_blank"/.test(text));
    expect(leaving.map(({ name }) => name)).toEqual(['components/RestaurantDetailsFields.tsx']);
    const opened = [...(leaving[0]?.text ?? '').matchAll(/href=\{(\w+)\} target="_blank"/g)];
    expect(opened.map(([, path]) => path)).toEqual(['TERMS_PATH', 'PRIVACY_PATH']);
  });

  it('SPEC-048-01 (UI), SPEC-042-04-SC03 — aucun émoji dans l’inscription, « Compte restaurant créé » compris', () => {
    expect(SIGNUP_SOURCES.filter(({ text }) => findEmoji(text).length > 0)).toEqual([]);
  });
});
