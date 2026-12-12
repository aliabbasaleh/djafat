import { describe, expect, it } from 'vitest';
import {
  BEFORE_PICKUP_PROBLEM,
  canDeclareFailure,
  PROBLEM_REASONS,
  problemReason,
} from './problems';

// FEAT-033 — docs/features/FEAT-033-application-livreur (SPEC-033-05: « Signaler un problème »).

describe('SPEC-033-05 — signaler un problème', () => {
  it('SPEC-033-05-SC01 — sans choix, « Autre » vide, puis 501 caractères : le message, rien ne part', () => {
    expect(PROBLEM_REASONS).toEqual(['Client injoignable', 'Adresse introuvable', 'Autre']);
    expect(problemReason(null, '')).toEqual({ error: 'Choisissez une raison.' });
    expect(problemReason('Autre', '')).toEqual({ error: 'Précisez la raison.' });
    expect(problemReason('Autre', '   ')).toEqual({ error: 'Précisez la raison.' });
    expect(problemReason('Autre', 'x'.repeat(501))).toEqual({ error: '500 caractères au plus.' });
    expect(problemReason('Autre', 'x'.repeat(500))).toEqual({ reason: 'x'.repeat(500) });
  });

  it('SPEC-033-05-SC04 — avant la récupération : pas d’échec possible, la fenêtre le dit', () => {
    expect(canDeclareFailure('courier_accepted')).toBe(false);
    expect(canDeclareFailure('pickup_in_progress')).toBe(true);
    expect(canDeclareFailure('picked_up')).toBe(true);
    expect(canDeclareFailure('on_the_way')).toBe(true);
    expect(BEFORE_PICKUP_PROBLEM).toBe(
      "Avant la récupération, une livraison ne peut pas être déclarée en échec. Appelez le restaurant : si la commande ne peut pas être faite, DJAFAT l'annule.",
    );
  });

  it('SPEC-033-05-SC02 — la raison envoyée : « Client injoignable », puis « Pneu crevé »', () => {
    expect(problemReason('Client injoignable', '')).toEqual({ reason: 'Client injoignable' });
    expect(problemReason('Autre', '  Pneu crevé  ')).toEqual({ reason: 'Pneu crevé' });
    // the text of « Autre » only counts with « Autre »
    expect(problemReason('Adresse introuvable', 'Pneu crevé')).toEqual({
      reason: 'Adresse introuvable',
    });
  });
});
