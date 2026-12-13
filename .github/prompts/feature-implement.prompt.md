---
description: Implement clarified DJAFAT specs following the execution brief, repository conventions, and architecture policy — focused diff, existing abstractions first.
agent: agent
---

# Implementation

Full authoritative steps: [`.claude/skills/feature-implement/SKILL.md`](../../.claude/skills/feature-implement/SKILL.md).

Preconditions: specs `clarified`, brief pinned to their current versions
(`pnpm check:specs` passes); spec-derived tests already written
(`/feature-tests`); for a bug fix, the failure reproduced first.

1. Follow the brief's file table. Respect layers
   (`docs/pipeline/architecture-policy.md`): pure rules → `packages/core` or a
   suffix-less module helper (inject clock/randomness/env/I/O, never read them
   directly); orchestration → `*.service.ts`; controllers only translate
   input, call the service, translate output, with an explicit `code` mapped
   by `AllExceptionsFilter`; frontends: business logic in `lib/`, components
   render, backend reached only through `@djafat/sdk`.
2. Reuse before adding (the brief's abstractions list). No new interface,
   factory, repository, or wrapper without a concrete second implementation or
   boundary that needs it.
3. Keep the diff focused on the specs — no unrelated refactor or reformat.
   Note any unrelated problem in `progress.md` instead of fixing it inline.
4. After each meaningful step, run `pnpm verify:fast` yourself — Copilot has
   no equivalent of the Claude Code `PostToolUse` hook that does this
   automatically. Fix new failures before moving on.
5. UI changes: run `/feature-visual` against the "expected" references.
6. Never edit a spec to match the code — if the implementation reveals the
   spec is wrong or incomplete, go to `/feature-grill-me` (version bump).
7. When done: spec `status: implemented`, `pnpm check:specs` (all scenarios
   mapped), `pnpm verify`, update `progress.md` with the verify report.

**Done when:** all tests at the pinned spec versions pass, `pnpm verify` shows
no new failure, and the diff touches only what the brief lists (or deviations
are documented).
