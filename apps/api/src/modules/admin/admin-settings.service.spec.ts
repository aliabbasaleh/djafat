import { describe, expect, it, vi } from 'vitest';
import { AdminSettingsService } from './admin-settings.service';
import type { PrismaService } from '../../infra/prisma/prisma.service';
import type { AuditService } from '../../common/audit/audit.service';
import type { PlatformService, SupportContacts } from '../platform/platform.service';

interface CompanyRow {
  id: string;
  legalName: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  rccmNumber: string | null;
  nifNumber: string | null;
  updatedByUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function prismaStub(
  initial: CompanyRow | null,
  users: Record<string, { fullName: string | null }> = {},
) {
  let row = initial;
  return {
    companyProfile: {
      findUnique: vi.fn(() => Promise.resolve(row)),
      upsert: vi.fn((args: { create: CompanyRow; update: Partial<CompanyRow> }) => {
        row = row ? ({ ...row, ...args.update } as CompanyRow) : args.create;
        return Promise.resolve(row);
      }),
    },
    user: {
      findUnique: vi.fn((args: { where: { id: string } }) =>
        Promise.resolve(users[args.where.id] ?? null),
      ),
    },
  } as unknown as PrismaService;
}

const auditStub = () => ({ log: vi.fn().mockResolvedValue(undefined) }) as unknown as AuditService;

function platformStub(
  initial: { unpaidOrderTtlSeconds: number; t1: bigint; t2: bigint; t3: bigint } = {
    unpaidOrderTtlSeconds: 900,
    t1: 10_000n,
    t2: 25_000n,
    t3: 60_000n,
  },
) {
  let state = { ...initial };
  return {
    getCodCapsMinor: vi.fn(() => Promise.resolve({ T1: state.t1, T2: state.t2, T3: state.t3 })),
    getUnpaidOrderTtlSeconds: vi.fn(() => Promise.resolve(state.unpaidOrderTtlSeconds)),
    setOrderRules: vi.fn(
      (input: {
        unpaidOrderTtlSeconds: number;
        codCapT1Minor: bigint;
        codCapT2Minor: bigint;
        codCapT3Minor: bigint;
      }) => {
        state = {
          unpaidOrderTtlSeconds: input.unpaidOrderTtlSeconds,
          t1: input.codCapT1Minor,
          t2: input.codCapT2Minor,
          t3: input.codCapT3Minor,
        };
        return Promise.resolve();
      },
    ),
  } as unknown as PlatformService;
}

describe('AdminSettingsService — company profile (FEAT-030.A)', () => {
  describe('getCompany()', () => {
    it('returns nulls (never configured) when no row exists', async () => {
      const svc = new AdminSettingsService(prismaStub(null), auditStub(), platformStub());
      const company = await svc.getCompany();
      expect(company).toEqual({
        legalName: null,
        address: null,
        phone: null,
        email: null,
        rccmNumber: null,
        nifNumber: null,
        rccmDocument: null,
        nifDocument: null,
      });
    });

    it('reflects a stored row exactly, with documents always null (FEAT-030.B)', async () => {
      const prisma = prismaStub({
        id: 'global',
        legalName: 'DJAFAT SARL',
        address: "N'Djamena",
        phone: '+23566000000',
        email: 'contact@djafat.td',
        rccmNumber: 'TD-NDJ-2026-B-1234',
        nifNumber: null,
        updatedByUserId: 'u-1',
        createdAt: new Date('2026-12-01T00:00:00Z'),
        updatedAt: new Date('2026-12-01T00:00:00Z'),
      });
      const svc = new AdminSettingsService(prisma, auditStub(), platformStub());
      const company = await svc.getCompany();
      expect(company.legalName).toBe('DJAFAT SARL');
      expect(company.rccmNumber).toBe('TD-NDJ-2026-B-1234');
      expect(company.nifNumber).toBeNull();
      expect(company.rccmDocument).toBeNull();
      expect(company.nifDocument).toBeNull();
    });
  });

  describe('updateCompany()', () => {
    it('creates the row on first write and audits actorUserId, before=null, after=the new values', async () => {
      const prisma = prismaStub(null);
      const audit = auditStub();
      const svc = new AdminSettingsService(prisma, audit, platformStub());

      const result = await svc.updateCompany('admin-1', {
        legalName: 'DJAFAT SARL',
        address: null,
        phone: null,
        email: null,
        rccmNumber: null,
        nifNumber: null,
      });

      expect(result.legalName).toBe('DJAFAT SARL');
      expect(audit.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorUserId: 'admin-1',
          action: 'ADMIN_SETTINGS_COMPANY_UPDATED',
          entityType: 'company_profile',
          before: null,
          after: expect.objectContaining({ legalName: 'DJAFAT SARL' }),
        }),
      );
      // Regression (found live, audit.service.spec's catch had silently
      // swallowed it): AuditLog.entityId is a UUID column — the singleton
      // row's own id ('global') is not one and must never be sent as it.
      const sentEntry = (audit.log as ReturnType<typeof vi.fn>).mock.calls[0]![0];
      expect(sentEntry.entityId).toBeUndefined();
    });

    it('a second write replaces every field (full replace, not a patch) and audits the real before', async () => {
      const prisma = prismaStub({
        id: 'global',
        legalName: 'DJAFAT SARL',
        address: 'Avenue Charles de Gaulle',
        phone: '+23566000000',
        email: 'old@djafat.td',
        rccmNumber: 'TD-NDJ-2026-B-1234',
        nifNumber: null,
        updatedByUserId: 'admin-1',
        createdAt: new Date('2026-12-01T00:00:00Z'),
        updatedAt: new Date('2026-12-01T00:00:00Z'),
      });
      const audit = auditStub();
      const svc = new AdminSettingsService(prisma, audit, platformStub());

      const result = await svc.updateCompany('admin-2', {
        legalName: 'DJAFAT SARL',
        address: null, // explicitly cleared
        phone: '+23566000001',
        email: 'new@djafat.td',
        rccmNumber: 'TD-NDJ-2026-B-1234',
        nifNumber: 'TD-NIF-999',
      });

      expect(result.address).toBeNull();
      expect(result.email).toBe('new@djafat.td');
      expect(result.nifNumber).toBe('TD-NIF-999');
      const call = (audit.log as ReturnType<typeof vi.fn>).mock.calls[0]![0];
      expect(call.before).toEqual(
        expect.objectContaining({ address: 'Avenue Charles de Gaulle', email: 'old@djafat.td' }),
      );
      expect(call.after).toEqual(
        expect.objectContaining({ address: null, email: 'new@djafat.td' }),
      );
      // never audits the row's own id or who touched it last — not business data.
      expect(call.before).not.toHaveProperty('updatedByUserId');
      expect(call.after).not.toHaveProperty('updatedByUserId');
    });
  });

  describe('getCompanyLastChange()', () => {
    it('is undefined before any write ever happened', async () => {
      const svc = new AdminSettingsService(prismaStub(null), auditStub(), platformStub());
      expect(await svc.getCompanyLastChange()).toBeUndefined();
    });

    it("names the actor's id and full name, and the real timestamp, after a write", async () => {
      const at = new Date('2026-12-10T10:00:00Z');
      const prisma = prismaStub(
        {
          id: 'global',
          legalName: 'DJAFAT SARL',
          address: null,
          phone: null,
          email: null,
          rccmNumber: null,
          nifNumber: null,
          updatedByUserId: 'admin-1',
          createdAt: at,
          updatedAt: at,
        },
        { 'admin-1': { fullName: 'Fatimé Admin' } },
      );
      const svc = new AdminSettingsService(prisma, auditStub(), platformStub());
      const change = await svc.getCompanyLastChange();
      expect(change).toEqual({
        at: at.toISOString(),
        by: { id: 'admin-1', fullName: 'Fatimé Admin' },
      });
    });
  });
});

describe('AdminSettingsService — order rules (FEAT-030.C)', () => {
  describe('getOrderRules()', () => {
    it('reflects PlatformService exactly, as decimal strings for the caps', async () => {
      const svc = new AdminSettingsService(
        prismaStub(null),
        auditStub(),
        platformStub({ unpaidOrderTtlSeconds: 900, t1: 10_000n, t2: 25_000n, t3: 60_000n }),
      );
      expect(await svc.getOrderRules()).toEqual({
        codCapsMinor: { t1: '10000', t2: '25000', t3: '60000' },
        unpaidOrderTtlSeconds: 900,
      });
    });
  });

  describe('updateOrderRules()', () => {
    it('writes through PlatformService.setOrderRules() and returns the new values', async () => {
      const platform = platformStub();
      const svc = new AdminSettingsService(prismaStub(null), auditStub(), platform);

      const result = await svc.updateOrderRules('admin-1', {
        unpaidOrderTtlSeconds: 1200,
        codCapT1Minor: 12_000n,
        codCapT2Minor: 30_000n,
        codCapT3Minor: 70_000n,
      });

      expect(result).toEqual({
        codCapsMinor: { t1: '12000', t2: '30000', t3: '70000' },
        unpaidOrderTtlSeconds: 1200,
      });
      expect(platform.setOrderRules).toHaveBeenCalledWith({
        unpaidOrderTtlSeconds: 1200,
        codCapT1Minor: 12_000n,
        codCapT2Minor: 30_000n,
        codCapT3Minor: 70_000n,
      });
    });

    it('audits actorUserId, the real before (previous values) and after (new values)', async () => {
      const audit = auditStub();
      const svc = new AdminSettingsService(
        prismaStub(null),
        audit,
        platformStub({ unpaidOrderTtlSeconds: 900, t1: 10_000n, t2: 25_000n, t3: 60_000n }),
      );

      await svc.updateOrderRules('admin-1', {
        unpaidOrderTtlSeconds: 600,
        codCapT1Minor: 15_000n,
        codCapT2Minor: 25_000n,
        codCapT3Minor: 60_000n,
      });

      expect(audit.log).toHaveBeenCalledWith({
        actorUserId: 'admin-1',
        action: 'ADMIN_SETTINGS_ORDER_RULES_UPDATED',
        entityType: 'platform_settings',
        before: {
          codCapsMinor: { t1: '10000', t2: '25000', t3: '60000' },
          unpaidOrderTtlSeconds: 900,
        },
        after: {
          codCapsMinor: { t1: '15000', t2: '25000', t3: '60000' },
          unpaidOrderTtlSeconds: 600,
        },
      });
    });
  });
});

describe('AdminSettingsService — les contacts (SPEC-030-04)', () => {
  it('SPEC-030-04-SC01 — enregistre, garde l’avant et l’après, et nomme qui a modifié', async () => {
    const at = new Date('2027-01-02T10:00:00Z');
    const empty = { whatsappOrderNumber: null, callNumber: null, supportEmail: null };
    const next = { ...empty, whatsappOrderNumber: '+23560000001' };
    let contacts: SupportContacts = empty;
    const platform = {
      getSupportContacts: vi.fn(() => Promise.resolve(contacts)),
      setSupportContacts: vi.fn((_actor: string, input: SupportContacts) => {
        contacts = input;
        return Promise.resolve();
      }),
      getSupportContactsChange: vi.fn(() => Promise.resolve({ at, byUserId: 'admin-1' })),
    } as unknown as PlatformService;
    const audit = auditStub();
    const users = { 'admin-1': { fullName: 'Fatimé Admin' } };
    const svc = new AdminSettingsService(prismaStub(null, users), audit, platform);

    await svc.updateContacts('admin-1', next);

    expect(await svc.getContacts()).toEqual(next);
    expect(audit.log).toHaveBeenCalledWith({
      actorUserId: 'admin-1',
      action: 'ADMIN_SETTINGS_CONTACTS_UPDATED',
      entityType: 'platform_settings',
      before: empty,
      after: next,
    });
    expect(await svc.getContactsLastChange()).toEqual({
      at: at.toISOString(),
      by: { id: 'admin-1', fullName: 'Fatimé Admin' },
    });
  });
});
