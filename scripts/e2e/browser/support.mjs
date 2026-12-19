// FEAT-037 (F-71): what the browser journey needs besides a browser — sign-ins through the API
// (mock codes read in Redis, as the API scripts in scripts/e2e do), a TOTP code for the admin's
// step-up, and a small Redis reader with no dependency. Dev/CI only: it reads mock codes.
import { createHmac } from 'node:crypto';
import net from 'node:net';

/**
 * FEAT-040 (F-78): the addresses the browsers use — Caddy, the production server, in Docker, in
 * HTTPS and HTTP/2 (its own test certificate) — and behind it, on other ports, the servers
 * themselves (`BACKEND`). The courier app has no server: Caddy serves its files, as in production.
 */
export const PORTS = { api: 3311, web: 3310, admin: 3312, restaurant: 3313, courier: 3314 };
export const BACKEND = { api: 3321, web: 3320, admin: 3322, restaurant: 3323 };
/** The tests' own calls (sign-ins, set-up) go straight to the API, without the test certificate. */
export const API = `http://127.0.0.1:${BACKEND.api}/v1`;
export const ORIGIN = (port) => `https://localhost:${port}`;

/** Seeded test accounts (`apps/api/prisma/seed.ts`). */
export const PHONES = {
  customer: '+23566000001',
  courier: '+23566000002',
  owner: '+23566000003',
  admin: '+23566000007',
};

/** GET a Redis key (RESP over TCP), the database taken from REDIS_URL's path. */
export async function redisGet(key, url = process.env.REDIS_URL ?? 'redis://localhost:6379') {
  const u = new URL(url);
  const db = Number((u.pathname || '/0').slice(1) || '0');
  const cmd = (...args) =>
    `*${args.length}\r\n${args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('')}`;
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: u.hostname, port: Number(u.port || 6379) });
    let buf = '';
    socket.on('error', reject);
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      // Replies: +OK for AUTH/SELECT, then the bulk string (or $-1).
      const lines = buf.split('\r\n');
      const bulkAt = lines.findIndex((l) => l.startsWith('$'));
      if (bulkAt === -1) return;
      if (lines[bulkAt] === '$-1') {
        socket.end();
        resolve(null);
        return;
      }
      if (lines.length > bulkAt + 1 && lines[bulkAt + 1] !== undefined && buf.endsWith('\r\n')) {
        socket.end();
        resolve(lines[bulkAt + 1]);
      }
    });
    socket.on('connect', () => {
      let out = '';
      if (u.password) out += cmd('AUTH', decodeURIComponent(u.password));
      out += cmd('SELECT', String(db)) + cmd('GET', key);
      socket.write(out);
    });
  });
}

export async function call(token, method, path, body, idempotencyKey) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (idempotencyKey) headers['idempotency-key'] = idempotencyKey;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok)
    throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data?.error ?? data)}`);
  return data;
}

/** A session through the API: SMS code requested, read from the mock's Redis key, verified. */
export async function signIn(phone) {
  await call(null, 'POST', '/auth/otp/request', { phone, purpose: 'login' });
  const raw = await redisGet(`otp:mock:${phone}`);
  if (!raw) throw new Error(`no mock code for ${phone} — is SMS_PROVIDER=mock?`);
  const code = raw.startsWith('{') ? JSON.parse(raw).code : raw;
  return call(null, 'POST', '/auth/otp/verify', { phone, code, purpose: 'login' });
}

/** RFC 6238 TOTP (SHA-1, 6 digits, 30 s), from a base32 secret, as an authenticator app does. */
export function totp(secretBase32, timeMs = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const ch of secretBase32.replace(/=+$/, '').toUpperCase()) {
    const v = alphabet.indexOf(ch);
    if (v >= 0) bits += v.toString(2).padStart(5, '0');
  }
  const bytes = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(timeMs / 30000)));
  const h = createHmac('sha1', bytes).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}

/** The localStorage keys each app keeps its session under (each app's `lib/auth-storage.ts`). */
export const STORAGE_PREFIX = {
  web: 'djafat.auth.',
  admin: 'djafat.admin.',
  restaurant: 'djafat.restaurant.',
  courier: 'djafat_courier_',
};

/** A browser context already signed in, the session written before any page script runs. */
export async function signedInContext(browser, app, session, options = {}) {
  const context = await browser.newContext({ baseURL: ORIGIN(PORTS[app]), ...options });
  const p = STORAGE_PREFIX[app];
  await context.addInitScript(
    ([prefix, access, refresh, user]) => {
      if (window.localStorage.getItem(prefix + 'access')) return;
      window.localStorage.setItem(prefix + 'access', access);
      window.localStorage.setItem(prefix + 'refresh', refresh);
      window.localStorage.setItem(prefix + 'user', user);
    },
    [p, session.access, session.refresh, JSON.stringify(session.user)],
  );
  return context;
}
