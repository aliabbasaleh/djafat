import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

describe('notifications client (FEAT-027)', () => {
  it('SPEC-027-03 R5 — the three existing routes, with their parameters', async () => {
    const calls: Array<{ method: string; url: string }> = [];
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ method: init?.method ?? 'GET', url: String(input) });
        return new Response(JSON.stringify({ items: [], unread: 0 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    await client.notifications.list({ limit: 10 });
    await client.notifications.unreadCount();
    await client.notifications.markRead('n/1');

    expect(calls).toEqual([
      { method: 'GET', url: 'http://api.test/v1/notifications?limit=10' },
      { method: 'GET', url: 'http://api.test/v1/notifications/unread-count' },
      { method: 'POST', url: 'http://api.test/v1/notifications/n%2F1/read' },
    ]);
  });
});
