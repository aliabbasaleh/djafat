---
applyTo: 'apps/web/**,apps/admin/**,apps/restaurant/**'
description: DJAFAT frontend conventions — the Next.js client site, admin console, and restaurant console.
---

# Frontend (apps/web, apps/admin, apps/restaurant)

Full architecture mapping: `docs/pipeline/architecture-policy.md`. Full
quality rules: `docs/pipeline/quality-rules.md`.

## Boundaries (enforced by `pnpm check:arch`, graph-wide, and ESLint)

- These apps reach the backend **only** through `@djafat/sdk` — never a raw
  `fetch`/HTTP client to `apps/api` directly, never an import of `apps/api` or
  `apps/worker` code.
- `lib/**` (**client-logic**: session, SDK calls, formatting, status mapping)
  is imported by `app/**`/`components/**` (**presentation**), never the other
  way — presentation depends on logic, not the reverse.
- `packages/ui` is presentational only: it cannot import `@djafat/sdk`,
  `@djafat/config`, or `@djafat/core`.
- No import from another app (`apps/admin` cannot import `apps/restaurant`,
  etc.) — share through `packages/*`.
- `localStorage`, `sessionStorage`, `indexedDB`, and `fetch` are forbidden
  directly inside `app/**`/`components/**` (ESLint-enforced) — go through
  `lib/` (the session adapter, or `@djafat/sdk`).

## React quality (ESLint-enforced, not just convention)

- `react-hooks/rules-of-hooks` and `react-hooks/exhaustive-deps` are errors,
  not warnings. A handful of pre-existing, individually justified
  `eslint-disable-next-line ... -- <reason>` exist (see `quality-rules.md`) —
  match that pattern exactly if you must add one; never a bare disable.
- Keep substantial business rules out of components and lifecycle hooks; put
  them in `lib/`, testable without a browser.
- Accessibility: visible focus states, correct roles/labels — this repo has
  shipped several rounds of a11y fixes (see `docs/features/`); don't regress
  them.

## Working with the backend contract

Never modify `packages/sdk` or `packages/types` to fit a frontend need without
coordinating — they are the shared contract with the backend owner. If a route
or field you need doesn't exist yet in the SDK, that's a sign the backend
contract isn't ready: say so rather than hand-rolling a parallel HTTP call.

## Visual validation

For any UI change, compare rendered output against the feature's visual
references (`docs/features/FEAT-NNN-*/assets/`) using the browser tooling
available in your session. Never claim to have inspected a screenshot or
rendered page you could not actually open — say so explicitly and hand off to
a human review instead.

## Before claiming a frontend change is done

`pnpm --filter <app> lint && pnpm --filter <app> typecheck && pnpm --filter <app> test:unit`,
then `pnpm check:arch` (graph-wide) — then `pnpm verify:fast`.
