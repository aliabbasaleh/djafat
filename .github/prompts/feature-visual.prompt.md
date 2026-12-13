---
description: Validate a DJAFAT feature's UI (ui yes) against its expected-state visual references — rendered screens, execution screenshots, accessibility.
agent: agent
---

# Visual validation

Full authoritative steps: [`.claude/skills/feature-visual/SKILL.md`](../../.claude/skills/feature-visual/SKILL.md).

Use for UI features after implementation, or when asked for screenshots/a
visual check.

Three kinds of images, never conflated: **feature reference**
(`docs/features/<dir>/assets/`, current/expected/inspiration, declared by a
human), **reviewed test baseline** (only if a spec explicitly justifies visual
regression testing), **execution screenshot** (evidence from this run,
`assets/exec-<spec>-<scenario>-<viewport>.png`).

1. Start the app the spec targets (`pnpm --filter @djafat/web dev`, admin
   `:3002`, restaurant `:3003`; API + seed if data-dependent).
2. Stabilize: the viewport the reference states, seeded data, fonts loaded,
   animations settled, locale `fr`.
3. Capture one execution screenshot per scenario × viewport, named per the
   convention above, referenced from `progress.md`.
4. Compare with each "expected"/"authoritative" reference ONLY on the spec's
   explicit criteria (text, presence, order, state). Open both images. If you
   cannot inspect an image in this session, write "not visually verified —
   human handoff" with the exact points to check — never claim to have seen
   something you could not open.
5. Accessibility: roles/labels, focus order, contrast — assert in component
   tests where possible.
6. Never update a baseline to make a difference disappear — a difference is a
   finding for `/feature-review`.

**Done when:** every visual criterion has execution evidence or an explicit
human handoff; an unavailable target (e.g. a mobile build that doesn't
currently export) is marked unavailable, never claimed as checked.
