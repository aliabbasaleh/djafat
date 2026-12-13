import { describe, expect, it } from 'vitest';
import type { CourierCashStatus } from '@djafat/sdk';
import { BLOCKED_TITLE, SEND_INSTRUCTION, gainsCashCard, homeCashBanner } from './cash';

// FEAT-035 — docs/features/FEAT-035-argent-du-pilote (SPEC-035-04).

const xaf = (minor: string) => ({ minor, currency: 'XAF' });
const cash = (held: string, ceiling: string, blocked = false): CourierCashStatus => ({
  held: xaf(held),
  ceiling: xaf(ceiling),
  blocked,
});
const flat = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ');

describe('SPEC-035-04 — l’Accueil', () => {
  it('SPEC-035-04-SC01 — bloqué : la bande dit le montant, le plafond et la consigne', () => {
    const banner = homeCashBanner(cash('11000', '8000', true));
    expect(banner?.kind).toBe('blocked');
    if (banner?.kind !== 'blocked') return;
    expect(banner.title).toBe('Vous ne recevez plus d’offres');
    expect(flat(banner.text)).toBe(
      `Vous avez 11 000 FCFA d’espèces sur vous (plafond 8 000 FCFA). ${SEND_INSTRUCTION}`,
    );
    expect(banner.action).toBe('Voir mes gains');
  });

  it('SPEC-035-04-SC02 — proche du plafond : la ligne, pas la bande', () => {
    const banner = homeCashBanner(cash('7000', '8000'));
    expect(banner?.kind).toBe('near');
    expect(flat(banner?.kind === 'near' ? banner.text : '')).toBe(
      'Bientôt au plafond d’espèces : 7 000 FCFA sur 8 000 FCFA. Pensez à les envoyer à DJAFAT.',
    );
  });

  it('SPEC-035-04-SC03 — rien sous 80 %, rien sans plafond, rien sur une lecture manquée', () => {
    expect(homeCashBanner(cash('4000', '8000'))).toBeNull();
    expect(homeCashBanner(cash('6399', '8000'))).toBeNull();
    expect(homeCashBanner(cash('50000', '0'))).toBeNull();
    expect(homeCashBanner(null)).toBeNull();
  });

  it('SPEC-035-04 R5 — la consigne ne donne aucun numéro', () => {
    expect(SEND_INSTRUCTION).not.toMatch(/\d/);
  });
});

describe('SPEC-035-04 — Gains', () => {
  it('SPEC-035-04-SC04 — bloqué : barre pleine, rouge, « bloqué » entendu', () => {
    const card = gainsCashCard(cash('11000', '8000', true));
    expect(card).toMatchObject({
      title: 'Espèces sur vous',
      blockedLine: BLOCKED_TITLE,
      percent: 100,
      tone: 'danger',
      instruction: SEND_INSTRUCTION,
    });
    expect(flat(card?.amount)).toBe('11 000 FCFA');
    expect(flat(card?.ceiling)).toBe('Plafond : 8 000 FCFA');
    expect(flat(card?.a11y)).toBe('11 000 FCFA sur un plafond de 8 000 FCFA, bloqué');
  });

  it('SPEC-035-04-SC04 — proche : orange à 87 % ; loin : gris à 25 %', () => {
    expect(gainsCashCard(cash('7000', '8000'))).toMatchObject({
      percent: 87,
      tone: 'warning',
      blockedLine: null,
    });
    expect(gainsCashCard(cash('2000', '8000'))).toMatchObject({ percent: 25, tone: 'neutral' });
    expect(flat(gainsCashCard(cash('2000', '8000'))?.a11y)).toBe(
      '2 000 FCFA sur un plafond de 8 000 FCFA',
    );
  });

  it('SPEC-035-04-SC04 — sans plafond : ni barre ni « Plafond » ; sans espèces : pas de carte', () => {
    expect(gainsCashCard(cash('3000', '0'))).toMatchObject({
      percent: null,
      ceiling: null,
      tone: 'neutral',
    });
    expect(gainsCashCard(cash('0', '8000'))).toBeNull();
    expect(gainsCashCard(null)).toBeNull();
  });
});
