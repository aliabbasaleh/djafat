---
applyTo: 'packages/**'
description: DJAFAT shared packages — responsibilities and dependency direction for core, types, sdk, ui, and the rest.
---

# Shared packages (packages/\*)

Full architecture mapping: `docs/pipeline/architecture-policy.md` §2-3.
These are the workspace's internal layers — they never import from `apps/*`
(`packages-not-to-apps`, enforced graph-wide).

| Package             | Responsibility                                                    | Must not depend on                          |
| ------------------- | ----------------------------------------------------------------- | ------------------------------------------- |
| `core`              | pure domain rules                                                 | any framework, ORM, network, FS, clock, RNG |
| `types`             | shared contracts (ports, DTOs, enums)                             | anything                                    |
| `sdk`               | the one HTTP client both backend and frontends agree on           | React, `packages/ui`                        |
| `ui`                | presentational components only                                    | `sdk`, `config`, `core`                     |
| `i18n`, `tokens`    | strings / design tokens                                           | business logic                              |
| `validation`        | shared Zod schemas used by both API DTOs and frontend forms       | —                                           |
| `config`, `testing` | env loading, test harness helpers                                 | —                                           |
| `eslint-config`     | the flat ESLint configs (`base.js`, `react.js`,                   | —                                           |
|                     | `api-boundaries.js`, `domain-purity.js`) — the actual DAG         |                                             |
|                     | and purity rules live here; `architecture-policy.md` explains why |                                             |

`sdk` is the **one shared contract** between the backend owner and the
frontend owner. A change to it needs coordination on both sides before
either starts implementing against it — see `.github/copilot-instructions.md`
§"Branches and team split". Don't widen or narrow an SDK method's shape to
patch around a mismatch on just one side.

Layer classification for `sdk`, `ui`, `i18n`, `tokens`, `validation`, `config`,
`testing` is **not yet extended** in `scripts/pipeline/architecture/policy.mjs`
beyond these dependency-direction rules (documented gap, `architecture-policy.md`
§7) — don't assume a missing violation here means the code is clean; it means
the check doesn't look that closely yet.
