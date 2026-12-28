import { Pool, type PoolClient, type PoolConfig } from 'pg';
import { env, logger } from './logger';

/**
 * The worker talks to PostgreSQL with raw `pg` (no Prisma) — it only ever
 * runs a handful of hand-written, transactional queries (outbox relay, order
 * expiry, ledger assertion), consistent with docs/02's "raw SQL for
 * financial/high-frequency paths". `DATABASE_URL` is the same pooled
 * (PgBouncer) connection string the API uses; `FOR UPDATE SKIP LOCKED`
 * inside ONE transaction is fully compatible with PgBouncer's transaction
 * pooling mode (docs/17 §12 note; docs/18 §9).
 *
 * ── Losing the database mid-job ─────────────────────────────────────────────
 * `pg-pool` listens for `error` on a client only while it sits idle in the
 * pool: `pool.connect()` removes that listener before handing the client out.
 * A connection that dies while a job holds it (PostgreSQL restarted, PgBouncer
 * dropped it, the machine slept) makes `pg` reject the query in flight AND
 * emit `error` on the client — with no listener, Node treats that emit as an
 * uncaught exception and the whole worker exits, every queue with it. Hence
 * `withClient`: it listens for the whole time it holds a client, then hands a
 * broken client back with its error so the pool destroys it rather than
 * lending it out again.
 *
 * Nothing here retries. Every job is a periodic tick over state that lives in
 * PostgreSQL, and its transaction rolls back when the connection dies, so the
 * next tick IS the retry (2 s to 1 h depending on the queue). The pool opens a
 * new connection only when a job asks for one — there is no reconnect loop.
 */

/** How long a checkout waits for a connection before failing the job (PgBouncer accepting but stuck). */
export const CONNECTION_TIMEOUT_MS = 10_000;

/**
 * SQLSTATEs that mean "the connection or the server is going away", not "this
 * query is wrong": class 08 (connection exception — PgBouncer reports its own
 * login failures as 08P01) and the 57P0x shutdown family.
 */
const TRANSIENT_SQLSTATE = /^(08...|57P01|57P02|57P03)$/;
const TRANSIENT_NODE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EAI_AGAIN',
]);
/** Messages `pg`/`pg-pool` raise for a lost or never-established connection (they carry no code). */
const TRANSIENT_MESSAGE =
  /Connection terminated|timeout exceeded when trying to connect|not queryable|Connection terminated due to connection timeout/i;

/**
 * True when `err` says the database could not be reached or the connection was
 * lost — the next tick may well succeed. False for everything else, including
 * errors this function does not recognise: an unknown error is reported as an
 * error, never downgraded.
 */
export function isTransientDbError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const code = (err as { code?: unknown }).code;
  if (
    typeof code === 'string' &&
    (TRANSIENT_SQLSTATE.test(code) || TRANSIENT_NODE_CODES.has(code))
  ) {
    return true;
  }
  return TRANSIENT_MESSAGE.test(err.message);
}

/** Logs a database error at the level it deserves: `warn` when transient, `error` otherwise. */
export function logDbError(err: unknown, msg: string, extra: Record<string, unknown> = {}): void {
  if (isTransientDbError(err)) {
    logger.warn({ ...extra, err, transient: true }, msg);
  } else {
    logger.error({ ...extra, err, transient: false }, msg);
  }
}

/** A pool with the worker's settings; `overrides` exists for tests (another address, a shorter timeout). */
export function createPool(connectionString: string, overrides: PoolConfig = {}): Pool {
  const created = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    // TCP keepalive: a socket whose peer vanished (sleep, network cut) is
    // noticed by the OS instead of looking alive until the next query.
    keepAlive: true,
    ...overrides,
  });
  // An idle client losing its connection emits 'error' on the pool, which has
  // already discarded it; without a listener Node would kill the process.
  created.on('error', (err) => logDbError(err, 'pg pool idle client error'));
  return created;
}

export const pool = createPool(env.DATABASE_URL);

/**
 * Lends `fn` a client and guarantees two things whatever happens to the
 * connection meanwhile: the process survives (an `error` listener is attached
 * for as long as the client is held), and a client whose connection broke goes
 * back to the pool WITH its error, so the pool destroys it. The error itself
 * still reaches the caller: the query in flight rejects, and any later query on
 * that client rejects with 'not queryable' — nothing is swallowed.
 *
 * `fn` may call `discard(err)` when it leaves the client in a state it cannot
 * vouch for (a failed ROLLBACK): the pool then drops it too.
 */
export async function withClient<T>(
  fn: (client: PoolClient, discard: (err: Error) => void) => Promise<T>,
  from: Pool = pool,
): Promise<T> {
  const client = await from.connect();
  let broken: Error | undefined;
  const onError = (err: Error): void => {
    broken ??= err;
    logDbError(err, 'pg connection lost while a job held it');
  };
  const discard = (err: Error): void => {
    broken ??= err;
  };
  client.on('error', onError);
  try {
    return await fn(client, discard);
  } finally {
    client.removeListener('error', onError);
    client.release(broken);
  }
}

/** Run `fn` inside one transaction; commits on success, rolls back on throw. */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
  from: Pool = pool,
): Promise<T> {
  return withClient(async (client, discard) => {
    await client.query('BEGIN');
    try {
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch((rollbackErr: unknown) => {
        // The connection is dead or in an unknown state; the server rolls an
        // unfinished transaction back on its own when the session ends. The
        // pool must not lend this client out again.
        discard(rollbackErr instanceof Error ? rollbackErr : new Error(String(rollbackErr)));
      });
      throw err;
    }
  }, from);
}
