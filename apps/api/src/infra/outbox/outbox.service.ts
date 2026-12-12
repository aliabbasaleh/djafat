import { Injectable } from '@nestjs/common';
import type { DomainEventType } from '@djafat/types';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface OutboxWrite {
  aggregate: string;
  aggregateId: string;
  eventType: DomainEventType;
  payload: Prisma.InputJsonValue;
}

/**
 * One row that exhausted `outbox-relay`'s automatic retry budget (status
 * `failed`). It is still retried — every 5 minutes, capped backoff, by
 * design (docs/27 §2: a domain event must eventually be delivered, so there
 * is no true dead end) — this is deliberately a diagnostic view, not a
 * queue to drain. No `payload`: `aggregateId` is enough to look the real
 * record up in its own table without carrying its data a second place.
 */
export interface StuckOutboxRow {
  readonly id: string;
  readonly aggregate: string;
  readonly aggregateId: string;
  readonly eventType: string;
  readonly attempts: number;
  readonly lastError: string | null;
  readonly createdAt: string;
  readonly nextAttemptAt: string;
}

/**
 * Transactional outbox writer. Callers pass their own transaction client so the
 * event row is committed atomically with the business change (docs/05 §5.4).
 * The `outbox-relay` worker publishes rows with retry/backoff/DLQ.
 */
@Injectable()
export class OutboxService {
  constructor(private readonly prisma: PrismaService) {}

  /** Enqueue an event INSIDE an existing transaction. */
  async enqueue(tx: Prisma.TransactionClient, event: OutboxWrite): Promise<void> {
    await tx.outbox.create({
      data: {
        aggregate: event.aggregate,
        aggregateId: event.aggregateId,
        eventType: event.eventType,
        payload: event.payload,
      },
    });
  }

  /** Convenience: run `work` in a transaction and append one event on success. */
  async withEvent<T>(
    work: (tx: Prisma.TransactionClient) => Promise<{ result: T; event: OutboxWrite }>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      const { result, event } = await work(tx);
      await this.enqueue(tx, event);
      return result;
    });
  }

  /**
   * Admin observability: rows stuck in the `failed` status, oldest first —
   * the ones an operator would want to look at, since the relay itself only
   * logs each one once, the moment it first crosses MAX_ATTEMPTS (10).
   */
  async listStuck(page: number, limit: number): Promise<{ rows: StuckOutboxRow[]; total: number }> {
    const where = { status: 'failed' };
    const [rows, total] = await Promise.all([
      this.prisma.outbox.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.outbox.count({ where }),
    ]);
    return {
      rows: rows.map((r) => ({
        id: r.id,
        aggregate: r.aggregate,
        aggregateId: r.aggregateId,
        eventType: r.eventType,
        attempts: r.attempts,
        lastError: r.lastError,
        createdAt: r.createdAt.toISOString(),
        nextAttemptAt: r.nextAttemptAt.toISOString(),
      })),
      total,
    };
  }
}
