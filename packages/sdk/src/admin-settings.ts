import type { ApiHttp } from './http.js';
import type { PhotoLink } from './applications.js';

/**
 * FEAT-030 (SPEC-030-03): the admin « Paramètres » — the routes PROPOSED to
 * the repository owner (they do not exist on the server yet; the page shows
 * its waiting state on 404). Every write needs the step-up code (428) and is
 * kept in the history. API keys never travel here: `apiKeyConfigured` only.
 * Amounts are strings of minor units (README, « Règles non négociables »).
 */

export type SettingsSection = 'mobileMoney' | 'company' | 'orderRules' | 'contacts';

export interface MobileMoneySetting {
  readonly providerCode: string;
  readonly displayName: string;
  readonly enabled: boolean;
  /** International format (`+23560000010`), or null. */
  readonly merchantNumber: string | null;
  /** The operator's fee in basis points (100 = 1 %), or null. */
  readonly feeBps: number | null;
  readonly maxAmountMinor: string | null;
  readonly apiKeyConfigured: boolean;
}

export interface CompanyDocument {
  readonly uploadedAt: string;
}

export interface CompanySettings {
  readonly legalName: string | null;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly rccmNumber: string | null;
  readonly nifNumber: string | null;
  readonly rccmDocument: CompanyDocument | null;
  readonly nifDocument: CompanyDocument | null;
}

export interface OrderRulesSettings {
  /** Cash at the door, most per trust tier 1 to 3 (FEAT-015). */
  readonly codCapsMinor: { readonly t1: string; readonly t2: string; readonly t3: string };
  readonly unpaidOrderTtlSeconds: number;
}

export interface ContactSettings {
  readonly whatsappOrderNumber: string | null;
  readonly callNumber: string | null;
  readonly supportEmail: string | null;
}

export interface SettingsChange {
  readonly at: string;
  readonly by: { readonly id: string; readonly fullName: string | null };
}

export interface AdminSettings {
  readonly mobileMoney: readonly MobileMoneySetting[];
  readonly company: CompanySettings;
  readonly orderRules: OrderRulesSettings;
  readonly contacts: ContactSettings;
  readonly lastChanges: Partial<Record<SettingsSection, SettingsChange>>;
}

/**
 * `PUT /admin/settings/order-rules` as the server takes it (SPEC-030-03 v2, the owner's FEAT-030.C): the three caps
 * flat, beside the unpaid-order time limit. The screens keep the shape they read (`codCapsMinor`).
 */
export interface OrderRulesUpdate {
  readonly unpaidOrderTtlSeconds: number;
  readonly codCapT1Minor: string;
  readonly codCapT2Minor: string;
  readonly codCapT3Minor: string;
}

/** SPEC-030-03 v2: the order rules as read, in the server's writing shape. */
export function orderRulesUpdate(rules: OrderRulesSettings): OrderRulesUpdate {
  return {
    unpaidOrderTtlSeconds: rules.unpaidOrderTtlSeconds,
    codCapT1Minor: rules.codCapsMinor.t1,
    codCapT2Minor: rules.codCapsMinor.t2,
    codCapT3Minor: rules.codCapsMinor.t3,
  };
}

export interface MobileMoneyUpdate {
  readonly enabled: boolean;
  readonly merchantNumber: string | null;
  readonly feeBps: number | null;
  readonly maxAmountMinor: string | null;
}

export interface CompanyUpdate {
  readonly legalName: string;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly rccmNumber: string | null;
  readonly nifNumber: string | null;
}

export type CompanyDocumentKind = 'rccm' | 'nif';

/** SPEC-030-02 R8: a certificate is a PDF, a JPEG or a PNG photo, 5 MB at most. */
export const COMPANY_DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const COMPANY_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;

function documentContentType(type: string): string {
  const normalised = type.toLowerCase().split(';')[0]!.trim();
  const known = normalised === 'image/jpg' ? 'image/jpeg' : normalised;
  return (COMPANY_DOCUMENT_TYPES as readonly string[]).includes(known)
    ? known
    : 'application/octet-stream';
}

/** SPEC-030-03 R1, R5: `api.admin.settings`. */
export function createAdminSettingsClient(http: ApiHttp) {
  return {
    get: () => http.get<AdminSettings>('/admin/settings'),
    updateMobileMoney: (providerCode: string, input: MobileMoneyUpdate) =>
      http.put<AdminSettings>(`/admin/settings/mobile-money/${encodeURIComponent(providerCode)}`, {
        body: input,
      }),
    updateCompany: (input: CompanyUpdate) =>
      http.put<AdminSettings>('/admin/settings/company', { body: input }),
    uploadCompanyDocument: (kind: CompanyDocumentKind, file: Blob) =>
      http.post<AdminSettings>(`/admin/settings/company/documents/${encodeURIComponent(kind)}`, {
        binary: { data: file, contentType: documentContentType(file.type) },
      }),
    companyDocumentLink: (kind: CompanyDocumentKind) =>
      http.get<PhotoLink>(`/admin/settings/company/documents/${encodeURIComponent(kind)}`),
    updateOrderRules: (input: OrderRulesSettings) =>
      http.put<AdminSettings>('/admin/settings/order-rules', { body: orderRulesUpdate(input) }),
    updateContacts: (input: ContactSettings) =>
      http.put<AdminSettings>('/admin/settings/contacts', { body: input }),
  };
}
