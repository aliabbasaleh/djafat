import { describe, expect, it } from 'vitest';
import { SUPPORT_EMAIL, callHref, callNumbers, supportLinks } from './support.js';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-02). Fictitious numbers.

const ORDER = '+23566000000';
const CALL = '+23530000000';

describe('SPEC-051-02 — joindre DJAFAT depuis chaque application', () => {
  it('SPEC-051-02-SC01 — WhatsApp au numéro des commandes, l’appel au numéro d’appel', () => {
    expect(supportLinks({ order: ORDER, call: CALL })).toEqual({
      whatsapp: 'https://wa.me/23566000000',
      call: 'tel:+23530000000',
    });
  });

  it('SPEC-051-02-SC01 — sans numéro d’appel, on appelle le numéro des commandes', () => {
    expect(supportLinks({ order: ORDER, call: '' }).call).toBe('tel:+23566000000');
    expect(supportLinks({ order: ORDER }).call).toBe('tel:+23566000000');
    expect(supportLinks({ order: ORDER, call: 'à remplir' }).call).toBe('tel:+23566000000');
  });

  it('SPEC-051-02-SC02 — aucun numéro : aucun lien', () => {
    expect(supportLinks({ order: '', call: '' })).toEqual({ whatsapp: null, call: null });
    expect(supportLinks({ order: undefined })).toEqual({ whatsapp: null, call: null });
  });

  it('SPEC-051-02-SC01 — le message est écrit d’avance dans WhatsApp, jamais sans numéro', () => {
    expect(supportLinks({ order: ORDER }, 'Bonjour DJAFAT').whatsapp).toBe(
      'https://wa.me/23566000000?text=Bonjour%20DJAFAT',
    );
    expect(supportLinks({ order: '' }, 'Bonjour DJAFAT').whatsapp).toBeNull();
  });

  it('SPEC-051-02-SC03 — les deux numéros prennent les appels : celui des appels d’abord, puis celui de WhatsApp', () => {
    expect(callNumbers({ order: ORDER, call: CALL })).toEqual([
      { href: 'tel:+23530000000', text: '+235 30 00 00 00' },
      { href: 'tel:+23566000000', text: '+235 66 00 00 00' },
    ]);
  });

  it('SPEC-051-02-SC03 — un numéro donné deux fois, absent ou mal écrit ne compte qu’une fois, ou pas', () => {
    const one = [{ href: 'tel:+23566000000', text: '+235 66 00 00 00' }];
    expect(callNumbers({ order: ORDER, call: '+235 66 00 00 00' })).toEqual(one);
    expect(callNumbers({ order: ORDER, call: '' })).toEqual(one);
    expect(callNumbers({ order: ORDER, call: 'à remplir' })).toEqual(one);
    expect(callNumbers({ order: '', call: '' })).toEqual([]);
  });

  it('SPEC-051-02-SC03 — l’adresse e-mail est une adresse qui s’écrit telle quelle dans un lien', () => {
    expect(SUPPORT_EMAIL).toMatch(/^[a-z0-9.]+@[a-z0-9-]+(\.[a-z]{2,})+$/);
  });

  it('callHref — les espaces, points et tirets s’enlèvent ; un numéro mal écrit compte comme absent', () => {
    expect(callHref('+235 66-00.00 00')).toBe('tel:+23566000000');
    expect(callHref('12')).toBeNull();
    expect(callHref(null)).toBeNull();
  });
});
