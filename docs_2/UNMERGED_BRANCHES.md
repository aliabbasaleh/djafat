# Unmerged branches

`main` is not where development is happening. Two remote branches are ahead of it, and they do not
contain each other. This page records what they hold and how they relate to the audit, so that
nobody fixes on `main` what already exists elsewhere — or assumes something is fixed that is not.

**How this was established:** `git` only (`log`, `diff --stat`, `ls-tree`, `show`). **Neither
branch was checked out, built, or run.** Everything below about their content is evidence level
BRANCH: read, not verified. Finding: [`GOV-01`](FINDINGS.md#gov-01). Task: T-001.

## 1. The three lines

```mermaid
gitGraph
  commit id: "… 70 commits"
  commit id: "d1439c6 main (2026-10-14)"
  branch "fix/payment-reliability-backlog"
  commit id: "webhook auth first"
  commit id: "int suite runnable (2026-11-01)"
  checkout main
  branch "claude/compassionate-franklin-k23vcj"
  commit id: "pipeline + CI fixes"
  commit id: "… 41 commits"
  commit id: "node-forge override (2026-11-10)"
```

| Branch                                        | Ahead of `main` | Last commit      | Author                  | Size                      |
| --------------------------------------------- | --------------- | ---------------- | ----------------------- | ------------------------- |
| `main`                                        | —               | 2026-10-14       | repository owner        | —                         |
| `origin/fix/payment-reliability-backlog`      | 2 commits       | 2026-11-01       | repository owner        | 14 files, +1 514 / −135   |
| `origin/claude/compassionate-franklin-k23vcj` | 41 commits      | 2026-11-10 18:10 | Claude (agent sessions) | 456 files, +31 592 / −527 |

_(Updated 2026-11-11, sync S-001: the larger branch moved from `2a622a1` to `804176f`, four commits —
see §3.4.)_

Both start from `main`'s head, so each could fast-forward `main` alone. They touch overlapping
files (`payments.service.ts`, the integration test configuration, the lockfile, CI), so merging
both will need conflict resolution.

_(updated 2026-11-12, sync S-004)_ Two branches of ours are also open against `main`:
`docs/audit-sync` (pull request #2: this documentation and the gitleaks token) and `fix/next-15.5`
(pull request #3, §2b).

_(updated 2026-11-14, sync S-007)_ `claude/compassionate-franklin-k23vcj` is merged into `main`
(pull request #1, `46d8cae`, DJAFAT 0.20.1), and the collaborator's guides now name `main` as the
reference branch. Our pull requests #2 and #3 and the branch `fix/audit-blockers` are stacked on
it, to be merged in that order.

_(updated 2026-11-14, sync S-008)_ The stack: #2 `docs/audit-sync` (0.20.2) → #3 `fix/next-15.5` (0.20.3, `69cd859`)
→ #4 `fix/audit-blockers` (0.20.4 to 0.20.6, `aa0d58d`: `PAY-03`, `FE-03`, `SEC-01`). The merges
`6b13d96` (`main` and #2 into #3) and `ab92c1a` (#3 into #4) add nothing of their own: their
combined diff is empty. Merge #2, then #3, then #4; each one only after its Linux and Windows
checks are green.

_(updated 2026-11-17, sync S-009)_ `main` moved to `9058e33` (0.20.3) with pull requests #5 and #6. The stack now
conflicts with it on `package.json` and `docs/ROADMAP.md`, because `main` used 0.20.2 and
0.20.3 too: bring `main` into #2 first, then renumber the stack from 0.20.4.
`fix/browser-fetch-and-local-dev` (#5) was deleted after its merge.

_(updated 2026-11-17, sync S-010)_ Done: `main` merged into #2 (`c1abcba`), version 0.20.4 (`d366f12`); #2 into #3
(`0c61784`), 0.20.5 (`c715ae2`); #3 into #4 (`7452ec4`, its three versions renumbered 0.20.6 to
0.20.8, same commits), then `PAY-05` as 0.20.9 (`2319186`). Merge order unchanged: #2, #3, #4.

_(updated 2026-11-17, sync S-011)_ #4 gains `PAY-01` as 0.20.10 (`a017f48`): it now holds all five blocking fixes
(`PAY-03`, `FE-03`, `SEC-01`, `PAY-05`, `PAY-01`).

_(updated 2026-11-17, sync S-012)_ New branch `fix/api-nest11-fastify5`, stacked on #4: `862ad24` (0.20.11) moves the API
to NestJS 11 and Fastify 5, bounds Prisma's disconnect on shutdown, and trims the audit baseline. Merge
it after #4.

_(updated 2026-11-17, sync S-013)_ **The stack is merged.** #2 (`05ecacc`), #3 (`f9a8f41`), #4 (`44ae073`) and #7 (`75db772`)
went into `main` in that order, each with every check green, and their branches were deleted.
Left on GitHub: `claude/compassionate-franklin-k23vcj` (at `9058e33`, already in `main`) and the
owner's `fix/payment-reliability-backlog` (§2).

_(updated 2026-11-17, sync S-014)_ New: the owner's `feat/welcome-greeting` (§2c).

_(updated 2026-11-18, sync S-031)_ Ten pull requests of ours are open, #13 to #22, stacked in that
order; none is merged yet (§2d).

_(updated 2026-11-18, sync S-032)_ #13 to #16 are merged into `main` (`034123a`); #17 to #23 remain (§2d).

_(updated 2026-11-18, sync S-033)_ New: `fix/live-bootstrap` (#24, 0.23.4), stacked on #23 (§2d).

_(updated 2026-11-18, sync S-034)_ All of #13 to #24 are merged into `main` (`afaa7c2`, DJAFAT 0.23.4). Left on GitHub:
`claude/compassionate-franklin-k23vcj` (already in `main`) and the owner's `fix/payment-reliability-backlog`.

## 2. `fix/payment-reliability-backlog` (6 commits) — merged by us on 2026-11-28 (`0f39dd9`, sync S-060)

| Commit                                                                             | What it does                                                                            | Audit finding                              |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------ |
| `6cf7c9b` fix(payments): authenticate webhooks before idempotency reservation      | Moves the signature check ahead of the insert into `webhook_events`                     | Fixes [`PAY-05`](FINDINGS.md#pay-05)       |
| `a68934d` fix(ci): make the integration suite actually runnable, in CI and locally | Test set-up file, new Vitest configuration, rewritten walking-skeleton test, CI secrets | Addresses [`TEST-01`](FINDINGS.md#test-01) |

**The webhook fix exists only here.** The larger branch still inserts before verifying.

`a68934d` also gives the integration job two throwaway base64 keys (`MFA_ENCRYPTION_KEY`,
`DELIVERY_CODE_ENCRYPTION_KEY`), labelled as such in the file. The weekly gitleaks scan flags both,
so they need an allowlist entry ([`CI-01`](FINDINGS.md#ci-01)) _(updated 2026-11-11, sync S-003)_.

_(updated 2026-11-14, sync S-007)_ Four more commits by the owner (`kcerha`, dated 2026-11-09,
fetched on 2026-11-14):

- `1600bdb` binds `fetch` to the global object in the SDK (a second fix for `SDK-01`, already fixed
  differently on `main`) and makes the login page report the real cause of an OTP failure.
- `0d60445` ranks closed restaurants last and dims their photo.
- `cb84077` asks placehold.co for PNG in the seed, which fixes [`FE-05`](FINDINGS.md#fe-05). _(sync S-009: superseded by `c804526` on `main`.)_
- `92e8d52` adds `docs/DESIGN-SPEC-EXTRACT.md`.

Merged into `main` now, the branch would conflict in 8 files: `payments.service.ts`, the
integration tests and their configuration, `packages/sdk/src/http.ts`, the login page,
`apps/api/package.json` and the lockfile. Its unique changes are better taken one at a time: the
webhook order (`6cf7c9b`, [`PAY-05`](FINDINGS.md#pay-05)), the PNG seed, the login messages, the
restaurant ranking, the design document.

_(updated 2026-11-28, sync S-060)_ **Merged at the user's request** by our merge commit `0f39dd9` (0.30.0, `dd560d5`), in a pull request. By then
the webhook order and provider enablement (`PAY-05`, `PAY-01`), the integration suite, the `fetch` fix and the PNG
seed were all on `main` in a newer form, so `main`'s side is kept for their files; the restaurant ranking
(`0d60445`) and the design document (`92e8d52`) come in unchanged. The branch is to be deleted once the pull request
is merged.

_(updated 2026-11-28, sync S-061)_ **PR #37 merged** as `e691424` with every check green on Linux and Windows. `merge/payment-reliability-backlog`
and `fix/payment-reliability-backlog` are deleted; GitHub has only `main`. New pull request of ours:
`fix/ui-aria-passthrough` (`FE-09`, 0.30.1).

## 2b. `fix/next-15.5`, pull request #3 (4 commits) _(added 2026-11-12, sync S-004; updated sync S-005)_ — merged into `main` on 2026-11-17 (`f9a8f41`, sync S-013)

Our own branch, from `main` `d1439c6`, made at the user's request.

| Commit                                                                      | What it does                                                                                                                       | Audit finding                                                           |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `5d36c6a` fix(web,admin,restaurant): upgrade next from 15.1.3 to 15.5.29    | `next` 15.5.29 in the three web apps and `packages/ui`; lockfile; `typedRoutes` out of `experimental`; regenerated `next-env.d.ts` | Fixes the `next` part of [`DEP-01`](FINDINGS.md#dep-01), verified there |
| `480ec14` fix(ci): give gitleaks-action the token it needs on pull requests | The same lines as pull requests #1 and #2                                                                                          | Part of [`CI-01`](FINDINGS.md#ci-01)                                    |
| `c616695` fix(mobile): let Metro find each package's own dependencies       | Metro's hierarchical lookup back on in both Expo apps; the same lines as pull request #1's `a972a35`                               | Fixes [`MOB-01`](FINDINGS.md#mob-01) on the branch (CI build passes)    |
| `6cbbad4` fix(ci): build the API's workspace packages before seeding        | One CI step, the same as pull request #1's                                                                                         | Part of [`CI-01`](FINDINGS.md#ci-01): `integration` gets past Seed      |

Merging (tested with `git merge-tree`): clean with `main` and `docs/audit-sync`. With
`claude/compassionate-franklin-k23vcj`: conflicts in `apps/web/package.json` (keep `leaflet` from
there and `next` 15.5.29 from here) and in `pnpm-lock.yaml` (take either side, then run
`pnpm install`). With `fix/payment-reliability-backlog`: `pnpm-lock.yaml` only.

_(updated 2026-11-12, sync S-005)_ `c616695` and `6cbbad4` were pushed by another Claude session
working as the repository's user. Since `6cbbad4`, `.github/workflows/ci.yml` conflicts with pull
request #1 as well: both add the same build step, and pull request #1 adds a throwaway-secrets step
next to it, so take pull request #1's version.

_(updated 2026-11-14, sync S-008)_ Re-based on `main`: `6b13d96` merges `main` and #2 in, `69cd859` makes the branch
version 0.20.3. The audit baseline loses its 38 `next` entries (115 → 77).

## 2c. `feat/welcome-greeting` (1 commit, the owner) _(added 2026-11-17, sync S-014)_ — merged into `main` on 2026-11-17 (`57120ed`, sync S-019)

`cabf058` by `kcerha` (2026-11-17), from `main` as of `e82eb80` (before pull request #6 and our
stack). It makes the branch version 0.21.0.

| What                                                                     | Effect on the audit                                                      |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `<Greeting>` in `@djafat/ui`, used by the four apps                      | New UI only; the name comes from the stored session and React escapes it |
| Admin: `Text` import restored                                            | Fixes a typecheck break the greeting had introduced                      |
| Windows quoting of every argument in `scripts/pipeline`                  | Tooling only (route-group paths such as `app/(app)/…`)                   |
| `@djafat/mobile#typecheck` in `known-failures.json`                      | New [`TEST-05`](FINDINGS.md#test-05): passes on `main` and in CI         |
| Roadmap: demo online, Tigo Cash and Moov Money in demo, "100 % API" list | Claims; see notes on `DOC-02`, `OPS-01`, `OPS-02`                        |

Merging (tested with `git merge-tree`): conflicts with `main` only in `package.json` and
`docs/ROADMAP.md` (version and journal); bring `main` in first. 0.21.0 stays above `main`'s 0.20.12.

_(updated 2026-11-17, sync S-016)_ `6198a89` (`kcerha`) merges `main` (`75db772`) into the branch: the only file resolved
by hand is the roadmap journal (0.21.0 on top of our 0.20.6–0.20.11 rows); the version stays 0.21.0.
Pull request #8 is mergeable. To keep the versions ascending, merge it after #9 (0.20.12, 0.20.13)
and #10 (0.20.14, 0.20.15); `TEST-05` still applies. Our new branch `chore/brand-assets` (#10, on
top of #9) adds the brand files in `djafat/`: logo, four icons, five posters, PNG only.

_(updated 2026-11-17, sync S-018)_ #9 (`5d4befd`) and #10 (`29d3d04`) are merged into `main` (0.20.16) and their branches
deleted. `7cfeaa6` (`kcerha`) brings `main` up to #9 into `feat/welcome-greeting`, resolving only the
roadmap journal (0.21.0 kept); #10 is not in it yet, so pull request #8 conflicts again on
`package.json` and `docs/ROADMAP.md`: bring `main` in once more before merging. `TEST-05` still applies.

_(updated 2026-11-17, sync S-019)_ `7d2c5a2` (`kcerha`) brought in #10 too (roadmap journal only), and `aliabbasaleh`
merged pull request #8 into `main` as `57120ed` (0.21.0); the branch was deleted. Left on GitHub:
`claude/compassionate-franklin-k23vcj` (already in `main`) and the owner's
`fix/payment-reliability-backlog`.

_(updated 2026-11-18, sync S-020)_ The owner's pull request #12 (`fix/logo-arrowhead-and-favicons`) was merged into `main` as
`8ceb437` (0.21.2) and its branch deleted. Our #11 (`docs/audit-s018`) brings `main` in again and is
renumbered 0.21.3.

## 2d. The open stack, pull requests #13 to #22 (20 commits) _(added 2026-11-18, sync S-031)_

Our own branches, opened on 18 November, each stacked on the one before. Base: `main` @ `96c36b9`
(DJAFAT 0.21.3). The full report, with the decisions they wait for, is the first entry of
[`history/CHANGELOG.md`](history/CHANGELOG.md).

| PR  | Branch                    | Version | Findings                        | What it does                                                                                                          | Verified                                                                 | CI                                   |
| --- | ------------------------- | ------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------ |
| #13 | `docs/audit-s021`         | 0.21.4  | (audit)                         | The 21 open Critical/High findings re-checked against `main`                                                          | CODE/LIVE re-check, recorded per finding                                 | green                                |
| #14 | `fix/test-loopback`       | 0.21.5  | `TEST-04`                       | Integration tests listen on 127.0.0.1 (cause: port collision with Prisma's query engine on macOS)                     | Full suite 5 runs out of 5 green (3 of 12 failed before)                 | green                                |
| #15 | `fix/env-init`            | 0.21.6  | `DOC-03`                        | `pnpm env:init`: real random secrets in the local `.env`                                                              | 5 unit tests; a Windows CI step                                          | green                                |
| #16 | `fix/favicon-512`         | 0.21.7  | `FE-06` (follow-up)             | Favicon 512 px, 44 KB instead of 521 KB                                                                               | Image checked by eye; builds                                             | green                                |
| #17 | `fix/mobile-typed-routes` | 0.21.8  | `TEST-05`                       | Typed navigation in the mobile app; no known failure left                                                             | Type check with and without generated routes; `expo export` of both apps | green                                |
| #18 | `fix/admin-roles`         | 0.21.9  | `ADM-01`, `ADM-02` (part)       | Finance can enrol MFA; no status change on oneself or a superior; sessions revoked; refresh refuses inactive accounts | Integration 103/103 (6 new)                                              | green                                |
| #19 | `fix/order-cancel-refund` | 0.22.0  | `ORD-01`, `PAY-04`, `ORD-02`    | Customer and staff cancel; automatic refund and accrual reversal; hand-refund queue; confirmation timeout job         | Integration 111/111 (8 new); the worker job run against PostgreSQL       | green                                |
| #20 | `fix/token-refresh`       | 0.22.1  | `FE-02`                         | Session renewal in the SDK and the five apps; sockets renew and reconnect                                             | 9 SDK tests; live check against the API with 4-second tokens, 10/10      | green                                |
| #21 | `fix/admin-console-mfa`   | 0.23.0  | `ADM-03`, `ADM-02` (step-up)    | Console MFA page and code prompt; refunds page; order cancel button; finance access                                   | Integration 112/112; rendered in Chromium against the test API           | green                                |
| #22 | `fix/ops-monitoring`      | 0.23.1  | `OPS-02` (part), `OPS-06` (new) | Health check with phone alerts; weekly restore check; Oracle trial-end plan; external accounts checklist              | Restore drill on a real dump; scripts tested locally                     | running (3 of 5 passed when written) |

_(updated 2026-11-18, sync S-032)_ **#13 to #16 are merged into `main`**, in order, each with its five
checks green (merge commits `f74778d`, `4336ef7`, `07dd23b`, `034123a`); their branches are deleted, and
`main`'s tree is identical to the verified tip of #16. Still open: #17 to #22, and #23 (this report).

_(updated 2026-11-18, sync S-033)_ **#24, `fix/live-bootstrap` (0.23.4)**, stacked on #23: `SEC-02` and `OPS-05` (reference data
at every deploy, demo fixtures refused in production, first super_admin command).

_(updated 2026-11-18, sync S-034)_ **#17 to #24 are merged too**, in order, at the user's request, each with its
five checks green: #17 `0ab2644`, #18 `e3f0d03`, #19 `c1ea1e5`, #20 `e78a6d8`, #21 `83237aa`, #22 `3e92261`,
#23 `47370de`, #24 `afaa7c2`. Their branches are deleted, and `main`'s tree is identical to the verified tip of
#24. No pull request of ours is open.

Merge them in that order, each only once its Linux and Windows checks are green. #17 waits for the
owner's review (the mobile app is their area), and the later ones wait with it; #18 to #22 can be
re-stacked on #16 if needed. #19 also waits for DJAFAT's decision on the refund policy (`docs/37`).

## 2e. `feat/compte-email-password`, pull request #27 _(added 2026-11-23, sync S-042)_ — merged into `main` on 2026-11-23 (`038c723`)

FEAT-020 (customer accounts by e-mail and password, 0.24.0 to 0.24.4). Merged at the user's request **without
GitHub's checks**: the owner account's Actions minutes for the month are used up, so no job started (S-041). The
remote branch is deleted.

## 2f. The sign-up stack and the teammate's integration branch _(added 2026-11-27, sync S-054)_

Open on GitHub on 2026-11-27, our own pull requests, each stacked on the one before except #29:

| PR  | Branch                         | Base                          | Version          | Content                                                 |
| --- | ------------------------------ | ----------------------------- | ---------------- | ------------------------------------------------------- |
| #28 | `feat/equipe-connexion-email`  | `main`                        | 0.25.0           | FEAT-021, team login by e-mail and password             |
| #31 | `feat/inscription-par-type`    | `feat/equipe-connexion-email` | 0.26.0           | FEAT-022 parts 1-2, courier application, admin requests |
| #32 | `feat/inscription-ecrans`      | `feat/inscription-par-type`   | 0.27.0           | FEAT-024 checked inputs, FEAT-022 part 4 screens        |
| #33 | `feat/inscription-restaurants` | `feat/inscription-ecrans`     | 0.28.0 to 0.28.2 | FEAT-022 part 3 restaurants, brand images, favicons     |
| #29 | `ci/cheaper-runs`              | `main`                        | 0.24.6           | lighter CI on drafts and docs-only pull requests        |

`origin/feat/connexion-integration` (kcerha, 2026-11-25, no pull request) is one merge, `c12e590`, of #33's head
`dab6e0f` — hence #28, #31, #32 and #33 — into `main` `c6e5ac1` (0.24.5); it does not contain #29. Beyond its two
parents it batches the pre-commit and stop-hook checks (sync S-053) and, in resolving `docs/ROADMAP.md`, had lost
three lines of 0.24.5, restored in `a4cfd23` (0.28.3, sync S-054). Locally the branch also carries `e9a2c76` (the
S-053 record) and `a4cfd23`; neither is pushed. A pull request from it into `main` would land the four stacked pull
requests at once (their heads are ancestors of it); merge it only once its Linux and Windows checks are green.

`fix/login-method-icons` (PR #26, the owner) was closed unmerged on 2026-11-23 as superseded: FEAT-020 carries its
icons in `apps/web/src/components/account/ChannelIcons.tsx`. The branch is gone from GitHub (seen 2026-11-27).

_(updated 2026-11-27, sync S-055)_ **Merged.** PR #34 (`feat/connexion-integration` → `main`, five checks green) went in
as `e93536b`. GitHub marked #28 merged; #31, #32 and #33 are closed with a pointer to #34; the five branches are
deleted. #29 is brought up to date with `main` as 0.28.4 (`e245d2c`).

_(updated 2026-11-28, sync S-056)_ The repository is private again and GitHub refuses #29's checks; at the user's
decision #29 stays open until they can run.

_(updated 2026-11-28, sync S-057)_ **#29 merged.** The repository is public again; #29's checks were re-run, all green
on Linux and Windows, and it went in as `982cdf2`; its branch is deleted. No pull request of ours is open; the only
other branch on GitHub is the owner's `fix/payment-reliability-backlog` (§2).

_(updated 2026-11-28, sync S-058)_ PR #35 (S-057's record, 0.28.5) merged as `413bedc`, its branch deleted. **New pull request of ours:**
`feat/whatsapp-gratuit` → `main` — FEAT-023, free WhatsApp login (0.29.0), with the `FE-08` fix; rebased onto
`413bedc`. It waits for its checks on Linux and Windows.

_(updated 2026-11-28, sync S-059)_ **#36 merged.** Every check green on Linux and Windows; it went in as `4ff5a34` and its branch is
deleted. No pull request of ours is open; the only other branch on GitHub is the owner's
`fix/payment-reliability-backlog` (§2).

_(updated 2026-12-07, sync S-076)_ **`feat/connexion-integration` again, then gone.** The owner pushed four more commits to
it on 2026-12-05 (`0c4f0f8`, `1e9b297`, `90eec3e`, `081c6e0`: a dish's photo sent from the restaurant console, the
restaurant sign-up in five steps — read in syncs S-067 and S-069, findings `FE-14`, `TEST-08`, `TEST-09`, `DOC-04`). At
the user's request we merged them with `main` on our own branch `merge/connexion-integration` (one conflict, our fix of
`TEST-09`, SPEC-022-05 v6), checked in Chrome and by `verify --full`, and merged PR #49 as `3601f8f` (0.36.0) on green
checks (S-075). The owner's branch then held nothing outside `main` and, at the user's request, was deleted from GitHub.
GitHub has only `main`; no pull request is open.

_(updated 2026-12-11, sync S-076)_ **`fix/mail-bienvenue-etapes`, new.** The owner pushed one commit to a new branch:
`96d5375` (2026-12-10, `fix(api): le mail de bienvenue restaurant annonce cinq etapes`), 2 files under `apps/api`
(`account-notice-text.ts` and its test). It fixes the e-mail of `API-04` — BRANCH: read, not run. Not merged, no pull
request; it touches nothing of the restaurant console work (`feat/console-restaurant`, local, interfaces only).

_(updated 2026-12-12, sync S-077)_ **Two more branches of the owner, 2026-12-11** — BRANCH: read, not run, not merged, no
pull request:

- `feat/030c-order-rules`: `3ef4ad4` (FEAT-030.A, the DJAFAT company profile: migration `0044_company_profile`, `GET
/admin/settings`, `PUT /admin/settings/company`, step-up for writes) and `3bdd2a0` (FEAT-030.C, `PUT
/admin/settings/order-rules`, the platform service). The paths are those the admin « Paramètres » page already calls
  (`packages/sdk/src/admin-settings.ts`, FEAT-030); mobile money and contacts are not there yet.
- `feat/outbox-stuck-observability`: `94ac222`, `GET /admin/outbox/stuck` and its outbox query — a list for the admins,
  no repair.

Neither touches a file of `feat/console-restaurant` (`apps/restaurant`, `packages/ui`, `packages/sdk`, `packages/tokens`),
which we push with FEAT-032 (0.37.0) in the same sync.

_(updated 2026-12-12, sync S-078)_ **All three merged on our branch `merge/owner-december`** at the user's request
(« Merge all three »): `7f6641b`, `658ed09`, `7193dcc` on top of `main` (`3776247`), one conflict in
`apps/api/src/modules/admin/admin.module.ts` (both routes kept), then our SDK fix for his order-rules body
(`dbdd889`), SPEC-022-03 v4 (`820939e`) and 0.38.0 (`5f63329`). His branches stay on GitHub; his PR #50 closes as
merged once that pull request is.

_(updated 2026-12-12, sync S-079)_ **Merged and gone.** PR #52 merged as `979fe4b` on green checks (Linux, Windows,
integration, gitleaks, audit); GitHub marked the owner's PR #50 merged. At the user's request (« remain only with main
updated ») `merge/owner-december`, `fix/mail-bienvenue-etapes`, `feat/030c-order-rules` and
`feat/outbox-stuck-observability` were deleted from GitHub after checking each had no commit outside `main`; eight old
local branches of ours, all merged, deleted too. GitHub has only `main`.

_(updated 2026-12-12, sync S-080)_ **`feat/030b-company-documents`, new (the owner, 2026-12-12)** — BRANCH: read, not
run, not merged, no pull request: `fb3f225` (FEAT-030.B), `POST`/`GET /admin/settings/company/documents/:kind` for
DJAFAT's RCCM and NIF certificates (PDF, JPEG, PNG, 5 MB; step-up for the upload), migration `0045_company_documents`
(additive), PDF support in the shared storage. The contract is the one `packages/sdk/src/admin-settings.ts` already
calls. It touches no file of our current work (`apps/courier`, `packages/tokens`, FEAT-033). _(updated 2026-12-12, sync S-081)_ The owner opened PR #53 for it (same commit). _(updated 2026-12-13, sync S-084)_ Still `fb3f225`; it touches no file of FEAT-034 either (`apps/admin`, `packages/sdk`, `packages/ui`). _(updated 2026-12-13, sync S-085)_ Our PR #55 merged as `45303e8` and `feat/console-admin` deleted: GitHub has `main` and this branch.

_(updated 2026-12-13, sync S-088)_ PR #53's only red check (« local setup on Windows », 2026-12-12) is `TEST-10` —
two site sign-in tests at vitest's 5 s limit (`Helpers.spec.tsx` SC01 and SC02) — fixed on `main` since `45303e8`,
after the branch's base `979fe4b`: updating the branch from `main` should clear it. Still `fb3f225`.

_(updated 2026-12-13, sync S-088)_ **`feat/option-groups-editable`, new (the owner, 2026-12-13), PR #58** — BRANCH,
partly run, not merged: `37a912a` from `979fe4b` (19 files, « version 0.39.0 »), then `22cb8e2`, the owner's merge of
`main` (`48576e0`) taking version 0.41.0 — it differs from Git's own merge only in the two conflicting files
(`package.json`, `docs/ROADMAP.md`). Adds `POST /option-groups/:id/options` (add a choice), `PATCH /options/:id`
(rename, reprice, in or out of stock), `POST /option-groups/:id/disable` and `/enable` (a group switched off without
deleting it or its choices), each behind `menus:write`, the restaurant check (`assertCanManage`) and an audit entry;
`PATCH /option-groups/:id` gains `selectionType`, `sortOrder` and min/max checks against the stored group; migration
`0043_product_option_group_active` (one `is_active` column, default true — additive, numbered before `main`'s
`0044_company_profile` and independent of it); the public menu and product hide switched-off groups; a cart choice in
a switched-off group is refused (`GROUP_INACTIVE`, `packages/core`); SDK `addOption`, `updateOption`,
`disableOptionGroup`, `enableOptionGroup` and a required `isActive` on `ManagementOptionGroup`. It is B-31 of
`docs/PLAN-DE-SUIVI.md` (FEAT-032's list for the owner); the console screen is F-22, ours. The restaurant console's
typecheck fails on it (`TEST-11`, RUN). No other file of ours is touched.

_(updated 2026-12-13, sync S-091)_ **`feat/option-groups-editable` (PR #58)** moved to `c4b361d`, the owner's second merge
of `main` (`0eb7736`): compared with Git's own merge of its parents, it differs only in `docs/ROADMAP.md` and
`package.json` (conflicts resolved: both journal rows kept, 0.41.0 and 0.40.3; his branch's old fourth « Commit » column
dropped for `main`'s table) and in `apps/restaurant/src/lib/menu.spec.ts` (`isActive: true` — the `TEST-11` fix, a
frontend line agreed in the plan). Its checks were running at this sync.

_(updated 2026-12-13, sync S-091)_ **`feat/copilot-development-harness`, new (the owner, 2026-12-13)** — BRANCH, read, not
run, no pull request: `1014ec1` from `0eb7736` (26 files, « version 0.41.0 »). A GitHub Copilot harness over the same
feature pipeline: `.github/copilot-instructions.md`, four `.github/instructions/*.instructions.md` (backend, frontend,
mobile, packages), eleven `.github/prompts/feature-*.prompt.md`, one agent (`djafat-reviewer`),
`docs/pipeline/copilot-integration.md`; a new check `pnpm check:copilot` (`scripts/pipeline/check-copilot-harness.mjs`:
front matter required, links to `.claude/skills/*/SKILL.md` must resolve) with its tests, wired into `verify` (every
mode) and the CI job; `CLAUDE.md` and `docs/pipeline/README.md` mention it. No application code. It claims 0.41.0, like
PR #58: the second of them to merge takes the next number (`docs/PLAN-DE-SUIVI.md` §5).

_(updated 2026-12-13, sync S-092)_ **PR #53 (`feat/030b-company-documents`)** moved to `c493c3b`, the owner's merge of `main`
(`0eb7736`): identical to Git's own merge of its parents (no conflict, nothing else changed); still version 0.40.3 in
`package.json`. All its checks now pass, Windows included — its earlier red was `TEST-10`, fixed on `main`. **PR #58**
(`c4b361d`): all checks pass; `TEST-11` fixed there.

_(updated 2026-12-13, sync S-094)_ **`feat/b10-cod-amount-to-collect`, new (the owner, 2026-12-13), PR #61** — BRANCH,
partly run, not merged: `1414633` from `0eb7736` (12 files, « version 0.41.0 »). Plan B-10: `DeliveryContext.amountToCollect`
— the whole order total while a cash order is with its courier (`courier_assigned`, `picked_up`, `on_the_way`), `null`
for a prepaid order, once delivered or cancelled — computed in `orders.service.ts` (`courierFeeInPool` tells prepaid
apart), carried through `deliveries.service.ts`, typed in `packages/types` (`ports.ts`) and the SDK (`courier.ts`); an
integration test (`courier-delivery-context.int.spec.ts`, 221 lines) and unit tests; FEAT-033 Q15 and its progress
updated. The courier app's typecheck fails on it (`TEST-12`, RUN); no check has run (version conflict with `main`).
The courier screen is our F-53. _(updated 2026-12-13, sync S-101)_ Moved onto `main` (`3a65cf5`) as `3c4051f` (the same change; only its version
and ROADMAP lines dropped) and followed by `fc1f8be` (« version 0.43.1 », 11 files): the contract written case by case in
`docs/08-architecture-paiement.md` §8.14; a customer who claims to have paid at the door by transfer (`settleAtDoor`)
now emits `payment.door_claimed`, `orders` records it as a marker row in `OrderStatusHistory` (`fromStatus = toStatus`,
no migration — the owner flags it as a stretch of that table) and `amountToCollect` becomes `null`; `TEST-12` fixed
(`amountToCollect: null` in `apps/courier/lib/offer.spec.ts`). Checks of run `49152025123`: lint · typecheck · test ·
build, Windows, gitleaks and audit passed; **integration failed** on its own new test
(`test/courier-delivery-context.int.spec.ts` line 162, « expected null not to be null »: no offer reached the test's
courier within its 5 s wait). Both PR #61 and PR #65 now claim 0.43.1. _(updated 2026-12-13, sync S-104)_ Moved again onto `main` (`b1f49ea`) as `3d8c309` and
`c622e07` (« 0.44.2 »; `c622e07` adds a self-repair to its integration test: it first finishes any delivery another
test left on the shared seeded courier). Checks of `c622e07`: all passed — the new browser job included — except
integration, which still fails on the same line (no offer for the test's courier within 5 s). _(updated 2026-12-18,
sync S-105)_ `8dec4f1` (the same commit, its integration test's repair reworked) and `d9d1ee8` (2026-12-14, « 0.44.3 »,
the owner's answer to a review of `payment.door_claimed`): `DeliveryContext.doorTransferDeclared` (types and SDK) tells
the courier when « nothing to collect » means « declared, not yet verified »; `getCancellationFacts` now ignores the
`fromStatus = toStatus` marker rows; three unit tests. Checks of `d9d1ee8`: integration passes now; the browser job
fails at night ([`TEST-13`](FINDINGS.md#test-13), run started 22:08 UTC). _(updated 2026-12-28, sync S-138)_
Two merges of `main` (`3d2df1f`, `938fb25`: conflicts in the version and the ROADMAP only) and `5f4f439` (« 0.58.0 »), the
review's request: the customer's declaration and the event `payment.door_claimed` are written in one transaction (outbox),
`orders` handles the relayed event too, and the order row is locked so one payment leaves one mark even when the event
arrives twice; a malformed event is dropped with an error line. An integration test loses the in-memory event, then plays
the relayed one twice. No route, no migration. Every check of `5f4f439` passed on GitHub, integration, browser and Windows
included. **Merged as `c9cee04`, 2026-12-28.** RUN on our bench (2027-01-01): for a cash order of 2,000 FCFA the courier's
delivery carries `amountToCollect` 2,000 at the hand-over, `null` in the offer. For F-53: this event is not sent to the
courier's live room, so the courier's screen must read the delivery again before the hand-over.

_(added 2027-01-01, sync S-138)_ **Merged by the owner, 28 and 29 December:** PR #61 (`c9cee04`, B-10), #86 (`281ad03`, the
worker), #65 (`34e200f`, B-02's scripts), #67 (`c8d2d4f`, the contract of B-20), #93 (`a496324`, `node-forge`), #92
(`cee2e8a`, B-101), #94 (`a358f8b`, B-102) and #95 (`6249b15`, the plan). Their branches are still on GitHub, nothing left on
them.

_(updated 2027-01-01, sync S-143)_ **Merged on `main` on 2027-01-01 (`ec14d56`, 0.58.15):** PR #99 (`c09496a`, with #97 and #98), PR #100
and #101 (`f6df42f`), PR #102 (`ec14d56`); the four entries below describe them as they were read. Left open, the owner's: PR #96
(documentation), #53, #58 and #89.

_(added 2027-01-01, sync S-138)_ **Open, all by the owner:** `fix/audit-cumulative-0-58-10` (`a18b093`, **PR #99**, 0.58.12, all
checks pass): dependency updates and thirteen dated exceptions ([`DEP-01`](FINDINGS.md#dep-01)); it contains
`fix/ua-parser-js-1-0-42` (`73d92d5`, PR #97) and `fix/minimatch-11-0-25` (`d0822db`, PR #98).
`docs/whatsapp-sortant-cible` (`f5bd154`, **PR #96**, 0.58.8, documentation): the pilot signs in by e-mail and password,
WhatsApp codes come after it (B-103); it is not in PR #99, so its version number will have to change. PR #53, #58 and #89
have not moved; #58 and #89 conflict with `main`.

_(added 2027-01-01, sync S-139)_ **`fix/deploy-safety-and-sha`, new (the owner), PR #100** — `4ba784e`, 0.58.13, on top of PR #99;
every check passes. `install.sh` stops instead of going on with the old code when `git pull` fails, when another deployment
runs, or when the API does not answer with the commit just deployed (`SKIP_PULL`, `SKIP_HEALTH_GATE`, `HEALTH_GATE_TIMEOUT` to
pass over them); `GET /v1/health` gives the version and the commit. RUN by us in a Linux container, without network: 6 of its
7 guard tests pass, the seventh is wrong, not the lock ([`TEST-20`](FINDINGS.md#test-20)). Not run: a real deployment.
To merge after PR #99, before our 0.59.0.

_(added 2027-01-01, sync S-140)_ **`fix/delivery-unblock-and-atomic-pickup`, new (the owner), PR #101** — `6f9463d`, 0.58.14, on top
of PR #100; every check passes, integration, browser and Windows included. The pickup is one transaction
([`DLV-03`](FINDINGS.md#dlv-03)); an order that loses its delivery after the pickup, and cannot follow it to « cancelled », is now
written as an error in the server's log instead of a hidden debug line. What happens to the money stays undecided (A-15 to
A-17). No route, no migration, nothing for the front to change. Read, not run by us.

_(added 2027-01-01, sync S-141)_ **`ci/deploy-guards-on-linux`, new (the owner), PR #102** — `0ffbf3d`, 0.58.15, on top of PR #101. A CI
job runs the tests of `install.sh` and `healthcheck.sh`, and a skipped test fails it; the test of the lock is corrected
([`TEST-20`](FINDINGS.md#test-20)). Run by us on Linux: 7 of 7 and 16 of 16. Its own CI: that job, integration, gitleaks and the audit
pass; the build, browser and Windows jobs were still running when read. `test-restore-check.sh` stays by hand: it needs the real
stack. Nothing for the front to change.

_(added 2027-01-01, sync S-147)_ **`docs/b-02-surveillance-installee`, new (the owner), no pull request yet** — `5255122`, 0.58.16, on
`main` `ec14d56`, documents only: the health check and the weekly restore check run on the live server since 2027-01-01, and a
production backup was restored once ([`OPS-02`](FINDINGS.md#ops-02)). It conflicts with `main` (0.59.2) on the version and the journal
only. Read; nothing checked on the server by us. Nothing for the front to change.
_(updated 2027-01-01, sync S-148)_ Now pull request #104, `6581f67`: `main` merged into it, renumbered 0.59.3.
_(updated 2027-01-01, sync S-150)_ Its commits are all in PR #106 below.

_(added 2027-01-01, sync S-151)_ **`feat/inscriptions-et-categories` (ours), PR #107** — `1bf8e9d`, 0.61.1, on `main` `84908c5` and
S-149: DJAFAT's categories, the pages after a sign-up, the courier app at every width; migrations `0046` and `0047`. Conflicts to
expect: the version and the journal with PR #104 and #106, the dishes (`products-management.service.ts`) with PR #58.
_(updated 2027-01-02, sync S-151)_ Merged as `c6eb031` (PR #107) and deleted, every check green on Linux and Windows.
**`feat/pages-d-information` (ours), pushed on 2027-01-02** — 0.62.0, on top of it: the information pages, frontends only.
_(updated 2027-01-02, sync S-152)_ Merged as `0d32daa` (PR #108) and deleted, every check green on Linux and Windows.

_(added 2027-01-02, sync S-153)_ **`feat/contacts-enregistres` (ours), merged as `8f538aa` (PR #110, 0.63.0) and deleted**, every check green on
Linux and Windows: DJAFAT's contacts, server part included. **The owner's PR #53 now conflicts with `main`** in `audit.service.ts`,
`admin-settings.controller.ts`, `admin-settings.service.ts` and its test: keep both sides. PR #89 conflicts on the plan, the journal and the version.
`docs/audit-sync-s152` (ours) merged as `dbce13e` (PR #109, 0.62.1).
`fix/audit-cumulative-0-58-10` moved to `04cc0b8`, the merge of PR #100 into it: nothing new, the same files as `4ba784e`, already reviewed.

_(added 2027-01-01, sync S-150)_ **`fix/b-02-sonde-externe-et-alertes`, new (the owner), PR #106** — `8eebc34`, 0.60.1, on `main`
`84908c5`: the probe from GitHub, the MinIO image pinned by digest, the test of the deployment lock
([`OPS-02`](FINDINGS.md#ops-02)). Read, not run by us. Nothing for the front to change; it conflicts with our 0.61.0 on the version
and the journal only.

_(added 2027-01-01, sync S-148)_ **`feat/recherche-debut-de-mot`, new (ours)** — `34ad8f4`, 0.60.0, on `main` `ee811dd`: the search by the
start of a word ([`API-03`](FINDINGS.md#api-03)) and the phone magnifier before the scripts. It and PR #104 both edit `package.json` and
`docs/ROADMAP.md`: whichever merges second has a small conflict there.
_(updated 2027-01-01, sync S-149)_ Merged as `84908c5` (PR #105) and deleted; the conflict is now for PR #104.

_(added 2027-01-01, sync S-140; updated 2027-01-01, sync S-146)_ **`feat/front-avant-essais`, ours, PR #103, merged on `main` as `ee811dd`
(0.59.2), branch deleted** —
0.59.0 (FEAT-051), from `main` `6249b15`: the front work that waited for nobody, two bugs fixed
([`FE-25`](FINDINGS.md#fe-25), [`FE-26`](FINDINGS.md#fe-26)), the texts of four pages, DJAFAT's new contact details, the line that
says what ordering or signing up accepts (F-89), one search field instead of two (FEAT-051-Q15). Then 0.59.1: the checkout's
total ([`FE-27`](FINDINGS.md#fe-27)). `main` (0.58.15) is merged into it (`c7c2ca3`), and the full check passes on the result. Then 0.59.2:
the line of F-89 in the customer phone app too.

_(updated 2026-12-13, sync S-098)_ **`fix/b-02-monitoring-restore`, new (the owner, 2026-12-13), PR #65** — BRANCH, read,
not run by us: `2eace77` from `f18809e` (6 files, « version 0.42.3 »). Plan B-02: `infra/deploy/healthcheck.sh` (the
one-shot `migrate` service told apart from the permanent ones, an unreadable disk caught, the photo archive required beside
the dump, `/v1/ready`'s JSON body read instead of its status — `OPS-03`, the probe answering 200 when not ready, noted by
him, not fixed) and `infra/deploy/restore-check.sh` (a scratch database per run, a real lock, a refusal to touch the real
database, connections dropped before `dropdb`, orphan scratch databases swept, a result always written); shell tests
`infra/deploy/test/` (16/16 and 7/8 per his message, run on his machine). Its « lint · typecheck · test · build » job
fails on the format check only: `docs/ROADMAP.md` not formatted by Prettier (run `49140307662`); it claims 0.42.3 while
`main` is 0.43.0. Installing the scripts on the server (plan B-02, `OPS-02`) is still to do. _(updated 2026-12-13, sync S-099)_ Rewritten as
`16a126e` (same base, same content): only its ROADMAP line reformatted — the format check's failure fixed; still 0.42.3,
so it now conflicts with `main` (0.43.0) and GitHub runs no check on it. _(updated 2026-12-13, sync S-100)_ Moved onto `main` as
`6faa072` (base `3a65cf5`, version 0.43.1; the scripts and tests unchanged): every check passed, mergeable. _(updated 2026-12-13, sync S-104)_ Moved
again onto `b1f49ea` as `93d96b5` (« 0.44.3 », scripts unchanged): every check passed, the browser job included.
_(updated 2026-12-18, sync S-105)_ `5a993e6` (2026-12-14, « 0.44.4 »): the restore check's interruption test proven on
a real Linux kernel (`infra/deploy/test/test-restore-check.sh`, a 13 MB dump, SIGTERM during `pg_restore`: lock and
scratch database removed, `FAIL` written). Its browser job fails at night ([`TEST-13`](FINDINGS.md#test-13)); the rest
green. _(updated 2026-12-27, sync S-135)_ `207409a` takes `main` (0.56.0) in and calls itself 0.56.2, no conflict;
`6a4de4e` stops `restore-check.sh` from writing `OK` after a failed query or a signal (scenarios 9 and 10; read, not run).

_(added 2026-12-18, sync S-105)_ **`feat/b20-courier-order-contract`, new (the owner, 2026-12-15), PR #67** — BRANCH,
read: `2bc64aa` from `b1f49ea` (4 files, « 0.44.2 »), documentation only. The B-20 contract
(`docs/30-bloc-9-admin-operations-security.md` §12): `GET /orders/:id` (`OrderDto`) would gain `courierId`, resolved by
the existing `DELIVERY_TRACKING_PORT` (no new route); the courier's name and phone stay read by the front through
`GET /admin/users/:id` (plan F-38). Not implemented yet. Its documentation checks passed; the heavy jobs were skipped
by scope.

_(added 2026-12-25, sync S-122)_ **`fix/e2e-windows-node-spawn`, new (the owner, 2026-12-19), PR #78** — BRANCH, read,
not run by us: `c1d8309` from `a54395c` (2 files, no version of its own). The browser-journey runner
(`scripts/e2e/browser/run.mjs`) starts the API and the worker with `shell: false` on Windows — a Node path with a space
broke under `cmd.exe` — exports `children`, `start` and `stopAll`, and runs only as the main module; new `run.test.mjs`
(136 lines). Every check passes, the Windows setup and the browser journey included, except pnpm audit (`DEP-01`). It
touches the runner of our browser tests: a change of ours to `run.mjs` would conflict with it until it merges.
_(updated 2026-12-26, sync S-123)_ Now `c1f47e2`: `main` merged in twice (`701482d`, `e271226`), then « 0.51.5 »
(`c1f47e2`, the version and its journal line); the runner and its test unchanged since `c1d8309`. Every check passes,
pnpm audit included (the documentation job skipped by scope). Our branch `feat/site-finitions` (0.52.0) leaves
`run.mjs` alone; whichever merges second takes the next version.
_(updated 2026-12-26, sync S-125)_ Our PR #82 merged first (`9473ae1`, 0.52.1), `run.mjs` untouched: #78 now conflicts
with `main` only on `package.json` and `docs/ROADMAP.md` (`git merge-tree`), the version and its journal line.
_(updated 2026-12-27, sync S-126)_ **Merged** on 2026-12-26 as `d88b5e2` (0.52.2), after `d8c5d7e` (`main` 0.52.1
merged in, the version and its journal line; the runner and its test unchanged since `c1d8309`); `d88b5e2`'s tree
is `d8c5d7e`'s. PR #78's checks on `d8c5d7e` passed (CI, Windows, Security); `main`'s CI on `d88b5e2` then failed
once, on a browser test of the site ([`TEST-18`](FINDINGS.md#test-18)); Security passed. Its new `run.test.mjs`
fails on macOS and nothing runs it ([`TEST-19`](FINDINGS.md#test-19)). The branch is still on GitHub. _(updated 2026-12-27, sync S-128)_ The branch was deleted on GitHub (seen at the fetch of 2026-12-27, its tip in `main`).

_(added 2026-12-25, sync S-122)_ **`security/plist-expo-audit`, new (the owner, 2026-12-23), PR #79** — BRANCH, read:
`8c18756` from `769d4e6` (3 files, « 0.51.2 »). `pnpm.overrides` pins `plist` 5.0.1 (`GHSA-rwwr-mcmf-whxp`, high, Expo's
build tooling only). Its pnpm audit still fails on the seven advisories PR #80 accepts; the rest green. Contained in
PR #80.
_(updated 2026-12-26, sync S-123)_ **Merged** with PR #80 on 2026-12-26 (`8c18756` is in `50e7a1b`); the branch is
still on GitHub. _(updated 2026-12-27, sync S-128)_ The branch was deleted on GitHub (seen at the fetch of 2026-12-27, its tip in `main`).

_(added 2026-12-25, sync S-122)_ **`security/audit-baseline-cron-domutils`, new (the owner, 2026-12-23), PR #80** —
BRANCH, read: `8c18756`, `bc09edc`, `335e07a`, `dc15e47` from `769d4e6` (7 files, « 0.51.3 »). Seven advisories accepted
in `scripts/pipeline/baselines/audit.json`, each with its reason and a review by 2027-01-05 — `cron-parser` via BullMQ
and six `domutils` via `react-native-svg`; the stale `glob` entry removed. `dc15e47` rewords the reasons (what was
examined, what was not verified) and sets `engines.node` to `^20.19.0 || >=22.12.0 <25`, `plist` 5 being ESM-only
(README, `docs/36-pilot-e2e-scenario.md`, `docs/TRAVAILLER-EN-LOCAL.md`). Every check passes, pnpm audit included;
mergeable. Until it merges, pnpm audit fails on every pull request (`DEP-01`).
_(updated 2026-12-26, sync S-123)_ **Merged** on 2026-12-26 as `50e7a1b` (0.51.3); `main`'s CI and Security runs on it
passed. The branch is still on GitHub. _(updated 2026-12-27, sync S-128)_ The branch was deleted on GitHub (seen at the fetch of 2026-12-27, its tip in `main`).

_(added 2026-12-25, sync S-122)_ **`docs/plan-commercial-p0-revision`, new (the owner, 2026-12-23), PR #81** — BRANCH,
read: `68e20dc`, `549bac7` from `769d4e6` (`docs/PLAN-DE-SUIVI.md` only, +400 lines, no version). The CTO review of
2026-12-23 (§1 bis): launch blockers (P0) B-88 (new: a delivery failed or cancelled after pickup), B-60 and B-65 (raised
from P1), A-01, B-02 and B-89 (backups off the server), B-90 (demo to production), with B-10/F-53 (PR #61), B-20/F-38
(PR #67), B-33/A-10 and F-20; decisions A-15 to A-19; launch rules 1 to 8 (F-11, F-45 and F-82 delay no P0; B-91
becomes P0 once a prepaid payment opens); PR #61, #65 and #67 conflict with `main`, and #61's in-memory
`payment.door_claimed` reaction is to be made durable before it merges. For the front: new F-84 (P1, admin order panel)
and an alert subset of F-45 (« no courier found », « delivery failed »), P0 or not being the CTO's call. Documentation
checks pass; pnpm audit fails (`DEP-01`).
_(updated 2026-12-26, sync S-123)_ `main` merged in (`a926c73`), then `58165f4` (« 0.51.4 »: the plan records #80's
merge — an exception, not a fix, its review of 2027-01-05 to hold — and the journal line); **merged** on 2026-12-26 as
`97ac125`, `main`'s CI and Security runs passed. The branch is still on GitHub. _(updated 2026-12-27, sync S-128)_ The branch was deleted on GitHub (seen at the fetch of 2026-12-27, its tip in `main`).

## 3. `claude/compassionate-franklin-k23vcj` (41 commits) — merged into `main` on 2026-11-13 (`46d8cae`, sync S-007); branch deleted on 2026-11-28 (sync S-056)

### What it adds

| Area           | Content (from commit messages and file lists)                                                                                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Process        | A "spec-driven agentic pipeline": `CLAUDE.md`, `.claude/agents`, eleven `.claude/skills`, `scripts/pipeline` (20 files), `docs/pipeline` (6 files), `docs/features/FEAT-001…018` (165 files), commands `pnpm verify` and `verify:fast`                                                                 |
| CI and tests   | Secrets for the integration job; workspace build before seeding; SWC transform for integration tests; gitleaks token and permissions; advisory gating                                                                                                                                                  |
| Authentication | Phone numbers accepted as typed in Chad; real SMS gateway and refusal to boot in production without one; e-mail login; WhatsApp codes; a registry of login methods; server-side logout from every app                                                                                                  |
| Payments       | Test provider barred from production; cash orders placed instead of expiring; mobile-money transfers to a merchant number matched by transaction number; pay a cash order by mobile money at the door; cash allowed within a customer trust score; reading operator SMS forwarded from merchant phones |
| Couriers       | Cash ceiling and remittances; earnings, history and payouts; courier app runnable in a phone browser; fix for a busy courier losing an offer                                                                                                                                                           |
| Customer       | Payment step; larger order tracker; live delivery map; profile page; ordering without data via WhatsApp/SMS; landmarks and learned delivery points; voice notes                                                                                                                                        |
| Admin          | Taking phone orders for callers, paid by mobile money, with the delivery code given by voice                                                                                                                                                                                                           |
| SDK            | `fetch` binding fix; `auth.ts`, `payments.ts`, `payouts.ts`                                                                                                                                                                                                                                            |
| Mobile         | "bundle the customer and courier apps again"                                                                                                                                                                                                                                                           |
| Infrastructure | One-server production stack: `docker-compose.prod.yml`, Caddy, backup script, secret generation, a Dockerfile for the Next apps                                                                                                                                                                        |
| Database       | Eight more migrations, `0030` → `0037`                                                                                                                                                                                                                                                                 |

### How it relates to the audit's findings

Checked by reading the specific files on the branch.

| Finding                                                           | On this branch               | Basis                                                                                                                                                        |
| ----------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`SDK-01`](FINDINGS.md#sdk-01) Browser `fetch`                    | **Fixed**                    | `http.ts`: `this.doFetch = (input, init) => impl(input, init)`; a regression test file exists                                                                |
| [`TEST-01`](FINDINGS.md#test-01) Integration suite                | **Addressed**                | Vitest configuration imports `unplugin-swc`; since S-001 the suite also resets limiter keys and the fixture hours before each test; the branch reports 92/93 |
| [`FE-01`](FINDINGS.md#fe-01) No payment step                      | **Addressed**                | SDK `payments.ts`; commit "payment step…"                                                                                                                    |
| [`FE-02`](FINDINGS.md#fe-02) No token refresh                     | **Partly**                   | SDK `auth.ts` calls `auth/refresh`; per-app adoption not checked                                                                                             |
| [`PAY-02`](FINDINGS.md#pay-02) Cash never placed                  | **Addressed**                | Commit `424ff32`; code not inspected                                                                                                                         |
| [`AUTH-01`](FINDINGS.md#auth-01) No OTP delivery                  | **Addressed**                | Commits `8a2f0d0`, `bd7a885`; needs a provider account to verify                                                                                             |
| [`PAY-01`](FINDINGS.md#pay-01) Enablement not enforced            | **Partly at most**           | A production lock for the test provider (commit `a09d14a`); a general enablement check at payment creation was not found                                     |
| [`MOB-01`](FINDINGS.md#mob-01) Expo bundling                      | **Claimed**                  | Commit `a972a35`; not verified                                                                                                                               |
| [`OPS-02`](FINDINGS.md#ops-02) No deployment                      | **Addressed for one server** | `infra/deploy/*`, plus `install.sh` since S-001; live mode lacks reference data ([`OPS-05`](FINDINGS.md#ops-05))                                             |
| [`FE-04`](FINDINGS.md#fe-04) Profile and history                  | **Profile only**             | Route `profil` added; still no `commandes` index                                                                                                             |
| [`PAY-03`](FINDINGS.md#pay-03) Refund crash                       | **Still present**            | Both `SUM(amount_minor)` queries unchanged, no cast                                                                                                          |
| [`PAY-05`](FINDINGS.md#pay-05) Webhook order                      | **Still present**            | Insert precedes the signature check                                                                                                                          |
| [`ORD-03`](FINDINGS.md#ord-03) Minimum order                      | **Still present**            | No enforcement found in carts or orders                                                                                                                      |
| [`ORD-01`](FINDINGS.md#ord-01) Order cancellation                 | **Still present**            | Same seven order routes                                                                                                                                      |
| [`DEP-01`](FINDINGS.md#dep-01) Vulnerable dependencies            | **Still present**            | `next` 15.1.3, `fastify` 4.29.0, Nest 10.4.15 unchanged; only `node-forge` forced to 1.4.3 (S-001)                                                           |
| [`OPS-01`](FINDINGS.md#ops-01) `infra:up`                         | **Still present**            | Same MinIO and PostGIS images in the development compose; only the production stack handles ARM (S-001)                                                      |
| [`OPS-05`](FINDINGS.md#ops-05) Live server without reference data | **New on this branch**       | Found in sync S-001                                                                                                                                          |
| Everything else                                                   | **Not checked**              | Assume open until verified                                                                                                                                   |

### Risks specific to this branch

- **Volume and pace.** Forty-one commits and about 31 600 lines in five days, across authentication,
  payments, cash handling and payouts — the areas where `main` already has its most serious
  defects. None of it has been reviewed against a running system by this audit. _(updated
  2026-11-13, sync S-006: the core journeys have since been run locally on `4c756e0`, §3.5.)_
- **Built on the defects found here.** Payouts and cash control were added on a ledger whose
  refund path crashes and whose failure paths do not reverse money.
- **Its own governance documents.** The branch tracks features in `docs/features/FEAT-nnn`, has a
  `CLAUDE.md`, and since S-001 a reference roadmap, `docs/ROADMAP.md`, updated on every push with a
  version number. This documentation's `PROJECT_STATUS.md` and those documents must be reconciled
  after the merge (see §5).
- **Status claims not backed by a run of the product.** `docs/ROADMAP.md` marks the pilot functions
  "faites et vérifiées en vrai". On `main` the same journey fails in a browser; on the branch this
  audit has not run anything. Treat the claim as unverified until a person completes the journey in
  the applications.
- **The two remote branches conflict** in 6 files (S-001, tested in a throwaway clone), among them
  `payments.service.ts` and the lockfile.
- **A green audit job does not mean no critical vulnerability.** The advisory baseline
  (`scripts/pipeline/baselines/audit.json`) accepts all eight critical advisories, including five
  in `next` (four of them remote code execution), although its stated reason names only Expo and
  React Native ([`DEP-01`](FINDINGS.md#dep-01)) _(updated 2026-11-11, sync S-003)_.

### 3.4 Since the audit — sync S-001 (2026-11-11)

Four commits pushed on 2026-11-10 between 10:31 and 18:10, author "Claude". Full review in
[`history/SYNC_LOG.md`](history/SYNC_LOG.md).

| Commit    | What it does                                                                                                                                                        | Effect on the findings                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `ef13704` | Integration tests reset the OTP limiter keys and open the fixture restaurant all day before each test                                                               | `TEST-01`: further addressed on the branch (92/93 claimed) |
| `41296a8` | `docs/ROADMAP.md` (versioned team roadmap), `docs/TRAVAILLER-EN-LOCAL.md` (local setup), versioning rule in `CLAUDE.md`, ARM PostGIS choice in the production stack | `DOC-02` (status claims), `OPS-01` (production only)       |
| `54d50b5` | `infra/deploy/install.sh`: one-command install on a single server                                                                                                   | `OPS-02` partly addressed; new `OPS-05`                    |
| `804176f` | Forces `node-forge` to 1.4.3; root `package.json` version `0.19.2`                                                                                                  | `DEP-01` partly addressed                                  |

Evidence: BRANCH — read, not run.

_(updated 2026-11-11, sync S-003)_ Pull request #2 (`docs/audit-sync`) carries this branch's
`gitleaks` job lines unchanged (`281c323`). Merged together, `security.yml` comes out as this
branch's file, and the only conflict between the two pull requests is `.claude/settings.json`
(merge test RUN). Hosted checks of this branch's pull request #1 (head `804176f`): `check`,
`gitleaks` and `pnpm audit` pass; `integration` fails.

### 3.5 Run locally — sync S-006 (2026-11-13)

One new commit, `4c756e0` (2026-11-12, author "Claude"): the integration walking skeleton is
rewritten on the current delivery flow; version 0.19.3. Hosted run 43212219986 on it: all four
checks pass, the integration suite included.

The branch was then run on the audit machine from a separate working tree, with its own database
(37 migrations, the branch's seed) and a `.env` built from its `.env.example`. The journey went
through the real screens in a browser, with no workaround:

| Step                                                                         | Result                                               |
| ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| Customer logs in with an SMS code (mock), adds a dish, orders                | ✅ order created, payment step shown                 |
| Customer chooses cash on delivery and confirms                               | ✅ `placed`                                          |
| Restaurant console: the order appears at once; accept, then mark ready       | ✅ `confirmed`, then `ready`                         |
| Courier web app, position 50 m from the restaurant: offer received, accepted | ✅ `courier_accepted`                                |
| Courier confirms the pickup, then the delivery with the customer's code      | ✅ `delivered`; payment `succeeded`; ledger balanced |
| Customer sees the delivery code                                              | ❌ not shown anywhere ([`FE-03`](FINDINGS.md#fe-03)) |
| Admin console: login, dashboard, the order in the list                       | ✅                                                   |

The code was fetched through the API (`GET /v1/deliveries/:id/code`) to finish the run. Not
tried: payment methods other than cash, the WhatsApp and e-mail logins, native mobile builds, a
server deployment (`OPS-05`).

### `origin/fix/worker-pg-resilience` _(added 2026-12-27, sync S-130)_

One commit by `kcerha` (`0ba4036`, 2026-12-27, 8 files, +667 / −51), no pull request and no CI run. The worker survives a
PostgreSQL connection lost during a job ([`WRK-02`](FINDINGS.md#wrk-02)). It starts from `7b0484a` (0.53.1) and calls
itself 0.53.2, while `main` is at 0.54.1: a trial merge conflicts in `package.json` and `docs/ROADMAP.md` only (the
version). Evidence BRANCH: read, not run. _(updated 2026-12-27, sync S-131: `82693a7` takes `main` in and calls itself
0.54.2, no conflict left, the worker's code unchanged; pull request #86, its CI, Windows and Security checks passed on
GitHub; not run by us.)_ _(updated 2026-12-27, sync S-133: `573be85` takes `main` (0.55.2) in and calls itself 0.55.3,
the worker's code unchanged, no conflict; its checks passed, the browser journey still running when read.)_ _(updated 2026-12-27, sync S-134: `main` is at 0.56.0; a
trial merge conflicts in `package.json` and `docs/ROADMAP.md` only, the version.)_ _(updated 2026-12-27, sync S-135:
`efcd6ed` takes `main` (0.56.0) in and calls itself 0.56.1, no conflict, the worker's code unchanged; its checks passed.)_

_(added 2026-12-27, sync S-135)_ **`docs/admin-contracts-b21-b22-b98`, new (the owner, 2026-12-27), PR #89** — BRANCH,
read: `4b681bc` from `f1ab843` (4 files, « 0.56.3 »), documentation only. `docs/40-contrats-console-equipe.md`: the
contract of the admin order panel (B-22), of the search of orders by code and by day (B-21) and of the sorting of the four
staff lists (B-98). The routes do not exist yet.

## 4. Options

| Option                                                                                                                     | For                                                               | Against                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **A. Merge the large branch into `main`, then apply the fix branch on top**                                                | Brings every existing fix at once; one line of history; no rework | A very large unreviewed change becomes the baseline; this audit must be partly redone on the result |
| **B. Cherry-pick the fixes** (SDK, integration suite, CI, webhook, Expo) onto `main`; review features in groups afterwards | `main` becomes usable and testable quickly; features get reviewed | Conflicts; the feature work keeps diverging while it waits                                          |
| **C. Leave `main`; make the large branch the working line**                                                                | No merge work                                                     | `main` stays broken; the default branch misleads everyone, as it did here                           |

**Recommendation: B first, then A in reviewed slices.** Start with the commits that make
verification possible — SDK binding, runnable integration tests, CI repairs, webhook ordering —
then bring features in the order the roadmap needs them, each verified against a real database and
a real browser before it lands. Whatever is chosen, do it before starting any Phase 1 task.

## 5. After the merge

- Re-run the checks in [`TESTING_AND_QUALITY_ASSURANCE.md`](TESTING_AND_QUALITY_ASSURANCE.md) on the
  merged code and update every finding's status with real evidence.
- Decide how `docs/features/FEAT-nnn` and this folder's `tasks/` relate. Suggested: features keep
  their specifications there; `PROJECT_STATUS.md` stays the one status page and links to them.
- Decide how `docs/ROADMAP.md` and `docs_2/PROJECT_STATUS.md` divide the work. Suggested, so the two
  do not contradict each other: the roadmap holds the **plan** — phases, decisions, versions, in
  French, for the whole team; the status page holds the **verified state** — what works, with the
  evidence. The roadmap's ticks then link to the findings or tasks that prove them.
- Add the 18 features to [`APPLICATION_INVENTORY.md`](APPLICATION_INVENTORY.md) and the module
  documents as "Needs Verification" until each is exercised.
- Delete merged branches.

Last updated: 2026-11-11 (sync S-001)
