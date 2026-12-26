import { describe, expect, it } from 'vitest';
import { callHref, orderHelpLinks, spacedPhone } from './support-contact';

/** FEAT-042 (SPEC-042-01 R2): the help of an order — DJAFAT's WhatsApp and phone, as on « Contact ». */

const NUMBERS = { order: '+23566868973', call: '+23522510000' };

describe('support-contact — l’aide d’une commande (FEAT-042)', () => {
  it('SPEC-042-01-SC05 — WhatsApp avec le code de la commande, et l’appel', () => {
    const links = orderHelpLinks('DJF-9BE21D2826', NUMBERS);
    expect(links.whatsapp).toBe(
      `https://wa.me/23566868973?text=${encodeURIComponent(
        'Bonjour DJAFAT, j’ai un problème avec ma commande DJF-9BE21D2826.',
      )}`,
    );
    expect(links.call).toBe('tel:+23522510000');
  });

  it('SPEC-042-01-SC05 — le message ne porte que le code de la commande (FEAT-042-Q09)', () => {
    const text = decodeURIComponent(
      new URL(orderHelpLinks('DJF-1001', NUMBERS).whatsapp ?? '').searchParams.get('text') ?? '',
    );
    expect(text).toContain('DJF-1001');
    expect(text.match(/\d{4,6}/g)).toEqual(['1001']);
  });

  it('SPEC-042-01-SC06 — sans numéro, aucun lien ; un numéro mal écrit compte comme absent', () => {
    expect(orderHelpLinks('DJF-1001', { order: '', call: '' })).toEqual({
      whatsapp: null,
      call: null,
    });
    expect(orderHelpLinks('DJF-1001', { order: 'pas un numéro', call: '' }).whatsapp).toBeNull();
  });

  it('SPEC-042-01-SC06 — un seul numéro : un seul lien', () => {
    expect(orderHelpLinks('DJF-1001', { order: '', call: '+235 22 51 00 00' })).toEqual({
      whatsapp: null,
      call: 'tel:+23522510000',
    });
  });

  it('les numéros s’écrivent comme on les lit (page Contact, inchangée)', () => {
    expect(spacedPhone('+23566868973')).toBe('+235 66 86 89 73');
    expect(spacedPhone('+33612345678')).toBe('+33612345678');
  });
});

describe('callHref — « Appeler » seulement pour un numéro qui se lit (revue FEAT-042 n° 12)', () => {
  it('SPEC-042-01-SC06 — un numéro mal écrit est traité comme absent', () => {
    expect(callHref('+235 66 86 89 73')).toBe('tel:+23566868973');
    expect(callHref('66868973')).toBe('tel:66868973');
    expect(callHref('')).toBeNull();
    expect(callHref('à remplir')).toBeNull();
    expect(callHref('12')).toBeNull();
  });
});
