---
description: Generate one or more specs (docs/features/FEAT-NNN-*/specs/SPEC-NNN-NN.md) from a validated DJAFAT feature.
agent: agent
---

# Spec generation

Full authoritative steps: [`.claude/skills/feature-specs/SKILL.md`](../../.claude/skills/feature-specs/SKILL.md).

Use after `/feature-intake`, or when asked to write/update specs.

1. Split by independent, separately testable/reviewable behavior. IDs
   `SPEC-NNN-01`, `-02`… — never reused.
2. Copy `docs/features/_templates/spec.md`; front matter `status: draft`,
   `version: 1`, `covers:` the acceptance criteria this spec covers.
3. Describe CURRENT behavior from code with `file:line` evidence. Describe new
   behavior only as far as the feature states it — never invent a route,
   field, error code, role, or capability; propose new ones explicitly under
   "Contrats API et données", marked _nouveau_.
4. Scenarios `### SPEC-NNN-NN-SCnn — <title>` with `Critères : <AC ids>` and
   Given/When/Then steps — nominal, error, and boundary cases (idempotent
   replay, concurrency, tenant isolation → 404, money rounding, closed/paused
   states…) wherever the feature implies them.
5. Turn each "expected" visual reference into explicit, checkable criteria —
   never guess an unstated pixel size, breakpoint, or color; ask instead.
6. Fill every required section (`N/A — <reason>` where it doesn't apply); put
   unknowns under "Hypothèses et questions ouvertes", split technical
   assumptions from product questions.
7. `pnpm check:specs` must pass. Update `progress.md`.

**Done when:** every acceptance criterion appears in some spec's `covers`;
every scenario names its criteria; `pnpm check:specs` passes (unmapped-test
warnings are expected at this stage, before `/feature-tests` runs).
