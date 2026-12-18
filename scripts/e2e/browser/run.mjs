#!/usr/bin/env node
// FEAT-037 (F-71): `pnpm test:e2e` — build the API, the worker and the four web apps for the e2e
// ports, start them against the PostgreSQL and Redis of the environment (DATABASE_URL, REDIS_URL,
// the API's secrets — as CI's integration job and `pnpm verify --full` provide them), with every
// outside provider simulated, run the Playwright journey, then stop everything.
//
//   node scripts/e2e/browser/run.mjs            build, start, test, stop
//   node scripts/e2e/browser/run.mjs --no-build reuse the last e2e build
//   node scripts/e2e/browser/run.mjs --serve    start everything and keep it running (Ctrl-C stops), no test
//
// Needs a migrated and seeded database (`pnpm db:migrate && pnpm db:seed`). Never point it at a
// database that matters: it places, delivers and cancels orders, and enrols the admin's MFA.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { PHONES, PORTS, ORIGIN } from './support.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CACHE = path.join(ROOT, '.cache/e2e');
const LOGS = path.join(CACHE, 'logs');
const build = !process.argv.includes('--no-build');
const serveOnly = process.argv.includes('--serve');
const API_BASE = `http://localhost:${PORTS.api}/v1`;
const isWin = process.platform === 'win32';
const children = [];

function log(msg) {
  console.log(`[e2e] ${msg}`);
}

function need(names) {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) {
    console.error(
      `[e2e] missing environment: ${missing.join(', ')} — export the test .env (or run in CI).`,
    );
    process.exit(2);
  }
}

function reachable(url, fallbackPort) {
  const u = new URL(url);
  return new Promise((resolve) => {
    const s = net.createConnection({ host: u.hostname, port: Number(u.port || fallbackPort) });
    s.setTimeout(3000);
    s.on('connect', () => {
      s.end();
      resolve(true);
    });
    s.on('error', () => resolve(false));
    s.on('timeout', () => {
      s.destroy();
      resolve(false);
    });
  });
}

function portFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port, '127.0.0.1');
  });
}

/** Run a command to the end (builds); inherits the terminal. */
function run(cmd, args, env = {}, cwd = ROOT) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, {
      cwd,
      env: { ...process.env, ...env },
      stdio: 'inherit',
      shell: isWin,
    });
    p.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(' ')} → ${code}`)),
    );
  });
}

/** Start a long-running server in its own process group, its output in .cache/e2e/logs. */
function start(name, cmd, args, env, cwd = ROOT) {
  const out = fs.openSync(path.join(LOGS, `${name}.log`), 'w');
  const p = spawn(cmd, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', out, out],
    detached: !isWin,
    shell: isWin,
  });
  children.push({ name, p });
  return p;
}

function stopAll() {
  for (const { p } of children) {
    try {
      if (isWin) spawn('taskkill', ['/pid', String(p.pid), '/T', '/F']);
      else process.kill(-p.pid, 'SIGTERM'); // the group: `next start` forks a `next-server` child
    } catch {}
  }
}

async function waitFor(url, name, ms = 90_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${name} did not answer at ${url} — see .cache/e2e/logs/${name}.log`);
}

/**
 * The courier web app is static files: a tiny server with the single-page fallback, compressed like
 * production (`infra/deploy/Caddyfile`, `livreur.` site: `encode zstd gzip`) so measurements match.
 */
function serveStatic(dir, port) {
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ttf': 'font/ttf',
    '.wav': 'audio/wav',
    '.ico': 'image/x-icon',
  };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = path.join(dir, p);
    if (!f.startsWith(dir)) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f) && fs.existsSync(`${f}.html`)) f = `${f}.html`;
    if (!fs.existsSync(f)) f = path.join(dir, 'index.html');
    const type = types[path.extname(f)] ?? 'application/octet-stream';
    const gzip =
      /^(text\/|application\/json|image\/svg)/.test(type) &&
      /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
    res.writeHead(200, {
      'content-type': type,
      vary: 'Accept-Encoding',
      ...(gzip ? { 'content-encoding': 'gzip' } : {}),
    });
    const body = fs.createReadStream(f);
    if (gzip) body.pipe(zlib.createGzip()).pipe(res);
    else body.pipe(res);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

/**
 * FEAT-038: test data the seed cannot give. In a fresh database the seeded customer is brand new;
 * between 22:00 and 06:00 in N'Djamena the cash rule (FEAT-015, `scoreCustomerTrust`) gives a new
 * account with no delivered order 40 - 15 = 25 points, under the 30 any cash needs, so the journey
 * failed at night (seen at 22:10). Aged by 30 days — no route can do it — the account scores 35 at
 * night: still a first-tier customer, cash allowed for a small order, as in the day.
 */
async function prepareTestData() {
  const file = path.join(CACHE, 'prepare.sql');
  fs.writeFileSync(
    file,
    `UPDATE users SET created_at = LEAST(created_at, now() - interval '30 days') WHERE phone = '${PHONES.customer}';\n`,
  );
  await run('pnpm', [
    '--filter',
    '@djafat/api',
    'exec',
    'prisma',
    'db',
    'execute',
    '--schema',
    'prisma/schema.prisma',
    '--file',
    file,
  ]);
}

async function main() {
  need([
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_ACCESS_SECRET',
    'REFRESH_TOKEN_HASH_SECRET',
    'OTP_HASH_SECRET',
    'MFA_ENCRYPTION_KEY',
    'DELIVERY_CODE_ENCRYPTION_KEY',
  ]);
  if (
    !(await reachable(process.env.DATABASE_URL, 5432)) ||
    !(await reachable(process.env.REDIS_URL, 6379))
  ) {
    console.error('[e2e] PostgreSQL or Redis not reachable — pnpm infra:up (or the CI services).');
    process.exit(2);
  }
  for (const [name, port] of Object.entries(PORTS)) {
    if (!(await portFree(port))) {
      console.error(`[e2e] port ${port} (${name}) is taken — stop what runs there.`);
      process.exit(2);
    }
  }
  fs.mkdirSync(LOGS, { recursive: true });
  fs.mkdirSync(path.join(CACHE, 'uploads'), { recursive: true });

  const front = {
    NEXT_PUBLIC_API_BASE_URL: API_BASE,
    EXPO_PUBLIC_API_BASE_URL: API_BASE,
    NEXT_TELEMETRY_DISABLED: '1',
  };
  if (build) {
    log('building the API, the worker and the shared packages');
    await run('pnpm', [
      'exec',
      'turbo',
      'run',
      'build',
      '--filter=@djafat/api',
      '--filter=@djafat/worker',
      '--filter=./packages/*',
      '--output-logs=errors-only',
    ]);
    for (const app of ['web', 'restaurant', 'admin']) {
      log(`building ${app} for ${API_BASE}`);
      fs.rmSync(path.join(ROOT, 'apps', app, '.next'), { recursive: true, force: true }); // stale caches ship old packages
      await run('pnpm', ['--filter', `@djafat/${app}`, 'build'], {
        ...front,
        NODE_ENV: 'production',
      });
    }
    log('exporting the courier web app');
    await run('pnpm', ['--filter', '@djafat/courier', 'build:web', '--', '--clear'], {
      ...front,
      NODE_ENV: 'production',
    });
  }

  const origins = Object.entries(PORTS)
    .filter(([n]) => n !== 'api')
    .map(([, p]) => ORIGIN(p))
    .join(',');
  const server = {
    NODE_ENV: 'development',
    API_HOST: '127.0.0.1',
    API_PORT: String(PORTS.api),
    API_PUBLIC_URL: `http://localhost:${PORTS.api}`,
    API_CORS_ORIGINS: origins,
    SMS_PROVIDER: 'mock',
    EMAIL_PROVIDER: 'mock',
    WHATSAPP_PROVIDER: 'mock',
    OTP_CHANNELS: 'sms',
    OBJECT_STORAGE_DRIVER: 'filesystem',
    OBJECT_STORAGE_DIR: path.join(CACHE, 'uploads'),
    // The config requires these even when photos go to the disk (seen in CI, where no .env is
    // exported): placeholders, never used by the filesystem driver; a value already set is kept.
    OBJECT_STORAGE_ENDPOINT: process.env.OBJECT_STORAGE_ENDPOINT ?? 'http://localhost:9000',
    OBJECT_STORAGE_REGION: process.env.OBJECT_STORAGE_REGION ?? 'local',
    OBJECT_STORAGE_BUCKET: process.env.OBJECT_STORAGE_BUCKET ?? 'djafat-e2e',
    OBJECT_STORAGE_ACCESS_KEY_ID: process.env.OBJECT_STORAGE_ACCESS_KEY_ID ?? 'e2e',
    OBJECT_STORAGE_SECRET_ACCESS_KEY: process.env.OBJECT_STORAGE_SECRET_ACCESS_KEY ?? 'e2e',
    // Simulated payment providers call back the API of this run.
    PAYMENT_WEBHOOK_BASE_URL: `http://localhost:${PORTS.api}/v1/payments/webhook`,
    SENTRY_DSN: '',
    OTEL_EXPORTER_OTLP_ENDPOINT: '',
  };
  log('preparing the test data (the customer aged by 30 days)');
  await prepareTestData();
  log('starting the API and the worker');
  start('api', process.execPath, ['apps/api/dist/main.js'], server);
  start('worker', process.execPath, ['apps/worker/dist/main.js'], server);
  await waitFor(`http://127.0.0.1:${PORTS.api}/v1/health`, 'api');

  log('starting the site, the consoles and the courier app');
  for (const app of ['web', 'restaurant', 'admin']) {
    const next = path.join(ROOT, 'apps', app, 'node_modules', '.bin', isWin ? 'next.cmd' : 'next');
    start(
      app,
      next,
      ['start', '-p', String(PORTS[app]), '-H', '127.0.0.1'],
      { NODE_ENV: 'production' },
      path.join(ROOT, 'apps', app),
    );
  }
  const courierServer = await serveStatic(path.join(ROOT, 'apps/courier/dist-web'), PORTS.courier);
  for (const app of ['web', 'restaurant', 'admin'])
    await waitFor(`http://127.0.0.1:${PORTS[app]}/`, app);

  if (serveOnly) {
    log(
      `serving — site ${ORIGIN(PORTS.web)}, restaurant ${ORIGIN(PORTS.restaurant)}, admin ${ORIGIN(PORTS.admin)}, courier ${ORIGIN(PORTS.courier)}, API ${API_BASE} (Ctrl-C stops)`,
    );
    await new Promise(() => {});
  }
  log('running the journey');
  let code = 1;
  try {
    await run('pnpm', [
      'exec',
      'playwright',
      'test',
      '-c',
      'scripts/e2e/browser/playwright.config.mjs',
    ]);
    code = 0;
  } catch (err) {
    console.error(`[e2e] ${err.message} — report: .cache/e2e/report, server logs: .cache/e2e/logs`);
  }
  courierServer.close();
  stopAll();
  process.exit(code);
}

process.on('SIGTERM', () => {
  stopAll();
  process.exit(143);
});
process.on('SIGINT', () => {
  stopAll();
  process.exit(130);
});
main().catch((err) => {
  console.error(`[e2e] ${err.message}`);
  stopAll();
  process.exit(1);
});
