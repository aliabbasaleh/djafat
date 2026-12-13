---
description: Challenge a DJAFAT feature's specs before implementation — ambiguities, conflicts, missing cases, security, architecture fit — recorded in clarifications.md.
agent: agent
---

# Grill-me

Full authoritative steps: [`.claude/skills/feature-grill-me/SKILL.md`](../../.claude/skills/feature-grill-me/SKILL.md).

Use before implementing, or when asked to "grill me" / challenge / clarify a feature.

1. Read everything first: feature, specs, brief, intake notes, the code they
   cite, `README.md` rules, the relevant module docs. Cite what the repository
   already answers — don't ask about it.
2. Challenge, per spec: ambiguous/conflicting requirements, missing cases,
   unverifiable criteria, visual gaps, compatibility with existing behavior and
   every `@djafat/sdk` client, authorization/tenant isolation/step-up
   MFA/idempotency/money/ledger, migration and rollback, architectural fit
   (layers, module DAG), unnecessary complexity.
3. Classify every point:
   - **blocking** — a product decision (scope, rule, amount, delay, who's
     notified, permission). Only a human settles it: ask concisely, with
     options and a recommendation, record `ouverte`.
   - **non-blocking** — a reasonable technical assumption: record `hypothèse`.
4. Write `clarifications.md` (`docs/features/_templates/clarifications.md`).
5. Once the human answers: mark `tranchée` + decision (who, date), update the
   spec(s) (`version: +1` if already clarified), set `status: clarified` once
   no blocking question remains on it.
6. Regenerate the brief (`/feature-brief`). `pnpm check:specs` must pass.

**Never** resolve a blocking product question by assumption.

**Done when:** specs are `clarified`, `clarifications.md` is complete, and the
brief is pinned to the new spec versions.
