import { describe, expect, it } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE, type SmsAside, type SmsGateway } from '@djafat/sdk';
import {
  PHONE_PROVIDERS,
  SECRET_WARNING,
  absoluteApiBase,
  asideRow,
  financeTabFromSearch,
  lastSeenText,
  phoneBadge,
  phoneFieldError,
  phoneRow,
  receiptPrefill,
  registerError,
  setupLines,
  silentCount,
  silentLine,
} from './sms-gateways';

// FEAT-036 — docs/features/FEAT-036-telephones-sms (SPEC-036-01, SPEC-036-02, SPEC-036-03).

const NOW = Date.UTC(2026, 11, 13, 11, 0); // 12:00 in N'Djamena
const phone = (over: Partial<SmsGateway> = {}): SmsGateway => ({
  id: 'dev-1',
  providerCode: 'airtel_money',
  label: 'Téléphone Airtel 1',
  active: true,
  lastSeenAt: new Date(NOW - 2 * 60_000).toISOString(),
  silent: false,
  ...over,
});
const err = (status: number, code: string, message = 'x') =>
  new ApiClientError({ status, code: code as never, message });

describe('SPEC-036-01 — les téléphones', () => {
  it('SPEC-036-01-SC01 — nom, opérateur en mots, dernier signe, badge', () => {
    expect(phoneRow(phone(), NOW)).toEqual({
      id: 'dev-1',
      name: 'Téléphone Airtel 1',
      operator: 'Airtel Money',
      lastSeen: 'il y a 2 min',
      badge: { text: 'Actif', tone: 'success' },
    });
  });

  it('SPEC-036-01-SC02 — silencieux, désactivé, jamais vu', () => {
    expect(phoneBadge(phone({ silent: true }))).toEqual({ text: 'Silencieux', tone: 'danger' });
    expect(phoneBadge(phone({ active: false, silent: true }))).toEqual({
      text: 'Désactivé',
      tone: 'neutral',
    });
    expect(lastSeenText(null, NOW)).toBe('Jamais');
    expect(lastSeenText(new Date(NOW - 20_000).toISOString(), NOW)).toBe('à l’instant');
    expect(lastSeenText(new Date(NOW - 3 * 3600_000).toISOString(), NOW)).toBe('09:00');
  });

  it('SPEC-036-01-SC03 — le formulaire : opérateur et nom', () => {
    expect(PHONE_PROVIDERS.map((p) => p.label)).toEqual([
      'Airtel Money',
      'Tigo Cash',
      'Moov Money',
    ]);
    expect(phoneFieldError('provider', { provider: '', label: 'x' })).toBe(
      'Choisissez l’opérateur.',
    );
    expect(phoneFieldError('label', { provider: 'airtel_money', label: '  ' })).toMatch(
      /^Donnez un nom/,
    );
    expect(phoneFieldError('label', { provider: 'airtel_money', label: 'x'.repeat(81) })).toBe(
      'Le nom a 80 caractères au plus.',
    );
    expect(
      phoneFieldError('label', { provider: 'airtel_money', label: 'Téléphone Airtel 1' }),
    ).toBeNull();
  });

  it('SPEC-036-01-SC04 — opérateur non configuré et autres refus, en français', () => {
    expect(registerError(err(404, 'PROVIDER_UNAVAILABLE'))).toEqual({
      field: 'provider',
      message: 'Cet opérateur n’est pas actif sur DJAFAT.',
    });
    // A server without the SMS key answers 503 with the same code: not the operator's fault.
    expect(
      registerError(
        err(503, 'PROVIDER_UNAVAILABLE', 'SMS ingestion is not configured on this server.'),
      ),
    ).toEqual({
      field: null,
      message:
        'Les téléphones SMS ne sont pas encore réglés sur ce serveur (clé de chiffrement manquante) : à faire côté serveur.',
    });
    expect(registerError(err(0, 'NETWORK', NETWORK_MESSAGE)).message).toBe(NETWORK_MESSAGE);
    expect(registerError(err(500, 'INTERNAL_ERROR', 'Internal server error')).message).toBe(
      'Le téléphone n’a pas pu être ajouté : réessayez.',
    );
  });

  it('SPEC-036-01-SC05 — le secret et les réglages, une seule fois', () => {
    const lines = setupLines(
      'https://api.djafat.com/v1',
      'https://admin.djafat.com',
      'dev-1',
      's3cr3t',
    );
    expect(lines.map((l) => l.label)).toEqual([
      'Identifiant du téléphone',
      'Secret',
      'Adresse d’envoi (POST)',
      'Corps (JSON)',
      'Signature',
    ]);
    expect(lines[1]?.value).toBe('s3cr3t');
    expect(lines[2]?.value).toBe(
      'https://api.djafat.com/v1/payments/mobile-money/sms-gateways/dev-1/messages',
    );
    expect(lines[4]?.value).toContain('HMAC-SHA256');
    expect(SECRET_WARNING).toBe('Notez-le maintenant : il ne sera plus affiché.');
    // A console built with a relative API address still tells the phone a full one.
    expect(absoluteApiBase('/v1', 'https://admin.djafat.com/')).toBe('https://admin.djafat.com/v1');
  });
});

describe('SPEC-036-02 — les SMS mis de côté', () => {
  const sms = (over: Partial<SmsAside> = {}): SmsAside => ({
    id: 's1',
    deviceId: 'dev-1',
    sender: 'AirtelMoney',
    body: 'Vous avez reçu 5000F de 66123456. Trans ID: MP2412.',
    receivedAt: '2026-12-13T10:02:00.000Z',
    outcome: 'no_template',
    ...over,
  });

  it('SPEC-036-02-SC01 — heure, téléphone, raison en mots, expéditeur, texte entier', () => {
    expect(asideRow(sms(), [phone()], NOW)).toMatchObject({
      when: '11:02',
      phone: 'Téléphone Airtel 1',
      reason: 'Message non compris',
      sender: 'AirtelMoney',
      body: 'Vous avez reçu 5000F de 66123456. Trans ID: MP2412.',
    });
    expect(asideRow(sms({ outcome: 'unknown_sender' }), [phone()], NOW).reason).toBe(
      'Expéditeur inconnu',
    );
    expect(asideRow(sms({ outcome: 'quarantined' }), [phone()], NOW).reason).toBe(
      'Solde incohérent',
    );
    expect(asideRow(sms({ deviceId: 'gone' }), [phone()], NOW).phone).toBe('Téléphone inconnu');
  });

  it('SPEC-036-02-SC03 — « Saisir un reçu » : l’opérateur du téléphone et l’heure du SMS, rien d’autre', () => {
    expect(receiptPrefill(sms(), [phone({ providerCode: 'tigo_cash' })])).toEqual({
      provider: 'tigo_cash',
      receivedAt: '2026-12-13T11:02',
    });
  });
});

describe('SPEC-036-03 — l’Accueil', () => {
  it('SPEC-036-03-SC01 — seuls les téléphones actifs et silencieux comptent', () => {
    const phones = [
      phone({ silent: true }),
      phone({ id: 'd2', silent: true, active: false }),
      phone({ id: 'd3' }),
    ];
    expect(silentCount(phones)).toBe(1);
    expect(silentLine(1)).toBe('1 téléphone SMS silencieux');
    expect(silentLine(2)).toBe('2 téléphones SMS silencieux');
    expect(silentLine(0)).toBeNull();
  });

  it('SPEC-036-03-SC02 — le lien ouvre l’onglet des téléphones', () => {
    expect(financeTabFromSearch('?onglet=telephones')).toBe('phones');
    expect(financeTabFromSearch('?onglet=recus')).toBe('receipts');
    expect(financeTabFromSearch('')).toBe('balances');
  });
});
