import { describe, expect, it } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE } from '@djafat/sdk';
import { payoutErrorMessage, statusErrorMessage } from './errors';

// Plan F-52 — the server's English answers, said in French from their code.

const err = (status: number, code: string, message: string) =>
  new ApiClientError({ status, code: code as never, message });
const flat = (s: string) => s.replace(/\s/g, ' ');

describe('F-52 — « En ligne » refusé', () => {
  it('suspendu, livraison en cours, dossier non validé, coupure, autre', () => {
    expect(
      statusErrorMessage(err(403, 'COURIER_SUSPENDED', 'This courier account is suspended.')),
    ).toBe('Votre compte livreur est suspendu : appelez DJAFAT.');
    expect(
      statusErrorMessage(
        err(
          409,
          'DELIVERY_INVALID_STATE',
          'Cannot go offline with an active delivery — finish or cancel it first.',
        ),
      ),
    ).toBe('Terminez d’abord la livraison en cours pour passer hors ligne.');
    expect(
      statusErrorMessage(
        err(403, 'COURIER_NOT_APPROVED', "Votre dossier n'est pas encore validé par DJAFAT."),
      ),
    ).toBe("Votre dossier n'est pas encore validé par DJAFAT.");
    expect(statusErrorMessage(err(0, 'NETWORK', NETWORK_MESSAGE))).toBe(
      'Connexion au serveur impossible : réessayez.',
    );
    expect(statusErrorMessage(err(500, 'INTERNAL_ERROR', 'Internal server error'))).toBe(
      'Changement impossible pour le moment : réessayez.',
    );
  });
});

describe('F-52 — « Retirer maintenant » refusé', () => {
  it('le minimum, dit avec les montants en FCFA', () => {
    expect(
      flat(
        payoutErrorMessage(
          err(
            409,
            'PAYOUT_NOT_ALLOWED',
            'Withdrawals start at 2000 XAF; 1500 XAF available to withdraw.',
          ),
        ),
      ),
    ).toBe('Les retraits commencent à 2 000 FCFA : vous pouvez retirer 1 500 FCFA aujourd’hui.');
  });

  it('un retrait déjà en route, une coupure, une autre erreur — jamais de mots anglais', () => {
    expect(
      payoutErrorMessage(err(409, 'PAYOUT_NOT_ALLOWED', 'A withdrawal is already on its way.')),
    ).toBe('Un retrait est déjà en préparation.');
    expect(payoutErrorMessage(err(409, 'PAYOUT_NOT_ALLOWED', 'Something new.'))).toBe(
      'Retrait impossible pour le moment.',
    );
    expect(payoutErrorMessage(err(0, 'NETWORK', NETWORK_MESSAGE))).toBe(
      'Connexion au serveur impossible : réessayez.',
    );
    expect(payoutErrorMessage(new Error('boom'))).toBe(
      'Connexion au serveur impossible : réessayez.',
    );
  });
});
