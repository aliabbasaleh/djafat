import { describe, expect, it, vi } from 'vitest';
import { OutboxService } from './outbox.service';
import type { PrismaService } from '../prisma/prisma.service';

interface OutboxRow {
  id: string;
  aggregate: string;
  aggregateId: string;
  eventType: string;
  payload: unknown;
  status: string;
  attempts: number;
  lastError: string | null;
  nextAttemptAt: Date;
  createdAt: Date;
}

function row(overrides: Partial<OutboxRow> = {}): OutboxRow {
  return {
    id: 'o1',
    aggregate: 'order',
    aggregateId: 'order-1',
    eventType: 'order.placed',
    payload: {},
    status: 'failed',
    attempts: 12,
    lastError: 'ECONNREFUSED',
    nextAttemptAt: new Date('2026-12-11T10:00:00Z'),
    createdAt: new Date('2026-12-10T08:00:00Z'),
    ...overrides,
  };
}

function prismaStub(rows: OutboxRow[]) {
  return {
    outbox: {
      findMany: vi.fn(
        ({ where, skip, take }: { where: { status: string }; skip: number; take: number }) =>
          Promise.resolve(
            rows
              .filter((r) => r.status === where.status)
              .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
              .slice(skip, skip + take),
          ),
      ),
      count: vi.fn(({ where }: { where: { status: string } }) =>
        Promise.resolve(rows.filter((r) => r.status === where.status).length),
      ),
    },
  } as unknown as PrismaService;
}

describe('OutboxService.listStuck — admin observability for DLQ-status rows', () => {
  it('returns only `failed` rows, oldest first, with the total count across all pages', async () => {
    const prisma = prismaStub([
      row({ id: 'o1', createdAt: new Date('2026-12-10T08:00:00Z') }),
      row({ id: 'o2', createdAt: new Date('2026-12-09T08:00:00Z') }), // older — should come first
      row({ id: 'o3', status: 'pending' }), // not stuck — must be excluded
      row({ id: 'o4', status: 'published' }), // not stuck — must be excluded
    ]);
    const svc = new OutboxService(prisma);

    const { rows, total } = await svc.listStuck(1, 20);

    expect(total).toBe(2);
    expect(rows.map((r) => r.id)).toEqual(['o2', 'o1']);
  });

  it('never leaks the payload — only diagnostic metadata', async () => {
    const prisma = prismaStub([row({ payload: { secret: 'should-never-appear' } })]);
    const svc = new OutboxService(prisma);

    const { rows } = await svc.listStuck(1, 20);

    expect(rows[0]).not.toHaveProperty('payload');
    expect(JSON.stringify(rows[0])).not.toContain('should-never-appear');
  });

  it('paginates correctly (page 2 skips the first page worth of rows)', async () => {
    const prisma = prismaStub([
      row({ id: 'a', createdAt: new Date('2026-12-01T00:00:00Z') }),
      row({ id: 'b', createdAt: new Date('2026-12-02T00:00:00Z') }),
      row({ id: 'c', createdAt: new Date('2026-12-03T00:00:00Z') }),
    ]);
    const svc = new OutboxService(prisma);

    const page1 = await svc.listStuck(1, 2);
    const page2 = await svc.listStuck(2, 2);

    expect(page1.rows.map((r) => r.id)).toEqual(['a', 'b']);
    expect(page2.rows.map((r) => r.id)).toEqual(['c']);
    expect(page1.total).toBe(3);
  });

  it('serializes dates as ISO strings and carries attempts/lastError through', async () => {
    const prisma = prismaStub([row({ attempts: 37, lastError: 'gateway timeout' })]);
    const svc = new OutboxService(prisma);

    const { rows } = await svc.listStuck(1, 20);

    expect(rows[0]).toMatchObject({
      attempts: 37,
      lastError: 'gateway timeout',
      createdAt: '2026-12-10T08:00:00.000Z',
      nextAttemptAt: '2026-12-11T10:00:00.000Z',
    });
  });

  it('returns an empty list, total 0, when nothing is stuck', async () => {
    const prisma = prismaStub([row({ status: 'published' })]);
    const svc = new OutboxService(prisma);

    expect(await svc.listStuck(1, 20)).toEqual({ rows: [], total: 0 });
  });
});
