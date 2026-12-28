import { createServer, type Server, type Socket } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONNECTION_TIMEOUT_MS, createPool, isTransientDbError, withTransaction } from './db';
import { logger } from './logger';

/**
 * The worker's connection layer when the database goes away (db.ts). No real
 * PostgreSQL: a fake server on a real TCP socket speaks just enough of the
 * wire protocol (startup → AuthenticationOk → ReadyForQuery, then a simple
 * query → CommandComplete → ReadyForQuery) to hand `pg` an ESTABLISHED
 * connection, and can drop that connection at the exact moment a test needs —
 * which is the case that used to kill the worker: `pg-pool` stops listening
 * for `error` on a client once it is checked out, so a connection dying under
 * a job made `pg` emit an unhandled `error` and Node exit. Under vitest that
 * would surface as an unhandled error and fail the run, so every test here
 * that drops a connection also proves the process survives.
 *
 * Real-database scenarios (pg_terminate_backend, a real BullMQ worker, no
 * double business effect) are in test/processors.int.spec.ts.
 */

vi.mock('./logger', () => ({
  env: { DATABASE_URL: 'postgresql://worker@127.0.0.1:1/unused' },
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

type Mode = 'answer' | 'drop-on-query' | 'silent';

interface FakePg {
  port: number;
  /** How the server treats the next queries. `silent` never answers the startup either. */
  mode: Mode;
  connections: number;
  /** Drops every open connection now, between queries. */
  dropAll(): void;
  close(): Promise<void>;
}

function message(type: string, body: Buffer): Buffer {
  const head = Buffer.alloc(5);
  head.write(type, 0, 'latin1');
  head.writeInt32BE(body.length + 4, 1);
  return Buffer.concat([head, body]);
}
const AUTH_OK = message('R', Buffer.from([0, 0, 0, 0]));
const READY = message('Z', Buffer.from('I', 'latin1'));
const complete = (tag: string): Buffer => message('C', Buffer.from(`${tag}\0`, 'latin1'));

async function startFakePg(initial: Mode): Promise<FakePg> {
  const sockets = new Set<Socket>();
  const state = { mode: initial, connections: 0 };
  const server: Server = createServer((socket) => {
    state.connections += 1;
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => undefined);
    let buffer = Buffer.alloc(0);
    let started = false;
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      for (;;) {
        if (!started) {
          // StartupMessage: Int32 length, no type byte.
          if (buffer.length < 4) return;
          const length = buffer.readInt32BE(0);
          if (buffer.length < length) return;
          buffer = buffer.subarray(length);
          started = true;
          if (state.mode === 'silent') return; // accept TCP, never complete the login
          socket.write(Buffer.concat([AUTH_OK, READY]));
          continue;
        }
        if (buffer.length < 5) return;
        const type = String.fromCharCode(buffer[0]!);
        const length = buffer.readInt32BE(1);
        if (buffer.length < length + 1) return;
        const body = buffer.subarray(5, length + 1);
        buffer = buffer.subarray(length + 1);
        if (type === 'X') return; // Terminate
        if (type !== 'Q') continue;
        if (state.mode === 'drop-on-query') {
          socket.destroy();
          return;
        }
        const sql = body.toString('utf8').replace(/\0$/, '').trim();
        socket.write(Buffer.concat([complete(sql.split(/\s+/)[0]!.toUpperCase()), READY]));
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('no port');
  return {
    port: address.port,
    get mode() {
      return state.mode;
    },
    set mode(m: Mode) {
      state.mode = m;
    },
    get connections() {
      return state.connections;
    },
    dropAll: () => sockets.forEach((s) => s.destroy()),
    close: () =>
      new Promise<void>((resolve) => {
        sockets.forEach((s) => s.destroy());
        server.close(() => resolve());
      }),
  };
}

const url = (port: number): string => `postgresql://worker@127.0.0.1:${port}/djafat`;
/** Lets `pg-pool` finish removing a destroyed client (it happens on the socket's close). */
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 50));

const cleanups: Array<() => Promise<unknown>> = [];
afterEach(async () => {
  while (cleanups.length > 0) await cleanups.pop()!();
  vi.mocked(logger.warn).mockClear();
  vi.mocked(logger.error).mockClear();
});

async function setup(mode: Mode, overrides = {}) {
  const fake = await startFakePg(mode);
  const pool = createPool(url(fake.port), { max: 1, ...overrides });
  cleanups.push(
    () => fake.close(),
    () => pool.end().catch(() => undefined),
  );
  return { fake, pool };
}

describe('withTransaction when the connection dies under a job', () => {
  it('a connection dropped DURING a query fails the job, keeps the process alive and destroys the client', async () => {
    const { fake, pool } = await setup('answer');
    const job = withTransaction(async (client) => {
      fake.mode = 'drop-on-query'; // BEGIN was answered; the next query loses the socket
      await client.query('SELECT 1');
      return 'unreachable';
    }, pool);

    const err = await job.then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    expect(isTransientDbError(err)).toBe(true);
    await settle();
    expect(pool.totalCount).toBe(0); // the broken client was destroyed, not pooled
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ transient: true }),
      'pg connection lost while a job held it',
    );
  });

  it('a connection dropped BETWEEN queries (e.g. while publishing to Redis) fails the next query, never crashes', async () => {
    const { fake, pool } = await setup('answer');
    const err = await withTransaction(async (client) => {
      fake.dropAll(); // no query in flight: pg can only report it through `error` on the client
      await settle();
      await client.query('UPDATE outbox SET status = 1');
    }, pool).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    expect(isTransientDbError(err)).toBe(true);
    await settle();
    expect(pool.totalCount).toBe(0);
  });

  it('after the database comes back, the next tick gets a NEW connection and succeeds', async () => {
    const { fake, pool } = await setup('answer');
    await withTransaction(async (client) => {
      fake.mode = 'drop-on-query';
      await client.query('SELECT 1');
    }, pool).catch(() => undefined);
    await settle();

    fake.mode = 'answer'; // "PostgreSQL restarted"
    const result = await withTransaction(async (client) => {
      await client.query('SELECT 1');
      return 'ok';
    }, pool);
    expect(result).toBe('ok');
    expect(fake.connections).toBe(2); // one lost, one fresh — nothing reused the dead socket
    expect(pool.idleCount).toBe(1); // the healthy client is back in the pool
  });

  it('a business error on a healthy connection rolls back, propagates unchanged and keeps the client', async () => {
    const { pool } = await setup('answer');
    const business = new Error('order is no longer placed');
    const err = await withTransaction(async () => {
      throw business;
    }, pool).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBe(business);
    expect(isTransientDbError(err)).toBe(false);
    expect(pool.idleCount).toBe(1);
    expect(logger.warn).not.toHaveBeenCalled();
  });
});

describe('withTransaction when the database cannot be reached', () => {
  it('a closed PostgreSQL port fails the job fast with a transient error', async () => {
    const probe = createServer();
    await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve));
    const address = probe.address();
    if (address === null || typeof address === 'string') throw new Error('no port');
    await new Promise<void>((resolve) => probe.close(() => resolve())); // nobody listens there now

    const pool = createPool(url(address.port), { max: 1 });
    cleanups.push(() => pool.end().catch(() => undefined));
    const err = await withTransaction(async () => 'unreachable', pool).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    expect((err as { code?: string }).code).toBe('ECONNREFUSED');
    expect(isTransientDbError(err)).toBe(true);
  });

  it('a server that accepts the connection but never answers (stuck PgBouncer) times out instead of hanging the queue', async () => {
    const { pool } = await setup('silent', { connectionTimeoutMillis: 300 });
    const started = Date.now();
    const err = await withTransaction(async () => 'unreachable', pool).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    expect(isTransientDbError(err)).toBe(true);
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it('the production pool waits at most 10 s for a connection and keeps TCP alive', async () => {
    const pool = createPool(url(1));
    cleanups.push(() => pool.end().catch(() => undefined));
    expect(CONNECTION_TIMEOUT_MS).toBe(10_000);
    expect(pool.options.connectionTimeoutMillis).toBe(10_000);
    expect((pool.options as { keepAlive?: boolean }).keepAlive).toBe(true);
    expect(pool.options.max).toBe(5);
  });
});

describe('isTransientDbError', () => {
  const withCode = (code: string, message = 'x'): Error =>
    Object.assign(new Error(message), { code });

  it.each([
    ['08006 connection failure', withCode('08006')],
    ['08P01 (PgBouncer: server login has been failing)', withCode('08P01')],
    ['57P01 admin shutdown (pg_terminate_backend)', withCode('57P01')],
    ['57P03 cannot connect now (starting up)', withCode('57P03')],
    ['ECONNRESET', withCode('ECONNRESET')],
    ['Connection terminated unexpectedly', new Error('Connection terminated unexpectedly')],
    ['not queryable', new Error('Client has encountered a connection error and is not queryable')],
  ])('treats %s as transient', (_label, err) => {
    expect(isTransientDbError(err)).toBe(true);
  });

  it.each([
    ['23505 unique violation', withCode('23505')],
    ['40001 serialization failure', withCode('40001')],
    ['42P01 undefined table', withCode('42P01')],
    ['an unknown error', new Error('ledger invariant broken')],
    ['a non-Error value', 'boom'],
  ])('does NOT treat %s as transient (reported as an error)', (_label, err) => {
    expect(isTransientDbError(err)).toBe(false);
  });
});
