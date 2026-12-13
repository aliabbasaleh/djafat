import { ApiClientError, NETWORK_MESSAGE, type SmsAside, type SmsGateway } from '@djafat/sdk';
import { PAYMENT_PROVIDER, wordsOf } from './labels';
import { orderTime } from './orders';
import { ndjamenaNowInput, type ReceiptFormValues } from './receipts';

/**
 * FEAT-036 (SPEC-036-01 to 03): the « Téléphones SMS » tab of the Finance page — the merchant
 * phones that forward the operators' SMS (FEAT-016), adding one, the SMS put aside, and the
 * Accueil's line for silent phones. Pure.
 */

/** FEAT-036-Q05: the wallets DJAFAT knows; the server refuses one that is not configured. */
export const PHONE_PROVIDERS: ReadonlyArray<{ readonly code: string; readonly label: string }> = [
  'airtel_money',
  'tigo_cash',
  'moov_money',
].map((code) => ({ code, label: wordsOf(PAYMENT_PROVIDER, code) }));

export type PhoneBadge = {
  readonly text: 'Actif' | 'Silencieux' | 'Désactivé';
  readonly tone: 'success' | 'danger' | 'neutral';
};

/** SPEC-036-01 R2: switched off first, then silent (nothing for 5 min, or never), else active. */
export function phoneBadge(phone: SmsGateway): PhoneBadge {
  if (!phone.active) return { text: 'Désactivé', tone: 'neutral' };
  if (phone.silent) return { text: 'Silencieux', tone: 'danger' };
  return { text: 'Actif', tone: 'success' };
}

/** SPEC-036-01 R2: « Jamais », « à l'instant », « il y a 12 min », then the time (N'Djamena). */
export function lastSeenText(iso: string | null, nowMs: number): string {
  if (!iso) return 'Jamais';
  const ago = nowMs - new Date(iso).getTime();
  if (ago < 60_000) return 'à l’instant';
  if (ago < 60 * 60_000) return `il y a ${Math.floor(ago / 60_000)} min`;
  return orderTime(iso, nowMs);
}

export interface PhoneRow {
  readonly id: string;
  readonly name: string;
  readonly operator: string;
  readonly lastSeen: string;
  readonly badge: PhoneBadge;
}

export function phoneRow(phone: SmsGateway, nowMs: number): PhoneRow {
  return {
    id: phone.id,
    name: phone.label,
    operator: wordsOf(PAYMENT_PROVIDER, phone.providerCode),
    lastSeen: lastSeenText(phone.lastSeenAt, nowMs),
    badge: phoneBadge(phone),
  };
}

export const PHONES_EMPTY =
  'Aucun téléphone. Ajoutez le téléphone marchand qui reçoit les SMS de l’opérateur : DJAFAT rapprochera alors les transferts tout seul.';

// ── The Accueil (SPEC-036-03) ───────────────────────────────────────────────────

/** Active phones that sent nothing for 5 minutes (a switched-off phone is not a problem). */
export function silentCount(phones: readonly SmsGateway[]): number {
  return phones.filter((p) => p.active && p.silent).length;
}

/** « 1 téléphone SMS silencieux », « 2 téléphones SMS silencieux »; null when none. */
export function silentLine(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? '1 téléphone SMS silencieux' : `${count} téléphones SMS silencieux`;
}

/** The Finance tab, opened from a link (`?onglet=telephones`). */
export const PHONES_TAB_HREF = '/admin/finance?onglet=telephones';
export type FinanceTabId = 'balances' | 'receipts' | 'phones';
export function financeTabFromSearch(search: string): FinanceTabId {
  const tab = new URLSearchParams(search).get('onglet');
  if (tab === 'telephones') return 'phones';
  if (tab === 'recus') return 'receipts';
  return 'balances';
}

// ── « Ajouter un téléphone » (SPEC-036-01) ──────────────────────────────────────

export type PhoneField = 'provider' | 'label';
export const PHONE_FIELDS: readonly PhoneField[] = ['provider', 'label'];
export interface PhoneFormValues {
  readonly provider: string;
  readonly label: string;
}

export function phoneFieldError(field: PhoneField, values: PhoneFormValues): string | null {
  if (field === 'provider') {
    return PHONE_PROVIDERS.some((p) => p.code === values.provider)
      ? null
      : 'Choisissez l’opérateur.';
  }
  const label = values.label.trim();
  if (!label) return 'Donnez un nom au téléphone (par exemple « Téléphone Airtel 1 »).';
  return label.length > 80 ? 'Le nom a 80 caractères au plus.' : null;
}

/** SPEC-036-01 R4: a refusal in French, under its field when it has one. */
export function registerError(err: unknown): {
  readonly field: PhoneField | null;
  readonly message: string;
} {
  if (err instanceof ApiClientError) {
    const code = String(err.code);
    // Seen in Chrome (2026-12-13): a server without `SMS_GATEWAY_ENCRYPTION_KEY` answers 503 with the
    // same code as an unknown wallet — it is not the operator's fault.
    if (err.status === 503) {
      return {
        field: null,
        message:
          'Les téléphones SMS ne sont pas encore réglés sur ce serveur (clé de chiffrement manquante) : à faire côté serveur.',
      };
    }
    if (code === 'PROVIDER_UNAVAILABLE') {
      return { field: 'provider', message: 'Cet opérateur n’est pas actif sur DJAFAT.' };
    }
    if (code === 'VALIDATION_ERROR')
      return { field: 'label', message: 'Vérifiez le nom du téléphone.' };
    if (code === 'NETWORK') return { field: null, message: NETWORK_MESSAGE };
    if (err.status === 403)
      return { field: null, message: 'Votre compte ne peut pas ajouter de téléphone.' };
  }
  return { field: null, message: 'Le téléphone n’a pas pu être ajouté : réessayez.' };
}

export interface SetupLine {
  readonly label: string;
  readonly value: string;
  /** Shown in a fixed-width font and copied as is. */
  readonly code: boolean;
}

/** The API's absolute address, even when the console is built with a relative one (« /v1 »). */
export function absoluteApiBase(apiBase: string, origin: string): string {
  const base = apiBase.replace(/\/+$/, '');
  return /^https?:\/\//.test(base)
    ? base
    : `${origin.replace(/\/+$/, '')}${base.startsWith('/') ? '' : '/'}${base}`;
}

/**
 * SPEC-036-01 R3: what the forwarding app needs — the phone's id, its secret, where to send, how
 * to sign (`sms-receipt-parser.ts` `verifyGatewaySignature`) and what to send (`ForwardedSmsSchema`).
 */
export function setupLines(
  apiBase: string,
  origin: string,
  id: string,
  secret: string,
): SetupLine[] {
  return [
    { label: 'Identifiant du téléphone', value: id, code: true },
    { label: 'Secret', value: secret, code: true },
    {
      label: 'Adresse d’envoi (POST)',
      value: `${absoluteApiBase(apiBase, origin)}/payments/mobile-money/sms-gateways/${id}/messages`,
      code: true,
    },
    {
      label: 'Corps (JSON)',
      value:
        '{ "seq": 1, "from": "<expéditeur>", "body": "<texte du SMS>", "receivedAt": "<date ISO>" }',
      code: true,
    },
    {
      label: 'Signature',
      value:
        'En-tête x-djafat-timestamp : l’heure en secondes Unix (5 min d’écart au plus). En-tête x-djafat-signature : HMAC-SHA256 en hexadécimal de « horodatage.corps » avec le secret. « seq » augmente à chaque SMS.',
      code: false,
    },
  ];
}

export const SECRET_WARNING = 'Notez-le maintenant : il ne sera plus affiché.';
export const SECRET_CONFIRM = 'J’ai noté le secret';

// ── SMS put aside (SPEC-036-02) ─────────────────────────────────────────────────

const REASONS: Record<string, { readonly text: string; readonly hint: string }> = {
  unknown_sender: {
    text: 'Expéditeur inconnu',
    hint: 'Le SMS ne vient pas d’un numéro de l’opérateur.',
  },
  no_template: {
    text: 'Message non compris',
    hint: 'DJAFAT ne reconnaît pas la forme de ce SMS.',
  },
  quarantined: {
    text: 'Solde incohérent',
    hint: 'Le solde annoncé ne suit pas le précédent : SMS peut-être falsifié, à vérifier sur le téléphone.',
  },
};

export interface AsideRow {
  readonly id: string;
  readonly when: string;
  readonly phone: string;
  readonly reason: string;
  readonly hint: string;
  readonly sender: string;
  readonly body: string;
}

export function asideRow(sms: SmsAside, phones: readonly SmsGateway[], nowMs: number): AsideRow {
  const reason = REASONS[sms.outcome] ?? { text: 'À vérifier', hint: '' };
  return {
    id: sms.id,
    when: orderTime(sms.receivedAt, nowMs),
    phone: phones.find((p) => p.id === sms.deviceId)?.label ?? 'Téléphone inconnu',
    reason: reason.text,
    hint: reason.hint,
    sender: sms.sender,
    body: sms.body,
  };
}

export const ASIDE_EMPTY = 'Aucun SMS mis de côté : chaque SMS reçu a été compris.';
export const ASIDE_NOTE =
  'DJAFAT ne devine jamais un montant : recopiez le numéro de transaction, le montant et le payeur depuis le texte. Le SMS reste dans la liste une fois le reçu saisi.';

/** SPEC-036-02 R3: the receipt form with what is sure — the phone's operator and the SMS's time. */
export function receiptPrefill(
  sms: SmsAside,
  phones: readonly SmsGateway[],
): Partial<ReceiptFormValues> {
  const provider = phones.find((p) => p.id === sms.deviceId)?.providerCode ?? '';
  return {
    provider,
    receivedAt: ndjamenaNowInput(new Date(sms.receivedAt).getTime()),
  };
}
