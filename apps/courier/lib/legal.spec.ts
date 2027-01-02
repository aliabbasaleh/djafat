import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGAL, articleTexts, otherDoc, secondColumnFrom, typeset, type LegalDoc } from './legal';

/** FEAT-053 (SPEC-053-02): the couriers' two texts, in their application. */
const DOCS: readonly LegalDoc[] = ['terms', 'privacy'];
const read = (...parts: string[]) => readFileSync(join(process.cwd(), ...parts), 'utf8');
const allOf = (doc: LegalDoc) => LEGAL[doc].articles.flatMap(articleTexts);

describe('SPEC-053-02 — les conditions et la confidentialité du livreur', () => {
  it('SPEC-053-02-SC05 — elles parlent du métier : papiers, offres, course, espèces, gains, route', () => {
    const terms = allOf('terms').join('\n');
    for (const word of ['permis', 'offre', 'code', 'espèces', 'gains', 'casque'])
      expect(terms, word).toContain(word);
    const privacy = allOf('privacy').join('\n');
    for (const word of ['position', 'papiers', 'Mobile Money', 'client', 'restaurant'])
      expect(privacy, word).toContain(word);
  });

  it('SPEC-053-02-SC05 — rien pour les clients ni pour les restaurants, rien de provisoire', () => {
    for (const doc of DOCS) {
      const text = [LEGAL[doc].title, LEGAL[doc].lede, ...allOf(doc)].join('\n');
      expect(text, doc).not.toMatch(/panier|commission|votre menu|votre repas|vous commandez/i);
      expect(text, doc).not.toMatch(/provisoire|à valider|à compléter|sera publié/i);
    }
  });

  it('SPEC-053-02 R6 — un montant ou un délai que l’écran donne n’est pas recopié', () => {
    for (const doc of DOCS)
      expect(allOf(doc).join('\n'), doc).not.toMatch(/\d\s*(FCFA|%|secondes?|minutes?)/i);
  });

  it('SPEC-053-02 R6 — aucune phrase écrite deux fois, ni dans un texte ni dans l’autre', () => {
    const sentences = DOCS.flatMap(allOf)
      .flatMap((text) => text.split(/(?<=[.?!])\s+/))
      .filter((sentence) => sentence.split(' ').length > 4);
    expect(sentences.length).toBeGreaterThan(40);
    expect(sentences.filter((s, i) => sentences.indexOf(s) !== i)).toEqual([]);
  });

  it('SPEC-053-02-SC02 — « Profil » ouvre les deux textes parmi les écrans où une offre s’affiche', () => {
    const profile = read('app', '(app)', '(tabs)', 'profile.tsx');
    expect(profile).toMatch(/pathname: '\/legal'/);
    for (const doc of DOCS) expect(profile).toContain(`doc: '${doc}'`);
    expect(existsSync(join(process.cwd(), 'app', '(app)', 'legal.tsx'))).toBe(true);
    // The offer is drawn over the whole group (SPEC-033-03).
    expect(read('app', '(app)', '_layout.tsx')).toMatch(/<Stack [^>]*\/>\s*<OfferLayer \/>/);
  });

  it('SPEC-053-02 R1, R3 — sans session à /terms et /privacy ; l’inscription n’ouvre plus le site', () => {
    for (const doc of DOCS) expect(read('app', '(auth)', `${doc}.tsx`)).toContain(`doc="${doc}"`);
    const fields = read('components', 'CourierDetailsFields.tsx');
    expect(fields).toContain('href="/terms"');
    expect(fields).toContain('href="/privacy"');
    expect(fields).not.toMatch(/Linking/);
    expect(read('lib', 'api.ts')).not.toMatch(/djafatAppUrl|\/conditions/);
  });

  it('sur un grand écran, les deux colonnes se lisent dans l’ordre et se valent à un article près', () => {
    for (const doc of DOCS) {
      const { articles } = LEGAL[doc];
      const from = secondColumnFrom(articles);
      const length = (part: typeof articles) =>
        part.reduce((sum, article) => sum + 200 + articleTexts(article).join('').length, 0);
      const gap = Math.abs(length(articles.slice(0, from)) - length(articles.slice(from)));
      const tallest = Math.max(...articles.map((article) => length([article])));
      expect(from).toBeGreaterThan(0);
      expect(from).toBeLessThan(articles.length);
      expect(gap).toBeLessThanOrEqual(tallest);
    }
    expect(secondColumnFrom([{ title: 'Un', rule: 'Seul.' }])).toBeLessThanOrEqual(1);
  });

  it('les deux-points et les guillemets ne sont jamais seuls en bout de ligne', () => {
    expect(typeset('Lisez « Gains » : vite ?')).toBe(
      'Lisez «\u00a0Gains\u00a0»\u00a0: vite\u00a0?',
    );
    expect(DOCS.map(otherDoc)).toEqual(['privacy', 'terms']);
  });
});
