import { describe, expect, it, vi } from 'vitest';
import { AdminSettingsService } from './admin-settings.service';
import type { PrismaService } from '../../infra/prisma/prisma.service';
import type { AuditService } from '../../common/audit/audit.service';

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

describe('AdminSettingsService — company profile (FEAT-030.A)', () => {
  describe('getCompany()', () => {
    it('returns nulls (never configured) when no row exists', async () => {
      const svc = new AdminSettingsService(prismaStub(null), auditStub());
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
      const svc = new AdminSettingsService(prisma, auditStub());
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
      const svc = new AdminSettingsService(prisma, audit);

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
      const svc = new AdminSettingsService(prisma, audit);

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
      const svc = new AdminSettingsService(prismaStub(null), auditStub());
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
      const svc = new AdminSettingsService(prisma, auditStub());
      const change = await svc.getCompanyLastChange();
      expect(change).toEqual({
        at: at.toISOString(),
        by: { id: 'admin-1', fullName: 'Fatimé Admin' },
      });
    });
  });
});
