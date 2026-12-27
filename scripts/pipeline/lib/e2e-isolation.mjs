// TEST-14: `verify --full` runs `test:int`, then the browser suite (`pnpm test:e2e`). Both used the
// same DATABASE_URL and REDIS_URL, so what the integration tests leave behind (the seeded admin's
// two-step login turned on, orders on the restaurant board, OTP counters) broke the browser journey.
// CI runs them as two jobs, each with a fresh PostgreSQL and Redis; this gives the browser suite the
// same: a database of its own next to the given one (`<name>_verify_e2e`, dropped and created again),
// and a Redis index of its own (15, or 14 when REDIS_URL already uses 15), emptied.
// Zero dependencies, like the rest of the pipeline tooling (lib/common.mjs).
import { createConnection } from 'node:net';

export const E2E_SUFFIX = '_verify_e2e';

/** PostgreSQL keeps 63 bytes of a name; only plain names are written into SQL. */
const SAFE_NAME = /^[A-Za-z0-9_]{1,63}$/;

/** The e2e database next to `databaseUrl`: same server, user and options, name `<name>_verify_e2e`. */
export function e2eDatabaseUrl(databaseUrl) {
  const url = new URL(databaseUrl);
  const given = decodeURIComponent(url.pathname.replace(/^\//, ''));
  const base = given.endsWith(E2E_SUFFIX) ? given.slice(0, -E2E_SUFFIX.length) : given;
  if (!/^[A-Za-z0-9_]+$/.test(base)) {
    throw new Error(
      `database name « ${given} » cannot be used for the e2e database (letters, digits, _)`,
    );
  }
  const name = `${base}${E2E_SUFFIX}`;
  if (!SAFE_NAME.test(name)) {
    throw new Error(`database name « ${name} » is longer than PostgreSQL's 63 characters`);
  }
  url.pathname = `/${name}`;
  return { url: url.toString(), name };
}

function e2eName(name) {
  if (!SAFE_NAME.test(name) || !name.endsWith(E2E_SUFFIX)) {
    throw new Error(`refusing to drop or create « ${name} »: not an e2e database (*${E2E_SUFFIX})`);
  }
  return name;
}

/** One statement per call: PostgreSQL refuses DROP/CREATE DATABASE inside a transaction. */
export const dropDatabaseSql = (name) => `DROP DATABASE IF EXISTS "${e2eName(name)}" WITH (FORCE);`;
export const createDatabaseSql = (name) => `CREATE DATABASE "${e2eName(name)}";`;

/** The e2e Redis index next to `redisUrl`: 15, or 14 when `redisUrl` already uses 15. */
export function e2eRedisUrl(redisUrl) {
  const url = new URL(redisUrl);
  if (url.protocol !== 'redis:') {
    throw new Error(
      `${url.protocol.replace(':', '')} addresses are not supported for the e2e Redis (redis: only)`,
    );
  }
  const given = Number(url.pathname.replace(/^\//, '') || '0');
  const index = given === 15 ? 14 : 15;
  url.pathname = `/${index}`;
  return { url: url.toString(), index };
}

/** A command in Redis's wire format (RESP). */
function encode(parts) {
  return `*${parts.length}\r\n${parts.map((p) => `$${Buffer.byteLength(p)}\r\n${p}\r\n`).join('')}`;
}

/**
 * Empties the Redis index named in `redisUrl` (AUTH if it has a password, SELECT, FLUSHDB), one
 * command at a time: an error stops before FLUSHDB, so a database it could not select is never
 * emptied.
 */
export function flushRedisDb(redisUrl, { timeoutMs = 5000 } = {}) {
  const url = new URL(redisUrl);
  const index = url.pathname.replace(/^\//, '') || '0';
  const commands = [];
  if (url.password) {
    commands.push(
      url.username
        ? ['AUTH', decodeURIComponent(url.username), decodeURIComponent(url.password)]
        : ['AUTH', decodeURIComponent(url.password)],
    );
  }
  commands.push(['SELECT', index], ['FLUSHDB']);

  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: url.hostname, port: Number(url.port) || 6379 });
    let buffer = '';
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (error) reject(error);
      else resolve();
    };
    const next = () => {
      const command = commands.shift();
      if (!command) return finish();
      socket.write(encode(command));
    };
    socket.setTimeout(timeoutMs, () =>
      finish(new Error(`Redis did not answer within ${timeoutMs} ms`)),
    );
    socket.once('error', finish);
    socket.once('connect', next);
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const end = buffer.indexOf('\r\n');
      if (end < 0) return;
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (line.startsWith('-')) return finish(new Error(`Redis: ${line.slice(1)}`));
      next();
    });
    socket.once('close', () => finish(new Error('Redis closed the connection')));
  });
}
