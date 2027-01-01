import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { djafatAppUrl } from '@djafat/sdk';
import { termsNotice } from './terms';

const read = (...parts: string[]) => readFileSync(join(process.cwd(), ...parts), 'utf8');
const sentence = (act: 'signup' | 'order', siteUrl: string | null) =>
  termsNotice(act, siteUrl)
    .map((part) => part.text)
    .join('')
    .replace(/\s/g, ' ');

describe('SPEC-051-11 — accepter les conditions, dans l’application client', () => {
  it('SPEC-051-11-SC05 — la phrase du site, et ses deux textes à leur adresse sur le site', () => {
    const site = djafatAppUrl('https://api.djafat.td/v1', 'site');
    expect(sentence('signup', site)).toBe(
      'En créant votre compte, vous acceptez les Conditions d’utilisation. À lire aussi : Confidentialité.',
    );
    expect(sentence('order', site)).toBe(
      'En commandant, vous acceptez les Conditions d’utilisation. À lire aussi : Confidentialité.',
    );
    for (const act of ['signup', 'order'] as const) {
      expect(termsNotice(act, site).filter((part) => part.url)).toEqual([
        { text: 'Conditions d’utilisation', url: 'https://djafat.td/conditions' },
        { text: 'Confidentialité', url: 'https://djafat.td/confidentialite' },
      ]);
    }
  });

  it('SPEC-051-11-SC05 — juste sous « Créer mon compte » et juste sous « Commander »', () => {
    // From the button's label to the end of that button, then the line: nothing between them.
    expect(read('components', 'account', 'RegisterForm.tsx')).toMatch(
      /label="Créer mon compte"(?:(?!\/>)[\s\S])*\/>\s*<TermsNotice act="signup" \/>/,
    );
    expect(read('app', '(app)', 'cart.tsx')).toMatch(
      /label="Commander"(?:(?!\/>)[\s\S])*\/>\s*<View style=\{styles\.terms\}>\s*<TermsNotice act="order" \/>/,
    );
  });

  it('SPEC-051-11-SC06 — l’adresse du site inconnue : la même phrase, sans lien', () => {
    const site = djafatAppUrl('http://192.168.1.20:3001/v1', 'site');
    expect(site).toBeNull();
    expect(termsNotice('order', site).every((part) => part.url === null)).toBe(true);
    expect(sentence('order', site)).toBe(sentence('order', 'https://djafat.td'));
  });
});
