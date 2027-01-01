import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import 'reflect-metadata';
import { HealthController } from './health.controller';
import type { PrismaService } from '../../infra/prisma/prisma.service';
import type { RedisService } from '../redis/redis.service';
import type { AppConfigService } from '../config/config.service';

/**
 * Provenance of the deployed build. The container starts with
 * `node apps/api/dist/main.js`, never a package script, so `npm_package_version`
 * is undefined in production: without DJAFAT_VERSION the endpoint used to answer
 * `0.0.0` forever, and nothing said which commit was running.
 */
const KEYS = ['DJAFAT_VERSION', 'DJAFAT_GIT_SHA', 'npm_package_version'] as const;
let saved: Partial<Record<(typeof KEYS)[number], string | undefined>>;

function controllerWith(dependenciesHealthy = true) {
  const prisma = {
    healthy: vi.fn().mockResolvedValue(dependenciesHealthy),
  } as unknown as PrismaService;
  const redis = { ping: vi.fn().mockResolvedValue(dependenciesHealthy) } as unknown as RedisService;
  const config = { get: vi.fn().mockReturnValue('production') } as unknown as AppConfigService;
  return new HealthController(prisma, redis, config);
}

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  for (const k of KEYS) delete process.env[k];
});

afterEach(() => {
  for (const k of KEYS) {
    const previous = saved[k];
    if (previous === undefined) delete process.env[k];
    else process.env[k] = previous;
  }
});

describe('GET /health — build provenance', () => {
  it('reports the version and the commit injected by the image build', () => {
    process.env['DJAFAT_VERSION'] = '0.58.12';
    process.env['DJAFAT_GIT_SHA'] = 'a18b093b4d618a66843b2912ec17b4485fed30c3';

    const body = controllerWith().health();

    expect(body.version).toBe('0.58.12');
    expect(body.commit).toBe('a18b093b4d618a66843b2912ec17b4485fed30c3');
  });

  it('falls back to npm_package_version when only a package script set it', () => {
    process.env['npm_package_version'] = '0.58.12';

    expect(controllerWith().health().version).toBe('0.58.12');
  });

  it('answers 0.0.0 and unknown rather than nothing when the build injected neither', () => {
    const body = controllerWith().health();

    expect(body.version).toBe('0.0.0');
    expect(body.commit).toBe('unknown');
  });

  it('keeps the fields the walking skeleton and the load balancer rely on', () => {
    const body = controllerWith().health();

    expect(body).toMatchObject({ status: 'ok', service: 'djafat-api', env: 'production' });
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });
});

describe('GET /ready', () => {
  it('is ready when postgres and redis both answer', async () => {
    const body = await controllerWith(true).ready();

    expect(body).toEqual({
      status: 'ready',
      checks: { postgres: { ok: true }, redis: { ok: true } },
    });
  });

  it('is not ready as soon as one dependency does not answer', async () => {
    const body = await controllerWith(false).ready();

    expect(body.status).toBe('not_ready');
  });
});
