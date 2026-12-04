import { describe, expect, it } from 'vitest';
import { brandIcons, optimizedImageUrl } from './metadata.js';

describe('brandIcons', () => {
  it("SPEC-025-02-SC07 — icône d'onglet (48 px) et d'écran d'accueil (256 px) produites à partir de djafat/icon.png", () => {
    expect(brandIcons({ src: '/_next/static/media/icon.0a1b2c.png' })).toEqual({
      icon: [
        {
          url: '/_next/image?url=%2F_next%2Fstatic%2Fmedia%2Ficon.0a1b2c.png&w=48&q=75',
          sizes: '48x48',
        },
      ],
      apple: [
        {
          url: '/_next/image?url=%2F_next%2Fstatic%2Fmedia%2Ficon.0a1b2c.png&w=256&q=75',
          sizes: '256x256',
        },
      ],
    });
  });

  it('accepte aussi une adresse simple', () => {
    expect(brandIcons('/icon.png').icon[0]?.url).toBe('/_next/image?url=%2Ficon.png&w=48&q=75');
    expect(optimizedImageUrl('/a b.png', 32, 60)).toBe('/_next/image?url=%2Fa%20b.png&w=32&q=60');
  });
});
