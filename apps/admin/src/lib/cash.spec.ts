import { describe, expect, it } from 'vitest';
import { cashCell } from './cash';

// FEAT-035 — docs/features/FEAT-035-argent-du-pilote (SPEC-035-03).

const xaf = (minor: string) => ({ minor, currency: 'XAF' });
const flat = (s: string) => s.replace(/\s/g, ' ');

describe('SPEC-035-03 — la colonne « Espèces »', () => {
  it('SPEC-035-03-SC01 — un livreur bloqué : détenu / plafond, niveau « blocked », dit en mots', () => {
    const cell = cashCell({ held: xaf('11000'), ceiling: xaf('8000'), blocked: true });
    expect(flat(cell.text)).toBe('11 000 / 8 000 FCFA');
    expect(cell.level).toBe('blocked');
    expect(cell.spoken).toBe('bloqué, ne reçoit plus d’offres');
  });

  it('SPEC-035-03-SC02 — proche dès 80 %, normal en dessous, détenu seul sans plafond', () => {
    expect(cashCell({ held: xaf('6400'), ceiling: xaf('8000'), blocked: false }).level).toBe(
      'near',
    );
    expect(cashCell({ held: xaf('6400'), ceiling: xaf('8000'), blocked: false }).spoken).toBe(
      'proche du plafond',
    );
    expect(cashCell({ held: xaf('6399'), ceiling: xaf('8000'), blocked: false })).toMatchObject({
      level: 'ok',
      spoken: null,
    });
    expect(flat(cashCell({ held: xaf('4500'), ceiling: xaf('0'), blocked: false }).text)).toBe(
      '4 500 FCFA',
    );
  });

  it('SPEC-035-03-SC03 — lecture impossible : « — »', () => {
    expect(cashCell(null)).toEqual({ text: '—', level: 'unknown', spoken: null });
  });
});
