---
description: Review a DJAFAT feature's diff against its specs, existing behaviour, and the architecture policy — deterministic checks separated from reviewer judgment.
agent: agent
---

# Quality review

Full authoritative steps: [`.claude/skills/feature-review/SKILL.md`](../../.claude/skills/feature-review/SKILL.md).
A read-only reviewer persona for the judgment part is available as the
`djafat-reviewer` custom agent (`.github/agents/djafat-reviewer.agent.md`) —
mirrors the Claude Code `spec-reviewer` sub-agent; use it for an independent
pass if your session supports switching agents, otherwise do the same review
yourself in this conversation, re-reading the specs before the diff.

1. Deterministic part — run and paste, never paraphrase:
   `node scripts/pipeline/verify.mjs --full --report docs/features/<dir>/verification.md`
   and `node scripts/pipeline/check-specs.mjs --matrix FEAT-NNN`.
2. Judgment part: assess functional correctness against each scenario,
   regressions on existing behavior, dependency direction and responsibility
   placement (what static checks cannot prove — business logic hidden in a
   controller or component), security/authorization/tenant isolation, whether
   tests assert the spec's outcome rather than mirror the code, unnecessary
   abstractions, visual/accessibility criteria.
3. Write `review.md` from `docs/features/_templates/review.md`: tool output,
   then a findings table (bloquant/majeur/mineur/note, `file:line`, rationale
   citing the spec/rule, expected correction), then a verdict.
4. Any blocking or major finding → back to `/feature-implement` (or
   `/feature-grill-me` if the spec itself is at fault), then review again.

**Done when:** `review.md` exists for the current commit with no open blocking
finding, and its tool section matches a fresh `verify` run (a stale report is
not evidence).
