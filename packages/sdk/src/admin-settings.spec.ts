import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

// FEAT-030 — docs/features/FEAT-030-parametres-admin (SPEC-030-03).
interface Call {
  method: string;
  url: string;
  contentType: string | null;
  body: unknown;
}

function client() {
  const calls: Call[] = [];
  const api = createApiClient({
    baseUrl: 'http://api.test/v1',
    fetchImpl: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      calls.push({
        method: init?.method ?? 'GET',
        url: String(input),
        contentType: headers.get('content-type'),
        body: init?.body,
      });
      return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
    }) as unknown as typeof fetch,
  });
  return { api, calls };
}

const json = (call: Call | undefined) => JSON.parse(String(call?.body)) as unknown;

describe('SPEC-030-03 — le client des paramètres de la console admin', () => {
  it('SPEC-030-03-SC01 (v2) — les sept appels : méthodes, chemins et corps (règles de commande : plafonds à plat, comme le serveur)', async () => {
    const { api, calls } = client();
    const pdf = new Blob([Uint8Array.of(0x25, 0x50, 0x44, 0x46)], { type: 'application/pdf' });

    await api.admin.settings.get();
    await api.admin.settings.updateMobileMoney('airtel_money', {
      enabled: true,
      merchantNumber: '+23560000011',
      feeBps: 150,
      maxAmountMinor: '500000',
    });
    await api.admin.settings.updateCompany({
      legalName: 'DJAFAT',
      address: null,
      phone: '+23566868973',
      email: null,
      rccmNumber: null,
      nifNumber: null,
    });
    await api.admin.settings.uploadCompanyDocument('rccm', pdf);
    await api.admin.settings.companyDocumentLink('nif');
    await api.admin.settings.updateOrderRules({
      codCapsMinor: { t1: '10000', t2: '25000', t3: '60000' },
      unpaidOrderTtlSeconds: 900,
    });
    await api.admin.settings.updateContacts({
      whatsappOrderNumber: '+23566868973',
      callNumber: null,
      supportEmail: 'support@djafat.com',
    });

    expect(calls.map((c) => `${c.method} ${c.url.replace('http://api.test/v1', '')}`)).toEqual([
      'GET /admin/settings',
      'PUT /admin/settings/mobile-money/airtel_money',
      'PUT /admin/settings/company',
      'POST /admin/settings/company/documents/rccm',
      'GET /admin/settings/company/documents/nif',
      'PUT /admin/settings/order-rules',
      'PUT /admin/settings/contacts',
    ]);
    expect(json(calls[1])).toEqual({
      enabled: true,
      merchantNumber: '+23560000011',
      feeBps: 150,
      maxAmountMinor: '500000',
    });
    expect(json(calls[2])).toMatchObject({ legalName: 'DJAFAT', phone: '+23566868973' });
    expect(calls[3]).toMatchObject({ contentType: 'application/pdf', body: pdf });
    // SPEC-030-03 v2: the server built by the owner takes the three caps flat.
    expect(json(calls[5])).toEqual({
      unpaidOrderTtlSeconds: 900,
      codCapT1Minor: '10000',
      codCapT2Minor: '25000',
      codCapT3Minor: '60000',
    });
    expect(json(calls[6])).toEqual({
      whatsappOrderNumber: '+23566868973',
      callNumber: null,
      supportEmail: 'support@djafat.com',
    });
  });

  it('SPEC-030-02 R8 — un fichier d’un autre type part en octet-stream (le serveur le refuse, 415)', async () => {
    const { api, calls } = client();
    const word = new Blob([Uint8Array.of(0)], { type: 'application/msword' });
    await api.admin.settings.uploadCompanyDocument('nif', word);
    expect(calls[0]).toMatchObject({ contentType: 'application/octet-stream' });
  });
});
