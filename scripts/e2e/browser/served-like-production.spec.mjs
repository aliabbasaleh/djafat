// FEAT-040 (F-78): the bench is served like production — Caddy in front of every app, in HTTPS and
// HTTP/2, compressing what it sends (infra/deploy/Caddyfile). Each first page is checked as the
// browser received it. FEAT-046 (F-81): the courier app's files arrive as the Brotli and zstd copies
// its build made (`apps/courier/scripts/precompress.mjs`), not compressed on the fly.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { ORIGIN, PORTS, rawGet } from './support.mjs';

const ON_THE_FLY = ['zstd', 'gzip'];
const PAGES = [
  ['le site', `${ORIGIN(PORTS.web)}/`, ON_THE_FLY],
  ['la console restaurant', `${ORIGIN(PORTS.restaurant)}/login`, ON_THE_FLY],
  ['la console admin', `${ORIGIN(PORTS.admin)}/`, ON_THE_FLY],
  // SPEC-040-01 v2 (FEAT-046-Q18): its page is the Brotli copy made at the build.
  ['l’application livreur', `${ORIGIN(PORTS.courier)}/`, ['br']],
  // A short JSON answer: under Caddy's minimum size for compression, as in production.
  ['l’API', `${ORIGIN(PORTS.api)}/v1/health`, null],
];

/** The courier app's web build, as Caddy serves it (`run.mjs` mounts this folder). */
const DIST = fileURLToPath(new URL('../../../apps/courier/dist-web', import.meta.url));
/** SPEC-046-06-SC04: the main file compressed on the fly (zstd), measured on `main` on 2026-12-26. */
const ON_THE_FLY_BEFORE = 372_031;

/** The app's main file, as its page names it. */
function mainFile() {
  const page = readFileSync(join(DIST, 'index.html'), 'utf8');
  const path = page.match(/src="(\/_expo\/static\/js\/web\/entry-[0-9a-f]+\.js)"/)?.[1];
  expect(path, 'the main file named by index.html').toBeTruthy();
  return path;
}

test('SPEC-040-01-SC01 (FEAT-040-AC01, FEAT-040-AC02) — chaque application passe par Caddy en HTTP/2, compressée', async ({
  page,
}) => {
  for (const [name, url, encodings] of PAGES) {
    const response = await page.goto(url);
    expect(response, name).not.toBeNull();
    expect(response.status(), name).toBeLessThan(400);
    expect(url.startsWith('https://'), name).toBe(true);
    const protocol = await page.evaluate(
      () => performance.getEntriesByType('navigation')[0]?.nextHopProtocol,
    );
    expect(protocol, `${name} : protocole`).toBe('h2');
    if (encodings) {
      const encoding = (await response.allHeaders())['content-encoding'];
      expect(encodings, `${name} : compression (${encoding})`).toContain(encoding);
    }
  }
});

test('SPEC-046-06-SC03 (FEAT-046-AC08) — l’application livreur arrive en Brotli, telle que sa construction l’a compressée', async ({
  page,
}) => {
  const path = mainFile();
  const main = page.waitForResponse((r) => new URL(r.url()).pathname === path);
  const response = await page.goto(`${ORIGIN(PORTS.courier)}/`);
  expect((await response.allHeaders())['content-encoding'], 'la page').toBe('br');
  const file = await main;
  const headers = await file.allHeaders();
  expect(headers['content-encoding'], 'le fichier principal').toBe('br');
  // The body the browser received, still compressed: the build's copy as it is. Over HTTP/2
  // Caddy sends no `content-length` for it, and the network's count includes the frames: the
  // browser's own measure of the body is read (Resource Timing, `encodedBodySize`).
  const received = await page.evaluate(
    (url) => performance.getEntriesByName(url)[0]?.encodedBodySize ?? null,
    file.url(),
  );
  expect(received, 'la taille reçue').toBe(statSync(join(DIST, `${path}.br`)).size);
});

test('SPEC-046-06-SC04 (FEAT-046-AC08) — la copie zstd telle quelle, et la Brotli plus petite qu’à la volée', async () => {
  const url = `${ORIGIN(PORTS.courier)}${mainFile()}`;
  const copy = (extension) => readFileSync(join(DIST, `${mainFile()}${extension}`));

  const zstd = await rawGet(url, 'zstd');
  expect(zstd.status).toBe(200);
  expect(zstd.encoding).toBe('zstd');
  expect(zstd.body.equals(copy('.zst')), 'la copie .zst (niveau 19)').toBe(true);

  const br = await rawGet(url, 'gzip, deflate, br, zstd');
  expect(br.encoding).toBe('br');
  expect(br.body.equals(copy('.br')), 'la copie .br').toBe(true);
  expect(br.body.length).toBeLessThan(ON_THE_FLY_BEFORE);

  // R3: a browser with neither Brotli nor zstd still gets gzip on the fly, as before.
  const gzip = await rawGet(url, 'gzip');
  expect(gzip.encoding).toBe('gzip');
});
