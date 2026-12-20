#!/usr/bin/env node
// FEAT-037 (F-72, audit QA-01): Lighthouse on the main pages, as a low-end phone on slow 3G
// (400 ms latency, 400 kbit/s, CPU 4× slower), against the apps `run.mjs --serve` started. Signed-in
// pages get their session written in the browser first. Lighthouse runs with npx: no dependency.
//
//   node scripts/e2e/browser/run.mjs --serve &   then   node scripts/e2e/browser/measure.mjs [--4g]
//   [--pages=site,restaurant]  (only the pages whose name starts with one of these)
//
// --4g: Lighthouse's own mobile profile instead (« slow 4G »: 150 ms, 1.6 Mbit/s, CPU 4×), for
// comparison; written to .cache/e2e/lighthouse-4g.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PORTS, ORIGIN, PHONES, STORAGE_PREFIX, call, signIn } from './support.mjs';

const SLOW_4G = process.argv.includes('--4g');
const OUT = path.resolve(
  SLOW_4G
    ? '.cache/e2e/lighthouse-4g'
    : process.argv.includes('--real')
      ? '.cache/e2e/lighthouse-real'
      : '.cache/e2e/lighthouse',
);
// --real: the browser's own network slowed down (Lighthouse `devtools` mode) instead of a
// simulation. Slower to run and less steady, but the page sees a slow connection, as a phone
// would (`navigator.connection`, FEAT-038's links). Same profile: 400 ms × 3.75, 400 kbit/s × 0.9.
const REAL = process.argv.includes('--real');
const THROTTLING = SLOW_4G
  ? ['--throttling-method=simulate']
  : REAL
    ? [
        '--throttling-method=devtools',
        '--throttling.requestLatencyMs=1500',
        '--throttling.downloadThroughputKbps=360',
        '--throttling.uploadThroughputKbps=360',
        '--throttling.cpuSlowdownMultiplier=4',
      ]
    : [
        '--throttling-method=simulate',
        '--throttling.rttMs=400',
        '--throttling.throughputKbps=400',
        '--throttling.cpuSlowdownMultiplier=4',
      ];
fs.mkdirSync(OUT, { recursive: true });
const CHROME =
  process.env.CHROME_PATH ??
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome');
const PORT = 9555;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Open a tab on `url`, hand `fn` a DevTools `send`, close the tab. */
async function withTab(url, fn) {
  const tab = await (
    await fetch(`http://127.0.0.1:${PORT}/json/new?${url}`, { method: 'PUT' })
  ).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const i = ++id;
      ws.addEventListener('message', function on(e) {
        const m = JSON.parse(e.data);
        if (m.id === i) {
          ws.removeEventListener('message', on);
          resolve(m);
        }
      });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  try {
    await fn(send);
  } finally {
    ws.close();
    await fetch(`http://127.0.0.1:${PORT}/json/close/${tab.id}`);
  }
}

async function setStorage(origin, items) {
  await withTab(`${origin}/`, async (send) => {
    await sleep(2500);
    const js = Object.entries(items)
      .map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`)
      .join('');
    await send('Runtime.evaluate', { expression: js });
  });
}

/**
 * Lighthouse runs with `--disable-storage-reset` so the sessions written above survive, but that
 * also keeps the HTTP cache from one page to the next (a photo or a script loaded by the home page
 * was free on the next page). Empty the cache before each page: every page is a first visit.
 */
async function clearHttpCache() {
  await withTab('about:blank', async (send) => {
    await send('Network.enable');
    await send('Network.clearBrowserCache');
  });
}

function session(app, s) {
  const p = STORAGE_PREFIX[app];
  return {
    [`${p}access`]: s.access,
    [`${p}refresh`]: s.refresh,
    [`${p}user`]: JSON.stringify(s.user),
  };
}

async function main() {
  const [customer, courier, owner] = [
    await signIn(PHONES.customer),
    await signIn(PHONES.courier),
    await signIn(PHONES.owner),
  ];
  const menu = await call(null, 'GET', '/restaurants/chez-fatime/menu');
  const fries = (menu.categories ?? menu)
    .flatMap((c) => c.products ?? [])
    .find((p) => p.name === 'Frites');
  const orders = await call(customer.access, 'GET', '/orders/mine?limit=1');
  const orderId = (orders.items ?? orders)[0]?.id;

  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'djafat-lh-'));
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${userDir}`,
      '--no-first-run',
      // FEAT-040: the bench's HTTPS uses Caddy's own test certificate.
      '--ignore-certificate-errors',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(`http://127.0.0.1:${PORT}/json/version`);
      break;
    } catch {
      await sleep(200);
    }
  }

  const web = ORIGIN(PORTS.web),
    app = ORIGIN(PORTS.courier),
    resto = ORIGIN(PORTS.restaurant);
  await setStorage(web, session('web', customer));
  await setStorage(app, session('courier', courier));
  await setStorage(resto, session('restaurant', owner));

  const pages = [
    ['site-accueil', `${web}/`],
    // FEAT-043 (SPEC-043-04-SC12): the restaurant list and its row of filters; « Mes commandes ».
    ['site-liste', `${web}/restaurants`],
    ['site-commandes', `${web}/commandes`],
    ['site-restaurant', `${web}/restaurants/chez-fatime`],
    ['site-plat', `${web}/restaurants/chez-fatime/products/${fries.id}`],
    ['site-panier', `${web}/panier`],
    ['site-commande', `${web}/commandes/${orderId}`],
    ['site-compte', `${web}/compte`],
    // FEAT-044 (SPEC-044-06 R2): the address book and « Mon profil », signed in.
    ['site-adresses', `${web}/adresses`],
    ['site-profil', `${web}/profil`],
    ['livreur-accueil', `${app}/home`],
    ['livreur-gains', `${app}/earnings`],
    ['restaurant-tableau', `${resto}/restaurant`],
    ['restaurant-menu', `${resto}/restaurant/menu`],
  ];
  // --pages=site,restaurant: only the pages whose name starts with one of these (FEAT-038).
  const only = process.argv
    .find((a) => a.startsWith('--pages='))
    ?.slice('--pages='.length)
    .split(',');
  const rows = [];
  for (const [name, url] of pages.filter(([n]) => !only || only.some((p) => n.startsWith(p)))) {
    const json = path.join(OUT, `${name}.json`);
    await clearHttpCache();
    try {
      execFileSync(
        'npx',
        [
          '--yes',
          'lighthouse@12.8.2',
          url,
          `--port=${PORT}`,
          '--disable-storage-reset',
          '--only-categories=accessibility,performance',
          '--form-factor=mobile',
          ...THROTTLING,
          '--locale=fr',
          '--output=json',
          `--output-path=${json}`,
          '--quiet',
        ],
        { stdio: 'inherit' },
      );
      const r = JSON.parse(fs.readFileSync(json, 'utf8'));
      const a = r.audits;
      const failing = Object.values(a)
        .filter(
          (x) =>
            r.categories.accessibility.auditRefs.some((ref) => ref.id === x.id && ref.weight > 0) &&
            x.score !== null &&
            x.score < 1,
        )
        .map((x) => x.id);
      rows.push({
        name,
        url: url
          .replace(/\/commandes\/[0-9a-f-]+/, '/commandes/<id>')
          .replace(/products\/[0-9a-f-]+/, 'products/<frites>'),
        a11y: Math.round(r.categories.accessibility.score * 100),
        perf: Math.round(r.categories.performance.score * 100),
        fcp: a['first-contentful-paint'].displayValue,
        lcp: a['largest-contentful-paint'].displayValue,
        tbt: a['total-blocking-time'].displayValue,
        cls: a['cumulative-layout-shift'].displayValue,
        kb: Math.round(a['total-byte-weight'].numericValue / 1024),
        failing,
      });
    } catch (err) {
      rows.push({ name, url, error: String(err.message).slice(0, 200) });
    }
  }
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(rows, null, 2));
  for (const r of rows)
    console.log(
      r.error
        ? `${r.name}: ERROR ${r.error}`
        : `${r.name.padEnd(20)} a11y ${String(r.a11y).padStart(3)}  perf ${String(r.perf).padStart(3)}  FCP ${r.fcp}  LCP ${r.lcp}  TBT ${r.tbt}  CLS ${r.cls}  ${r.kb} KiB  ${r.failing.join(', ')}`,
    );
  chrome.kill('SIGKILL');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
