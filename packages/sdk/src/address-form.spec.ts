import { describe, expect, it } from 'vitest';
import {
  ADDRESS_REQUIREMENTS,
  addressErrorsFromApi,
  addressGaps,
  addressGapsText,
  addressRequirementError,
  recipientPhoneError,
  type AddressRuleValues,
} from './address-form.js';
import { ApiClientError } from './http.js';

/**
 * FEAT-044 (SPEC-044-01): the rule of an address the courier can use — the words come from the
 * spec, never from the code.
 */

const NO_PLACE = 'Choisissez un repère dans la liste, ou touchez « Utiliser ma position ».';
const NOT_PICKED =
  'Choisissez ce repère dans la liste proposée, ou touchez « Utiliser ma position ».';
const NOT_CHAD =
  'Le numéro du destinataire est un numéro du Tchad : il commence par +235 (ex. 66 12 34 56).';

const values = (patch: Partial<AddressRuleValues> = {}): AddressRuleValues => ({
  quartier: 'Klemat',
  landmarkId: 'lm-marche-central',
  landmarkName: 'Marché central',
  hasPosition: false,
  recipientPhone: '66 12 34 56',
  ...patch,
});

const messages = (v: AddressRuleValues) =>
  ADDRESS_REQUIREMENTS.map((field) => addressRequirementError(field, v));

/** A saved address as `GET /users/me/addresses` returns it; only the rule's fields matter here. */
const saved = (patch: Record<string, unknown> = {}) => ({
  quartier: 'Klemat',
  landmarkId: null,
  lat: 12.14,
  lng: 15.062,
  recipientPhone: '+23566000001',
  ...patch,
});

describe('SPEC-044-01 — la règle d’une adresse utile au livreur', () => {
  it('SPEC-044-01-SC01 — une adresse complète passe, par son repère ou par une position', () => {
    expect(ADDRESS_REQUIREMENTS).toEqual(['quartier', 'place', 'recipientPhone']);
    expect(messages(values())).toEqual([null, null, null]);
    expect(messages(values({ landmarkId: null, landmarkName: '', hasPosition: true }))).toEqual([
      null,
      null,
      null,
    ]);
  });

  it('SPEC-044-01-SC02 — le quartier manque (vide ou fait d’espaces)', () => {
    expect(addressRequirementError('quartier', values({ quartier: '' }))).toBe(
      'Indiquez le quartier.',
    );
    expect(addressRequirementError('quartier', values({ quartier: '   ' }))).toBe(
      'Indiquez le quartier.',
    );
  });

  it('SPEC-044-01-SC03 — ni repère choisi ni position', () => {
    expect(addressRequirementError('place', values({ landmarkId: null, landmarkName: '' }))).toBe(
      NO_PLACE,
    );
    expect(
      addressRequirementError('place', values({ landmarkId: null, landmarkName: '   ' })),
    ).toBe(NO_PLACE);
  });

  it('SPEC-044-01-SC04 — un repère tapé mais pas choisi ne compte pas ; une position suffit', () => {
    expect(
      addressRequirementError('place', values({ landmarkId: null, landmarkName: 'Marché' })),
    ).toBe(NOT_PICKED);
    expect(
      addressRequirementError(
        'place',
        values({ landmarkId: null, landmarkName: 'Marché', hasPosition: true }),
      ),
    ).toBeNull();
  });

  it('SPEC-044-01-SC05 — une position déjà enregistrée suffit', () => {
    expect(
      addressRequirementError(
        'place',
        values({ landmarkId: null, landmarkName: '', hasPosition: true }),
      ),
    ).toBeNull();
  });

  it('SPEC-044-01-SC06 — le numéro du destinataire : vide, invalide, du Tchad (fixe compris), étranger', () => {
    const typed = [
      '',
      '66 12',
      '66 12 34 56',
      '+235 66 12 34 56',
      '٦٦١٢٣٤٥٦',
      '22 51 23 45',
      '+33 6 12 34 56 78',
    ];
    expect(typed.map(recipientPhoneError)).toEqual([
      'Indiquez le numéro du destinataire.',
      'Numéro invalide : 8 chiffres (ex. 66 12 34 56).',
      null,
      null,
      null,
      null,
      NOT_CHAD,
    ]);
    // The same words through the form's rule.
    expect(addressRequirementError('recipientPhone', values({ recipientPhone: '  ' }))).toBe(
      'Indiquez le numéro du destinataire.',
    );
    expect(
      addressRequirementError('recipientPhone', values({ recipientPhone: '+33612345678' })),
    ).toBe(NOT_CHAD);
  });

  it('SPEC-044-01-SC07 — ce qui manque à une adresse qui n’a qu’un nom', () => {
    const bureau = saved({ quartier: null, lat: null, lng: null, recipientPhone: null });
    expect(addressGaps(bureau)).toEqual(['quartier', 'place', 'recipientPhone']);
    expect(addressGapsText(addressGaps(bureau))).toBe(
      'Manque : le quartier, un repère ou la position, le téléphone',
    );
  });

  it('SPEC-044-01-SC08 — une adresse enregistrée complète, par sa position ou par son repère', () => {
    expect(addressGaps(saved())).toEqual([]);
    expect(addressGapsText(addressGaps(saved()))).toBeNull();
    const byLandmark = saved({ landmarkId: 'lm-marche-central', lat: null, lng: null });
    expect(addressGaps(byLandmark)).toEqual([]);
    // A blank quartier is missing, and half a position is no position.
    expect(addressGaps(saved({ quartier: '  ' }))).toEqual(['quartier']);
    expect(addressGaps(saved({ lng: null }))).toEqual(['place']);
  });

  it('SPEC-044-01-SC09 — un seul manque : un numéro étranger enregistré', () => {
    const foreign = saved({ recipientPhone: '+33612345678' });
    expect(addressGaps(foreign)).toEqual(['recipientPhone']);
    expect(addressGapsText(addressGaps(foreign))).toBe('Manque : le téléphone');
  });
});

describe('SPEC-044-02 R6 — les erreurs du serveur, en français, jamais son texte', () => {
  const validation = (details: unknown) =>
    new ApiClientError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details,
    });

  it('SPEC-044-02-SC14 — un détail sur un champ va sous ce champ, en français', () => {
    const result = addressErrorsFromApi(
      validation([{ path: 'quartier', message: 'String must contain at most 200 character(s)' }]),
    );
    expect(result.fields).toEqual({ quartier: 'Ce texte n’est pas accepté : vérifiez-le.' });
    expect(result.general).toBeNull();
    expect(JSON.stringify(result)).not.toMatch(/String must|character/);
  });

  it('SPEC-044-02-SC14 — le numéro, le repère et la position ont leurs propres mots', () => {
    const result = addressErrorsFromApi(
      validation([
        { path: ['recipientPhone'], message: 'Too short' },
        { path: 'landmarkId', message: 'Invalid uuid' },
      ]),
    );
    expect(result.fields).toEqual({
      recipientPhone: 'Le numéro n’est pas accepté : 8 chiffres (ex. 66 12 34 56).',
      place: 'Ce repère n’est plus proposé : choisissez-en un autre.',
    });
    const location = addressErrorsFromApi(
      new ApiClientError({ status: 409, code: 'INVALID_LOCATION', message: 'out of range' }),
    );
    expect(location.fields).toEqual({
      place: 'Position invalide : touchez de nouveau « Utiliser ma position ».',
    });
    expect(location.general).toBeNull();
  });

  it('SPEC-044-02-SC15 — une autre erreur va en haut, avec sa vraie cause', () => {
    expect(
      addressErrorsFromApi(new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }))
        .general,
    ).toBe('Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.');
    expect(
      addressErrorsFromApi(new ApiClientError({ status: 500, code: 'UNKNOWN', message: 'boom' }))
        .general,
    ).toBe('Impossible d’enregistrer cette adresse pour le moment. Réessayez.');
    expect(
      addressErrorsFromApi(new ApiClientError({ status: 404, code: 'NOT_FOUND', message: 'gone' }))
        .general,
    ).toBe('Cette adresse n’existe plus — la liste va se mettre à jour.');
    // A validation error naming no field of the form never shows the server's words.
    const unknown = addressErrorsFromApi(
      new ApiClientError({
        status: 409,
        code: 'VALIDATION_ERROR',
        message: 'Unknown landmark 123.',
      }),
    );
    expect(unknown.fields).toEqual({});
    expect(unknown.general).toBe(
      'Impossible d’enregistrer cette adresse pour le moment. Réessayez.',
    );
    expect(addressErrorsFromApi(new Error('not an API error')).general).toBe(
      'Impossible d’enregistrer cette adresse pour le moment. Réessayez.',
    );
  });
});
