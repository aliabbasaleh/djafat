// @vitest-environment jsdom
import { render, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SUPPORT_EMAIL } from '@djafat/sdk';

// Fictitious numbers; the real ones are the site's settings.
vi.hoisted(() => {
  process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] = '+23566000000';
  process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'] = '+23530000000';
});

/** The four information pages (SPEC-031-03 R3): drafts that DJAFAT's specialists review (F-03). */
const ROUTES = ['/conditions', '/confidentialite', '/a-propos', '/contact'] as const;
type InfoRoute = (typeof ROUTES)[number];
const pages = {} as Record<InfoRoute, ComponentType>;

beforeAll(async () => {
  pages['/conditions'] = (await import('@/app/conditions/page')).default;
  pages['/confidentialite'] = (await import('@/app/confidentialite/page')).default;
  pages['/a-propos'] = (await import('@/app/a-propos/page')).default;
  pages['/contact'] = (await import('@/app/contact/page')).default;
});

function show(route: InfoRoute): HTMLElement {
  const Page = pages[route];
  return render(<Page />).container;
}

/** The words as they are read: each block on its line, so that two blocks never stick together. */
const textOf = (root: HTMLElement) =>
  [...root.querySelectorAll('h1, h2, h3, p, li')].map((node) => node.textContent ?? '').join('\n');

describe('SPEC-031-03 R3 — les textes de « Conditions », « Confidentialité », « À propos » et « Contact »', () => {
  it.each(ROUTES)('%s — un titre de page, des titres dans l’ordre, des ancres uniques', (route) => {
    const root = show(route);
    const levels = [...root.querySelectorAll('h1, h2, h3')].map((h) => Number(h.tagName[1]));
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level - levels[i]!).toBeLessThanOrEqual(1));
    const ids = [...root.querySelectorAll('[id]')].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(['/conditions', '/confidentialite'] as const)(
    '%s — provisoire et datée ; le sommaire mène à chaque article, dans l’ordre, numéroté',
    (route) => {
      const root = show(route);
      const text = textOf(root);
      expect(text).toContain(
        'Texte provisoire, à valider par DJAFAT avant l’ouverture du service.',
      );
      expect(text).toMatch(/Version du \d{1,2}(er)? [a-zûé]+ 20\d\d/);

      const links = [...root.querySelectorAll<HTMLAnchorElement>('details nav a')];
      const sections = [...root.querySelectorAll<HTMLElement>('section[id]')];
      expect(links.length).toBeGreaterThan(10);
      expect(links.map((a) => a.getAttribute('href'))).toEqual(sections.map((s) => `#${s.id}`));
      expect(sections.map((s) => s.querySelector('h2')?.textContent)).toEqual(
        links.map((a, i) => `${i + 1}. ${a.textContent}`),
      );
    },
  );

  it('chaque lien d’une page vers un article, le sien ou celui d’une autre page, trouve son article', () => {
    const anchors = Object.fromEntries(
      ROUTES.map((route) => [route, [...show(route).querySelectorAll('[id]')].map((n) => n.id)]),
    );
    const broken = ROUTES.flatMap((route) =>
      [...show(route).querySelectorAll('a')]
        .map((a) => a.getAttribute('href') ?? '')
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

  it('les conditions gardent l’article des livreurs et des restaurants, que leurs deux inscriptions font accepter', () => {
    const article = show('/conditions').querySelector<HTMLElement>('#livreurs-restaurants')!;
    for (const title of ['Pour tous', 'Les restaurants', 'Les livreurs']) {
      expect(within(article).getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    }
  });

  it('SPEC-045-01 R1 — aucune page n’invite à devenir livreur ou à inscrire un restaurant', () => {
    for (const route of ROUTES) {
      const root = show(route);
      expect(textOf(root)).not.toMatch(
        /devenir livreur|inscri(re|vez) (mon|votre) restaurant|rejoignez/i,
      );
      const out = [...root.querySelectorAll('a')]
        .map((a) => a.getAttribute('href') ?? '')
        .filter((href) => /livreur\.|resto\.|admin\./.test(href));
      expect(out).toEqual([]);
    }
  });

  it('« Contact » : WhatsApp, les deux numéros qui prennent les appels, puis l’e-mail', () => {
    const root = show('/contact');
    const ways = ['whatsapp', 'telephone', 'email'].map((id) =>
      [...root.querySelectorAll(`#${id} a`)].map((a) => [a.textContent, a.getAttribute('href')]),
    );
    expect(ways).toEqual([
      [['+235 66 00 00 00', 'https://wa.me/23566000000']],
      [
        ['+235 30 00 00 00', 'tel:+23530000000'],
        ['+235 66 00 00 00', 'tel:+23566000000'],
      ],
      [[SUPPORT_EMAIL, `mailto:${SUPPORT_EMAIL}`]],
    ]);
  });

  it.each([
    ['/conditions', 'contact'],
    ['/confidentialite', 'responsable'],
  ] as const)(
    '%s — les coordonnées sont écrites dans le texte, les mêmes que « Contact »',
    (route, id) => {
      const contact = [...show('/contact').querySelectorAll('#whatsapp a, #telephone a, #email a')];
      const written = [...show(route).querySelectorAll(`#${id} li a`)];
      const pairs = (links: Element[]) => links.map((a) => [a.textContent, a.getAttribute('href')]);
      expect(pairs(written)).toEqual(pairs(contact));
      expect(written[0]!.closest('ul')!.textContent).toContain('N’Djamena, Tchad');
    },
  );

  it('rien d’inventé ni d’oublié : ni loi numérotée, ni immatriculation, ni autre e-mail, ni horaires, ni texte à trous', () => {
    for (const route of ROUTES) {
      const text = textOf(show(route)).replaceAll(SUPPORT_EMAIL, '');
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
