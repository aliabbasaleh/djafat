import { describe, expect, it } from 'vitest';
import type { Address } from '@djafat/sdk';
import {
  editAddressValues,
  newAddressValues,
  ruleValues,
  sameAddressValues,
  toAddressInput,
} from './address-form-values';

/** FEAT-044: the address form's values — the oracles come from SPEC-044-02 and SPEC-044-03. */

function address(patch: Partial<Address> = {}): Address {
  return {
    id: 'a-dom',
    label: 'Domicile',
    recipientPhone: '+23566000001',
    cityId: 'c-ndj',
    cityName: 'N’Djamena',
    quartier: 'Klemat',
    street: 'Rue 42',
    landmark: 'Près du rond-point Kondolé',
    instructions: null,
    lat: 12.14,
    lng: 15.062,
    geocodeStatus: 'ok',
    isDefault: true,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    landmarkId: null,
    landmarkName: null,
    landmarkRelation: null,
    doorHint: null,
    ...patch,
  };
}

describe('SPEC-044-02 — le numéro du destinataire', () => {
  it('SPEC-044-02-SC10 — une nouvelle adresse commence avec le numéro du compte, groupé ; elle part au format international', () => {
    const values = newAddressValues('+23566000001');
    expect(values.recipientPhone).toBe('66 00 00 01');
    const typed = { ...values, quartier: 'Klemat', recipientPhone: '99 88 77 66' };
    expect(toAddressInput(typed, false).recipientPhone).toBe('+23599887766');
  });

  it('SPEC-044-02-SC11 — une adresse modifiée garde son numéro, groupé', () => {
    expect(editAddressValues(address({ recipientPhone: '+23599887766' })).recipientPhone).toBe(
      '99 88 77 66',
    );
  });

  it('SPEC-044-02-SC13 — un compte au numéro étranger : le champ commence vide', () => {
    expect(newAddressValues('+33612345678').recipientPhone).toBe('');
    expect(newAddressValues(undefined).recipientPhone).toBe('');
  });
});

describe('SPEC-044-02 R4 — la position déjà enregistrée', () => {
  it('SPEC-044-02-SC08 — elle remplit l’exigence du repère, et n’est pas renvoyée', () => {
    const values = editAddressValues(address());
    expect(ruleValues(values).hasPosition).toBe(true);
    const input = toAddressInput({ ...values, street: 'Rue 43' }, true);
    expect(input.coordinates).toBeUndefined();
    expect(input.street).toBe('Rue 43');
    expect(input.recipientPhone).toBe('+23566000001');
    // A new address has no saved position; one taken now counts.
    expect(ruleValues(newAddressValues('+23566000001')).hasPosition).toBe(false);
    const located = {
      ...newAddressValues('+23566000001'),
      coordinates: { lat: 12.1, lng: 15.05, accuracyM: 12 },
    };
    expect(ruleValues(located).hasPosition).toBe(true);
  });
});

// FEAT-045 (SPEC-045-03): emptying the instructions while editing erases them.
describe('SPEC-045-03 — vider les instructions d’une adresse les efface', () => {
  it('SPEC-045-03-SC01 — en modifiant, les instructions vidées (ou laissées en espaces) partent à `null`', () => {
    const values = editAddressValues(address({ instructions: 'Sonnez deux fois' }));
    expect(values.instructions).toBe('Sonnez deux fois');
    expect(toAddressInput({ ...values, instructions: '' }, true).instructions).toBeNull();
    expect(toAddressInput({ ...values, instructions: '   ' }, true).instructions).toBeNull();
  });

  it('SPEC-045-03-SC02 — une nouvelle adresse aux instructions vides n’envoie pas la clé', () => {
    const values = { ...newAddressValues('+23566000001'), quartier: 'Klemat', instructions: '' };
    expect(toAddressInput(values, false)).not.toHaveProperty('instructions');
    expect(toAddressInput({ ...values, instructions: '  ' }, false)).not.toHaveProperty(
      'instructions',
    );
  });

  it('SPEC-045-03-SC03 — un texte gardé part sans les espaces autour', () => {
    const values = editAddressValues(address());
    expect(toAddressInput({ ...values, instructions: '  Portail bleu  ' }, true).instructions).toBe(
      'Portail bleu',
    );
    expect(
      toAddressInput(
        { ...newAddressValues(null), quartier: 'Klemat', instructions: ' Portail bleu ' },
        false,
      ).instructions,
    ).toBe('Portail bleu');
  });
});

describe('SPEC-044-03 R1 — des changements non enregistrés', () => {
  it('SPEC-044-03-SC02 — le numéro prérempli compte comme une valeur d’ouverture', () => {
    expect(
      sameAddressValues(newAddressValues('+23566000001'), newAddressValues('+23566000001')),
    ).toBe(true);
    expect(sameAddressValues(editAddressValues(address()), editAddressValues(address()))).toBe(
      true,
    );
  });

  it('SPEC-044-03-SC03 — revenir à la valeur d’ouverture n’est plus un changement', () => {
    const opened = editAddressValues(address());
    const changed = { ...opened, street: 'Rue 43' };
    expect(sameAddressValues(opened, changed)).toBe(false);
    expect(sameAddressValues(opened, { ...changed, street: 'Rue 42' })).toBe(true);
  });

  it('SPEC-044-03-SC04 — une position prise est un changement', () => {
    const opened = editAddressValues(address());
    expect(
      sameAddressValues(opened, {
        ...opened,
        coordinates: { lat: 12.1, lng: 15.05, accuracyM: 9 },
      }),
    ).toBe(false);
  });

  it('SPEC-044-03 R1 — un repère tapé mais pas encore choisi est un changement', () => {
    const opened = newAddressValues('+23566000001');
    const typed = { ...opened, landmarkName: 'Marché' };
    expect(sameAddressValues(opened, typed)).toBe(false);
    expect(sameAddressValues(opened, { ...typed, landmarkName: '  ' })).toBe(true);
  });
});
