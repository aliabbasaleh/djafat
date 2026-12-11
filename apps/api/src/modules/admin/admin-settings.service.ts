import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import type { CompanySettingsInput } from './dto/admin-settings.schema';

/** The one `CompanyProfile` row (migration 0044) always has this id. */
const COMPANY_PROFILE_ID = 'global';

export interface CompanyDocumentView {
  readonly uploadedAt: string;
}

export interface CompanySettingsView {
  readonly legalName: string | null;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly rccmNumber: string | null;
  readonly nifNumber: string | null;
  // FEAT-030.B: no document is ever stored yet, so always null for now.
  readonly rccmDocument: CompanyDocumentView | null;
  readonly nifDocument: CompanyDocumentView | null;
}

export interface SettingsChangeView {
  readonly at: string;
  readonly by: { readonly id: string; readonly fullName: string | null };
}

/**
 * FEAT-030.A (SPEC-030-03): DJAFAT's own company profile — the first (and,
 * for now, only) section of `/admin/settings`. `mobileMoney` (FEAT-030.D),
 * `orderRules` (FEAT-030.C) and `contacts` are intentionally NOT built here;
 * `getAdminSettings()` fills them with honest placeholders so the response
 * already matches the full `AdminSettings` shape the SDK expects.
 */
@Injectable()
export class AdminSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getCompany(): Promise<CompanySettingsView> {
    const row = await this.prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
    });
    return this.toCompanyView(row);
  }

  /** R1: a full replace, not a patch — every field in `input` is written. */
  async updateCompany(
    actorUserId: string,
    input: CompanySettingsInput,
  ): Promise<CompanySettingsView> {
    const before = await this.prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
    });

    const data = {
      legalName: input.legalName,
      address: input.address,
      phone: input.phone,
      email: input.email,
      rccmNumber: input.rccmNumber,
      nifNumber: input.nifNumber,
      updatedByUserId: actorUserId,
      updatedAt: new Date(),
    };
    const after = await this.prisma.companyProfile.upsert({
      where: { id: COMPANY_PROFILE_ID },
      create: { id: COMPANY_PROFILE_ID, ...data },
      update: data,
    });

    await this.audit.log({
      actorUserId,
      action: 'ADMIN_SETTINGS_COMPANY_UPDATED',
      entityType: 'company_profile',
      // AuditLog.entityId is a UUID column; the row's own id ('global', a
      // fixed singleton key) is not one — entityType already disambiguates
      // it uniquely, so entityId stays unset here.
      before: before ? this.redact(before) : null,
      after: this.redact(after),
    });

    return this.toCompanyView(after);
  }

  /** `lastChanges.company` (R2) — who last touched this section, and when. */
  async getCompanyLastChange(): Promise<SettingsChangeView | undefined> {
    const row = await this.prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
      select: { updatedByUserId: true, updatedAt: true },
    });
    if (!row?.updatedByUserId) return undefined;
    const user = await this.prisma.user.findUnique({
      where: { id: row.updatedByUserId },
      select: { fullName: true },
    });
    return {
      at: row.updatedAt.toISOString(),
      by: { id: row.updatedByUserId, fullName: user?.fullName ?? null },
    };
  }

  private toCompanyView(
    row: {
      legalName: string;
      address: string | null;
      phone: string | null;
      email: string | null;
      rccmNumber: string | null;
      nifNumber: string | null;
    } | null,
  ): CompanySettingsView {
    return {
      legalName: row?.legalName ?? null,
      address: row?.address ?? null,
      phone: row?.phone ?? null,
      email: row?.email ?? null,
      rccmNumber: row?.rccmNumber ?? null,
      nifNumber: row?.nifNumber ?? null,
      rccmDocument: null,
      nifDocument: null,
    };
  }

  /** Never audit `updatedByUserId`/`id` — not business data, and `id` is constant. */
  private redact(row: {
    legalName: string;
    address: string | null;
    phone: string | null;
    email: string | null;
    rccmNumber: string | null;
    nifNumber: string | null;
  }) {
    const { legalName, address, phone, email, rccmNumber, nifNumber } = row;
    return { legalName, address, phone, email, rccmNumber, nifNumber };
  }
}
