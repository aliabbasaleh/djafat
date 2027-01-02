#!/usr/bin/env node
// FEAT-037 (F-71): `pnpm test:e2e` — build the API, the worker and the four web apps for the e2e
// ports, start them against the PostgreSQL and Redis of the environment (DATABASE_URL, REDIS_URL,
// the API's secrets — as CI's integration job and `pnpm verify --full` provide them), with every
// outside provider simulated, run the Playwright journey, then stop everything.
// FEAT-040 (F-78): served like production — Caddy 2.8.4 in Docker in front of everything, in HTTPS
// and HTTP/2 with compression, the courier app as files (infra/deploy/Caddyfile). Needs Docker.
//
//   node scripts/e2e/browser/run.mjs            build, start, test, stop
//   node scripts/e2e/browser/run.mjs --no-build reuse the last e2e build
//   node scripts/e2e/browser/run.mjs --serve    start everything and keep it running (Ctrl-C stops), no test
//
// Needs a migrated and seeded database (`pnpm db:migrate && pnpm db:seed`). Never point it at a
// database that matters: it places, delivers and cancels orders, and enrols the admin's MFA.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BACKEND, PHONES, PORTS, ORIGIN } from './support.mjs';
import { isMainModule } from '../../pipeline/lib/common.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CACHE = path.join(ROOT, '.cache/e2e');
const LOGS = path.join(CACHE, 'logs');
const build = !process.argv.includes('--no-build');
const serveOnly = process.argv.includes('--serve');
/** What the apps call: the API through Caddy, in HTTPS, as `https://api.<domaine>/v1` in production. */
const API_BASE = `${ORIGIN(PORTS.api)}/v1`;
/** The same image as production (infra/deploy/caddy.Dockerfile). */
const CADDY_IMAGE = 'caddy:2.8.4-alpine';
const CADDY_NAME = 'djafat-e2e-caddy';
const CADDY_CA = path.join(CACHE, 'caddy-root.crt');
const isWin = process.platform === 'win32';
export const children = [];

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

/**
 * Start a long-running server in its own process group, its output in .cache/e2e/logs.
 * `shell` defaults to Windows needing one to resolve a `.cmd`/`.bat` launcher (`next.cmd`) — but a
 * direct executable path (`process.execPath`) never needs one, on either OS, and `shell: true` on
 * Windows mis-splits a path containing a space (e.g. `C:\Program Files\nodejs\node.exe`) because it
 * is not quoted for `cmd.exe`. Callers that spawn `process.execPath` pass `shell: false` explicitly.
 */
export function start(name, cmd, args, env, cwd = ROOT, shell = isWin) {
  const out = fs.openSync(path.join(LOGS, `${name}.log`), 'w');
  const p = spawn(cmd, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', out, out],
    detached: !isWin,
    shell,
  });
  children.push({ name, p });
  return p;
}

export function stopAll() {
  for (const { p } of children) {
    try {
      if (isWin) spawn('taskkill', ['/pid', String(p.pid), '/T', '/F']);
      else process.kill(-p.pid, 'SIGTERM'); // the group: `next start` forks a `next-server` child
    } catch {}
  }
  spawnSync('docker', ['rm', '-f', CADDY_NAME], { stdio: 'ignore' });
}

/** Docker answers (the bench runs Caddy in a container). */
function dockerUp() {
  return spawnSync('docker', ['info'], { stdio: 'ignore' }).status === 0;
}

/**
 * The test Caddyfile: production's blocks (infra/deploy/Caddyfile) on local addresses, with Caddy's
 * own certificates. On Linux (CI) Caddy shares the machine's network and reaches the servers on
 * 127.0.0.1; with Docker Desktop (macOS, Windows) it publishes the ports and reaches the machine
 * through host.docker.internal.
 */
function caddyfile(upstream) {
  const proxy = (port, backend) =>
    `https://localhost:${port} {\n\tencode zstd gzip\n\treverse_proxy ${upstream}:${backend}\n}\n`;
  return [
    '{\n\tadmin off\n\tlocal_certs\n\tskip_install_trust\n\tauto_https disable_redirects\n}\n',
    proxy(PORTS.web, BACKEND.web),
    proxy(PORTS.api, BACKEND.api),
    proxy(PORTS.admin, BACKEND.admin),
    proxy(PORTS.restaurant, BACKEND.restaurant),
    // FEAT-046 (F-81, SPEC-046-06 R3): the courier app's Brotli and zstd copies, made at its build,
    // sent as they are; the rest still compressed on the fly. Production does the same once B-96
    // changes its Caddyfile.
    `https://localhost:${PORTS.courier} {\n\tencode zstd gzip\n\troot * /srv/courier\n\ttry_files {path} {path}.html /index.html\n\tfile_server {\n\t\tprecompressed br zstd\n\t}\n}\n`,
  ].join('\n');
}

async function startCaddy() {
  const linux = process.platform === 'linux';
  const file = path.join(CACHE, 'Caddyfile');
  fs.writeFileSync(file, caddyfile(linux ? '127.0.0.1' : 'host.docker.internal'));
  spawnSync('docker', ['rm', '-f', CADDY_NAME], { stdio: 'ignore' });
  const network = linux
    ? ['--network', 'host']
    : Object.values(PORTS).flatMap((p) => ['-p', `127.0.0.1:${p}:${p}`]);
  const started = spawnSync(
    'docker',
    [
      'run',
      '-d',
      '--name',
      CADDY_NAME,
      ...network,
      '-v',
      `${file}:/etc/caddy/Caddyfile:ro`,
      '-v',
      `${path.join(ROOT, 'apps/courier/dist-web')}:/srv/courier:ro`,
      CADDY_IMAGE,
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  if (started.status !== 0) throw new Error(`Caddy did not start (docker run ${CADDY_IMAGE})`);
  // Caddy's root certificate, so the apps' servers (Next's image optimiser) trust the HTTPS of the
  // bench, as real certificates are trusted in production.
  for (let i = 0; i < 60; i++) {
    const cp = spawnSync(
      'docker',
      ['cp', `${CADDY_NAME}:/data/caddy/pki/authorities/local/root.crt`, CADDY_CA],
      { stdio: 'ignore' },
    );
    if (cp.status === 0) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Caddy made no certificate — see docker logs ' + CADDY_NAME);
}

/** An HTTPS address of the bench answers (through Caddy, its certificate checked). */
async function waitForTls(url, name, ms = 90_000) {
  const ca = fs.readFileSync(CADDY_CA);
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const status = await new Promise((resolve) => {
      const req = https.get(url, { ca }, (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      });
      req.on('error', () => resolve(0));
      req.setTimeout(5000, () => req.destroy());
    });
    if (status > 0 && status < 500) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(
    `${name} did not answer at ${url} — see .cache/e2e/logs and docker logs ${CADDY_NAME}`,
  );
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
 * FEAT-038: test data the seed cannot give. In a fresh database the seeded customer is brand new;
 * between 22:00 and 06:00 in N'Djamena the cash rule (FEAT-015, `scoreCustomerTrust`) gives a new
 * account with no delivered order 40 - 15 = 25 points, under the 30 any cash needs, so the journey
 * failed at night (seen at 22:10). Aged by 30 days — no route can do it — the account scores 35 at
 * night: still a first-tier customer, cash allowed for a small order, as in the day.
 *
 * FEAT-047: the codes asked from one network in an hour (`otp_rate_limit_per_ip`, 30 by default) —
 * every test asks from the same machine: 34 in a whole run in 0.54.0 (25 from the tests' own calls,
 * 9 from the browsers, read in Redis after `verify --full`). On Linux (CI) Caddy shares the machine's
 * network, so all of them count from 127.0.0.1 and the last tests would be refused. This database
 * only, the budget is raised; the one per number (3 in 10 minutes) stays as in production.
 */
const CODES_PER_NETWORK = { limit: 200, window_seconds: 3600 };

async function prepareTestData() {
  const file = path.join(CACHE, 'prepare.sql');
  fs.writeFileSync(
    file,
    `UPDATE users SET created_at = LEAST(created_at, now() - interval '30 days') WHERE phone = '${PHONES.customer}';\n` +
      // FEAT-049: the same 30 days for the alert journey's own customer (PHONES.alerts),
      // which the seed does not create. Aging alone would not be enough: that journey
      // declares a delivery failed, counted as a no-show against its customer for good,
      // so the account is REPLACED by a fresh one at every run — the used one keeps its
      // history under a number nothing looks up, rather than being deleted, because the
      // orders of the previous run point at it. Two statements, in this order, and never
      // `ON CONFLICT`: `users.phone` carries no unique index.
      `UPDATE users SET phone = phone || '-used-' || gen_random_uuid() WHERE phone = '${PHONES.alerts}';\n` +
      `INSERT INTO users (id, phone, phone_verified_at, created_at, updated_at)\n` +
      `  VALUES (gen_random_uuid(), '${PHONES.alerts}', now() - interval '30 days', now() - interval '30 days', now());\n` +
      `DELETE FROM platform_settings WHERE key = 'otp_rate_limit_per_ip' AND scope = 'global';\n` +
      `INSERT INTO platform_settings (id, key, scope, value) VALUES (gen_random_uuid(), 'otp_rate_limit_per_ip', 'global', '${JSON.stringify(CODES_PER_NETWORK)}');\n`,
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
  if (!dockerUp()) {
    console.error(
      '[e2e] Docker is not answering — the bench runs Caddy (the production server) in a container: start Docker.',
    );
    process.exit(2);
  }
  for (const [name, port] of [
    ...Object.entries(PORTS),
    ...Object.entries(BACKEND).map(([n, p]) => [`${n} server`, p]),
  ]) {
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
    API_PORT: String(BACKEND.api),
    API_PUBLIC_URL: ORIGIN(PORTS.api),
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
    PAYMENT_WEBHOOK_BASE_URL: `${API_BASE}/payments/webhook`,
    SENTRY_DSN: '',
    OTEL_EXPORTER_OTLP_ENDPOINT: '',
  };
  log('preparing the test data (the customer aged by 30 days, the codes per network raised)');
  await prepareTestData();
  log(`starting Caddy (${CADDY_IMAGE}, HTTPS and HTTP/2 like production)`);
  await startCaddy();
  log('starting the API and the worker');
  start('api', process.execPath, ['apps/api/dist/main.js'], server, ROOT, false);
  start('worker', process.execPath, ['apps/worker/dist/main.js'], server, ROOT, false);
  await waitFor(`http://127.0.0.1:${BACKEND.api}/v1/health`, 'api');

  log('starting the site and the consoles');
  for (const app of ['web', 'restaurant', 'admin']) {
    const next = path.join(ROOT, 'apps', app, 'node_modules', '.bin', isWin ? 'next.cmd' : 'next');
    start(
      app,
      next,
      ['start', '-p', String(BACKEND[app]), '-H', '127.0.0.1'],
      {
        NODE_ENV: 'production',
        NODE_EXTRA_CA_CERTS: CADDY_CA,
        // As in production (infra/deploy/docker-compose.prod.yml): the site's server reaches the
        // API directly, not through the front.
        API_INTERNAL_BASE_URL: `http://127.0.0.1:${BACKEND.api}/v1`,
      },
      path.join(ROOT, 'apps', app),
    );
  }
  for (const app of ['web', 'restaurant', 'admin'])
    await waitFor(`http://127.0.0.1:${BACKEND[app]}/`, app);
  for (const [name, url] of [
    ['api', `${API_BASE}/health`],
    ['web', `${ORIGIN(PORTS.web)}/`],
    ['restaurant', `${ORIGIN(PORTS.restaurant)}/login`],
    ['admin', `${ORIGIN(PORTS.admin)}/`],
    ['courier', `${ORIGIN(PORTS.courier)}/`],
  ])
    await waitForTls(url, `${name} (through Caddy)`);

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
  stopAll();
  process.exit(code);
}

// Guarded so a non-regression test can `import { start, stopAll }` without running the orchestration.
if (isMainModule(import.meta.url)) {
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
}
