---
description: Run the DJAFAT feature pipeline end to end on a manually written feature — intake, specs, brief, grill-me, spec-derived tests, implementation, review, local PR content.
agent: agent
---

# Feature pipeline (orchestration by instructions, not an engine)

Full authoritative steps: [`.claude/skills/feature-pipeline/SKILL.md`](../../.claude/skills/feature-pipeline/SKILL.md).

You sequence the stage prompts yourself, in this conversation. There is no
workflow state besides the artifacts in the feature folder and its
`progress.md` — Copilot has no custom agent-orchestration engine here, and
none should be added.

Input: a feature folder `docs/features/FEAT-NNN-<slug>/` with a
human-written `feature.md` (template: `docs/features/_templates/feature.md`).
If the request only describes a feature in chat, do not invent the feature
document from your own product ideas — offer to transcribe their text into the
template and have them confirm it.

| #   | Stage                                             | Produces                                 | Gate to continue                                                        |
| --- | ------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------- |
| 1   | `/feature-intake`                                 | intake notes in `progress.md`            | feature valid (`pnpm check:specs`), assets readable or handoff recorded |
| 2   | `/feature-specs`                                  | `specs/SPEC-NNN-NN.md` (draft)           | every acceptance criterion covered by a spec                            |
| 3   | `/feature-brief`                                  | `brief.md` (pins spec versions)          | brief references only existing files/abstractions                       |
| 4   | `/feature-grill-me`                               | `clarifications.md`, specs → clarified   | **no open blocking question** — otherwise stop and ask                  |
| 5   | `/feature-brief` again                            | brief regenerated for clarified versions | `pnpm check:specs` passes                                               |
| 6   | `/feature-tests` then `/feature-implement` (loop) | tests citing scenario IDs, code          | tests written from the spec first; `pnpm verify:fast` no new failure    |
| 7   | `/feature-visual` (only if `ui: yes`)             | execution screenshots + comparison       | each visual criterion has evidence or is marked unverified              |
| 8   | `/feature-review`                                 | `review.md`                              | no blocking finding (else back to 6)                                    |
| 9   | `/feature-pr`                                     | `pr.md`                                  | `pnpm verify` result recorded at the current commit                     |

After each stage, update `progress.md` (stage, date, decisions, blockers).

**Stop and report** rather than proceed when: a blocking product question is
open; a spec would require inventing an API/capability that doesn't exist; a
new `verify` failure is outside the spec's scope; a visual criterion depends
on an image you cannot open.

**Done when:** all specs `implemented`, every scenario mapped to a passing
test (or explicit manual/review evidence), `review.md` with no blocking
finding, `pr.md` with a current `verify` report that distinguishes
new/pre-existing/unavailable.
