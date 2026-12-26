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
//
// FEAT-045 (R-18, SPEC-045-06): the speed protocol's options.
//   --slow4g     the same slow 4G, applied to the browser itself (`devtools`): docs/03's target
//                profile (« LCP < 2,5 s sur 4G lente émulée »), seen by the page as a slow connection;
//                written to .cache/e2e/lighthouse-slow4g.
//   --visitor    no sign-in: only the pages a visitor opens (home, list, restaurant, dish), so the
//                demo accounts' codes (3 per 10 minutes) do not limit the number of runs.
//   --runs=N     every page N times, one after the other; the summary keeps each run and prints the
//                median (LCP and FCP in milliseconds, the LCP element, the requests that failed).
//   --out=NAME   the results in a sub-folder (e.g. --out=base, --out=cand), so that runs of two
//                builds do not overwrite each other.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PORTS, ORIGIN, PHONES, STORAGE_PREFIX, call, signIn } from './support.mjs';

const SLOW_4G = process.argv.includes('--4g');
const DEVTOOLS_4G = process.argv.includes('--slow4g');
const VISITOR = process.argv.includes('--visitor');
const RUNS = Math.max(
  1,
  Number(process.argv.find((a) => a.startsWith('--runs='))?.slice('--runs='.length) ?? 1) || 1,
);
const SUBDIR = process.argv.find((a) => a.startsWith('--out='))?.slice('--out='.length) ?? '';
const OUT = path.resolve(
  SLOW_4G
    ? '.cache/e2e/lighthouse-4g'
    : DEVTOOLS_4G
      ? '.cache/e2e/lighthouse-slow4g'
      : process.argv.includes('--real')
        ? '.cache/e2e/lighthouse-real'
        : '.cache/e2e/lighthouse',
  SUBDIR,
);
// --real: the browser's own network slowed down (Lighthouse `devtools` mode) instead of a
// simulation. Slower to run and less steady, but the page sees a slow connection, as a phone
// would (`navigator.connection`, FEAT-038's links). Same profile: 400 ms × 3.75, 400 kbit/s × 0.9.
const REAL = process.argv.includes('--real');
const THROTTLING = SLOW_4G
  ? ['--throttling-method=simulate']
  : DEVTOOLS_4G
    ? [
        // Lighthouse's slow 4G (150 ms, 1 638.4 / 750 kbit/s) with the same factors as --real.
        '--throttling-method=devtools',
        '--throttling.requestLatencyMs=562.5',
        '--throttling.downloadThroughputKbps=1474.56',
        '--throttling.uploadThroughputKbps=675',
        '--throttling.cpuSlowdownMultiplier=4',
      ]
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
  const [customer, courier, owner] = VISITOR
    ? [null, null, null]
    : [await signIn(PHONES.customer), await signIn(PHONES.courier), await signIn(PHONES.owner)];
  const menu = await call(null, 'GET', '/restaurants/chez-fatime/menu');
  const fries = (menu.categories ?? menu)
    .flatMap((c) => c.products ?? [])
    .find((p) => p.name === 'Frites');
  const orders = customer ? await call(customer.access, 'GET', '/orders/mine?limit=1') : [];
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
  if (!VISITOR) {
    await setStorage(web, session('web', customer));
    await setStorage(app, session('courier', courier));
    await setStorage(resto, session('restaurant', owner));
  }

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
  ].filter(
    ([n]) => !VISITOR || ['site-accueil', 'site-liste', 'site-restaurant', 'site-plat'].includes(n),
  );
  // --pages=site,restaurant: only the pages whose name starts with one of these (FEAT-038).
  const only = process.argv
    .find((a) => a.startsWith('--pages='))
    ?.slice('--pages='.length)
    .split(',');
  const rows = [];
  const chosen = pages.filter(([n]) => !only || only.some((p) => n.startsWith(p)));
  // --runs: page after page, then again, so that a slow moment of the machine hits every page.
  const plan = Array.from({ length: RUNS }, (_, k) => chosen.map(([n, u]) => [n, u, k + 1])).flat();
  for (const [name, url, run] of plan) {
    const json = path.join(OUT, RUNS > 1 ? `${name}-${run}.json` : `${name}.json`);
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
      const lcpItem = a['largest-contentful-paint-element']?.details?.items?.[0];
      const lcpNode = lcpItem?.items?.[0]?.node ?? lcpItem?.node;
      rows.push({
        name,
        run,
        lcpMs: Math.round(a['largest-contentful-paint'].numericValue),
        fcpMs: Math.round(a['first-contentful-paint'].numericValue),
        lcpElement: lcpNode?.selector ?? lcpNode?.snippet ?? null,
        failedRequests: (a['network-requests']?.details?.items ?? [])
          .filter((x) => x.statusCode >= 400 || x.statusCode === -1)
          .map((x) => x.url),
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
      rows.push({ name, run, url, error: String(err.message).slice(0, 200) });
    }
  }
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(rows, null, 2));
  for (const r of rows)
    console.log(
      r.error
        ? `${r.name}: ERROR ${r.error}`
        : `${r.name.padEnd(20)} a11y ${String(r.a11y).padStart(3)}  perf ${String(r.perf).padStart(3)}  FCP ${r.fcp}  LCP ${r.lcp}  TBT ${r.tbt}  CLS ${r.cls}  ${r.kb} KiB  ${r.failing.join(', ')}`,
    );
  if (RUNS > 1) {
    const median = (xs) => {
      const v = [...xs].sort((x, y) => x - y);
      return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
    };
    for (const [name] of chosen) {
      const ok = rows.filter((r) => r.name === name && !r.error);
      if (!ok.length) continue;
      const lcps = ok.map((r) => r.lcpMs);
      console.log(
        `${name.padEnd(20)} median LCP ${median(lcps)} ms (${lcps.join(', ')}), FCP ${median(ok.map((r) => r.fcpMs))} ms, ${ok.length}/${RUNS} runs, LCP element(s): ${[...new Set(ok.map((r) => r.lcpElement))].join(' | ')}`,
      );
    }
  }
  chrome.kill('SIGKILL');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
