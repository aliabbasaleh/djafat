import { describe, expect, it } from 'vitest';
import { ApiClientError, type AdminSettings, type MobileMoneySetting } from '@djafat/sdk';
import { adminGroups, isAllowedPath } from './admin-nav';
import {
  amountText,
  changeText,
  companyErrors,
  companyForm,
  companyRequest,
  contactsErrors,
  contactsRequest,
  documentProblem,
  durationText,
  loadOutcome,
  merchantNumberWarning,
  mobileMoneyErrors,
  mobileMoneyForm,
  mobileMoneyRequest,
  mobileMoneyView,
  orderRulesErrors,
  orderRulesRequest,
  serverProblems,
  textOrNotSet,
} from './settings';

/** Spaces as people see them (French figures use narrow no-break spaces). */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

const AIRTEL: MobileMoneySetting = {
  providerCode: 'airtel_money',
  displayName: 'Airtel Money',
  enabled: true,
  merchantNumber: '+23560000010',
  feeBps: 100,
  maxAmountMinor: '500000',
  apiKeyConfigured: false,
};
const MOOV: MobileMoneySetting = {
  providerCode: 'moov_money',
  displayName: 'Moov Money',
  enabled: false,
  merchantNumber: null,
  feeBps: null,
  maxAmountMinor: null,
  apiKeyConfigured: false,
};
const COMPANY: AdminSettings['company'] = {
  legalName: 'DJAFAT',
  address: null,
  phone: '+23566868973',
  email: null,
  rccmNumber: null,
  nifNumber: null,
  rccmDocument: null,
  nifDocument: null,
};

describe('SPEC-030-01 — la page « Paramètres »', () => {
  it('SPEC-030-01-SC01 — « Paramètres » finit « Réglages » pour un administrateur ; ni support ni finance', () => {
    for (const roles of [['admin'], ['super_admin']]) {
      const reglages = adminGroups({ roles }).find((group) => group.title === 'Réglages');
      expect(reglages?.items.at(-1)).toMatchObject({
        label: 'Paramètres',
        href: '/admin/settings',
        icon: 'settings',
      });
    }
    for (const roles of [['support'], ['finance']]) {
      const items = adminGroups({ roles }).flatMap((group) => group.items);
      expect(items.some((item) => item.href === '/admin/settings')).toBe(false);
      expect(isAllowedPath('/admin/settings', items)).toBe(false);
    }
  });

  it('SPEC-030-01-SC02 — chaque opérateur, d’après la réponse du serveur', () => {
    const airtel = mobileMoneyView(AIRTEL);
    expect({ ...airtel, fee: plain(airtel.fee), cap: plain(airtel.cap) }).toEqual({
      code: 'airtel_money',
      name: 'Airtel Money',
      status: 'Actif',
      number: '+235 60 00 00 10',
      fee: '1 %',
      cap: '500 000 FCFA',
      apiKey: 'non configurée',
    });
    expect(mobileMoneyView(MOOV)).toMatchObject({
      status: 'Inactif',
      number: 'à renseigner',
      fee: '—',
      cap: 'sans plafond',
    });
    expect(plain(mobileMoneyView({ ...AIRTEL, feeBps: 150 }).fee)).toBe('1,5 %');
    expect(textOrNotSet(COMPANY.email)).toBe('à renseigner');
    expect(plain(amountText('10000'))).toBe('10 000 FCFA');
    expect(amountText('12.5')).toBe('—');
    expect(durationText(900)).toBe('15 min');
  });

  it('SPEC-030-01-SC03 — la dernière modification, à l’heure de N’Djamena', () => {
    expect(
      plain(
        changeText({ at: '2026-12-06T14:02:00Z', by: { id: 'u-1', fullName: 'Awa Mahamat' } }) ??
          '',
      ),
    ).toBe('Modifié le 6 déc. 2026 à 15:02 par Awa Mahamat');
    expect(changeText(undefined)).toBeNull();
  });

  it('SPEC-030-01-SC04 — route absente (404) : l’attente ; toute autre erreur : une erreur de chargement', () => {
    expect(loadOutcome(new ApiClientError({ status: 404, code: 'NOT_FOUND', message: 'x' }))).toBe(
      'waiting',
    );
    expect(loadOutcome(new ApiClientError({ status: 500, code: 'UNKNOWN', message: 'x' }))).toBe(
      'error',
    );
    expect(loadOutcome(new Error('réseau'))).toBe('error');
  });
});

describe('SPEC-030-02 — modifier un réglage', () => {
  it('SPEC-030-02-SC01 — opérateur : les valeurs tapées deviennent le format du serveur', () => {
    expect(
      mobileMoneyRequest({
        enabled: true,
        merchantNumber: '60 00 00 11',
        fee: '1,5',
        cap: '500 000',
      }),
    ).toEqual({
      enabled: true,
      merchantNumber: '+23560000011',
      feeBps: 150,
      maxAmountMinor: '500000',
    });
    expect(mobileMoneyRequest({ enabled: false, merchantNumber: '', fee: '', cap: '' })).toEqual({
      enabled: false,
      merchantNumber: null,
      feeBps: null,
      maxAmountMinor: null,
    });
    expect(plain(mobileMoneyForm(AIRTEL).cap)).toBe('500 000');
    expect(mobileMoneyForm(AIRTEL).merchantNumber).toBe('60 00 00 10');
  });

  it('SPEC-030-02-SC02 — opérateur : les messages de chaque champ', () => {
    const base = { enabled: true, merchantNumber: '60 00 00 10', fee: '1', cap: '' };
    expect(mobileMoneyErrors({ ...base, merchantNumber: '' }).merchantNumber).toBe(
      'Indiquez le numéro marchand.',
    );
    expect(mobileMoneyErrors({ ...base, merchantNumber: '22 51 00 00' }).merchantNumber).toBe(
      'Ce numéro est un fixe : indiquez un numéro de portable (ex. 66 12 34 56).',
    );
    expect(mobileMoneyErrors({ ...base, merchantNumber: '+33 6 12 34 56 78' }).merchantNumber).toBe(
      'Le numéro Mobile Money est un numéro du Tchad : il commence par +235 (ex. 66 12 34 56).',
    );
    expect(mobileMoneyErrors({ ...base, fee: '120' }).fee).toBe(
      'Indiquez des frais entre 0 et 100 %.',
    );
    expect(mobileMoneyErrors({ ...base, cap: '12,5' }).cap).toBe(
      'Le plafond est un nombre entier de FCFA (ex. 500000).',
    );
    expect(mobileMoneyErrors({ ...base, enabled: false, merchantNumber: '' })).toEqual({});
    expect(mobileMoneyErrors({ ...base, fee: '0' })).toEqual({});
  });

  it('SPEC-030-02-SC03 — numéro marchand changé : l’avertissement et l’ancien numéro ; revenu, plus rien', () => {
    const changed = merchantNumberWarning(AIRTEL, {
      ...mobileMoneyForm(AIRTEL),
      merchantNumber: '60 00 00 11',
    });
    expect(changed).toBe(
      'Ce numéro reçoit l’argent de tous les clients qui paient par Airtel Money : vérifiez-le deux fois. Avant : +235 60 00 00 10.',
    );
    expect(merchantNumberWarning(AIRTEL, mobileMoneyForm(AIRTEL))).toBeNull();
  });

  it('SPEC-030-02-SC04 — société, commandes, contacts : règles et format', () => {
    expect(companyErrors({ ...companyForm(COMPANY), legalName: ' ' }).legalName).toBe(
      'Indiquez la raison sociale.',
    );
    expect(companyRequest(companyForm(COMPANY))).toEqual({
      legalName: 'DJAFAT',
      address: null,
      phone: '+23566868973',
      email: null,
      rccmNumber: null,
      nifNumber: null,
    });
    expect(orderRulesErrors({ t1: '10 000', t2: '8 000', t3: '60 000', minutes: '90' })).toEqual({
      t2: 'Chaque palier doit être au moins égal au précédent.',
      minutes: 'Indiquez un délai entre 5 et 60 minutes.',
    });
    expect(orderRulesRequest({ t1: '10 000', t2: '25 000', t3: '60 000', minutes: '15' })).toEqual({
      codCapsMinor: { t1: '10000', t2: '25000', t3: '60000' },
      unpaidOrderTtlSeconds: 900,
    });
    expect(
      contactsErrors({ whatsappOrderNumber: '', callNumber: '', supportEmail: 'support@djafat' }),
    ).toEqual({
      supportEmail: 'Adresse e-mail invalide.',
    });
    expect(
      contactsRequest({
        whatsappOrderNumber: '66 86 89 73',
        callNumber: '',
        supportEmail: 'support@djafat.com',
      }),
    ).toEqual({
      whatsappOrderNumber: '+23566868973',
      callNumber: null,
      supportEmail: 'support@djafat.com',
    });
  });

  it('SPEC-030-02-SC05 — certificat : type et poids vérifiés avant l’envoi', () => {
    const refused = 'Le certificat doit être un PDF, une photo JPEG ou PNG, de 5 Mo au plus.';
    expect(documentProblem({ type: 'application/msword', size: 10_000 })).toBe(refused);
    expect(documentProblem({ type: 'image/jpeg', size: 7 * 1024 * 1024 })).toBe(refused);
    expect(documentProblem({ type: 'application/pdf', size: 1024 * 1024 })).toBeNull();
  });

  it('SPEC-030-02-SC06 — un refus du serveur sur un champ va sous ce champ ; un autre, en haut du formulaire', () => {
    const invalid = new ApiClientError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Invalid',
      details: [{ path: 'supportEmail', message: 'Adresse invalide.' }],
    });
    expect(
      serverProblems(invalid, ['whatsappOrderNumber', 'callNumber', 'supportEmail'] as const),
    ).toEqual({
      fields: { supportEmail: 'Adresse invalide.' },
      general: null,
    });
    const down = new ApiClientError({
      status: 503,
      code: 'UNKNOWN',
      message: 'Service indisponible.',
    });
    expect(serverProblems(down, ['supportEmail'] as const)).toEqual({
      fields: {},
      general: 'Les paramètres n’ont pas pu être enregistrés. Service indisponible.',
    });
  });
});
