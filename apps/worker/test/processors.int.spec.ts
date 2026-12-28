import { randomUUID } from 'node:crypto';
import type { OutboxEnvelope } from '@djafat/types';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isTransientDbError, pool, withTransaction } from '../src/db';
import { orderConfirmationTimeoutProcessor } from '../src/processors/order-confirmation-timeout.processor';
import { orderExpiryProcessor } from '../src/processors/order-expiry.processor';
import {
  outboxRelayProcessor,
  type EventPublisher,
} from '../src/processors/outbox-relay.processor';
import { ledgerAssertProcessor } from '../src/processors/ledger-assert.processor';

/**
 * Exercises the REAL worker processors (no mocking of `pg`) against a real
 * Postgres instance with migrations applied and `pnpm db:seed` run (docs/18
 * §19–§20). Requires `pnpm infra:up` — see apps/api/test/README.md. Assumes
 * the Bloc 0.5 walking-skeleton fixtures exist (apps/api/prisma/seed.ts):
 * customer +23566000001, courier +23566000002, restaurant slug chez-fatime.
 */

interface Fixtures {
  countryId: string;
  cityId: string;
  customerId: string;
  restaurantId: string;
}

async function loadFixtures(): Promise<Fixtures> {
  const restaurant = await pool.query<{ id: string; country_id: string; city_id: string }>(
    `SELECT id, country_id, city_id FROM restaurants WHERE slug = 'chez-fatime'`,
  );
  const customer = await pool.query<{ id: string }>(
    `SELECT id FROM users WHERE phone = '+23566000001'`,
  );
  if (!restaurant.rows[0] || !customer.rows[0]) {
    throw new Error(
      'Bloc 0.5 seed fixtures not found — run `pnpm --filter @djafat/api run db:seed` before `test:int`.',
    );
  }
  return {
    countryId: restaurant.rows[0].country_id,
    cityId: restaurant.rows[0].city_id,
    customerId: customer.rows[0].id,
    restaurantId: restaurant.rows[0].id,
  };
}

async function insertOrder(
  fx: Fixtures,
  overrides: { status: string; expiresAt: Date | null },
): Promise<string> {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO orders (
       id, code, idempotency_key, country_id, city_id, customer_id, restaurant_id,
       status, currency, subtotal_minor, delivery_fee_minor, commission_minor,
       courier_fee_minor, total_minor, expires_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'XAF', 4500, 1000, 900, 1000, 5500, $9)`,
    [
      id,
      `DJF-TEST-${id.slice(0, 8)}`,
      `test-idem-${id}`,
      fx.countryId,
      fx.cityId,
      fx.customerId,
      fx.restaurantId,
      overrides.status,
      overrides.expiresAt,
    ],
  );
  return id;
}

async function orderStatus(orderId: string): Promise<string> {
  const { rows } = await pool.query<{ status: string }>(`SELECT status FROM orders WHERE id = $1`, [
    orderId,
  ]);
  return rows[0]!.status;
}

const METHOD_CODE_BY_PROVIDER: Record<string, string> = {
  cash: 'cash_on_delivery',
  mock: 'mobile_money',
};

async function insertPayment(
  orderId: string,
  overrides: { status: string; providerCode: 'cash' | 'mock' },
): Promise<string> {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO payments (
       id, order_id, provider_code, method_code, status, amount_minor, currency, idempotency_key
     ) VALUES ($1, $2, $3, $4, $5, 5500, 'XAF', $6)`,
    [
      id,
      orderId,
      overrides.providerCode,
      METHOD_CODE_BY_PROVIDER[overrides.providerCode],
      overrides.status,
      `test-idem-${id}`,
    ],
  );
  return id;
}

async function paymentStatus(paymentId: string): Promise<string> {
  const { rows } = await pool.query<{ status: string }>(
    `SELECT status FROM payments WHERE id = $1`,
    [paymentId],
  );
  return rows[0]!.status;
}

let fx: Fixtures;

beforeAll(async () => {
  fx = await loadFixtures();
});

afterAll(async () => {
  await pool.end();
});

describe('orderExpiryProcessor (docs/18 §19)', () => {
  it('expires an awaiting_payment order past its TTL, and is idempotent on replay', async () => {
    const past = new Date(Date.now() - 60_000);
    const orderId = await insertOrder(fx, { status: 'awaiting_payment', expiresAt: past });

    const first = await orderExpiryProcessor();
    expect(first.expired).toBeGreaterThanOrEqual(1);
    expect(await orderStatus(orderId)).toBe('expired');

    const history = await pool.query(
      `SELECT from_status, to_status FROM order_status_history WHERE order_id = $1`,
      [orderId],
    );
    expect(history.rows).toEqual([{ from_status: 'awaiting_payment', to_status: 'expired' }]);

    const outboxRows = await pool.query(
      `SELECT event_type FROM outbox WHERE aggregate = 'order' AND aggregate_id = $1`,
      [orderId],
    );
    expect(outboxRows.rows).toEqual([{ event_type: 'order.expired' }]);

    // Idempotent replay: this order no longer matches `status = 'awaiting_payment'`,
    // so a second tick must not touch it again (no duplicate history/outbox rows).
    await orderExpiryProcessor();
    expect(await orderStatus(orderId)).toBe('expired');
    const historyAfterReplay = await pool.query(
      `SELECT count(*)::int AS n FROM order_status_history WHERE order_id = $1`,
      [orderId],
    );
    expect(historyAfterReplay.rows[0]!.n).toBe(1);
  });

  it('also expires the order’s still-pending payment (docs/08 §8.4 step 7) — a late webhook must never credit an abandoned order', async () => {
    const past = new Date(Date.now() - 60_000);
    const orderId = await insertOrder(fx, { status: 'awaiting_payment', expiresAt: past });
    const pendingPaymentId = await insertPayment(orderId, {
      status: 'pending',
      providerCode: 'mock',
    });

    await orderExpiryProcessor();

    expect(await orderStatus(orderId)).toBe('expired');
    expect(await paymentStatus(pendingPaymentId)).toBe('expired');

    const outboxRows = await pool.query(
      `SELECT event_type FROM outbox WHERE aggregate = 'payment' AND aggregate_id = $1`,
      [pendingPaymentId],
    );
    expect(outboxRows.rows).toEqual([{ event_type: 'payment.expired' }]);
  });

  it('never touches a payment that already resolved (succeeded/failed) before the order expired', async () => {
    const past = new Date(Date.now() - 60_000);
    const orderId = await insertOrder(fx, { status: 'awaiting_payment', expiresAt: past });
    const failedPaymentId = await insertPayment(orderId, {
      status: 'failed',
      providerCode: 'mock',
    });

    await orderExpiryProcessor();

    // Stays 'failed', never regressed to 'expired' — expiry only claims
    // still-open payments (pending/authorized).
    expect(await paymentStatus(failedPaymentId)).toBe('failed');
  });

  it('NEVER expires an order that already moved past awaiting_payment (race with payment success)', async () => {
    const past = new Date(Date.now() - 60_000);
    const orderId = await insertOrder(fx, { status: 'awaiting_payment', expiresAt: past });

    // Simulate `payments.markSucceeded` winning the race, atomically and
    // conditionally exactly like the real code does.
    await pool.query(
      `UPDATE orders SET status = 'placed' WHERE id = $1 AND status = 'awaiting_payment'`,
      [orderId],
    );
    expect(await orderStatus(orderId)).toBe('placed');

    await orderExpiryProcessor();
    // The bare conditional UPDATE inside orderExpiryProcessor matches zero rows
    // for this order (status is no longer 'awaiting_payment') — it must stay 'placed'.
    expect(await orderStatus(orderId)).toBe('placed');
  });
});

describe('outboxRelayProcessor (docs/18 §9)', () => {
  it('publishes a pending row and marks it published', async () => {
    const aggregateId = randomUUID();
    await pool.query(
      `INSERT INTO outbox (aggregate, aggregate_id, event_type, payload)
       VALUES ('order', $1, 'order.test_event', $2::jsonb)`,
      [aggregateId, JSON.stringify({ orderId: aggregateId })],
    );

    // The transport is injected, so this asserts the ENVELOPE the relay hands
    // over — not that Redis was called (docs/27 §2: the relay's contract is
    // "durably handed off", and the entry id is the proof).
    const published: OutboxEnvelope[] = [];
    let nextId = 0;
    const publish: EventPublisher = async (event) => {
      await Promise.resolve();
      published.push(event);
      nextId += 1;
      return `1700000000000-${nextId}`;
    };

    const result = await outboxRelayProcessor(publish);
    expect(result.published).toBeGreaterThanOrEqual(1);

    const match = published.find((e) => e.aggregateId === aggregateId);
    expect(match).toBeDefined();
    expect(match!.eventType).toBe('order.test_event');
    // `createdAt` must be the business commit time, readable as a real date.
    expect(Number.isNaN(Date.parse(match!.createdAt))).toBe(false);

    const row = await pool.query(`SELECT status FROM outbox WHERE aggregate_id = $1`, [
      aggregateId,
    ]);
    expect(row.rows[0]!.status).toBe('published');
  });

  it('backs off (never DLQs on the first failure) when publish rejects', async () => {
    const aggregateId = randomUUID();
    await pool.query(
      `INSERT INTO outbox (aggregate, aggregate_id, event_type, payload)
       VALUES ('order', $1, 'order.test_event_fail', $2::jsonb)`,
      [aggregateId, JSON.stringify({})],
    );

    const failingPublish: EventPublisher = async () => {
      throw new Error('redis unreachable (test)');
    };
    await outboxRelayProcessor(failingPublish);

    const row = await pool.query<{ status: string; attempts: number; last_error: string }>(
      `SELECT status, attempts, last_error FROM outbox WHERE aggregate_id = $1`,
      [aggregateId],
    );
    expect(row.rows[0]!.status).toBe('pending'); // below MAX_ATTEMPTS, not DLQ'd yet
    expect(row.rows[0]!.attempts).toBe(1);
    expect(row.rows[0]!.last_error).toMatch(/redis unreachable/);
  });
});

describe('ledgerAssertProcessor (docs/08 §8.9, docs/18 §20)', () => {
  async function insertLedgerAccount(
    code: string,
    type: string,
    ownerType: string | null,
    ownerId: string | null,
  ) {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO ledger_accounts (code, type, owner_type, owner_id, currency)
       VALUES ($1, $2, $3, $4, 'XAF') RETURNING id`,
      [code, type, ownerType, ownerId],
    );
    return rows[0]!.id;
  }

  it('reports zero findings for a balanced group with a matching wallet row', async () => {
    const restaurantId = randomUUID();
    const debitAccountId = await insertLedgerAccount('PSP_CLEARING', 'asset', 'psp', null);
    const creditAccountId = await insertLedgerAccount(
      `RESTAURANT_PAYABLE:${restaurantId}`.slice(0, 200),
      'liability',
      'restaurant',
      restaurantId,
    );
    const groupId = randomUUID();
    await pool.query(
      `INSERT INTO ledger_entry_groups (id, kind, idempotency_key, currency, created_by)
       VALUES ($1, 'order_accrual', $2, 'XAF', 'test')`,
      [groupId, `test:${groupId}`],
    );
    await pool.query(
      `INSERT INTO ledger_entries (entry_group, account_id, direction, amount_minor, currency)
       VALUES ($1, $2, 'debit', 1000, 'XAF'), ($1, $3, 'credit', 1000, 'XAF')`,
      [groupId, debitAccountId, creditAccountId],
    );
    // Matching wallet projection — what LedgerRepository.writeGroup would have done.
    await pool.query(
      `INSERT INTO wallet_balances (owner_type, owner_id, currency, pending_minor)
       VALUES ('restaurant', $1, 'XAF', 1000)`,
      [restaurantId],
    );

    const result = await ledgerAssertProcessor();
    expect(result.unbalancedGroups.find((g) => g.entryGroup === groupId)).toBeUndefined();
    expect(result.walletMismatches.find((m) => m.ownerId === restaurantId)).toBeUndefined();
  });

  it('DETECTS an unbalanced group written directly via SQL (bypassing the app-level invariant)', async () => {
    const debitAccountId = await insertLedgerAccount('PSP_CLEARING', 'asset', 'psp', null);
    const creditAccountId = await insertLedgerAccount('DJAFAT_REVENUE', 'revenue', 'djafat', null);
    const groupId = randomUUID();
    await pool.query(
      `INSERT INTO ledger_entry_groups (id, kind, idempotency_key, currency, created_by)
       VALUES ($1, 'adjustment', $2, 'XAF', 'test')`,
      [groupId, `test:${groupId}`],
    );
    // Deliberately unbalanced: debit 100, credit 90 — the DB has no CHECK for
    // this (it's an app-level invariant), which is exactly why this job exists.
    await pool.query(
      `INSERT INTO ledger_entries (entry_group, account_id, direction, amount_minor, currency)
       VALUES ($1, $2, 'debit', 100, 'XAF'), ($1, $3, 'credit', 90, 'XAF')`,
      [groupId, debitAccountId, creditAccountId],
    );

    const result = await ledgerAssertProcessor();
    const finding = result.unbalancedGroups.find((g) => g.entryGroup === groupId);
    expect(finding).toBeDefined();
    expect(finding).toMatchObject({ debit: '100', credit: '90' });
  });

  it('DETECTS a wallet_balances row that disagrees with its ledger entries', async () => {
    const courierId = randomUUID();
    const debitAccountId = await insertLedgerAccount('PSP_CLEARING', 'asset', 'psp', null);
    const creditAccountId = await insertLedgerAccount(
      `COURIER_PAYABLE:${courierId}`.slice(0, 200),
      'liability',
      'courier',
      courierId,
    );
    const groupId = randomUUID();
    await pool.query(
      `INSERT INTO ledger_entry_groups (id, kind, idempotency_key, currency, created_by)
       VALUES ($1, 'order_accrual', $2, 'XAF', 'test')`,
      [groupId, `test:${groupId}`],
    );
    await pool.query(
      `INSERT INTO ledger_entries (entry_group, account_id, direction, amount_minor, currency)
       VALUES ($1, $2, 'debit', 500, 'XAF'), ($1, $3, 'credit', 500, 'XAF')`,
      [groupId, debitAccountId, creditAccountId],
    );
    // Wallet row deliberately WRONG (should be 500, corrupted to 400).
    await pool.query(
      `INSERT INTO wallet_balances (owner_type, owner_id, currency, pending_minor)
       VALUES ('courier', $1, 'XAF', 400)`,
      [courierId],
    );

    const result = await ledgerAssertProcessor();
    const finding = result.walletMismatches.find((m) => m.ownerId === courierId);
    expect(finding).toBeDefined();
    expect(finding).toMatchObject({ bucket: 'pending', wallet: '400', ledger: '500' });
  });
});

// ─── Losing PostgreSQL mid-job (real database) ───────────────────────────────
// The fake-server unit tests (src/db.spec.ts) prove the mechanics; these prove
// them against the real server: `pg_terminate_backend` is what a PostgreSQL
// restart does to a session. The real processors' transactions must roll back,
// the worker must stay up, and the effect must happen ONCE on the next tick.
// Not covered here: a real PgBouncer (CI talks to PostgreSQL directly); its
// "accepts but never answers" and "refused" failures are covered by the unit
// tests' fake server and closed port.

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits until a backend matching `where` exists, then terminates it. */
async function terminateBackendWhere(where: string): Promise<void> {
  for (let i = 0; i < 100; i += 1) {
    const { rows } = await pool.query<{ pid: number }>(
      `SELECT pid FROM pg_stat_activity
       WHERE datname = current_database() AND pid <> pg_backend_pid() AND ${where}
       LIMIT 1`,
    );
    if (rows[0]) {
      await pool.query(`SELECT pg_terminate_backend($1)`, [rows[0].pid]);
      return;
    }
    await sleep(50);
  }
  throw new Error(`no backend matched: ${where}`);
}

/** The error `p` rejects with; fails the test if it resolves. */
async function rejection(p: Promise<unknown>): Promise<unknown> {
  return p.then(
    () => {
      throw new Error('expected the job to fail');
    },
    (err: unknown) => err,
  );
}

describe('resilience — PostgreSQL drops the connection during a job (real database)', () => {
  it('a transaction whose backend is terminated fails with a transient error, writes nothing, and the next one succeeds', async () => {
    const marker = randomUUID();
    const err = await rejection(
      withTransaction(async (client) => {
        await client.query(
          `INSERT INTO outbox (aggregate, aggregate_id, event_type, payload)
           VALUES ('order', $1, 'order.resilience_marker', '{}'::jsonb)`,
          [marker],
        );
        const { rows } = await client.query<{ pid: number }>(`SELECT pg_backend_pid() AS pid`);
        setTimeout(() => void pool.query(`SELECT pg_terminate_backend($1)`, [rows[0]!.pid]), 200);
        await client.query(`SELECT pg_sleep(10)`);
      }),
    );
    expect(isTransientDbError(err)).toBe(true);

    // Rolled back: the server ends the session's open transaction with it.
    const leftover = await pool.query(`SELECT 1 FROM outbox WHERE aggregate_id = $1`, [marker]);
    expect(leftover.rowCount).toBe(0);

    // PostgreSQL "is back": the pool hands out a fresh connection.
    const value = await withTransaction(async (client) => {
      const { rows } = await client.query<{ one: number }>(`SELECT 1 AS one`);
      return rows[0]!.one;
    });
    expect(value).toBe(1);
  });

  it('order-confirmation-timeout cut mid-UPDATE leaves the order untouched; the next tick cancels it exactly once', async () => {
    const orderId = await insertOrder(fx, { status: 'placed', expiresAt: null });
    await pool.query(`UPDATE orders SET placed_at = now() - interval '1 day' WHERE id = $1`, [
      orderId,
    ]);

    // Hold the order's row lock so the processor's UPDATE parks on it, then
    // terminate the processor's session while it is parked.
    const locker = await pool.connect();
    try {
      await locker.query('BEGIN');
      await locker.query(`SELECT 1 FROM orders WHERE id = $1 FOR UPDATE`, [orderId]);
      const tick = orderConfirmationTimeoutProcessor();
      await terminateBackendWhere(
        `wait_event_type = 'Lock' AND query ILIKE '%UPDATE orders SET status = ''cancelled''%'`,
      );
      expect(isTransientDbError(await rejection(tick))).toBe(true);
    } finally {
      await locker.query('ROLLBACK');
      locker.release();
    }

    const effects = async (): Promise<{ status: string; history: number; events: number }> => ({
      status: await orderStatus(orderId),
      history:
        (
          await pool.query(
            `SELECT 1 FROM order_status_history WHERE order_id = $1 AND reason = 'confirmation_timeout'`,
            [orderId],
          )
        ).rowCount ?? 0,
      events:
        (
          await pool.query(
            `SELECT 1 FROM outbox WHERE aggregate_id = $1 AND event_type = 'order.cancelled'`,
            [orderId],
          )
        ).rowCount ?? 0,
    });
    expect(await effects()).toEqual({ status: 'placed', history: 0, events: 0 });

    await orderConfirmationTimeoutProcessor(); // the next tick
    expect(await effects()).toEqual({ status: 'cancelled', history: 1, events: 1 });

    await orderConfirmationTimeoutProcessor(); // and the one after: nothing more
    expect(await effects()).toEqual({ status: 'cancelled', history: 1, events: 1 });
  });

  it('an outbox batch cut after publishing re-publishes the SAME envelope id (at-least-once, deduplicated downstream)', async () => {
    const aggregateId = randomUUID();
    await pool.query(
      `INSERT INTO outbox (aggregate, aggregate_id, event_type, payload)
       VALUES ('order', $1, 'order.resilience_relay', '{}'::jsonb)`,
      [aggregateId],
    );

    const seen: string[] = [];
    let cut = false;
    const publish: EventPublisher = async (event) => {
      if (event.aggregateId === aggregateId) {
        seen.push(event.id);
        if (!cut) {
          cut = true;
          // The relay's session sits "idle in transaction" while it publishes;
          // its last statement is the batch SELECT, or the UPDATE of a row
          // published just before this one.
          await terminateBackendWhere(`state = 'idle in transaction' AND query ILIKE '%outbox%'`);
          await sleep(100);
        }
      }
      return `1700000000000-${seen.length}`;
    };

    expect(isTransientDbError(await rejection(outboxRelayProcessor(publish)))).toBe(true);
    const afterCut = await pool.query<{ status: string; attempts: number }>(
      `SELECT status, attempts FROM outbox WHERE aggregate_id = $1`,
      [aggregateId],
    );
    expect(afterCut.rows[0]).toEqual({ status: 'pending', attempts: 0 }); // rolled back, not marked

    await outboxRelayProcessor(publish); // the next tick
    const afterRetry = await pool.query<{ status: string }>(
      `SELECT status FROM outbox WHERE aggregate_id = $1`,
      [aggregateId],
    );
    expect(afterRetry.rows[0]!.status).toBe('published');
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(seen[1]); // consumers dedupe on this id (docs/27 §5)
  });
});

describe('resilience — a real BullMQ worker keeps ticking after a lost connection', () => {
  it('the tick that loses its connection fails, the worker stays up, and the next repeat ticks complete', async () => {
    const redisUrl = process.env['REDIS_URL'];
    if (!redisUrl) throw new Error('REDIS_URL is required for this test (pnpm infra:up)');
    const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    const name = `resilience-test-${randomUUID()}`;
    const queue = new Queue(name, { connection });
    const errors: unknown[] = [];
    queue.on('error', (err) => errors.push(err));

    let ticks = 0;
    const worker = new Worker(
      name,
      async () =>
        withTransaction(async (client) => {
          ticks += 1;
          if (ticks === 1) {
            const { rows } = await client.query<{ pid: number }>(`SELECT pg_backend_pid() AS pid`);
            setTimeout(
              () => void pool.query(`SELECT pg_terminate_backend($1)`, [rows[0]!.pid]),
              100,
            );
            await client.query(`SELECT pg_sleep(10)`);
          }
          await client.query(`SELECT 1`);
          return ticks;
        }),
      { connection },
    );
    worker.on('error', (err) => errors.push(err));
    const failed: unknown[] = [];
    let completed = 0;
    worker.on('failed', (_job, err) => failed.push(err));
    worker.on('completed', () => {
      completed += 1;
    });

    try {
      await queue.add(
        'tick',
        {},
        { repeat: { every: 300 }, removeOnComplete: 10, removeOnFail: 10 },
      );
      for (let i = 0; i < 100 && completed < 2; i += 1) await sleep(100);

      expect(failed).toHaveLength(1);
      expect(isTransientDbError(failed[0])).toBe(true);
      expect(completed).toBeGreaterThanOrEqual(2); // later ticks ran, nobody restarted anything
      expect(errors).toEqual([]);
    } finally {
      await worker.close();
      await queue.obliterate({ force: true });
      await queue.close();
      await connection.quit();
    }
  });
});
