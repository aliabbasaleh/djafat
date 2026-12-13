---
description: Validate a manually written DJAFAT feature (docs/features/FEAT-NNN-*/feature.md) and its screenshots before any spec is written.
agent: agent
---

# Feature intake

Full authoritative steps: [`.claude/skills/feature-intake/SKILL.md`](../../.claude/skills/feature-intake/SKILL.md)
— follow it exactly; this file only operationalizes it for Copilot Chat.

Use at the start of work on a feature, or when asked to check/review a feature
document (`docs/features/FEAT-NNN-<slug>/feature.md`).

1. Run `pnpm check:specs`. Fix only pure formatting in the feature document
   (table alignment, front-matter syntax) and say so; never fix its content —
   it's the human's.
2. Read `README.md` §"Règles non négociables" and the relevant `docs/NN-*.md`
   module doc.
3. For each acceptance criterion, locate current behavior in code
   (`file:line`) — note what exists, partially exists, or is absent.
4. For visual references (`ui: yes`): open each local image. If you cannot
   (missing file, unsupported format, no vision support), record it as **"not
   inspected — human handoff required"** with what a human must check. Never
   describe an image you did not open. Classify each reference's nature
   (current/expected/inspiration) — only an "expected" one can be
   authoritative.
5. List missing information as questions for the human — never invent a
   product decision to fill a gap.
6. Write an "Intake" entry in `progress.md` (create it from
   `docs/features/_templates/progress.md` if absent).

**Done when:** `pnpm check:specs` passes for the feature; every acceptance
criterion maps to existing code or is marked new; every image is inspected or
explicitly handed off.
