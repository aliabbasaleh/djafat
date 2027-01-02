import { describe, expect, it } from 'vitest';
import {
  CompanySettingsInputSchema,
  ContactSettingsInputSchema,
  OrderRulesInputSchema,
} from './admin-settings.schema';

const VALID = {
  legalName: 'DJAFAT SARL',
  address: "Avenue Charles de Gaulle, N'Djamena",
  phone: '+23566000000',
  email: 'contact@djafat.td',
  rccmNumber: 'TD-NDJ-2026-B-1234',
  nifNumber: 'TD-NIF-999',
};

function issues(input: unknown) {
  const result = CompanySettingsInputSchema.safeParse(input);
  return result.success
    ? []
    : result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}

describe('CompanySettingsInputSchema (FEAT-030.A, SPEC-030-03 R1)', () => {
  it('accepts a fully filled, valid body', () => {
    expect(issues(VALID)).toEqual([]);
  });

  it('accepts every nullable field explicitly null (a full replace, not a patch)', () => {
    expect(
      issues({
        legalName: 'DJAFAT SARL',
        address: null,
        phone: null,
        email: null,
        rccmNumber: null,
        nifNumber: null,
      }),
    ).toEqual([]);
  });

  it('rejects a missing legalName', () => {
    const { legalName: _omit, ...rest } = VALID;
    expect(issues(rest)).toEqual([{ path: 'legalName', message: 'Required' }]);
  });

  it('rejects a one-letter legalName', () => {
    expect(issues({ ...VALID, legalName: 'D' })).toEqual([
      { path: 'legalName', message: 'Indiquez la raison sociale.' },
    ]);
  });

  it('rejects a legalName over 200 characters', () => {
    expect(issues({ ...VALID, legalName: 'D'.repeat(201) })).toEqual([
      { path: 'legalName', message: 'Raison sociale trop longue (200 caractères au plus).' },
    ]);
  });

  it('rejects a phone not in E.164 format', () => {
    expect(issues({ ...VALID, phone: '66 00 00 00' })).toEqual([
      { path: 'phone', message: expect.stringContaining('E.164') },
    ]);
  });

  it('rejects a malformed e-mail', () => {
    expect(issues({ ...VALID, email: 'pas-une-adresse' })).toEqual([
      { path: 'email', message: 'adresse e-mail invalide' },
    ]);
  });

  it('rejects a two-character RCCM number', () => {
    expect(issues({ ...VALID, rccmNumber: 'AB' })).toEqual([
      { path: 'rccmNumber', message: 'Numéro RCCM trop court.' },
    ]);
  });

  it('rejects a NIF number over 40 characters', () => {
    expect(issues({ ...VALID, nifNumber: 'N'.repeat(41) })).toEqual([
      { path: 'nifNumber', message: 'Numéro NIF trop long (40 caractères au plus).' },
    ]);
  });

  it('rejects an unknown field (.strict())', () => {
    expect(issues({ ...VALID, apiKey: 'sk-live-secret' }).some((i) => i.path === '')).toBe(true);
  });

  it('trims and collapses inner whitespace of legalName/address/rccmNumber/nifNumber', () => {
    const result = CompanySettingsInputSchema.parse({
      ...VALID,
      legalName: '  DJAFAT   SARL  ',
      address: '  Avenue  Charles   de Gaulle  ',
    });
    expect(result.legalName).toBe('DJAFAT SARL');
    expect(result.address).toBe('Avenue Charles de Gaulle');
  });
});

const VALID_ORDER_RULES = {
  unpaidOrderTtlSeconds: 900,
  codCapT1Minor: '10000',
  codCapT2Minor: '25000',
  codCapT3Minor: '60000',
};

function orderRulesIssues(input: unknown) {
  const result = OrderRulesInputSchema.safeParse(input);
  return result.success
    ? []
    : result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}

describe('OrderRulesInputSchema (FEAT-030.C, SPEC-030-03)', () => {
  it('accepts a valid body and converts the caps to bigint', () => {
    const result = OrderRulesInputSchema.parse(VALID_ORDER_RULES);
    expect(result.codCapT1Minor).toBe(10_000n);
    expect(result.codCapT2Minor).toBe(25_000n);
    expect(result.codCapT3Minor).toBe(60_000n);
    expect(result.unpaidOrderTtlSeconds).toBe(900);
  });

  it('rejects unpaidOrderTtlSeconds under 60', () => {
    expect(orderRulesIssues({ ...VALID_ORDER_RULES, unpaidOrderTtlSeconds: 59 })).toEqual([
      { path: 'unpaidOrderTtlSeconds', message: 'Au moins 60 secondes.' },
    ]);
  });

  it('rejects unpaidOrderTtlSeconds over 86400', () => {
    expect(orderRulesIssues({ ...VALID_ORDER_RULES, unpaidOrderTtlSeconds: 86_401 })).toEqual([
      { path: 'unpaidOrderTtlSeconds', message: 'Au plus 24 heures (86 400 secondes).' },
    ]);
  });

  it('rejects a negative cap (not a plain non-negative integer string)', () => {
    expect(
      orderRulesIssues({ ...VALID_ORDER_RULES, codCapT1Minor: '-500' }).some(
        (i) => i.path === 'codCapT1Minor',
      ),
    ).toBe(true);
  });

  it('rejects a non-numeric cap', () => {
    expect(
      orderRulesIssues({ ...VALID_ORDER_RULES, codCapT2Minor: 'abc' }).some(
        (i) => i.path === 'codCapT2Minor',
      ),
    ).toBe(true);
  });

  it('rejects caps that do not increase with trust (T1 > T2)', () => {
    expect(
      orderRulesIssues({ ...VALID_ORDER_RULES, codCapT1Minor: '70000' }).some(
        (i) => i.path === 'codCapT3Minor' && i.message.includes('T1 ≤ T2 ≤ T3'),
      ),
    ).toBe(true);
  });

  it('accepts equal caps across tiers (not required to strictly increase)', () => {
    expect(
      orderRulesIssues({
        ...VALID_ORDER_RULES,
        codCapT1Minor: '30000',
        codCapT2Minor: '30000',
        codCapT3Minor: '30000',
      }),
    ).toEqual([]);
  });

  it('rejects an unknown field (.strict())', () => {
    expect(orderRulesIssues({ ...VALID_ORDER_RULES, extra: 'x' }).some((i) => i.path === '')).toBe(
      true,
    );
  });
});

describe('ContactSettingsInputSchema (SPEC-030-04 R1)', () => {
  const contacts = {
    whatsappOrderNumber: '+23560000001',
    callNumber: '+23530000002',
    supportEmail: 'aide@djafat.test',
  };
  const empty = { whatsappOrderNumber: null, callNumber: null, supportEmail: null };
  const accepts = (input: unknown) => ContactSettingsInputSchema.safeParse(input).success;

  it('SPEC-030-04-SC01 — les trois contacts, ou des champs vides (null)', () => {
    expect(accepts(contacts)).toBe(true);
    expect(accepts(empty)).toBe(true);
  });

  it('SPEC-030-04-SC02 — refuse un numéro local, un e-mail invalide, un champ absent ou inconnu', () => {
    expect(accepts({ ...contacts, whatsappOrderNumber: '60000001' })).toBe(false);
    expect(accepts({ ...contacts, callNumber: '' })).toBe(false);
    expect(accepts({ ...contacts, supportEmail: 'aide@djafat' })).toBe(false);
    expect(accepts({ whatsappOrderNumber: null, callNumber: null })).toBe(false);
    expect(accepts({ ...contacts, updatedByUserId: 'x' })).toBe(false);
  });
});
