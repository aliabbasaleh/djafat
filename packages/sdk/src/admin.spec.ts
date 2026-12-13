import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

// FEAT-034 — docs/features/FEAT-034-console-admin (SPEC-034-04: the stuck events).

describe('SPEC-034-04 — la liste des événements bloqués', () => {
  it('SPEC-034-04 — `outbox.stuck` lit `GET /admin/outbox/stuck` avec la page et la taille', async () => {
    const urls: string[] = [];
    const api = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: vi.fn(async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return new Response(JSON.stringify({ rows: [], total: 0, page: 2, limit: 20 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });
    await expect(api.admin.outbox.stuck({ page: 2, limit: 20 })).resolves.toEqual({
      rows: [],
      total: 0,
      page: 2,
      limit: 20,
    });
    await api.admin.outbox.stuck();
    expect(urls).toEqual([
      'http://api.test/v1/admin/outbox/stuck?page=2&limit=20',
      'http://api.test/v1/admin/outbox/stuck',
    ]);
  });
});
