import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { PlatformService } from '../platform/platform.service';
import { PhotoStorage, PRIVATE_LINK_SECONDS } from '../../infra/storage/photo-storage';
import type {
  CompanyDocumentKind,
  CompanySettingsInput,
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
  readonly rccmDocument: CompanyDocumentView | null;
  readonly nifDocument: CompanyDocumentView | null;
}

interface CompanyDocumentColumns {
  readonly rccmDocumentKey: string | null;
  readonly rccmDocumentUploadedAt: Date | null;
  readonly nifDocumentKey: string | null;
  readonly nifDocumentUploadedAt: Date | null;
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
 * FEAT-030 (SPEC-030-03): backs `/admin/settings`. `company` (FEAT-030.A) and
 * `orderRules` (FEAT-030.C) have real storage here; `mobileMoney` (FEAT-030.D)
 * and `contacts` are still honest placeholders, filled in by the controller
 * directly so the response already matches the full `AdminSettings` shape.
 */
@Injectable()
export class AdminSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly platform: PlatformService,
    private readonly photos: PhotoStorage,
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
    row:
      | ({
          legalName: string;
          address: string | null;
          phone: string | null;
          email: string | null;
          rccmNumber: string | null;
          nifNumber: string | null;
        } & Partial<CompanyDocumentColumns>)
      | null,
  ): CompanySettingsView {
    return {
      legalName: row?.legalName ?? null,
      address: row?.address ?? null,
      phone: row?.phone ?? null,
      email: row?.email ?? null,
      rccmNumber: row?.rccmNumber ?? null,
      nifNumber: row?.nifNumber ?? null,
      rccmDocument: row?.rccmDocumentUploadedAt
        ? { uploadedAt: row.rccmDocumentUploadedAt.toISOString() }
        : null,
      nifDocument: row?.nifDocumentUploadedAt
        ? { uploadedAt: row.nifDocumentUploadedAt.toISOString() }
        : null,
    };
  }

  private documentKeyField(kind: CompanyDocumentKind): 'rccmDocumentKey' | 'nifDocumentKey' {
    return kind === 'rccm' ? 'rccmDocumentKey' : 'nifDocumentKey';
  }

  private documentUploadedAtField(
    kind: CompanyDocumentKind,
  ): 'rccmDocumentUploadedAt' | 'nifDocumentUploadedAt' {
    return kind === 'rccm' ? 'rccmDocumentUploadedAt' : 'nifDocumentUploadedAt';
  }

  /**
   * FEAT-030.B (SPEC-030-02 R8): stores the file, points the row at it, and
   * deletes the PREVIOUS file for this `kind` once the swap is written — so a
   * crash between the two never leaves the row pointing at a deleted file,
   * only (at worst) an orphaned one on disk.
   */
  async uploadCompanyDocument(
    actorUserId: string,
    kind: CompanyDocumentKind,
    bytes: Uint8Array,
  ): Promise<CompanySettingsView> {
    const before = await this.prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
    });
    const { key } = await this.photos.storeDocument('private', bytes);
    const now = new Date();

    const data =
      kind === 'rccm'
        ? { rccmDocumentKey: key, rccmDocumentUploadedAt: now, updatedByUserId: actorUserId }
        : { nifDocumentKey: key, nifDocumentUploadedAt: now, updatedByUserId: actorUserId };
    const after = await this.prisma.companyProfile.upsert({
      where: { id: COMPANY_PROFILE_ID },
      create: { id: COMPANY_PROFILE_ID, legalName: before?.legalName ?? '', ...data },
      update: data,
    });

    const previousKey = before?.[this.documentKeyField(kind)];
    if (previousKey && previousKey !== key) await this.photos.remove(previousKey);

    await this.audit.log({
      actorUserId,
      action: 'ADMIN_SETTINGS_COMPANY_DOCUMENT_UPLOADED',
      entityType: 'company_profile',
      metadata: { kind },
    });

    return this.toCompanyView(after);
  }

  /** FEAT-030.B (SPEC-030-02 R3): a 5-minute link to the stored document, or 404 if none was ever uploaded. */
  async companyDocumentLink(
    kind: CompanyDocumentKind,
  ): Promise<{ url: string; expiresInSeconds: number }> {
    const row = await this.prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
      select: { rccmDocumentKey: true, nifDocumentKey: true },
    });
    const key = row?.[this.documentKeyField(kind)];
    if (!key) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Aucun document envoyé pour ce champ.',
      });
    }
    const url = await this.photos.link(key);
    return { url, expiresInSeconds: PRIVATE_LINK_SECONDS };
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
