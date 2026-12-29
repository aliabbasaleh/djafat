import type { NestFastifyApplication } from '@nestjs/platform-fastify';

/**
 * B-102 — a JSON body limit per route, below the process-wide 1 MiB.
 *
 * The routes below validate a request with an array in it. Their contracts
 * never allow more than a few KiB (the largest, a phone order, 70 KiB), yet
 * the global limit lets 1 MiB through: first parsed, then validated. Fastify
 * refuses a body that announces more than the limit before reading a byte
 * (and cuts a chunked one at the limit), so the cost of an oversized request
 * no longer depends on how much the caller is willing to send.
 *
 * This is the second line behind `boundedArray`, not a replacement: the array
 * guard bounds the VALIDATION cost whatever the body size; this bounds the
 * read-and-parse cost on top. The answer is Fastify's `413`, rendered by the
 * exception filter like the 1 MiB one already is.
 *
 * The rule for a number below: twice the largest body the contract allows
 * (worst case: 3-byte characters, every non-ASCII character written as
 * `\uXXXX`), rounded up to the next 16 KiB. `route-body-limits.spec.ts`
 * recomputes that largest body from the schemas themselves, so a contract
 * that grows fails there instead of silently refusing a legitimate request.
 */
export interface RouteBodyLimit {
  readonly method: 'POST' | 'PUT' | 'PATCH';
  /** The route as Fastify registers it: with the `/v1` prefix and `:param` placeholders. */
  readonly url: string;
  readonly bytes: number;
}

const KIB = 1024;

export const ROUTE_BODY_LIMITS: readonly RouteBodyLimit[] = [
  // Largest legitimate body ~70 KiB (30 items x 50 option ids, strings at their maxima).
  { method: 'POST', url: '/v1/admin/phone-orders', bytes: 144 * KIB },
  // ~9 KiB (20 options of 60 characters).
  { method: 'POST', url: '/v1/products/:id/option-groups', bytes: 32 * KIB },
  // ~1 KiB (21 windows).
  { method: 'PUT', url: '/v1/restaurants/me/hours', bytes: 16 * KIB },
  // ~4 KiB (20 points with every optional field).
  { method: 'POST', url: '/v1/couriers/me/location', bytes: 16 * KIB },
  // ~2 KiB (50 option ids).
  { method: 'POST', url: '/v1/carts/items', bytes: 16 * KIB },
  { method: 'PATCH', url: '/v1/carts/items/:itemId', bytes: 16 * KIB },
];

/**
 * Applies the limits as each route is registered, so it must run before the
 * application starts (it is part of `configureApp`, shared by `main.ts` and
 * the integration harness). A route that is not listed keeps the global limit.
 */
export function registerRouteBodyLimits(
  app: NestFastifyApplication,
  limits: readonly RouteBodyLimit[] = ROUTE_BODY_LIMITS,
): void {
  const byRoute = new Map(limits.map((l) => [`${l.method} ${l.url}`, l.bytes]));
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onRoute', (route) => {
      const methods = Array.isArray(route.method) ? route.method : [route.method];
      for (const method of methods) {
        const bytes = byRoute.get(`${method} ${route.url}`);
        if (bytes !== undefined) route.bodyLimit = bytes;
      }
    });
}
