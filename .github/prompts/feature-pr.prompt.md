---
description: Prepare local pull-request content (docs/features/FEAT-NNN-*/pr.md) for a reviewed DJAFAT feature — honestly classified checks, screenshots, risks. Does not publish anything.
agent: agent
---

# PR preparation (local only)

Full authoritative steps: [`.claude/skills/feature-pr/SKILL.md`](../../.claude/skills/feature-pr/SKILL.md).

Precondition: `review.md` has no blocking finding for the current commit.

1. Re-run `node scripts/pipeline/verify.mjs --full --report docs/features/<dir>/verification.md`
   if anything changed since the last report — a stale report is not evidence.
2. Fill `pr.md` from `docs/features/_templates/pr.md`: title as a conventional
   commit (`commitlint.config.cjs` scopes); "Specs et critères" = the output
   of `node scripts/pipeline/check-specs.mjs --matrix FEAT-NNN`; "Vérifications"
   = the verify table verbatim (new/pre-existing/skipped/unavailable kept
   distinct — never "all green" otherwise); architecture layers touched and
   any baseline entries added/removed with their reason; screenshots
   (execution vs. references, or "N/A — backend"); pre-existing failures from
   `scripts/pipeline/baselines/known-failures.json`; risks, exceptions,
   migrations, rollback, limitations.
3. Commit only if asked. **Publishing the PR on GitHub is outside this
   prompt** — remote publication stays DRAFT in this harness (see
   `docs/pipeline/draft-integrations.md`); never push or open a PR on your
   own, regardless of which agent or tool surface you're running in.

**Done when:** `pr.md` is self-contained — every claim in it is backed by an
artifact in the feature folder or a command output at the current commit.
