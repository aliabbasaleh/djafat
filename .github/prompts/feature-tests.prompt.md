---
description: Derive and write tests from a DJAFAT feature's clarified specs — nominal/error/boundary cases, tagged with scenario IDs, executed, with missing evidence reported.
agent: agent
---

# Tests derived from specs

Full authoritative steps: [`.claude/skills/feature-tests/SKILL.md`](../../.claude/skills/feature-tests/SKILL.md).

The spec is the oracle. Code may tell you where to set up and observe — never
what the expected business outcome is.

Preconditions: specs `clarified`/`implemented` at the version pinned in
`brief.md`. A `draft` spec or an open blocking question → stop, send back to
`/feature-grill-me`.

Per spec:

1. List its rules, criteria, scenarios.
2. Derive nominal, error, and boundary cases for each.
3. Choose the test level (existing frameworks only — vitest everywhere):
   domain rule → `packages/core/src/**/*.spec.ts` (pure, no mocks); use case →
   `apps/api/src/modules/<m>/*.spec.ts` with the module's existing fake
   (`*-test-support.ts`); HTTP/guards/filters → existing patterns
   (`step-up-route-order.spec.ts`, `all-exceptions.filter.spec.ts`); real
   integration → `apps/api/test/*.int.spec.ts` (Postgres/Redis — a fully
   mocked test is NOT integration evidence); UI logic → `apps/*/src/lib/*.spec.ts`;
   components → `packages/ui` specs.
4. Search existing tests first; extend rather than duplicate.
5. Write tests whose title or a comment cites the scenario ID, e.g.
   `it('SPEC-001-01-SC02 — ...', ...)`. Expected values come from the spec
   text. For a bug fix: run the test against the unfixed code first, keep the
   failing output as evidence.
6. Run the focused tests, then `pnpm check:specs` (mapping) and
   `pnpm verify:fast`.
7. Report per scenario: test file, level, result, and any **missing evidence**
   (not testable here, needs Docker, needs a device).

**Never** delete or weaken a test, loosen an assertion, or change an expected
value to make code pass — if the spec looks wrong, send it back to grill-me.

**Done when:** every scenario is cited by at least one test, or carries
`[evidence: manual|review]` with a reason; results are reported honestly.
