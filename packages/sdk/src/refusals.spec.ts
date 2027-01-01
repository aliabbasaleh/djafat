import { describe, expect, it } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE } from './http.js';
import { REFUSAL_TEXT, isFrenchMessage, refusalText } from './refusals.js';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-06).

const refused = (code: string, message: string, status = 409) =>
  new ApiClientError({ status, code: code as never, message });

/** The server's own sentences (`apps/api/src`), as they are written there on 2027-01-01. */
const IN_ENGLISH = [
  'You cannot grant or revoke a role on your own account — ask another admin.',
  "Only a super_admin may grant or revoke 'admin'.",
  'Requires one of roles: admin, super_admin.',
  'This action requires recent MFA re-authentication.',
  'Too many MFA attempts. Try again later.',
  'Illegal order transition: on_the_way -> cancelled',
  'Chez Fatimé is not taking orders right now.',
  '"Poulet braisé" is no longer available — remove it from your cart to continue.',
  'This payout is already sent.',
  'Session no longer active.',
  'No courier profile for 3f1c.',
];
const IN_FRENCH = [
  "Ce changement n'existe pas, ou a été remplacé par un plus récent.",
  'Ce dossier a déjà été décidé par un autre administrateur.',
  'Votre propre dossier doit être décidé par un autre administrateur.',
  'Ce quartier existe déjà dans la liste.',
  'Aucune photo envoyée.',
  'Quartier inconnu.',
  'Mot de passe actuel incorrect.',
  'Une étape du dossier ne tient plus : le restaurant doit la compléter.',
  "Ce numéro est enregistré sur un compte créé en ligne, et son propriétaire ne l'a pas encore confirmé.",
];

describe('SPEC-051-06 — un refus du serveur, dit en français', () => {
  it('SPEC-051-06-SC01 — les phrases anglaises du serveur ne sont jamais montrées', () => {
    expect(IN_ENGLISH.filter(isFrenchMessage)).toEqual([]);
    for (const message of IN_ENGLISH) {
      expect(refusalText(refused('FORBIDDEN', message), 'Action impossible.')).toBe(
        REFUSAL_TEXT.FORBIDDEN,
      );
    }
  });

  it('SPEC-051-06-SC02 — celles que le serveur écrit déjà en français sont gardées', () => {
    expect(IN_FRENCH.filter((message) => !isFrenchMessage(message))).toEqual([]);
    expect(refusalText(refused('FORBIDDEN', IN_FRENCH[2]!), 'x')).toBe(IN_FRENCH[2]);
  });

  it('SPEC-051-06-SC03 — les mots de l’écran passent avant ceux du code ; la phrase, avant le code', () => {
    const own = {
      codes: { FORBIDDEN: 'Réservé aux administrateurs.' },
      messages: [[/own account/i, 'Demandez à un autre administrateur.']] as const,
    };
    expect(refusalText(refused('FORBIDDEN', IN_ENGLISH[0]!), 'x', own)).toBe(
      'Demandez à un autre administrateur.',
    );
    expect(refusalText(refused('FORBIDDEN', IN_ENGLISH[2]!), 'x', own)).toBe(
      'Réservé aux administrateurs.',
    );
  });

  it('SPEC-051-06-SC04 — une coupure, un code inconnu, une autre erreur', () => {
    expect(refusalText(refused('NETWORK', 'fetch failed', 0), 'x')).toBe(NETWORK_MESSAGE);
    expect(refusalText(refused('UNKNOWN', 'Bad gateway', 502), 'Action impossible.')).toBe(
      'Action impossible.',
    );
    expect(refusalText(new Error('boom'), 'Action impossible.')).toBe('Action impossible.');
  });
});
