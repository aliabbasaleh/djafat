import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRIVACY_PATH, TERMS_PATH } from './signup';

/** FEAT-053 (SPEC-053-02): the restaurants' two texts, in their console, and « Support ». */
const source = (...parts: string[]) =>
  readFileSync(join(process.cwd(), 'src', ...parts), 'utf8').replace(/\s+/g, ' ');
/** What is read: without the comments for the developers. */
const words = (text: string) => text.replace(/\/\*.*?\*\//g, ' ');

const TEXTS = [
  ['conditions', words(source('app', 'terms', 'page.tsx'))],
  ['confidentialité', words(source('app', 'privacy', 'page.tsx'))],
] as const;
const [[, terms], [, privacy]] = TEXTS;
const support = words(source('app', 'restaurant', 'support', 'page.tsx'));

describe('SPEC-053-02 — les conditions et la confidentialité du restaurant', () => {
  it('SPEC-053-02-SC05 — elles parlent du métier : dossier, menu, commandes, hygiène, argent, équipe', () => {
    for (const title of [
      'Ouvrir votre restaurant',
      'Votre menu',
      'Les commandes',
      'La cuisine et l’emballage',
      'Votre argent',
      'Votre équipe',
    ])
      expect(terms, title).toContain(`title: '${title}'`);
    for (const word of ['registre', 'Mobile Money', 'publique', 'livreur', 'client'])
      expect(privacy, word).toContain(word);
  });

  it.each(TEXTS)(
    'SPEC-053-02-SC05 — %s : rien pour les clients ou les livreurs, rien de provisoire',
    (_, text) => {
      expect(text).not.toMatch(
        /votre panier|votre repas|vous commandez|vos courses|casque|carte grise/i,
      );
      expect(text).not.toMatch(/provisoire|à valider|à compléter|sera publié/i);
    },
  );

  it('SPEC-053-02-SC04 — « Support » part du cas : appeler, WhatsApp, e-mail, puis les deux textes', () => {
    const order = ['Une commande en cours', 'Une question', 'Un document'].map((title) =>
      support.indexOf(`title="${title}"`),
    );
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(support).toMatch(/TERMS_PATH.*PRIVACY_PATH/);
    expect(support).toMatch(/target="_blank" rel="noopener"/);
  });

  it('SPEC-053-02-SC03 — les deux textes ont leur adresse dans la console', () => {
    expect([TERMS_PATH, PRIVACY_PATH]).toEqual(['/terms', '/privacy']);
    expect(source('lib', 'api.ts')).not.toMatch(/djafatAppUrl|\/conditions/);
  });
});
