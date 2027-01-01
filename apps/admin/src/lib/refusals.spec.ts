import { describe, expect, it } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE, isFrenchMessage } from '@djafat/sdk';
import { adminRefusal, readingRefusal } from './refusals';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-06, audit FE-23).

const say = (code: string, message: string) =>
  adminRefusal(new ApiClientError({ status: 409, code: code as never, message }), 'Impossible.');

/** The server's sentences the console shows (`apps/api/src`, 2027-01-01), and a word of the French one. */
const SENTENCES: ReadonlyArray<readonly [string, string, string]> = [
  [
    'FORBIDDEN',
    'You cannot grant or revoke a role on your own account — ask another admin.',
    'propre compte',
  ],
  [
    'FORBIDDEN',
    'Only a super_admin may change the status of an admin or super_admin account.',
    'super administrateur',
  ],
  [
    'VALIDATION_ERROR',
    'User 3f already has a role at another restaurant — one account, one restaurant: revoke it first.',
    'autre restaurant',
  ],
  ['VALIDATION_ERROR', 'User 3f already has status suspended.', 'déjà dans cet état'],
  ['PAYMENT_INVALID_STATE', 'This payout is already sent.', 'versement est déjà traité'],
  ['VALIDATION_ERROR', 'The Airtel fee is not less than the amount sent.', 'frais Airtel'],
  [
    'VALIDATION_ERROR',
    'MFA is already enabled for this account. Disable it (step-up required) before re-enrolling.',
    'déjà activée',
  ],
  [
    'PAYMENT_METHOD_UNAVAILABLE',
    'airtel_money is not enabled for this restaurant or city.',
    'choisissez un autre paiement',
  ],
  [
    'CART_ITEM_UNAVAILABLE',
    '"Poulet braisé" is no longer available — remove it from your cart to continue.',
    'Poulet braisé n’est plus disponible',
  ],
  [
    'REFUND_INVALID_STATE',
    'Refund 3f is succeeded: only a pending or failed refund…',
    'déjà été traité',
  ],
  ['FORBIDDEN', 'Requires one of roles: admin, super_admin.', 'pas le droit'],
];

describe('SPEC-051-06 — les refus du serveur dans la console', () => {
  it('SPEC-051-06-SC05 — chaque phrase anglaise a la sienne en français', () => {
    for (const [code, message, words] of SENTENCES) {
      const french = say(code, message);
      expect(french, message).toContain(words);
      expect(isFrenchMessage(french), french).toBe(true);
    }
  });

  it('SPEC-051-06-SC06 — les mots de la page pour un code ; une liste illisible ; une coupure', () => {
    const late = new ApiClientError({
      status: 409,
      code: 'ORDER_INVALID_TRANSITION',
      message: 'Illegal order transition: on_the_way -> cancelled',
    });
    expect(adminRefusal(late, 'x', { ORDER_INVALID_TRANSITION: 'Trop tard.' })).toBe('Trop tard.');
    expect(readingRefusal(new Error('boom'))).toBeNull();
    expect(
      readingRefusal(new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE })),
    ).toBe(NETWORK_MESSAGE);
    expect(
      readingRefusal(new ApiClientError({ status: 502, code: 'UNKNOWN', message: 'Bad gateway' })),
    ).toBeNull();
  });
});
