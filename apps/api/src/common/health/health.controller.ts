import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { AppConfigService } from '../config/config.service';

const SERVICE = 'djafat-api';
const startedAt = Date.now();

/**
 * Provenance of the running build, injected by the image build
 * (`infra/docker/api.Dockerfile`, fed by `infra/deploy/install.sh`).
 *
 * The container starts with `node apps/api/dist/main.js`, not through a package
 * script, so `npm_package_version` is undefined in production and the version
 * used to read `0.0.0` there. `DJAFAT_VERSION` carries the root package version
 * — the one `docs/ROADMAP.md` journals — and `DJAFAT_GIT_SHA` the commit the
 * image was built from, so a deployment can be checked against what was pushed.
 *
 * Read per call rather than at import: cheap, and it keeps the handler testable.
 */
function buildInfo() {
  return {
    version: process.env['DJAFAT_VERSION'] ?? process.env['npm_package_version'] ?? '0.0.0',
    commit: process.env['DJAFAT_GIT_SHA'] ?? 'unknown',
  };
}

@ApiTags('system')
@Controller()
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: AppConfigService,
  ) {}

  /** Liveness — the process is up. Never touches dependencies. */
  @Get('health')
  @HttpCode(200)
  health() {
    const { version, commit } = buildInfo();
    return {
      status: 'ok' as const,
      service: SERVICE,
      version,
      commit,
      env: this.config.get('NODE_ENV'),
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    };
  }

  /** Readiness — dependencies are reachable. Used by the load balancer. */
  @Get('ready')
  async ready() {
    const [db, redis] = await Promise.all([this.prisma.healthy(), this.redis.ping()]);
    const checks = {
      postgres: { ok: db },
      redis: { ok: redis },
    };
    const ok = Object.values(checks).every((c) => c.ok);
    return { status: ok ? ('ready' as const) : ('not_ready' as const), checks };
  }
}
