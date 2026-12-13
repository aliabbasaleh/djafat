---
applyTo: 'apps/api/**,apps/worker/**,packages/core/**,packages/types/**'
description: DJAFAT backend conventions — NestJS/Fastify API, worker, and the pure domain/contract packages.
---

# Backend (apps/api, apps/worker, packages/core, packages/types)

Full architecture mapping: `docs/pipeline/architecture-policy.md`. Full quality
rules: `docs/pipeline/quality-rules.md`. These are summaries for quick
reference while editing — the linked documents are authoritative.

## Layering (enforced by `pnpm check:arch`, graph-wide)

- `packages/core` (**domain**) imports only itself, `@djafat/types`, and
  `node:crypto`. No framework, ORM, network, filesystem, clock (`Date.now()`/
  `new Date()`), or randomness (`Math.random()`) — these are injected by the
  caller. One named, justified exception exists (`totp.ts`); do not add another
  without updating `architecture-policy.md` and its baseline.
- `packages/types` (**contract**) has zero dependencies.
- `*.service.ts` / `*.processor.ts` / `*.listener.ts` (**application**) talk to
  Prisma directly — this repo has no repository layer except `ledger`, and
  none should be added "by principle." Don't introduce one without a concrete,
  demonstrated need (e.g. a second persistence backend).
- `*.controller.ts` / `dto/*.schema.ts` / guards / decorators / filters /
  pipes (**transport**) stay focused on input translation, use-case
  invocation, and response translation. Keep business rules out of them.
- `infra/**`, `*.repository.ts`, `*.provider.ts`, `*.mapper.ts` (**adapter**):
  Prisma, Redis, queue, storage, external services.
- `*.module.ts`, `main.ts`, `bootstrap.ts` (**composition**): wiring only.

A module may only import another module's public surface
(`*.service/module/port/decorator`, `decorators.ts`) — never another module's
`dto/`, `providers/`, guards, or other internals directly.

## Non-negotiable (README.md §"Règles non négociables")

- Money is `bigint` minor units everywhere. Never introduce an `amountXaf`-style
  float identifier (`CURRENCY_IDENTIFIER_RESTRICTION` guard).
- `orders` never imports `payments`.
- A single ledger writer; idempotency is PostgreSQL-backed.
- Payment integrations go through the `PaymentProvider` registry — never a
  one-off client.
- No secrets in Git, ever — not even throwaway-looking test values in a
  committed file.

## Tests

- Unit: `*.spec.ts` beside the file under test, `vitest`.
- Real HTTP + Postgres + Redis integration: `apps/api/test/*.int.spec.ts`,
  pattern in any existing file (`loginViaOtp`, `grantRole`,
  `scopeRoleToRestaurant` helpers) — reuse them, don't reinvent.
  `fileParallelism: false` in `test/vitest.int.config.ts`: these share one
  Postgres instance, so a fresh full-suite run can surface pre-existing
  cross-file state collisions unrelated to your change (seeded fixed phone
  numbers reused across files) — classify before assuming you caused it.
- Run `pnpm --filter @djafat/api db:generate` once per checkout before
  anything else; Prisma client types will otherwise look like `error` typed
  values in unrelated files across the whole package.

## Before claiming a backend change is done

`pnpm --filter @djafat/api lint && pnpm --filter @djafat/api typecheck && pnpm --filter @djafat/api test:unit`,
then `pnpm check:arch` (graph-wide, not just this package) — then `pnpm verify:fast`.
