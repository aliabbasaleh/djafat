// FEAT-040 (F-78): the bench is served like production — Caddy in front of every app, in HTTPS and
// HTTP/2, compressing what it sends (infra/deploy/Caddyfile). Each first page is checked as the
// browser received it.
import { expect, test } from '@playwright/test';
import { ORIGIN, PORTS } from './support.mjs';

const PAGES = [
  ['le site', `${ORIGIN(PORTS.web)}/`, true],
  ['la console restaurant', `${ORIGIN(PORTS.restaurant)}/login`, true],
  ['la console admin', `${ORIGIN(PORTS.admin)}/`, true],
  ['l’application livreur', `${ORIGIN(PORTS.courier)}/`, true],
  // A short JSON answer: under Caddy's minimum size for compression, as in production.
  ['l’API', `${ORIGIN(PORTS.api)}/v1/health`, false],
];

test('SPEC-040-01-SC01 (FEAT-040-AC01, FEAT-040-AC02) — chaque application passe par Caddy en HTTP/2, compressée', async ({
  page,
}) => {
  for (const [name, url, compressed] of PAGES) {
    const response = await page.goto(url);
    expect(response, name).not.toBeNull();
    expect(response.status(), name).toBeLessThan(400);
    expect(url.startsWith('https://'), name).toBe(true);
    const protocol = await page.evaluate(
      () => performance.getEntriesByType('navigation')[0]?.nextHopProtocol,
    );
    expect(protocol, `${name} : protocole`).toBe('h2');
    if (compressed) {
      const encoding = (await response.allHeaders())['content-encoding'];
      expect(['zstd', 'gzip'], `${name} : compression (${encoding})`).toContain(encoding);
    }
  }
});
