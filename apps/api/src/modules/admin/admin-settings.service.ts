import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { PlatformService, type SupportContacts } from '../platform/platform.service';
import type {
  CompanySettingsInput,
  ContactSettingsInput,
  OrderRulesInput,
} from './dto/admin-settings.schema';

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

export interface OrderRulesView {
  readonly codCapsMinor: { readonly t1: string; readonly t2: string; readonly t3: string };
  readonly unpaidOrderTtlSeconds: number;
}

/**
 * FEAT-030 (SPEC-030-03): backs `/admin/settings`. `company` (FEAT-030.A),
 * `orderRules` (FEAT-030.C) and `contacts` (SPEC-030-04) have real storage
 * here; `mobileMoney` (FEAT-030.D) is still an honest placeholder, filled in by
 * the controller directly so the response already matches the full
 * `AdminSettings` shape.
 */
@Injectable()
export class AdminSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly platform: PlatformService,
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

  /** FEAT-030.C: COD caps + unpaid-order TTL, read from `PlatformService` — the single source of truth. */
  async getOrderRules(): Promise<OrderRulesView> {
    const [codCaps, unpaidOrderTtlSeconds] = await Promise.all([
      this.platform.getCodCapsMinor(),
      this.platform.getUnpaidOrderTtlSeconds(),
    ]);
    return {
      codCapsMinor: {
        t1: codCaps.T1.toString(),
        t2: codCaps.T2.toString(),
        t3: codCaps.T3.toString(),
      },
      unpaidOrderTtlSeconds,
    };
  }

  /** R1 (FEAT-030.C): a full replace of the 4 values — DJAFAT's first write into `platform_settings`. */
  async updateOrderRules(actorUserId: string, input: OrderRulesInput): Promise<OrderRulesView> {
    const before = await this.getOrderRules();

    await this.platform.setOrderRules({
      unpaidOrderTtlSeconds: input.unpaidOrderTtlSeconds,
      codCapT1Minor: input.codCapT1Minor,
      codCapT2Minor: input.codCapT2Minor,
      codCapT3Minor: input.codCapT3Minor,
    });
    const after = await this.getOrderRules();

    await this.audit.log({
      actorUserId,
      action: 'ADMIN_SETTINGS_ORDER_RULES_UPDATED',
      entityType: 'platform_settings',
      before,
      after,
    });

    return after;
  }

  getContacts(): Promise<SupportContacts> {
    return this.platform.getSupportContacts();
  }

  /** SPEC-030-04 R1: a full replace of the three contacts, with its history. */
  async updateContacts(actorUserId: string, input: ContactSettingsInput): Promise<void> {
    const before = await this.getContacts();
    await this.platform.setSupportContacts(actorUserId, input);
    await this.audit.log({
      actorUserId,
      action: 'ADMIN_SETTINGS_CONTACTS_UPDATED',
      entityType: 'platform_settings',
      before,
      after: await this.getContacts(),
    });
  }

  /** `lastChanges.contacts` (SPEC-030-04 R1). */
  async getContactsLastChange(): Promise<SettingsChangeView | undefined> {
    const change = await this.platform.getSupportContactsChange();
    return change ? this.changeView(change.byUserId, change.at) : undefined;
  }

  /** `lastChanges.company` (R2) — who last touched this section, and when. */
  async getCompanyLastChange(): Promise<SettingsChangeView | undefined> {
    const row = await this.prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
      select: { updatedByUserId: true, updatedAt: true },
    });
    if (!row?.updatedByUserId) return undefined;
    return this.changeView(row.updatedByUserId, row.updatedAt);
  }

  private async changeView(userId: string, at: Date): Promise<SettingsChangeView> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true },
    });
    return { at: at.toISOString(), by: { id: userId, fullName: user?.fullName ?? null } };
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
