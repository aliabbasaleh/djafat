import { describe, expect, it } from 'vitest';
import { firstNameOf, pendingView, sentAtText, welcomeView } from './application-track.js';

describe('SPEC-052-02 — la bienvenue', () => {
  it('SPEC-052-02-SC01 — salue par le prénom, puis donne les trois étapes', () => {
    const view = welcomeView('courier', ' Mahamat  Ali ');
    expect(view.greeting).toBe('Bienvenue chez DJAFAT, Mahamat !');
    expect(view.steps.map((s) => s.title)).toEqual([
      'Complétez votre dossier',
      'DJAFAT vérifie',
      'Recevez des courses',
    ]);
  });

  it('SPEC-052-02-SC01 — un restaurant a ses mots ; sans nom, personne n’est nommé', () => {
    const view = welcomeView('restaurant', null);
    expect(view.greeting).toBe('Bienvenue chez DJAFAT !');
    expect(view.steps[2]?.title).toBe('Recevez des commandes');
    expect(firstNameOf('   ')).toBeNull();
  });
});

describe('SPEC-052-04 — le dossier envoyé', () => {
  const submittedAt = '2027-01-01T20:40:00Z';

  it('SPEC-052-04-SC01 — merci, « En attente de validation », trois étapes, la date de N’Djamena', () => {
    const view = pendingView('courier', { status: 'pending_review', submittedAt }, 'Mahamat Ali');
    expect(view?.title).toBe('Merci Mahamat, votre dossier est envoyé !');
    expect(view?.badge).toBe('En attente de validation');
    expect(view?.stages.map((s) => s.state)).toEqual(['done', 'current', 'next']);
    expect(view?.stages[0]?.detail).toMatch(/^1 janvier.*21:40$/);
  });

  it('SPEC-052-04-SC02 — cette page n’existe que pendant la vérification', () => {
    for (const status of ['to_complete', 'rejected', 'approved'] as const) {
      expect(pendingView('restaurant', { status, submittedAt }, 'Awa')).toBeNull();
    }
  });

  it('SPEC-052-04-SC01 — sans date lisible, l’étape reste dite', () => {
    expect(sentAtText(null)).toBe('');
    expect(sentAtText('hier')).toBe('');
    const view = pendingView('restaurant', { status: 'pending_review', submittedAt: null }, null);
    expect(view?.title).toBe('Merci, votre dossier est envoyé !');
    expect(view?.stages[0]?.detail).toBe('Reçu par DJAFAT');
  });
});
