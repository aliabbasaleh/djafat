// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SUPPORT_EMAIL } from '@djafat/sdk';
import { FOOTER_LINKS } from './SiteFooter';

// Fictitious numbers; the real ones are the site's settings.
vi.hoisted(() => {
  process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] = '+23566000000';
  process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'] = '+23530000000';
});

/** The five information pages (FEAT-053, SPEC-053-01), each with its subject. */
const ROUTES = [
  '/conditions',
  '/confidentialite',
  '/accessibilite',
  '/a-propos',
  '/contact',
] as const;
const LEGAL = ['/conditions', '/confidentialite'] as const;
type InfoRoute = (typeof ROUTES)[number];
const pages = {} as Record<InfoRoute, ComponentType>;

beforeAll(async () => {
  pages['/conditions'] = (await import('@/app/conditions/page')).default;
  pages['/confidentialite'] = (await import('@/app/confidentialite/page')).default;
  pages['/accessibilite'] = (await import('@/app/accessibilite/page')).default;
  pages['/a-propos'] = (await import('@/app/a-propos/page')).default;
  pages['/contact'] = (await import('@/app/contact/page')).default;
});

function show(route: InfoRoute): HTMLElement {
  const Page = pages[route];
  return render(<Page />).container;
}

/** The words as they are read: each block on its line, so that two blocks never stick together. */
const blocksOf = (root: HTMLElement) =>
  [...root.querySelectorAll('h1, h2, h3, p, li:not(:has(p, h3)), dd')]
    .filter((node) => !node.closest('nav'))
    .map((node) => node.textContent ?? '');
const textOf = (root: HTMLElement) => blocksOf(root).join('\n');
const hrefs = (root: ParentNode, selector = 'a') =>
  [...root.querySelectorAll(selector)].map((a) => a.getAttribute('href') ?? '');

describe('SPEC-053-01 — les pages d’information du site', () => {
  it.each(ROUTES)('%s — un titre de page, des titres dans l’ordre, des ancres uniques', (route) => {
    const root = show(route);
    const levels = [...root.querySelectorAll('h1, h2, h3')].map((h) => Number(h.tagName[1]));
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level - levels[i]!).toBeLessThanOrEqual(1));
    const ids = [...root.querySelectorAll('[id]')].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('SPEC-053-01-SC01 — les numéros et le lieu sont sur « Contact » seulement ; l’e-mail aussi à « Vos droits »', () => {
    const where = (found: (root: HTMLElement) => boolean) =>
      ROUTES.filter((route) => found(show(route)));
    expect(where((root) => hrefs(root).some((href) => /^tel:|wa\.me/.test(href)))).toEqual([
      '/contact',
    ]);
    expect(where((root) => hrefs(root).some((href) => href.startsWith('mailto:')))).toEqual([
      '/confidentialite',
      '/contact',
    ]);
    expect(hrefs(show('/confidentialite'), '#droits a')).toEqual([`mailto:${SUPPORT_EMAIL}`]);

    const root = show('/contact');
    const ways = ['telephone', 'whatsapp', 'email'].map((id) =>
      [...root.querySelectorAll(`#${id} a`)].map((a) => [a.textContent, a.getAttribute('href')]),
    );
    expect(ways).toEqual([
      [
        ['+235 30 00 00 00', 'tel:+23530000000'],
        ['+235 66 00 00 00', 'tel:+23566000000'],
      ],
      [['+235 66 00 00 00', 'https://wa.me/23566000000']],
      [[SUPPORT_EMAIL, `mailto:${SUPPORT_EMAIL}`]],
    ]);
  });

  it('SPEC-053-01-SC02 — aucune phrase de plus de cinq mots n’est écrite deux fois', () => {
    const seen = new Map<string, string>();
    const twice: string[] = [];
    for (const route of ROUTES) {
      const sentences = blocksOf(show(route))
        .flatMap((block) => block.split(/(?<=[.?!])\s+/))
        .map((sentence) => sentence.trim().toLowerCase())
        .filter((sentence) => sentence.split(/\s+/).length > 5);
      for (const sentence of sentences) {
        const first = seen.get(sentence);
        if (first) twice.push(`${first} et ${route} : ${sentence}`);
        seen.set(sentence, route);
      }
    }
    expect(seen.size).toBeGreaterThan(100);
    expect(twice).toEqual([]);
  });

  it('SPEC-053-01-SC03, SPEC-045-01 R1 — le site parle aux clients : rien pour les livreurs ni les restaurants, ni article, ni lien', () => {
    for (const route of LEGAL) {
      expect(textOf(show(route))).not.toMatch(
        /carte grise|commission|en ligne|hors ligne|vos courses|votre restaurant|vos papiers/i,
      );
    }
    for (const route of ROUTES) {
      const root = show(route);
      expect(textOf(root)).not.toMatch(
        /devenir livreur|inscri(re|vez) (mon|votre) restaurant|rejoignez/i,
      );
      expect(hrefs(root).filter((href) => /livreur\.|resto\.|admin\./.test(href))).toEqual([]);
    }
  });

  it.each(LEGAL)(
    'SPEC-053-01-SC04 — %s : datée ; le sommaire mène à chaque article, dans l’ordre, numéroté, et chacun commence par sa règle',
    (route) => {
      const root = show(route);
      expect(textOf(root)).toMatch(/Version du \d{1,2}(er)? [a-zûé]+ 20\d\d/);
      const sections = [...root.querySelectorAll<HTMLElement>('section[id]')];
      expect(sections.length).toBeGreaterThan(7);
      const contents = [...root.querySelectorAll('details nav[aria-label="Sommaire"]')];
      expect(contents).toHaveLength(1);
      const links = [...contents[0]!.querySelectorAll('a')];
      expect(links.map((a) => a.getAttribute('href'))).toEqual(sections.map((s) => `#${s.id}`));
      expect(sections.map((s) => s.querySelector('h2')?.textContent)).toEqual(
        links.map((a, i) => `${i + 1} ${a.textContent}`),
      );
      for (const section of sections) {
        expect(section.querySelector('h2 + p')?.textContent, section.id).toMatch(/\S.*\.$/);
      }
    },
  );

  it('chaque lien d’une page vers un article, le sien ou celui d’une autre page, trouve son article', () => {
    const anchors = Object.fromEntries(
      ROUTES.map((route) => [route, [...show(route).querySelectorAll('[id]')].map((n) => n.id)]),
    );
    const broken = ROUTES.flatMap((route) =>
      hrefs(show(route))
        .filter((href) => /^[/#]/.test(href))
        .filter((href) => {
          const [path, hash] = href.split('#');
          const target = path === '' ? route : path!;
          return !(target in anchors) || (hash !== undefined && !anchors[target]!.includes(hash));
        })
        .map((href) => `${route} -> ${href}`),
    );
    expect(broken).toEqual([]);
  });

  it('SPEC-053-01-SC07 — le même dessin : un titre, une phrase, une colonne de cartes titrées ; aucune liste des cinq pages', () => {
    for (const route of ROUTES) {
      const root = show(route);
      const title = root.querySelector('main > header h1')!;
      expect(title.textContent).toBe(FOOTER_LINKS.find((l) => l.href === route)!.label);
      expect(title.nextElementSibling?.querySelector('p')?.textContent).toMatch(/\S.*\.$/);
      expect(root.querySelector('aside, img'), route).toBeNull();
      // The footer leads to the other pages; only a text with articles has a contents.
      expect(
        [...root.querySelectorAll('nav')].map((nav) => nav.getAttribute('aria-label')),
      ).toEqual((LEGAL as readonly string[]).includes(route) ? ['Sommaire'] : []);
    }
  });

  it('SPEC-053-01-SC08 — « Contact » : quatre cartes et rien d’autre ; l’adresse en dernier, le nom seul, sans dessin ni lien', () => {
    const root = show('/contact');
    expect([...root.querySelectorAll('h2, h3')].map((h) => h.textContent?.trim())).toEqual([
      'Une commande en cours',
      'Une question, une réclamation',
      'Un document, vos données',
      'N’Djamena, Tchad',
    ]);
    const cards = screen.getAllByRole('listitem');
    expect(cards).toHaveLength(4);
    const address = cards[3]!;
    expect(address.querySelector('p, a, button')).toBeNull();
    expect(address.querySelectorAll('svg')).toHaveLength(1); // the card's icon
    // One short sentence on each of the others.
    for (const card of cards.slice(0, 3)) expect(card.querySelectorAll('p')).toHaveLength(1);
  });

  it('SPEC-053-01-SC08 — « À propos » : DJAFAT, pourquoi, mission, vision, puis les valeurs ; ni photo, ni lien, ni bouton', () => {
    const root = show('/a-propos');
    const titles = [...root.querySelectorAll('h2, h3')].map((h) => h.textContent?.trim());
    expect(titles.slice(0, 5)).toEqual([
      'DJAFAT, c’est quoi\u00a0?',
      'Pourquoi DJAFAT existe',
      'Notre mission',
      'Notre vision',
      'Nos valeurs',
    ]);
    expect(titles.slice(5)).toHaveLength(4);
    expect(hrefs(root)).toEqual([]);
    expect(root.querySelector('img, button')).toBeNull();
  });

  it('SPEC-053-01 R6 — « Accessibilité » dit un objectif et des limites, pas une conformité', () => {
    show('/accessibilite');
    expect(
      screen.getByRole('heading', { name: 'Les limites que nous connaissons' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Aucun organisme extérieur ne l’a encore contrôlé/)).toBeVisible();
    expect(screen.queryByText(/suit les règles WCAG|est conforme/)).toBeNull();
  });

  it('SPEC-053-01-SC05 — rien de provisoire ni d’inventé : ni loi numérotée, ni immatriculation, ni autre e-mail, ni horaires, ni texte à trous', () => {
    for (const route of ROUTES) {
      const text = textOf(show(route)).replaceAll(SUPPORT_EMAIL, '');
      expect(text).not.toMatch(/provisoire|à valider|avant l’ouverture|sera publié|seront publié/i);
      expect(text).not.toMatch(/\b(loi|décret|ordonnance)\s+(n\s?[°o]\s*)?\d/i);
      expect(text).not.toMatch(/RCCM|\bNIF\b|@|\b\d{1,2}\s?h(\d\d)?\b/);
      expect(text).not.toMatch(/à compléter|\bXX+|lorem|\[[^\]]*\]/i);
    }
  });

  it('les espaces du français : « : ; ? ! » ne passent jamais seuls à la ligne, ni les guillemets', () => {
    const loose = ROUTES.flatMap((route) =>
      [...textOf(show(route)).matchAll(/.{0,30}(?: [:;?!»]|« ).{0,10}/g)].map(
        (found) => `${route} : ${found[0]}`,
      ),
    );
    expect(loose).toEqual([]);
  });
});
