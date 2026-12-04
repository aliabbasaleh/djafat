import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tokens } from '@djafat/tokens';
import { contrastRatio, formatContrast } from '@djafat/tokens/scan';
import GaleriePage, { metadata } from './page.dev';

describe('/galerie (SPEC-025-05)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("SPEC-025-05-SC01 — en développement, les sections dans l'ordre, avec les contrastes du test", () => {
    vi.stubEnv('NODE_ENV', 'development');
    const html = renderToStaticMarkup(<GaleriePage />);
    const order = ['Couleurs', 'Texte', 'Icônes', 'Boutons', 'Champs', 'Logo et icône'];
    const positions = order.map((title) => html.indexOf(`>${title}</h2>`));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(html).toContain('5,81:1');
    expect(html).toContain('é è ê ë à â ç ô û ù ï î œ « » ’ É È À Ç Œ');
  });

  it('SPEC-025-05-SC03 — la galerie affiche le contraste que calcule la fonction du test', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const html = renderToStaticMarkup(<GaleriePage />);
    const navyOnOrange = formatContrast(
      contrastRatio(tokens.color.brand.onPrimary, tokens.color.brand.primary),
    );
    expect(navyOnOrange).toBe('5,81:1');
    expect(html).toContain(navyOnOrange);
  });

  it('SPEC-025-05-SC02 — en production, la page répond comme une page absente (404)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    let thrown: unknown;
    try {
      renderToStaticMarkup(<GaleriePage />);
    } catch (error) {
      thrown = error;
    }
    expect((thrown as { digest?: string } | undefined)?.digest).toMatch(/404/);
  });

  it('SPEC-025-05-SC04 — la page demande aux moteurs de recherche de ne pas l’indexer', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
