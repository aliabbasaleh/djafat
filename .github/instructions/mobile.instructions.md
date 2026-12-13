---
applyTo: 'apps/mobile/**,apps/courier/**'
description: DJAFAT mobile conventions — the Expo customer and courier apps.
---

# Mobile (apps/mobile, apps/courier — Expo)

Full architecture mapping: `docs/pipeline/architecture-policy.md`.

## Boundaries

- Backend access is **only** through `@djafat/sdk` — same rule as the Next.js
  frontends, extended to Expo by convention (no automated ESLint boundary rule
  covers Expo today; be the reviewer that catches a direct HTTP call).
- No import from another app; share through `packages/*`.
- Keep business rules (pricing, status transitions, validation) out of screen
  components — put them in a `lib/` module so they're testable without a
  device or simulator.

## Known debt to not make worse

- `pnpm build` is known to fail for `@djafat/mobile` and `@djafat/courier`
  (`expo export`) — tracked in `scripts/pipeline/baselines/known-failures.json`.
  This is **pre-existing**: don't attribute a build failure in these packages
  to your own change without checking that baseline first, and don't "fix" it
  by weakening the check.
- A courier-app emoji test had a Windows-only path-separator flake (fixed in
  version 0.39.1) — if you see a similar Windows-vs-POSIX path comparison
  issue, that pattern (compare both, or normalize) is the known fix.

## Before claiming a mobile change is done

`pnpm --filter <app> lint && pnpm --filter <app> typecheck && pnpm --filter <app> test`
(unit tests only — these apps have no device-level E2E in CI), then
`pnpm check:arch` (graph-wide) — then `pnpm verify:fast`.
