import { describe, expect, it } from 'vitest';
import { CompanySettingsInputSchema } from './admin-settings.schema';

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
