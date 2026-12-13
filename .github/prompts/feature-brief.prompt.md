---
description: Write or regenerate the execution brief (docs/features/FEAT-NNN-*/brief.md) — pinned spec versions, files/abstractions to reuse, layer ownership, test plan, verification commands.
agent: agent
---

# Execution brief

Full authoritative steps: [`.claude/skills/feature-brief/SKILL.md`](../../.claude/skills/feature-brief/SKILL.md).

An artifact to be read before implementing — not a model-invocation mechanism.
Regenerate it whenever a pinned spec version changes (`pnpm check:specs`
rejects a stale brief).

1. Copy `docs/features/_templates/brief.md`; set `specs: [SPEC-NNN-NN@<version>]`
   for every non-draft spec (draft specs may be pinned too, before grill-me).
2. "Fichiers concernés": for each change — the existing file (`path:line`), its
   current role, the planned change, and its **layer** from
   `docs/pipeline/architecture-policy.md` (domain / application / port /
   adapter / transport / composition / presentation / client-logic). Prefer
   existing abstractions (`@djafat/core` money/state machines,
   `IdempotencyService`, `LedgerPort`, `OrderAmountPort`, `PaymentProvider`
   registry, `@RequireAuth/@RequireRole/@RequireOwnership/@RequireStepUp`,
   `AllExceptionsFilter` codes, `@djafat/sdk`); justify any new one.
3. Check the plan against the module DAG — a needed new edge is an
   architecture decision for `/feature-grill-me`, not something to add
   silently.
4. "Stratégie de test": one row per scenario — test level, target file, and
   the oracle **quoted from the spec**, never from the code.
5. List the verification commands: `pnpm verify:fast`, the focused test
   command, `pnpm verify`.
6. `pnpm check:specs` must pass.

**Done when:** the brief pins current spec versions, names only real files,
gives a layer for every change, and an oracle for every scenario.
