# Findings register

Every fact the audit established about DJAFAT, one entry per finding. Other documents refer to
these IDs instead of repeating the detail.

- **Audited:** branch `main` at commit `d1439c6` (2026-10-14), on 2026-11-10.
- **How:** code reading of the whole repository, then execution — install, format, typecheck, lint,
  unit tests, builds, 29 migrations and seed on PostgreSQL 16 + PostGIS, API and worker booted from
  their production builds, HTTP scenarios with `curl`, the three web apps in headless Chrome, and
  the hosted CI logs. Environment details: [`TESTING_AND_QUALITY_ASSURANCE.md`](TESTING_AND_QUALITY_ASSURANCE.md) §1.
- **Vocabulary:** classification and evidence levels are defined in [`README.md`](README.md).
- **Counts:** 3 Critical · 9 High · 22 Medium · 18 Low = 52 open findings, plus 67 resolved
  _(updated 2027-01-02, sync S-153: our PR #109 and #110 merged on `main` (`dbce13e`, 0.62.1; `8f538aa`, 0.63.0) — `TEST-18` and `TEST-21` resolved, their Verify steps done; new `TEST-22`, Low: the site's sort test failed once on our machine, cause unknown; counts 53 → 52 open, 65 → 67 resolved)_
  _(updated 2027-01-02, sync S-152: our PR #107 and #108 merged on `main` (`0d32daa`, 0.62.0); `main`'s CI failed once on `c6eb031` on a browser test that still fetches an answer again — new `TEST-21`, Low, fixed on our branch `docs/audit-sync-s152` (0.62.1), open until it merges; `TEST-18`'s fix is on `main`; counts 52 → 53 open)_
  _(updated 2027-01-01, sync S-149: our PR #105 merged on `main` (`84908c5`, 0.60.0) — `API-03` resolved; counts 53 → 52 open, 64 → 65 resolved)_
  _(updated 2027-01-01, sync S-148: `API-03` fixed and verified on our branch `feat/recherche-debut-de-mot` (0.60.0), open until it merges; counts unchanged)_
  _(updated 2027-01-01, sync S-146: our PR #103 merged on `main` (`ee811dd`, 0.59.2) — `FE-04`, `FE-20`, `FE-21`, `FE-22`, `FE-25`, `FE-26` and `FE-27` resolved; `FE-23` fixed there too, not yet seen on screen, stays open; counts 60 → 53 open, 57 → 64 resolved)_
  _(updated 2027-01-01, sync S-145: our branch, pull request #103 open; `MOB-01` re-checked for the customer app, which still bundles; counts unchanged)_
  _(updated 2027-01-01, sync S-143: the owner's PR #97 to #102 merged on `main` (`ec14d56`, 0.58.15) — `DLV-03` resolved, its test passes in `main`'s CI; `TEST-20` closed with them; `check:audit` passes again on `main`, `DEP-01` stays open; new `FE-27` (Low), on `main` since 0.34.0, fixed on our branch, open until it merges; counts 60 → 60 open, 56 → 57 resolved)_
  _(updated 2027-01-01, sync S-141: the owner's PR #102 read and run by us — `TEST-20` fixed before it reached `main`; counts unchanged)_
  _(updated 2027-01-01, sync S-140: the owner's PR #101 read — it fixes `DLV-03` on its branch, tests on a real PostgreSQL in its CI; FEAT-051 committed on our branch `feat/front-avant-essais`; two older front bugs found while the user started testing, `FE-25` (Medium) and `FE-26` (Low), both on `main`, fixed on our branch, open until it merges; counts 58 → 60 open)_
  _(updated 2027-01-01, sync S-139: the owner's PR #100 read, its deployment guards run by us — new `TEST-20`, Low, on that branch only, not counted; `FE-20` to `FE-23` and the rest of `FE-04` fixed on our branch `feat/front-avant-essais` (FEAT-051, 0.59.0), open until it merges; counts unchanged)_
  _(updated 2027-01-01, sync S-138: eight pull requests of the owner merged on `main` (`6249b15`, 0.58.7) — `WRK-02` resolved, run by us; `TEST-12` closed with PR #61; five new front findings from our check of every portal: `FE-20`, `FE-21` and `FE-22` (Medium), `FE-23` and `FE-24` (Low); `FE-04` partly addressed; counts 54 → 58 open, 55 → 56 resolved)_
  _(updated 2026-12-27, sync S-136: PR #90 merged on `main` (`288f2fa`, 0.56.4) — `FE-19` resolved; counts 55 → 54 open, 54 → 55 resolved)_
  _(updated 2026-12-27, sync S-134: new `FE-19`, Medium, on `main` — a refused live connection never comes back; fixed on `fix/resto-temps-reel` (0.56.4), open until merged; counts 54 → 55 open)_
  _(updated 2026-12-27, sync S-133: new `WRK-03`, Medium, on `main` — the worker's courier search never sends `delivery.searching_no_courier`; new `DLV-05`, Low, a race of `POST /deliveries`; counts 52 → 54 open)_
  _(updated 2026-12-27, sync S-130: new `WRK-02`, Medium, on `main` — the worker stops when its PostgreSQL connection dies during a job; a fix is on `origin/fix/worker-pg-resilience` (`0ba4036`), read, not run; counts 51 → 52 open)_
  _(updated 2026-12-27, sync S-128: PR #83 merged on `main` (`7b0484a`, 0.53.1, FEAT-046) — `TEST-10` resolved (three Windows runs in a row with F-70's change); the courier parts of `FE-18` and `COUR-01` on `main`, both open; counts 52 → 51 open, 53 → 54 resolved)_
  _(updated 2026-12-27, sync S-127: our 0.53.1 on `feat/livreur-finitions` (FEAT-046) — the two failures of PR #83's first CI, new failures of the branch, fixed on it; notes on `FE-18` (the courier's sizes in 0.53.1), `TEST-10` (that Windows run does not count) and `TEST-18` (passed in it); counts unchanged)_
  _(updated 2026-12-27, sync S-126: PR #78 merged on `main` (`d88b5e2`, 0.52.2); `main`'s CI then failed once on a browser test of the site — new `TEST-18`, Low, on `main` since FEAT-041; new `TEST-19`, Low, on `main` since 0.52.2: the browser runner's own test fails on macOS; on our branch `feat/livreur-finitions` (FEAT-046, 0.53.0), notes on `FE-18` (F-81) and `COUR-01` (R-20) — counts 50 → 52 open)_
  _(updated 2026-12-26, sync S-125: PR #82 merged as `9473ae1` (FEAT-045, 0.52.1) — `FE-06`, `FE-07` and `FE-15` resolved on `main`; three statuses left stale fixed on the CI runs since their fixes: `TEST-13` (Medium, four night runs), `TEST-16` (Medium) and `TEST-17` (Low; 12 runs in a row) resolved; counts 56 → 50 open, 47 → 53 resolved, recounted from the entries)_
  _(updated 2026-12-26, sync S-123: PR #80 merged on `main` (`50e7a1b`, 0.51.3) — `DEP-01`'s seven advisories accepted until 2027-01-05, an exception, not a fix; on our branch `feat/site-finitions` (FEAT-045, 0.52.0), `FE-07` fixed and verified, `FE-15`'s Verify step run, `FE-06` reviewed — all open until it merges; counts unchanged)_
  _(updated 2026-12-20, sync S-121: PR #77 merged as `769d4e6` (0.51.1) — the fixes for `TEST-15` to `TEST-17` are on `main`, green on two CI runs; still open until more runs; counts unchanged)_
  _(updated 2026-12-20, sync S-120: `TEST-15`, `TEST-16` and `TEST-17` fixed on our branch `fix/tests-ci-instables` (0.51.1), open until merged; counts unchanged)_
  _(updated 2026-12-20, sync S-119: PR #76 merged as `bd98e83` (FEAT-044, 0.51.0) — new `TEST-15`, Low, on `main` since FEAT-042: a unit test of the « Commande en cours » bar failed once in PR #76's CI and passed on a fresh run; new `TEST-16`, Medium, and `TEST-17`, Low: two browser tests of FEAT-043 and FEAT-042 failed in `main`'s CI on `bd98e83` (the same tree passed on PR #76 and locally); counts 53 → 56 open)_
  _(updated 2026-12-20, sync S-115: PR #74 merged as `cd00c9e` (FEAT-042, 0.49.0) — new `SEC-11`, High, found and fixed by FEAT-042's review, resolved on `main`; open counts unchanged, resolved 46 → 47)_
  _(updated 2026-12-19, sync S-114: PR #73 merged as `a54395c` — `TEST-14` resolved on `main`; counts 54 → 53 open)_
  _(updated 2026-12-19, sync S-113: `TEST-14` fixed on our branch `fix/verify-full-e2e-db` (0.48.1), open until merged; counts unchanged)_
  _(updated 2026-12-19, sync S-111: new `TEST-14`, Low, on `main` — local tooling only; `ORD-03` partly addressed in the site on our branch `feat/page-restaurant` (FEAT-041, 0.48.0); `FE-18` note)_
  _(updated 2026-12-13, sync S-104: new `TEST-13` (Medium, on `main` since 0.44.1, fixed on our branch `feat/premier-chargement`) and `API-05` (Low, on `main`); `FE-18` partly addressed on that branch)_
  _(updated 2026-12-13, sync S-101: new `FE-18`, Medium, on `main` — first load too heavy for slow 3G, measured by FEAT-037; `TEST-12` fixed on the owner's branch; `TEST-02` and `QA-01` partly addressed on our local branch `feat/parcours-navigateur`)_
  _(updated 2026-12-13, sync S-095: PR #62 merged as `b87251f` — `FE-16` and `FE-17` resolved on `main`)_
  _(updated 2026-12-13, sync S-094: `FE-02` resolved on `main` — the browser part of its Verify run; `FE-16` and `FE-17` fixed on `fix/plan-f70-f74-f52` (0.42.1), open until merged; new `TEST-12`, on the owner's branch `feat/b10-cod-amount-to-collect` only, not counted)_
  _(updated 2026-12-13, sync S-090: new `FE-16` and `FE-17`, both Low and already on `main`, seen in Chrome while checking FEAT-035 — counts 51 → 53 open)_
  _(updated 2026-12-13, sync S-088: new `TEST-11`, on the owner's branch `feat/option-groups-editable` (PR #58) only — never on `main`, not counted as open; counts unchanged)_
  _(updated 2026-12-13, sync S-085: PR #55 merged as `45303e8` — `DOC-05` resolved on `main`; `FE-15` and `TEST-10` fixed on `main`, their checks not complete)_
  _(updated 2026-12-13, sync S-084: `FE-15`, `DOC-05` and `TEST-10` fixed on `feat/console-admin` (FEAT-034, 0.40.0) — open on `main` until that pull request is merged; counts unchanged)_
  _(updated 2026-12-12, sync S-079: PR #52 merged as `979fe4b` — `API-04` resolved on `main`; the merged branches deleted from GitHub, which keeps only `main`)_
  _(updated 2026-12-12, sync S-078: PR #51 merged as `3776247` — `FE-15` and `DOC-05` open on `main`; the owner's three branches merged on `merge/owner-december` — `API-04` fixed and checked there, resolved when that pull request is merged; new `TEST-10`)_
  _(updated 2026-12-12, sync S-077: new `FE-15` and `DOC-05`, found by FEAT-032's review and checks; `DEP-01`: five advisories published against an unchanged lock file accepted by the user with their reason (`db52a98`); the owner's branches `feat/030c-order-rules` and `feat/outbox-stuck-observability` read — no finding changes)_
  _(updated 2026-12-11, sync S-076: the owner's new branch `fix/mail-bienvenue-etapes` (`96d5375`, 2026-12-10) fixes `API-04`'s e-mail and its test — BRANCH, unverified; SPEC-022-03 R6 still says « quatre étapes »)_
  _(updated 2026-12-07, sync S-076: PR #49 merged as `3601f8f` — `FE-14`, `TEST-08`, `TEST-09` and `DOC-04` resolved on `main`; `API-04` open on `main`; the owner's branch deleted)_
  _(updated 2026-12-07, sync S-075: `FE-14`, `TEST-08`, `TEST-09` and `DOC-04` fixed and checked on `merge/connexion-integration` (the owner's branch merged with `main`, 0.36.0) — resolved when that pull request is merged; new `API-04` on the same branch — not counted as open until then)_
  _(updated 2026-12-06, sync S-071: `FE-13` resolved on `main`, PR #45 merged as `ac94f9d`)_
  _(updated 2026-12-06, sync S-070: `FE-13` fixed on `feat/site-client-navigation` (0.33.0), checked in Chrome on the production build — open on `main` until that pull request is merged)_
  _(updated 2026-12-06, sync S-069: `FE-12` resolved on `main`, PR #44 merged as `a2d2431`; on the owner's branch `feat/connexion-integration`, `FE-14` and `TEST-08` fixed (fix present, unverified) and new `TEST-09` — branch findings are not counted as open)_
  _(updated 2026-12-05, sync S-068: `FE-12` fixed on `feat/navigation-consoles-build` (0.32.0), checked in Chrome on the production builds — open on `main` until that pull request is merged)_
  _(updated 2026-12-05, sync S-067: new `FE-14`, `TEST-08` and `DOC-04`, on the owner's branch `feat/connexion-integration` only — never on `main`, not counted as open)_
  _(updated 2026-12-04, sync S-065: `FE-10`, `FE-11` and `RT-02` resolved on `main`, PR #42 merged; new `FE-13` and `API-03`, seen on the live server)_
  _(updated 2026-12-04, sync S-064: `TEST-06` and `TEST-07` resolved on `main`, PR #39 and PR #40 merged; new `FE-10`, `FE-11`, `FE-12` and `RT-02`, all on `main` — all but `FE-12` are fixed on `feat/refonte-ui-identite` (0.31.0) and stay open until that pull request is merged)_
  _(recounted 2026-11-29, sync S-063, from each entry's status line: the totals had not followed the syncs since S-055; `TEST-06` and `TEST-07`, fixed in the two open pull requests, still count as open)_
  _(updated 2026-11-29, sync S-063: `API-02`, `GOV-01`, `AUTH-03`, `SEC-09` and `SEC-10` resolved — all on `main`, each checked; `TEST-07` fixed on `fix/verify-build-and-whatsapp-follow-ups`)_
  _(updated 2026-11-27, sync S-055: `CI-03` resolved on `main`; new `TEST-07`)_
  _(updated 2026-11-18, sync S-034: `TEST-05`, `ADM-01`, `ADM-02`, `ORD-01`, `PAY-04`, `ORD-02`, `ADM-03`, `SEC-02` and `OPS-05` resolved on `main`)_
  _(updated 2026-11-28, sync S-062: new `DLV-04`; `TEST-06` fixed on `fix/delivery-code-test-flake`, open on `main` until that pull request is merged; `FE-09` resolved on `main`, PR #38 merged as `47f87ec`)_
  _(updated 2026-11-28, sync S-061: `FE-09` fixed on `fix/ui-aria-passthrough`, open on `main` until that pull request is merged)_
  _(updated 2026-11-28, sync S-060: new `FE-09`, already on `main`)_
  _(updated 2026-11-28, sync S-059: `FE-08` resolved on `main`, PR #36 merged as `4ff5a34`)_
  _(updated 2026-11-28, sync S-058: new `FE-08`, on `main` since the sign-up stack, fixed on `feat/whatsapp-gratuit` — open until that pull request is merged)_
  _(updated 2026-11-25, sync S-050: new `SEC-09` and `SEC-10`, found by review and fixed on `feat/inscription-restaurants` before any merge — never on `main`, not counted as open)_
  _(updated 2026-11-18, sync S-030: new `OPS-06`; sync S-032: `TEST-04` and `DOC-03` resolved on `main`)_
  _(updated 2026-11-14, sync S-008: new `DOC-03`; 2026-11-17, sync S-011: new `TEST-04`; sync
  S-013: `PAY-01`, `PAY-03`, `SEC-01`, `FE-03` and `PAY-05` resolved on `main`; sync S-014: new `TEST-05`)_
  _(updated 2026-11-14, sync S-007: `SDK-01`, `FE-01`, `PAY-02`, `TEST-01` and `CI-01` resolved on
  `main`; S-004 added `CI-03` and `FE-07`; S-003 added `CI-02`)_.
- **Last synced:** S-013, 2026-11-17 — pull requests #2, #3, #4 and #7 merged into `main`
  (`75db772`, DJAFAT 0.20.11): five findings resolved. Earlier: S-007, 2026-11-14 — pull request #1
  merged into `main` as `46d8cae` (DJAFAT 0.20.1); `main` now holds the code run end to end in S-006. Earlier: S-005 two commits on pull
  request #3, S-004 our `next` upgrade, S-003 our CI fix on pull request #2, S-001 four commits on
  the collaborator's branch. Pull-by-pull history: [`history/SYNC_LOG.md`](history/SYNC_LOG.md).

An entry is never deleted. When fixed, set `Status: Resolved`, add the commit and how the fix was
verified.

## Index

| ID                    | Title                                                                                       | Class               | Priority | Evidence |
| --------------------- | ------------------------------------------------------------------------------------------- | ------------------- | -------- | -------- |
| [SDK-01](#sdk-01)     | Browser calls to the API fail in every web app                                              | Broken              | Critical | LIVE     |
| [PAY-01](#pay-01)     | A disabled payment provider can still be charged — free orders                              | Broken              | Critical | LIVE     |
| [PAY-02](#pay-02)     | Cash-on-delivery orders are never placed; they expire                                       | Broken              | Critical | LIVE     |
| [PAY-03](#pay-03)     | Every refund request crashes                                                                | Broken              | Critical | LIVE     |
| [FE-01](#fe-01)       | No customer screen or SDK call can pay for an order                                         | Not Implemented     | Critical | LIVE     |
| [AUTH-01](#auth-01)   | No real OTP delivery — nobody can log in to a production deployment                         | Not Implemented     | Critical | LIVE     |
| [SEC-01](#sec-01)     | The API boots with the published placeholder secrets                                        | Broken              | Critical | LIVE     |
| [DEP-01](#dep-01)     | 8 critical and 66 high vulnerabilities in production dependencies                           | Needs Improvement   | Critical | RUN      |
| [MOB-01](#mob-01)     | Neither Expo app can be bundled; root build and CI fail                                     | Broken              | Critical | RUN      |
| [PAY-04](#pay-04)     | Paid orders that are rejected, cancelled or failed are never refunded or reversed           | Not Implemented     | High     | LIVE     |
| [PAY-05](#pay-05)     | An unauthenticated request can make a genuine payment webhook be ignored                    | Broken              | High     | LIVE     |
| [PAY-06](#pay-06)     | No payout flow: restaurant and courier balances can never be paid out                       | Not Implemented     | High     | LIVE     |
| [PAY-07](#pay-07)     | No real payment provider (Airtel / Moov)                                                    | Not Implemented     | High     | CODE     |
| [ARCH-01](#arch-01)   | Cross-module business reactions are fire-and-forget, in-process                             | Needs Improvement   | High     | CODE     |
| [ORD-01](#ord-01)     | Nobody can cancel an order                                                                  | Not Implemented     | High     | LIVE     |
| [ORD-02](#ord-02)     | A paid order the restaurant ignores stays `placed` forever                                  | Not Implemented     | High     | LIVE     |
| [FE-02](#fe-02)       | No token refresh anywhere: every session ends after 15 minutes                              | Partially Completed | High     | CODE     |
| [FE-03](#fe-03)       | The customer cannot see the delivery code in any app                                        | Not Implemented     | High     | CODE     |
| [FE-12](#fe-12)       | The two consoles have no menu under 905 px; the admin header is wider than the window       | Broken              | High     | RUN      |
| [TEST-01](#test-01)   | The API integration suite (93 tests) cannot run                                             | Broken              | High     | RUN      |
| [TEST-02](#test-02)   | No automated test runs the application's SQL or the UI                                      | Needs Improvement   | High     | RUN      |
| [CI-01](#ci-01)       | Every CI workflow on `main` is red                                                          | Broken              | High     | RUN      |
| [OPS-01](#ops-01)     | `pnpm infra:up` fails on a fresh machine and on ARM64                                       | Broken              | High     | RUN      |
| [OPS-02](#ops-02)     | No deployment path, supervision, backups or monitoring                                      | Not Implemented     | High     | CODE     |
| [SEC-02](#sec-02)     | The only seed creates a super_admin on a known phone number                                 | Needs Improvement   | High     | LIVE     |
| [ADM-01](#adm-01)     | The `finance` role cannot perform refunds or settlements                                    | Broken              | High     | LIVE     |
| [ADM-02](#adm-02)     | An `admin` can block a `super_admin`                                                        | Needs Improvement   | High     | LIVE     |
| [ADM-03](#adm-03)     | Role management in the admin console cannot work: no MFA screen                             | Broken              | High     | CODE     |
| [GOV-01](#gov-01)     | `main` is 41 commits behind the active branch; a fix branch is orphaned                     | Needs Improvement   | High     | RUN      |
| [DLV-01](#dlv-01)     | Restaurants created through the API can never be dispatched to                              | Not Implemented     | High     | LIVE     |
| [COUR-01](#cour-01)   | Courier app tracks location only in the foreground; no push                                 | Partially Completed | High     | CODE     |
| [OPS-05](#ops-05)     | On the active branch, a live server starts without roles, permissions or ledger accounts    | Broken              | High     | BRANCH   |
| [OPS-06](#ops-06)     | The demo server is paid by Oracle's trial credits and will be reclaimed when the trial ends | Needs Improvement   | High     | DOC      |
| [SEC-03](#sec-03)     | Anyone can lock any phone number out of login                                               | Needs Improvement   | Medium   | LIVE     |
| [SEC-04](#sec-04)     | Client-supplied `X-Forwarded-For` is trusted                                                | Needs Improvement   | Medium   | LIVE     |
| [SEC-05](#sec-05)     | Web apps keep access and refresh tokens in `localStorage`                                   | Needs Improvement   | Medium   | CODE     |
| [SEC-06](#sec-06)     | No general API rate limiting                                                                | Not Implemented     | Medium   | CODE     |
| [SEC-07](#sec-07)     | The "single ledger writer" rule is not enforced by the database                             | Needs Improvement   | Medium   | LIVE     |
| [SEC-08](#sec-08)     | Access tokens survive logout and role revocation for up to 15 minutes                       | Needs Improvement   | Medium   | LIVE     |
| [ORD-03](#ord-03)     | Minimum order amount is displayed but not enforced                                          | Broken              | Medium   | LIVE     |
| [ORD-04](#ord-04)     | A restaurant owner can create additional restaurants                                        | Needs Verification  | Medium   | LIVE     |
| [ORD-05](#ord-05)     | Delivery fee is one flat global amount; no zones, taxes or promotions                       | Partially Completed | Medium   | LIVE     |
| [DLV-02](#dlv-02)     | No way to complete a delivery once the code is locked or expired                            | Not Implemented     | Medium   | CODE     |
| [DLV-03](#dlv-03)     | Pickup is not atomic; a retry can leave a delivery without a code                           | Needs Improvement   | Medium   | CODE     |
| [OPS-03](#ops-03)     | Readiness probe answers HTTP 200 when not ready                                             | Broken              | Medium   | LIVE     |
| [WRK-01](#wrk-01)     | Missing background jobs, no cleanup, no worker health signal                                | Not Implemented     | Medium   | CODE     |
| [WRK-02](#wrk-02)     | The worker stops when its PostgreSQL connection dies during a job                           | Broken              | Medium   | CODE     |
| [WRK-03](#wrk-03)     | The team is almost never told that no courier was found                                     | Broken              | Medium   | CODE     |
| [TEST-03](#test-03)   | Worker integration tests fail on a seeded database and are not in CI                        | Broken              | Medium   | RUN      |
| [ARCH-02](#arch-02)   | Dispatch logic exists twice (API and worker)                                                | Needs Improvement   | Medium   | CODE     |
| [AUTH-02](#auth-02)   | No profile update, phone change or account deletion                                         | Not Implemented     | Medium   | CODE     |
| [AUTH-03](#auth-03)   | A malformed phone with a valid password crashed the registration (500)                      | Broken              | Medium   | RUN      |
| [SEC-09](#sec-09)     | A restaurant owner could get another restaurant's logo or cover deleted                     | Broken              | High     | CODE     |
| [SEC-10](#sec-10)     | A restaurant's staff member, owner of another, could reach the first one's papers           | Broken              | High     | CODE     |
| [SEC-11](#sec-11)     | The customer's delivery map wrote a restaurant's name as HTML                               | Broken              | High     | RUN      |
| [NOTIF-01](#notif-01) | Notifications are stored but never shown or pushed                                          | Partially Completed | Medium   | LIVE     |
| [STOR-01](#stor-01)   | No file upload: object storage is a stub                                                    | Not Implemented     | Medium   | CODE     |
| [OBS-01](#obs-01)     | No error tracking, metrics or tracing; request IDs are not propagated                       | Not Implemented     | Medium   | LIVE     |
| [FE-04](#fe-04)       | Customer web has no order history or profile page                                           | Partially Completed | Medium   | RUN      |
| [PAY-08](#pay-08)     | Cash settlement posts ledger groups in the wrong order                                      | Needs Verification  | Medium   | CODE     |
| [API-01](#api-01)     | Several client mistakes are answered with HTTP 500                                          | Needs Improvement   | Medium   | LIVE     |
| [API-02](#api-02)     | Browsers cannot send PUT, PATCH or DELETE to the API from another origin                    | Broken              | High     | LIVE     |
| [DOC-03](#doc-03)     | The local guide's placeholder secrets block local deliveries                                | Broken              | Medium   | CODE     |
| [TEST-04](#test-04)   | The API integration suite fails intermittently on a local machine                           | Needs Improvement   | Medium   | RUN      |
| [FE-08](#fe-08)       | An uploaded restaurant photo breaks the site's home page                                    | Broken              | Medium   | RUN      |
| [FE-10](#fe-10)       | In production, the consoles' content touches the screen edges on phones                     | Broken              | Medium   | RUN      |
| [FE-11](#fe-11)       | Text and field borders were below the accessibility contrast minimum                        | Needs Improvement   | Medium   | RUN      |
| [RT-02](#rt-02)       | One dropped WebSocket request stops the API when it is reached directly                     | Broken              | Medium   | RUN      |
| [FE-14](#fe-14)       | The owner's branch uploads a dish photo through a route that exists nowhere                 | Broken              | Medium   | BRANCH   |
| [TEST-08](#test-08)   | The owner's branch drops a sign-up step's name but one API test still expects it            | Broken              | Medium   | BRANCH   |
| [TEST-09](#test-09)   | The owner's branch gives the product service a 4th dependency; its unit test passes three   | Broken              | Medium   | BRANCH   |
| [FE-05](#fe-05)       | Seeded restaurant and product images do not render                                          | Broken              | Low      | LIVE     |
| [FE-06](#fe-06)       | Interface polish gaps                                                                       | Needs Improvement   | Low      | LIVE     |
| [DB-01](#db-01)       | Schema hygiene: retention, indexes, a missing primary key, a reused column                  | Needs Improvement   | Low      | LIVE     |
| [DOC-01](#doc-01)     | Entry-point documents were out of date                                                      | Needs Improvement   | Low      | RUN      |
| [DOC-02](#doc-02)     | Earlier "GO" verdicts covered the API only                                                  | Needs Improvement   | Low      | LIVE     |
| [OPS-04](#ops-04)     | Install is refused on the current Node release                                              | Needs Improvement   | Low      | RUN      |
| [RT-01](#rt-01)       | Realtime: multi-instance fan-out unproven; refused joins are silent                         | Needs Verification  | Low      | LIVE     |
| [I18N-01](#i18n-01)   | Text is hard-coded in French; Arabic not started                                            | Partially Completed | Low      | CODE     |
| [QA-01](#qa-01)       | Accessibility and performance were not measured                                             | Needs Verification  | Low      | —        |
| [CI-02](#ci-02)       | The pre-push secret scan never reads the pushed commits                                     | Broken              | Low      | RUN      |
| [CI-03](#ci-03)       | The pre-commit hook cannot run ESLint on `main`                                             | Broken              | Low      | RUN      |
| [FE-09](#fe-09)       | The home page's sections have no accessible name                                            | Needs Improvement   | Low      | RUN      |
| [FE-07](#fe-07)       | Typed routes are configured but never checked                                               | Broken              | Low      | RUN      |
| [PAY-09](#pay-09)     | Payment idempotency scope is global; attempt counter never moves                            | Needs Improvement   | Low      | CODE     |
| [TEST-05](#test-05)   | The mobile typecheck is silenced by a known-failure entry                                   | Needs Improvement   | Low      | CODE     |
| [TEST-06](#test-06)   | A delivery-code unit test fails about once in a thousand runs                               | Needs Improvement   | Low      | RUN      |
| [TEST-07](#test-07)   | `verify --full` fails the web builds when `.env` is exported                                | Broken              | Low      | RUN      |
| [DLV-04](#dlv-04)     | The delivery code's hash has no key: a database copy gives back every live code             | Needs Improvement   | Low      | RUN      |
| [DLV-05](#dlv-05)     | `POST /deliveries` answers 500 when the ready order creates its delivery at once            | Broken              | Low      | RUN      |
| [FE-13](#fe-13)       | On phones, a restaurant's small logo is stretched into a tall strip                         | Broken              | Low      | LIVE     |
| [API-03](#api-03)     | The restaurant search finds whole words only: « pou » finds nothing                         | Needs Improvement   | Low      | LIVE     |
| [DOC-04](#doc-04)     | FEAT-022's spec still describes four restaurant steps; the owner's branch makes five        | Needs Improvement   | Low      | BRANCH   |
| [API-04](#api-04)     | The restaurant's welcome e-mail still lists four steps; the console shows five              | Needs Improvement   | Low      | CODE     |
| [FE-15](#fe-15)       | A network error shows the browser's English « Failed to fetch »                             | Needs Improvement   | Low      | RUN      |
| [DOC-05](#doc-05)     | SPEC-026-02 still describes the status link and the separate count FEAT-032 replaced        | Needs Improvement   | Low      | CODE     |
| [TEST-10](#test-10)   | Two site sign-in tests run at the 5 s limit on Windows and fail at random                   | Needs Improvement   | Low      | RUN      |
| [TEST-11](#test-11)   | The owner's PR #58 requires `isActive` on option groups; a restaurant test omits it         | Broken              | Medium   | RUN      |
| [TEST-12](#test-12)   | The owner's PR #61 requires `amountToCollect`; a courier test's offer omits it              | Broken              | Medium   | RUN      |
| [FE-16](#fe-16)       | At 360 px the courier app's « Gains aujourd'hui » tile cuts the amount (« 3 000 FC… »)      | Broken              | Low      | RUN      |
| [FE-17](#fe-17)       | A kit `Input` with an error still points its description at the hidden help text            | Needs Improvement   | Low      | RUN      |
| [FE-18](#fe-18)       | Every page's first load is too heavy for slow 3G: main content after 11–15 s                | Needs Improvement   | Medium   | RUN      |
| [FE-19](#fe-19)       | After a long sleep, the live connection is refused once and never comes back                | Broken              | Medium   | RUN      |
| [FE-20](#fe-20)       | The cart answers in English for a sold-out dish, and never says the restaurant closed       | Broken              | Medium   | RUN      |
| [FE-21](#fe-21)       | A cancelled order leaves the restaurant's board without a word or a sound                   | Broken              | Medium   | RUN      |
| [FE-22](#fe-22)       | « Appelez DJAFAT » without a number: courier app, restaurant Support page                   | Needs Improvement   | Medium   | RUN      |
| [FE-23](#fe-23)       | The admin console shows the server's English refusals as they are                           | Needs Improvement   | Low      | CODE     |
| [FE-24](#fe-24)       | The site's home page rarely raises React error #418 and redraws itself                      | Needs Verification  | Low      | RUN      |
| [FE-25](#fe-25)       | Signed in, « + » on a dish adds a new cart line each time; its counter stays at 1           | Broken              | Medium   | RUN      |
| [FE-26](#fe-26)       | In a browser, the courier app shows « Accueil » at the address of « Gains »                 | Broken              | Low      | RUN      |
| [FE-27](#fe-27)       | On a small phone, after a network cut, the checkout's button covers the end of the total    | Broken              | Low      | RUN      |
| [TEST-13](#test-13)   | The browser journey fails between 22:00 and 06:00 N'Djamena: no cash for a new customer     | Broken              | Medium   | RUN      |
| [TEST-16](#test-16)   | In CI, the home page's long-order browser test loses its re-fetched API answer              | Needs Improvement   | Medium   | RUN      |
| [API-05](#api-05)     | The API never lets browsers keep a CORS permission: an extra round trip before most calls   | Needs Improvement   | Low      | RUN      |
| [TEST-14](#test-14)   | `verify --full` gives two test suites one database: the admin journey fails                 | Broken              | Low      | RUN      |
| [TEST-15](#test-15)   | The order bar's unit test can read the page spacing before the bar has set it               | Needs Improvement   | Low      | RUN      |
| [TEST-17](#test-17)   | In CI, the offline browser test can miss « Vous êtes hors connexion »                       | Needs Improvement   | Low      | RUN      |
| [TEST-18](#test-18)   | In CI, the restaurant page's tab test can miss « Plats » after scrolling back up            | Needs Improvement   | Low      | RUN      |
| [TEST-19](#test-19)   | On macOS, the browser runner's own test fails on a temporary folder's resolved path         | Needs Improvement   | Low      | RUN      |
| [TEST-20](#test-20)   | The deployment lock's own test never holds the lock: it fails where `flock` exists          | Needs Improvement   | Low      | RUN      |
| [TEST-21](#test-21)   | In CI, the courier sign-up browser test can lose the request it sends on itself             | Needs Improvement   | Low      | RUN      |
| [TEST-22](#test-22)   | The restaurant list's sort test failed once: « Mieux notés » tapped, the address stays      | Needs Verification  | Low      | RUN      |

---

## Critical

### SDK-01

**Browser calls to the API fail in every web app** · Broken · Critical · LIVE · Status: Resolved on `main` (`46d8cae`, sync S-007; verified 2026-11-13, see the S-006 note)

- **Where:** `packages/sdk` → HTTP client. `packages/sdk/src/http.ts`, `ApiHttp` constructor and `request()`.
  Affects `apps/web`, `apps/admin`, `apps/restaurant`.
- **Observed:** In headless Chrome, submitting the login form of each of the three apps shows
  "Impossible d'envoyer le code…" and **zero requests reach the API**. Evaluating the same pattern in
  the page returns `TypeError: Failed to execute 'fetch' on 'Window': Illegal invocation`.
- **Cause:** the constructor stores `globalThis.fetch` in `this.doFetch` and later calls
  `this.doFetch(url, …)`. A browser's `fetch` must be called with `window` (or nothing) as `this`.
  Node does not care, so server-side rendering, unit tests and `curl` never show it. The login pages
  catch every error and print the same message, which hides it further.
- **Why it matters:** nobody can log in, add to cart, or operate the restaurant or admin console from
  a browser. Only server-rendered catalog pages work.
- **Fix:** `this.doFetch = (input, init) => impl(input, init);`. Add a regression test that calls the
  client with a `this`-sensitive fetch stub.
- **Depends on:** nothing. Already fixed on the unmerged branch (see `UNMERGED_BRANCHES.md`).
- **Verify:** in a real browser, log in on `:3000/connexion`; the network panel must show
  `POST /v1/auth/otp/request` → 202.
- **Sync S-006 note (2026-11-13), RUN on pull request #1's branch (`4c756e0`), not on `main`:**
  verified there. Through the real login pages, with no workaround, all four web apps log in
  (customer site by SMS code, restaurant console, admin console, courier app):
  `POST /v1/auth/otp/request` → 202, `verify` → 200. The branch's fix calls `fetch` as a plain
  function in `packages/sdk/src/http.ts`.
- **Sync S-009 note (2026-11-17), CODE + RUN:** `07f2539` (0.20.2, pull request #5, by `kcerha`)
  binds `fetch` to the global object instead of calling it through an arrow function. Its message
  says no browser could reach the API with the arrow-function version; that was not reproduced
  here: our browser runs on that version (S-006 on `4c756e0`, and the delivery-code journey of
  2026-11-14 on a branch of `46d8cae`, both in Chrome) logged in, ordered and delivered. Binding is
  correct in every browser, so the change is safe either way. Status unchanged.

### PAY-01

**A disabled payment provider can still be charged — free orders** · Broken · Critical · LIVE · Status: Resolved on `main` (pull request #4, merged into `main` as `44ae073` on 2026-11-17, sync S-013; `main`'s code is identical to the verified branch head); fix on `fix/audit-blockers` (`a017f48`, version 0.20.10, pull request #4), verified there (sync S-011)

- **Where:** `apps/api` → payments. `payments.service.ts` `doCreatePayment` (L72–155);
  `payment-provider.registry.ts`; `providers/mock/mock-payment.provider.ts`. Table `payment_provider_configs`.
- **Observed:** with `mock` disabled in `payment_provider_configs` (discovery returned an empty
  list), `POST /v1/payments {"providerCode":"mock"}` returned `succeeded` and the order moved to `placed`.
- **Cause:** `doCreatePayment` checks only that a provider **class** is registered
  (`registry.has`) and supports the currency. The enablement rows are consulted by the discovery
  endpoint only. The mock provider is always registered, lets the client choose the outcome through
  `metadata.mockOutcome`, and signs webhooks with a secret written in the source.
- **Why it matters:** any logged-in customer can obtain any order without paying, in any
  environment, whatever the configuration says. Restaurant and courier balances are credited for it.
- **Fix:** in `doCreatePayment`, resolve the enabled configuration for the order's context
  (restaurant → city → country, validity window, amount bounds) and refuse with
  `PAYMENT_METHOD_UNAVAILABLE` otherwise; derive `methodCode` from the provider instead of trusting
  the client. Do not register `MockPaymentProvider` when `NODE_ENV=production`.
- **Depends on:** nothing.
- **Verify:** disable the row, repeat the call → 409 and the order stays `awaiting_payment`.
  Integration test for both the enabled and disabled case.
- **Sync S-011 note (2026-11-17), BRANCH + RUN:** payment creation now resolves
  `listAvailablePaymentMethods`, the payment screen's own rule, and refuses anything else with
  `409 PAYMENT_METHOD_UNAVAILABLE` before writing; the stored method is the provider's, not the
  client's `methodCode` (`a017f48`, version 0.20.10, pull request #4; same rule as the owner's
  `6cf7c9b`). Production already lacked `mock` (FEAT-002); there the gap was a cash or wallet method
  switched off by an operator. Verified: the Verify step above on PostgreSQL
  (`payment-enablement.int.spec.ts`: disabled row → 409, order still `awaiting_payment`, no payment
  row; enabled again → 201), plus an unknown `methodCode`, which gave HTTP 500, now stored as the
  provider's. Both fail on the previous code, as do 12 of 14 unit tests.

### PAY-02

**Cash-on-delivery orders are never placed; they expire** · Broken · Critical · LIVE · Status: Resolved on `main` (`46d8cae`, sync S-007; verified 2026-11-13, see the S-006 note)

- **Where:** `apps/api` → orders, payments; `apps/worker` → order-expiry. `orders.service.ts`
  `doCreateOrder` (always `status: 'awaiting_payment'`, L287); `cash-payment.provider.ts`;
  `order-expiry.processor.ts`; `packages/core/src/order/state-machine.ts` (`draft → placed`,
  trigger `create_order_cod`, unused).
- **Observed:** a cash payment is created `pending`; the order stays `awaiting_payment` and does not
  appear on the restaurant board. When the TTL elapsed, the worker set the order and its payment to `expired`.
- **Cause:** only `payment.succeeded` moves an order to `placed`, and a cash payment succeeds at
  delivery — which cannot happen for an order the kitchen never sees. The state machine models the
  cash path; nothing calls it.
- **Why it matters:** cash is the dominant means of payment in the launch market. With `PAY-07`
  (no mobile-money provider) there is no legitimate way to pay at all.
- **Fix:** when the chosen method is cash, place the order at payment creation (or at order creation
  with a declared method), keep the payment `pending` until delivery, and exclude such orders from
  expiry. Decide the fraud limits first (maximum cash amount, courier cash float — `platform_settings`
  already has `courier_cash_float_cap_minor`).
- **Depends on:** a product decision on cash limits. See `PAY-08` before enabling.
- **Verify:** cash order appears on the board as `placed`; delivered → payment `succeeded`,
  ledger balanced, wallets credited; never expired by the job.
- **Sync S-006 note (2026-11-13), RUN on pull request #1's branch (`4c756e0`), not on `main`:** this
  Verify step passes there. A cash order chosen in the browser became `placed`, appeared on the
  restaurant board, and was accepted, readied, picked up and delivered. After delivery the payment is
  `succeeded` (`cash_on_delivery`), and the ledger's two entry groups balance: 6 000 of cash float,
  4 000 to the restaurant, 1 000 to the courier, 1 000 of revenue, with the restaurant's and the
  courier's shares moved to available.

### PAY-03

**Every refund request crashes** · Broken · Critical · LIVE · Status: Resolved on `main` (pull request #4, merged into `main` as `44ae073` on 2026-11-17, sync S-013; `main`'s code is identical to the verified branch head); fix on `fix/audit-blockers` (`f0cbb09`), verified there by a new integration test, red before and green after (sync S-007); version 0.20.6 of pull request #4 (`8e59bd4`, sync S-008; numbered 0.20.4 until S-010)

- **Where:** `apps/api` → payments. `payments.service.ts` `doRefundPayment` (L554–558) and
  `finalizeRefundSuccess` (L690–695). Table `refunds`.
- **Observed:** `POST /v1/payments/:id/refund` by a stepped-up super_admin returned HTTP 500 three
  times. Server log: `TypeError: Cannot mix BigInt and other types`. No `refunds` row was created.
- **Cause:** `SELECT COALESCE(SUM(amount_minor), 0) AS total` returns PostgreSQL `numeric`, which
  Prisma maps to a `Decimal`, not a `bigint`; `payment.amountMinor - total` then throws. The unit
  tests pass because the hand-written Prisma fake returns a `bigint`. `ledger-read.service.ts`
  avoids this by casting `::bigint`; these two queries do not.
- **Why it matters:** there is no working way to give money back to a customer (see also `PAY-04`).
- **Fix:** cast both sums to `::bigint`. Add an integration test that runs a partial refund, an
  over-refund (409) and the remainder against real PostgreSQL.
- **Depends on:** `TEST-01` for the test to run.
- **Verify:** partial refund → `partially_refunded`; remainder → `refunded`; excess → 409
  `REFUND_EXCEEDS_PAYMENT`; ledger groups balance.

### FE-01

**No customer screen or SDK call can pay for an order** · Not Implemented · Critical · LIVE · Status: Resolved on `main` (`46d8cae`, sync S-007; verified 2026-11-13, cash on delivery; see the S-006 note)

- **Where:** `apps/web` (`src/app/panier/page.tsx` L125–128, `src/app/commandes/[id]/page.tsx`),
  `apps/mobile` (`app/(app)/cart.tsx`, `orders/[id].tsx`), `packages/sdk` (no `payments` binding).
- **Observed:** in Chrome (with `SDK-01` patched in the page), "Commander" creates the order and
  opens the order page, which shows "En attente de paiement" and a single button, "Continuer mes
  achats". The order then expires after 15 minutes. A search of web, mobile and SDK sources finds no
  call to `/payments`.
- **Why it matters:** the customer journey cannot be completed through the product. The earlier
  pilot completed it by calling the API directly.
- **Fix:** add `payments` to the SDK (`listMethods`, `create`, `get`, `cancel`); add a payment step
  to web and mobile checkout that lists `GET /config/payment-methods` and creates the payment; show
  payment state and a retry on the order page.
- **Depends on:** `PAY-01`, `PAY-02`; `SDK-01`.
- **Verify:** browser test: cart → pay → order shows `placed`.
- **Sync S-006 note (2026-11-13), RUN on pull request #1's branch (`4c756e0`), not on `main`:** the
  order page asks how to pay. With cash on delivery chosen, "Confirmer la commande" gave
  `POST /v1/payments` → 201, and the order went to `placed`. Cash was the only method offered and
  tried.

### AUTH-01

**No real OTP delivery — nobody can log in to a production deployment** · Not Implemented · Critical · LIVE · Status: Open — code ready, waits for an SMS provider account (sync S-021)

- **Where:** `apps/api` → auth. `auth.module.ts` (binds `OTP_DELIVERY_PORT` to the mock);
  `providers/mock-otp-delivery.provider.ts`.
- **Observed:** on an instance started with `NODE_ENV=production`, `POST /v1/auth/otp/request`
  answered 202 `{"status":"sent"}` and no code existed anywhere. The mock writes the code to Redis
  only outside production; nothing sends an SMS. `SMS_PROVIDER` and `SMS_MOCK_URL` are parsed and unused.
- **Why it matters:** login is OTP-only. A deployment of `main` has no way in.
- **Fix:** implement an `OtpDeliveryPort` adapter for a real gateway, selected by `SMS_PROVIDER`;
  refuse to boot in production when the mock is selected.
- **Depends on:** choosing and contracting an SMS provider (external).
- **Verify:** a real handset receives the code; boot fails in production with `SMS_PROVIDER=mock`.
- **Sync S-021 re-check (2026-11-18), CODE + unit test:** fix present on `main`. The OTP transport
  is chosen by `SMS_PROVIDER`: an HTTP SMS gateway (FEAT-006), WhatsApp (FEAT-008) and e-mail
  (FEAT-007) exist, and production refuses `SMS_PROVIDER=mock` (`env.spec.ts` SPEC-006-02-SC01,
  passing). What is left is an account with an SMS provider in Chad; the "real handset" step of
  Verify cannot run before that.
- **Sync S-030 (2026-11-18), DOC:** what DJAFAT must obtain, the HTTP contract the code expects and how
  to check it: `docs/39-comptes-externes.md` §1.

### SEC-01

**The API boots with the published placeholder secrets** · Broken · Critical · LIVE · Status: Resolved on `main` (pull request #4, merged into `main` as `44ae073` on 2026-11-17, sync S-013; `main`'s code is identical to the verified branch head); fix on `fix/audit-blockers` (`aa0d58d`, version 0.20.8, pull request #4), production only, verified there (sync S-008; numbered 0.20.6 until S-010)

- **Where:** `packages/config/src/env.ts` (`AuthSchema`, `OtpSchema`: secrets validated as
  non-empty strings only); `.env.example`.
- **Observed:** an instance started in production mode with the literal placeholder values from
  `.env.example` booted normally. A token signed offline with that public placeholder, claiming
  `super_admin`, was accepted: `GET /v1/admin/users` → 200 with user data. The same token was
  rejected (401) by the correctly configured instance.
- **Why it matters:** one forgotten substitution gives full administrative access to anyone who can
  read the repository. The two AES keys are only checked on first use, so a bad key surfaces later as
  a runtime error.
- **Fix:** in `@djafat/config`: minimum length for the three HMAC secrets, reject any value
  containing `REPLACE_ME`/`CHANGE_ME`, require the three to differ, and validate both AES keys decode
  to exactly 32 bytes — at boot. Fail hard in production.
- **Depends on:** nothing.
- **Verify:** unit tests in `env.spec.ts`; booting with `.env.example` values exits with a readable error.
- **Sync S-008 note (2026-11-14), BRANCH + RUN:** in production, `loadApiEnv` now refuses a
  secret that still holds a placeholder (`REPLACE_ME`, `CHANGE_ME`), an HMAC secret under 32
  characters, one value used for two secrets, and an AES key that does not decode to exactly
  32 bytes (`SMS_GATEWAY_ENCRYPTION_KEY` included when set). Messages name the variable, never
  its value (`aa0d58d`, version 0.20.6, pull request #4). Verified: six new tests in
  `env.spec.ts`, five of which fail on the previous code; integration suite 94/94; the built API
  started three times: production with the `.env.example` values exits with code 1 naming the
  five secrets, production with generated secrets answers `/health`, development with the
  `.env.example` values starts and logs a warning. Outside production nothing is refused, on
  purpose: the local guide copies `.env.example` unchanged (`DOC-03`), and refusing there would
  stop every teammate's API at the next pull. Whether development should refuse too is the
  team's call. The shared test fixture had 20–24-character secrets and a 33-byte MFA key
  (labelled 32): its inputs were corrected, no assertion changed.

### DEP-01

**8 critical and 66 high vulnerabilities in production dependencies** · Needs Improvement · Critical · RUN · Status: Open

- **Where:** `pnpm-lock.yaml`; `apps/web|admin|restaurant` (`next@15.1.3`), `apps/api`
  (`fastify@4.29.0`, `@nestjs/platform-fastify@10.4.15`, `@fastify/static@7.0.4`), Expo tool chain.
- **Observed:** `pnpm audit --prod` on 2026-11-10: 142 advisories — 8 critical, 64 high,
  54 moderate, 16 low. Critical ones include remote code execution and middleware authorization
  bypass in `next`, an authentication bypass in `@fastify/middie`, and IP spoofing in `proxy-addr`
  (relevant to `SEC-04`). `zod@3.24.1` and `prisma@6.2.1` are also behind.
- **Why it matters:** the three web apps would be exposed to published exploits on day one. The
  security workflow has been failing on this for weeks without action (`CI-01`).
- **Fix:** upgrade `next` to the patched line named by the audit, then Fastify/Nest (a major
  upgrade — plan and test it), then the rest; re-run the audit until no high or critical remains in
  production dependencies. Record accepted exceptions explicitly.
- **Depends on:** `TEST-01`, `TEST-02` to upgrade the API safely.
- **Verify:** `pnpm audit --prod --audit-level high` exits 0; all checks and the browser pass succeed.
- **Sync S-001 note (2026-11-11), branch only:** commit `804176f` forces `node-forge` to `^1.4.3`,
  clearing its advisories. `next` 15.1.3, `fastify` 4.29.0, `@nestjs/platform-fastify` 10.4.15,
  `zod` 3.24.1 and `prisma` 6.2.1 are unchanged there, and the branch tolerates the remaining
  advisories through a baseline file (115 by its own count). Open (partly addressed) on the branch.
- **Sync S-003 note (2026-11-11), RUN (hosted pipeline):** the `pnpm audit` job on pull request #2
  (runs 43044189948 and 43046807317) reports 151 advisories: 8 critical, 66 high, 58 moderate,
  19 low. The lockfile is unchanged since the 2026-11-10 run, so the nine extra advisories were
  presumably published in between. The eight critical, with the first patched version:

  - `next` 15.1.3: GHSA-9qr9-h5gf-34mp, remote code execution in the React flight protocol
    (15.1.9); GHSA-f82v-jwr5-mffw, authorization bypass in middleware (15.2.3);
    GHSA-p293-qw3h-jr36, unauthenticated remote code execution on Windows-hosted servers (15.5.24);
    GHSA-2xp9-vwfh-vxw4 and GHSA-2464-fhr4-w9xw, unauthenticated remote code execution in the Image
    Optimization API with AVIF and with SVG files (15.5.24, 15.5.28).
  - `@fastify/middie` 8.3.3, through `@nestjs/platform-fastify`: GHSA-72c6-fx6q-fr5w,
    authentication bypass in child plugin scopes (9.3.2).
  - `proxy-addr` 2.0.7, through `fastify`: GHSA-jqcg-44mw-7w3h, IP spoofing via an IPv4-mapped
    IPv6 trust subnet (2.0.8).
  - `shell-quote` 1.10.0, through React Native's `react-devtools-core`: GHSA-pqg4-j6r4-53mv,
    command injection in `quote()` (1.11.0).

  Relevance (CODE): the three Next.js apps use the App Router (`src/app`), the code path of
  GHSA-9qr9-h5gf-34mp; `apps/web` serves images through `next/image`, that is through the Image
  Optimization API; none of the three has a `middleware.ts`, so GHSA-f82v-jwr5-mffw has nothing to
  bypass today. Whether any of them is reachable from the internet was not checked. The highest
  patched version among the 17 critical and high `next` advisories is 15.5.28, so `next` ≥ 15.5.28
  should clear them all; re-run the audit to confirm (T-105).

  Pull request #1 (BRANCH): its `scripts/pipeline/baselines/audit.json` accepts all eight critical
  advisories (38 of its 115 entries are for `next`), though its stated reason is "essentially via
  expo/react-native". Once it is merged, the audit job turns green while these stay open, because
  the job then fails only on advisories missing from the baseline. That is a sound gate against new
  problems, as long as a green audit job is not read as "no critical vulnerability"; the `next`
  entries should leave the baseline with the upgrade.

- **Sync S-004 note (2026-11-12): fix present on a branch, verified there.** Pull request #3
  (`fix/next-15.5`, commit `5d36c6a`) upgrades `next` to 15.5.29 in the three web apps and
  `packages/ui`. Verified (RUN): the hosted audit of that branch (run 43154080538) lists no `next`
  advisory: 110 advisories instead of 151, 3 critical instead of 8, 51 high instead of 66. Format,
  typecheck, lint, unit tests and the build pass locally, and a 29-page browser comparison with
  `main`'s build shows no regression (`TESTING_AND_QUALITY_ASSURANCE.md` §5). Status stays Open:
  the fix is not on `main`, and what remains still fails the audit job:
  - API: `@fastify/middie` (critical, fixed in 9.3.2) and `proxy-addr` (critical, 2.0.8), plus
    `fastify`, `@nestjs/platform-fastify`, `find-my-way` and `@fastify/static` (high; Fastify 5
    and Nest 11 territory), `js-yaml` and `lodash` through `@nestjs/swagger`, and `zod` (fixed in
    version 4).
  - Expo apps: `shell-quote` (critical, 1.11.0), `node-forge` (8 high, 1.4.1; pull request #1
    forces 1.4.3), `undici`, `image-size`, `decode-uri-component`, `compression`.
  - `postcss` (2 high, 8.5.18): `next` 15.5.29 itself pins 8.4.31.
  - `brace-expansion` (6 high), through React Native's tooling, `@fastify/static` and the ESLint
    plugins of `packages/eslint-config`.
- **Sync S-008 note (2026-11-14), BRANCH:** pull request #3 is re-based on `main` as version
  0.20.3 (`69cd859`, after the merge `6b13d96`, which adds nothing of its own). Its audit baseline
  drops the 38 `next` entries pull request #1 had accepted (115 → 77 entries, counted in both
  files), so the audit job fails again if a `next` advisory returns. Next step: Fastify 5 and
  Nest 11, on their own pull request (T-105).
- **Sync S-012 note (2026-11-17), BRANCH + RUN:** the API step is done on a branch:
  `fix/api-nest11-fastify5` (`862ad24`, version 0.20.11, stacked on pull request #4) moves the API to
  NestJS 11.2.10 and Fastify 5.12.8 (with `@fastify/middie` 9.3.4, `@fastify/cors` 11, `@fastify/helmet`
  13, `@fastify/static` 10, `@nestjs/swagger` 11). `pnpm audit --prod`: 73 advisories → 36, critical
  3 → 1, and none left in the API's stack; the baseline drops the 36 entries that no longer exist,
  nothing new appears. NestJS 12 was not chosen: its packages are ESM-only and its tooling wants
  TypeScript 6, for the same Fastify. What remains is mostly the Expo tool chain, `postcss` through
  `next`, and `zod` (fixed only in version 4). Status stays Open until merged.
- **Sync S-013 note (2026-11-17), RUN:** both steps are on `main`: `next` 15.5.29 (pull request #3,
  merged as `f9a8f41`) and NestJS 11 / Fastify 5 (pull request #7, merged as `75db772`), whose tree
  is identical to the branch head that was verified. `pnpm audit --prod` on that lockfile: 36
  advisories, 1 critical, none in the API's stack. Open: the Expo tool chain, `postcss` through
  `next`, `zod` (fixed only in version 4).
- **Sync S-020 note (2026-11-18), RUN:** the baseline gains one entry on `main` (`97a9b77`, pull
  request #12): `GHSA-fc5q-39xc-vjpf|picomatch`, a high ReDoS advisory published on 2026-11-18. It
  comes only through Expo's CLI (`apps/courier`, `apps/mobile` → `expo` → `@expo/cli` → `picomatch`
  3.0.2; also 2.3.2 and 4.0.7), and no patched version exists yet (the advisory names none), so
  baselining it is the only option for now. Remove the entry once a fixed `picomatch` is published.
- **Sync S-021 re-check (2026-11-18), RUN:** `pnpm audit --prod` on `main` (`8ceb437`): 37
  advisories — 1 critical (`shell-quote`, Expo tooling), 18 high, 14 moderate, 4 low. The rest is
  mostly the Expo tool chain, plus `postcss` through `next` and `zod` (fixed only in version 4).
- **Sync S-064 note (2026-12-04), RUN:** 29 advisories were published after 2026-12-01 against `main`'s unchanged lock
  file: 65 in all (2 critical, 41 high), so the `pnpm audit` job would fail on any pull request. On
  `feat/refonte-ui-identite` (`0be864d`): 56 (1 critical, `shell-quote`; 35 high), none new to the baseline.
  - Fixed: `engine.io` 6.6.13 and `ws` 8.23.1, the two that run in the API ([`RT-02`](#rt-02)); `ws` 7.5.14 and 6.2.7,
    `cross-spawn` 7.1.2 (critical, Windows only), `terser` 5.51.4 and `node-forge` 1.4.4 in the tools. An override keeps
    `ws` 8 at 8.23 or later, because `engine.io-client` 6.6 still asks for `~8.21.0`.
  - Accepted in the baseline, with the reason in the file: 19 on `tar` and 1 on `minimatch`. `tar`'s fixes exist only in
    version 8, whose new interface the Expo SDK 53 command line cannot use (it pipes a download into `tar.extract()`);
    `tar` is at 7.5.24, the last 7.x, and only unpacks Expo's template on a developer's or build machine. The command
    line of Expo SDK 58 no longer uses `tar`. `minimatch`: only `minimatch.escape()` is affected, and none of the 18
    installed packages that use it or `glob` calls it.
  - Removed from the baseline: `picomatch` (S-020), no longer reported.
  - On `main` since PR #42 (`c054317`, 0.31.0), and on the server since 2026-12-04 _(sync S-065)_.
- **Sync S-066 note (2026-12-05), RUN:** three more advisories published overnight against the same lock file, so the audit
  job would fail again. `minimatch` 11.0.9, which the API reaches through `@fastify/static` (GHSA-3924-r96c-gp9w, low),
  moves to 11.0.10 in the same range (`105f052`); `tar` (GHSA-9239-v992-p74f, high) and `glob` (GHSA-c6wh-w8c3-cv3g,
  moderate) are fixed only in new major versions and come only with the Expo and React Native tools: accepted in the
  baseline with that reason. `pnpm check:audit`: 58 advisories, none new.

- **Sync S-077 note (2026-12-12), RUN:** five more advisories published since 2026-12-07 against the same lock file:
  `GHSA-5qxq-cgm8-6j7r` and `GHSA-343g-5v7x-x325` (`tar`, high — the Expo SDK 53 command line, fixed only in tar 8)
  and `GHSA-4x64-245j-54h4`, `GHSA-2xp8-p559-r942`, `GHSA-9j36-46c5-8qff` (`css-what`, moderate — through
  `react-native-svg` 15.11.2 in the courier app, which draws no SVG from CSS). Accepted by the user with their reason in
  the baseline (`db52a98`, on `feat/console-restaurant`, like 0.31.0 and 0.31.1); `check:audit` passes (63 advisories,
  all baselined). Goes away with the Expo upgrade.
- _(updated 2026-12-18, sync S-105)_ **New advisory against an unchanged lock file, RUN:** `GHSA-rfgr-cjwv-66j6`
  (`semver`, moderate, ReDoS in range parsing; fixed in 6.3.2 and 7.8.6) — `check:audit` went from 0 to 2 errors on
  `main`'s lock file. Fixed on our branch `feat/premier-chargement` (`cb813b2`): `pnpm.overrides` pins 6.3.2 and 7.8.6
  (6.3.1, 7.6.3, 7.8.1 and 7.8.5 were locked); `check:audit` 0 errors, `verify:fast` green. Open on `main` until merged.
- _(updated 2026-12-25, sync S-122)_ **Seven new advisories against an unchanged lock file, RUN (GitHub):** published
  after `main`'s weekly run of 2026-12-21 (its pnpm audit passed): `GHSA-r9w7-75q6-r884` (`cron-parser` via BullMQ,
  moderate) and six `domutils` advisories through `react-native-svg` in the courier app, the path of the `css-what`
  ones above (`GHSA-42h4-gpjh-8xhf`, `-5pwf-qwq7-cwxj`, `-67qx-9g9r-35qr`, `-f3vc-4w2g-4762`, `-pvqx-4ghw-x6gp`,
  `-qx47-vpjg-465w`; two high, four moderate). `check:audit` has 7 errors on `main`'s lock file (run `51663814239`,
  PR #81, plan only), so on every pull request. The owner's PR #80 (BRANCH, not merged; it contains #79, which pins
  `plist` 5.0.1 for `GHSA-rwwr-mcmf-whxp`) accepts the seven in the baseline with a reason and a review by 2027-01-05
  — an exception, not a fix — and requires Node `^20.19.0 || >=22.12.0`; all its checks pass. Open on `main`.
- _(updated 2026-12-26, sync S-123)_ **PR #80 merged on `main` (`50e7a1b`, 0.51.3, 2026-12-26), RUN (GitHub and
  local):** the seven advisories are accepted in the baseline with their reason until the review of 2027-01-05 — an
  exception, not a fix — and `plist` 5.0.1 came with it (PR #79, shown merged through #80). `main`'s CI and Security
  runs on `50e7a1b` and `97ac125` passed; locally, `pnpm check:audit` on our branch up to date with `main`
  (2026-12-26, 16:22 UTC): 69 advisories, all in the baseline, no error, no warning. Open.
- _(updated 2027-01-01, sync S-138)_ **New advisories again against an unchanged lock file, RUN (local):** `pnpm check:audit` on
  `main` (`6249b15`) ends with 36 errors (`tar`, `ws`, `glob`, `minimatch`, `js-yaml`, `ua-parser-js`), so every new pull
  request fails its « pnpm audit » job, as PR #96 does. The owner's PR #99 (BRANCH, 0.58.12, all its checks pass; it contains
  #97 and #98) updates what it can and accepts thirteen for now (eleven `tar`, two `glob`; `docs/adr/0002`), to review by
  2027-01-05 like the seven of 0.51.3. Most come with Expo SDK 53. `react-native-svg` 15.16.2, the newest, still asks for the
  old `css-select`: the six `domutils` advisories have no fix yet, with or without the Expo upgrade.
- _(updated 2027-01-01, sync S-143)_ **PR #99 merged on `main` (`c09496a`, with #97 and #98), RUN (GitHub):** the Security run passes on
  `c09496a`, `f6df42f` and `ec14d56`, so pull requests are no longer stopped by it. Thirteen more exceptions to review by 2027-01-05,
  with the seven of 0.51.3. Open.

### MOB-01

**Neither Expo app can be bundled; root build and CI fail** · Broken · Critical · RUN · Status: Open — bundling fixed, never run on a device (sync S-021)

- **Where:** `apps/mobile`, `apps/courier` (`package.json` `build` = `expo export`,
  `metro.config.js`); `.npmrc` (`node-linker=isolated`).
- **Observed:** `expo export` fails in both apps: `Unable to resolve module
regenerator-runtime/runtime` from `react-native`. Because `turbo run build` includes them,
  `pnpm build` exits 1 and aborts the web builds; this is the failing step of the CI `check` job.
  Built separately, API, worker, web, admin and restaurant all build.
- **Why it matters:** the courier app is the only courier interface, so no delivery can be carried
  out through the product. The customer mobile app is equally unavailable.
- **Fix:** make Metro resolve through pnpm's layout (monorepo-aware `metro.config.js` with
  `watchFolders`/`nodeModulesPaths`, or hoist the React Native tree for these two packages). Until
  then, take the two apps out of the default `build` task so CI reports the rest. Validate the real
  path (`eas build`) on a device.
- **Depends on:** nothing. A fix exists on the unmerged branch (not verified here).
- **Sync S-005 note (2026-11-12): fix present on a branch, verified there in CI.** Commit
  `c616695` on pull request #3 (the same lines as `a972a35` on pull request #1) stops
  `metro.config.js` from disabling Metro's hierarchical lookup, which hid each package's own
  dependencies under pnpm's isolated layout. On that branch the hosted `check` job now passes every
  step, Build included (run 43156964436), so both Expo apps export. Status stays Open: the fix is
  not on `main`, and neither app has been run on a device (T-210).
- **Sync S-006 note (2026-11-13), RUN on pull request #1's branch (`4c756e0`):** the courier app
  builds for the browser (`build:web`). Served locally, it logs in, shares its position, receives
  the offer, and completes pickup and delivery. Native builds were not tried.
- **Verify:** `expo export` succeeds for both; the app runs on an Android device against a staging API.
- **Sync S-009 note (2026-11-17), BRANCH:** `07f2539` declares `babel-preset-expo` in both Expo
  apps; the commit reports that the courier web app could not be bundled without it (pnpm installed
  it, Metro did not find it). Fix present, unverified by us: our local courier web export, built
  before this change, did bundle, so the failure seems to depend on how the install is laid out.
- **Sync S-021 re-check (2026-11-18), RUN:** both Expo apps bundle: CI's `pnpm build` (`expo export`
  for the mobile app, the courier's build) is green on `main` (`8ceb437`), and the courier's web
  export built locally on 2026-11-17. Neither app has run on an Android device: that half of Verify
  is still to do.
- **Sync S-145 re-check (2027-01-01), RUN:** the customer app still bundles for iOS and Android (`expo export`), and its sign-up and cart
  screens render in Chrome from a throwaway web copy with a fake server. Still no device.
- **Sync S-025 note (2026-11-18), RUN:** `turbo run build` for `@djafat/mobile` and `@djafat/courier` succeeded
  locally (`expo export`: "Exported: dist" for both), so their 2026-11-06 entries in `known-failures.json`
  ("Metro cannot resolve `invariant`") were stale; removed on `fix/mobile-typed-routes` (0.21.8).
- _(updated 2027-01-01, sync S-138)_ **Before an Android build (plan F-50, A-11), CODE and the publisher's page:** no `eas.json`
  in the repository, both apps still at version `0.0.0`. They target Android 15 (`targetSdk` 35, React Native 0.79.2, no
  override); Google Play has asked new apps for Android 16 (API 36) since 2026-08-31
  ([Google](https://developer.android.com/google/play/requirements/target-sdk)). An APK file and the web version are not
  concerned.

---

## High

### PAY-04

**Paid orders that are rejected, cancelled or failed are never refunded or reversed** · Not Implemented · High · LIVE · Status: Resolved on `main` (pull request #19, merged as `c1ea1e5` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/order-cancel-refund` (version 0.22.0), verified there (sync S-027)

- **Where:** orders, payments, deliveries, ledger. `orders.service.ts` `rejectOrder`,
  `onDeliveryCancelled`, `onDeliveryFailed`; `payments.service.ts` (refund is admin-only and manual);
  `refund-entries.ts`.
- **Observed:** a paid order rejected by the restaurant ended as order `rejected`, payment
  `succeeded`, zero refunds, and the rejecting restaurant's pending balance still credited with its
  share. Nothing in the code refunds or reverses on any terminal failure.
- **Why it matters:** the customer's money is kept for food that will not arrive. The ledger keeps
  recognising commission and restaurant/courier payables for an order that did not happen. A manual
  refund (once `PAY-03` is fixed) debits DJAFAT's revenue only and leaves the payables in place.
- **Fix:** define the policy (who bears what, per failure point), then post a reversing ledger group
  and a provider refund automatically when a paid order reaches `rejected`/`cancelled`/failed-before-pickup.
- **Depends on:** `PAY-03`, `ARCH-01`; a business decision.
- **Verify:** reject a paid order → refund created, payables back to zero, ledger balanced.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged on `main`: `rejectOrder`,
  `onDeliveryCancelled` and `onDeliveryFailed` issue no refund or reversal, and no listener reacts
  to a rejected or cancelled paid order.
- **Sync S-027 (2026-11-18), RUN, branch `fix/order-cancel-refund`:** `payments` reacts to `order.cancelled`
  (also emitted for a rejection), in process and from the durable stream. An open payment is cancelled; a
  paid one gets one automatic refund. Policy applied (`docs/37`; the API design in `docs/07` already said
  "refund auto si payé"): before the kitchen started, the accrual is reversed (restaurant, courier pool and
  commission back to zero, the customer owed the amount in `REFUNDS_PAYABLE`, DJAFAT bears the PSP fee);
  after, DJAFAT absorbs the refund (the documented rule). Merchant wallets (no refund API) leave the refund
  `pending` in `GET /v1/admin/refunds`; `POST /v1/admin/refunds/:id/complete` records the hand transfer.
  Integration (real PostgreSQL): customer cancel, restaurant reject, admin cancel after preparation,
  hand-completed refund and a relayed event delivered twice; ledger balanced, payables at zero where
  expected. A delivery that fails after pickup still has no order-side reaction (unchanged).
- **Sync S-034 (2026-11-18), merges:** Merged at the user's request with the refund split of `docs/37` (before cooking: accrual reversed; after: DJAFAT absorbs); DJAFAT can still change it.
- _(updated 2026-12-25, sync S-122)_ **Plan, BRANCH (the owner's PR #81, not merged):** the failure after pickup noted
  above is now plan B-88, a launch blocker (P0): a delivery failed or cancelled after pickup leaves the order stuck and
  a prepaid order unrefunded; its support screen is plan F-84. Code unchanged on `main`.

### PAY-05

**An unauthenticated request can make a genuine payment webhook be ignored** · Broken · High · LIVE · Status: Resolved on `main` (pull request #4, merged into `main` as `44ae073` on 2026-11-17, sync S-013; `main`'s code is identical to the verified branch head); fix on `fix/audit-blockers` (`2319186`, version 0.20.9, pull request #4), verified there (sync S-010)

- **Where:** `payments.service.ts` `handleWebhook` (insert at L179–184, signature check at L191–201). Table `webhook_events`.
- **Observed:** a request with an invalid signature and event id `X` got 401 but its row was
  stored. The genuine, correctly signed webhook with the same id then answered
  `{"status":"duplicate"}` and the payment stayed `pending`.
- **Why it matters:** an attacker who can guess or observe event ids blocks payment confirmation,
  and anyone can fill the table. With a real provider this is a direct revenue and support problem.
- **Fix:** verify the signature first; store nothing for an unauthenticated request (or store it
  under a key that cannot collide). Already implemented on `fix/payment-reliability-backlog`.
- **Depends on:** nothing.
- **Verify:** repeat the two requests; the second must process the payment.
- **Sync S-010 note (2026-11-17), BRANCH + RUN:** the signature is now checked before the
  `webhook_events` row is written; a rejected request leaves nothing and is only logged (`2319186`,
  version 0.20.9, pull request #4: the owner's `6cf7c9b` re-applied on `main`'s code). Verified:
  the two requests above replayed on real PostgreSQL (`webhook-forgery.int.spec.ts`): the forgery
  gets 401 and leaves no row, the genuine webhook then answers `ok`, the payment succeeds, the
  order is placed, and a replay answers `duplicate`. That test and three unit tests fail on the
  previous code; integration suite 95/95 on a fresh database. The unit tests also showed that,
  before the fix, every later forgery carrying the same id got HTTP 200 `duplicate`, not 401.
  `docs/24-bloc-5-payment.md`, which described the stored `ignored` row as the rule, is updated.

### PAY-06

**No payout flow: restaurant and courier balances can never be paid out** · Not Implemented · High · LIVE · Status: Open — couriers covered (FEAT-014), restaurants not (sync S-021)

- **Where:** ledger, payments. `settlements.service.ts` exists; there is no payout table, endpoint or job
  (`QUEUES.payouts` is declared and unused).
- **Observed:** after a delivered order the restaurant shows 8 800 XAF available and the courier
  1 000 XAF; `DJAFAT_BANK` stays 0. No endpoint moves an available balance out.
- **Why it matters:** partners cannot be paid through the system; reconciliation would be manual and off-ledger.
- **Fix:** design payouts (schedule, method, approval, ledger entries), then implement request →
  approval → execution → ledger posting.
- **Depends on:** `PAY-07`, `ADM-01`.
- **Verify:** payout reduces `available`, credits bank/provider clearing, balances.
- **Sync S-021 re-check (2026-11-18), CODE:** partly addressed on `main`: courier payouts exist
  (FEAT-014: `courier_payouts` table, service and endpoints, the cash a courier owes settled first,
  unit-tested). Restaurant balances are still settled only by recording a settlement by hand. Not
  run.

### PAY-07

**No real payment provider (Airtel / Moov)** · Not Implemented · High · CODE · Status: Blocked (external) — manual merchant-wallet flow in place, no provider API (sync S-021)

- **Where:** `payments.module.ts` registers `cash` and `mock` only; seed rows `airtel_money`, `moov_money` are inactive.
- **Why it matters:** together with `PAY-02`, there is no legitimate payment method.
- **Fix:** obtain provider access, implement a `PaymentProvider` adapter, a reconciliation job for
  pending payments (`QUEUES.paymentsReconcile` is unused), and asynchronous refund handling.
- **Depends on:** provider contract and sandbox (condition H1 in `docs/16`).
- **Verify:** sandbox payment end to end, including a late webhook and a timeout.
- **Sync S-021 re-check (2026-11-18), CODE:** partly addressed: merchant-wallet payments (FEAT-009:
  the customer transfers to DJAFAT's Airtel, Tigo or Moov number, matched by a receipt or, FEAT-016,
  by the merchant phone's SMS). No provider API yet (FEAT-019 waits for access).
- **Sync S-030 (2026-11-18), DOC:** checklist for the merchant accounts, the dedicated phones and the
  one setting to change (`MOBILE_MONEY_WALLETS`): `docs/39-comptes-externes.md` §2.

### ARCH-01

**Cross-module business reactions are fire-and-forget, in-process** · Needs Improvement · High · CODE · Status: Open

- **Where:** `orders.service.ts` `@OnEvent('payment.succeeded' | 'delivery.*')`;
  `deliveries.service.ts` `@OnEvent('order.ready')`; `payments.service.ts` `@OnEvent('delivery.delivered')`;
  emitters call `EventEmitter2.emit` after commit.
- **Observed (code):** the durable chain outbox → worker → Redis stream → `DomainEventsConsumer`
  re-emits only `domain-event.relayed`, consumed by realtime and notifications. The reactions that
  change business state use the in-process bus, which is at-most-once and not retried.
  `markPlacedFromPayment` also writes its three rows without a transaction.
- **Why it matters:** a crash, deploy or handler error at the wrong moment leaves a payment
  succeeded with its order unplaced (which the expiry job then expires), an order `ready` with no
  delivery, or a delivery done with its order open. Nothing detects or repairs these.
- **Fix:** drive the reactions from the durable stream (idempotent handlers keyed by outbox id), or
  add reconciliation jobs for each pair. Make each handler one transaction.
- **Depends on:** nothing; larger change — plan it.
- **Verify:** kill the API between commit and reaction in a test; state converges after restart.
  Not reproduced live (timing-dependent); established by reading every emitter and listener.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: 17 in-process `emit` calls and 16
  `@OnEvent` listeners in `apps/api`, no outbox relay for these reactions.
- _(updated 2026-12-25, sync S-122)_ **Plan, BRANCH (PR #81, not merged):** the CTO review of 2026-12-23 makes this
  finding plan B-91 (P1, P0 as soon as a prepaid payment method opens — rule 8: « an event emitted in memory is not
  durable processing »). The owner's PR #61 adds one more in-memory reaction (`payment.door_claimed`), to be made
  durable before it merges. Code unchanged on `main`.

### ORD-01

**Nobody can cancel an order** · Not Implemented · High · LIVE · Status: Resolved on `main` (pull request #19, merged as `c1ea1e5` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/order-cancel-refund` (version 0.22.0), verified there (sync S-027)

- **Where:** `orders.controller.ts` (routes: create, list, mine, get, confirm, ready, reject).
  The state machine defines `customer_cancel`, `cancel_before_preparing` and `admin_force_cancel`.
- **Observed:** `POST /v1/orders/:id/cancel` → 404. A customer can only cancel the _delivery_, which
  exists from `ready` onwards; an admin has no order action at all.
- **Fix:** add customer cancel (before preparation) and admin force-cancel, both wired to `PAY-04`.
- **Depends on:** `PAY-04`.
- **Verify:** cancel from each allowed status; refused from the others; refund issued when paid.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: no cancel route in `orders.controller.ts`,
  and nothing calls the state machine's cancel transitions.
- **Sync S-027 (2026-11-18), RUN, branch `fix/order-cancel-refund`:** `POST /v1/orders/:id/cancel` (the
  customer: `awaiting_payment`, `placed`, `confirmed`; 409 after, 404 for someone else's order) and
  `POST /v1/admin/orders/:id/cancel` (admin/super_admin, step-up, reason; up to `courier_assigned`; the
  delivery is cancelled and the courier released), both as designed in `docs/07`. A cancel button in the
  web order page and the mobile order screen (not tried in a browser or on a device). No console screen
  for the admin cancel yet (`ADM-03`).

### ORD-02

**A paid order the restaurant ignores stays `placed` forever** · Not Implemented · High · LIVE · Status: Resolved on `main` (pull request #19, merged as `c1ea1e5` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/order-cancel-refund` (version 0.22.0), verified there (sync S-027)

- **Where:** worker (no job); `order-expiry.processor.ts` handles `awaiting_payment` only.
- **Observed:** a paid order sat in "Nouvelles" for 4 h 42 during the audit with no escalation.
  Listed as accepted debt in `docs/36` §6.3.
- **Fix:** confirmation deadline in `platform_settings`; a job that cancels and refunds, and
  notifies the customer and operations.
- **Depends on:** `PAY-04`, `ORD-01`.
- **Verify:** unconfirmed paid order is cancelled and refunded after the deadline.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: the worker's `order-expiry` still handles
  `awaiting_payment` only.
- **Sync S-027 (2026-11-18), RUN, branch `fix/order-cancel-refund`:** worker job
  `order-confirmation-timeout` (every 30 s) cancels `placed` orders older than
  `platform_settings['order_confirmation_timeout_seconds']`, default 900 s (a proposal for DJAFAT to
  confirm), as the system transition `confirmation_timeout`; the relayed `order.cancelled` makes the API
  refund and notify the customer. The built job, run against the test database, cancelled a 20-minute-old
  order with its history row and event. Operations are not alerted beyond the order list.
- **Sync S-034 (2026-11-18), merges:** Not run end to end: the worker, Redis stream and API chain in one go (each half verified). The 15-minute default is a setting.

### FE-02

**No token refresh anywhere: every session ends after 15 minutes** · Partially Completed · High · CODE · Status: Resolved on `main` — the browser part of Verify run on 2026-12-13 (sync S-094, below); earlier: fix merged into `main` (pull request #20, `e78a6d8`, sync S-034); fix verified on `fix/token-refresh` (version 0.22.1), verified there (sync S-028)

- **Where:** `apps/*/src/lib/auth-storage.ts`, `apps/courier|mobile/lib/auth-*`; `packages/sdk/src/http.ts`.
- **Observed (code):** all five apps store the refresh token and never use it; on 401 the pages
  redirect to login. Access tokens last 900 s. The realtime gateway also disconnects sockets whose
  token expired.
- **Why it matters:** a kitchen board or a courier on the road is logged out four times an hour.
- **Fix:** refresh-on-401 with a single in-flight refresh in the SDK, reconnecting the socket with
  the new token. An implementation exists on the unmerged branch.
- **Depends on:** `SDK-01`.
- **Verify:** keep a board open for 20 minutes; no redirect, events keep arriving.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: no refresh call in the SDK or in any app.
- **Sync S-028 (2026-11-18), RUN, branch `fix/token-refresh`:** the SDK renews on a 401 to a request made
  with the stored token: one renewal at a time (concurrent 401s share it), the rotated pair stored by the
  app, the request retried once; a refused renewal (401/403) clears the session, a network error keeps it.
  The three web apps renew one tab at a time (Web Locks), since two tabs presenting the same refresh token
  would trip reuse detection; the Expo apps keep the tokens in memory and SecureStore. The socket hooks read
  the token at each connection and, after the server closes a socket for an expired token (socket.io never
  reconnects after that), renew and reconnect, at most once a minute. Live check against the real API with
  4-second tokens (built SDK, real socket.io client): an expired token is renewed once, six parallel calls
  share one renewal, the server closed the socket on expiry and it reconnected with a renewed token. Not run:
  the React hooks themselves in a browser or on a device. The "implementation on the unmerged branch" this
  finding mentioned no longer exists (that branch was merged; no refresh code was on `main`).
- **Sync S-034 (2026-11-18), merges:** Merged as #20 (`e78a6d8`): the SDK renewal and the socket reconnection were verified live against the API; the React hooks themselves were not run in a browser, so the 20-minute browser session of Verify is still to do.

- **Sync S-094 (2026-12-13), RUN — Verify done in browsers:** production builds of `main` (`c28705d`) against a private API
  (`JWT_ACCESS_TTL_SECONDS=900`), headless Chrome, four apps opened together and left 18 minutes: the restaurant board,
  the admin console, the courier web app, a customer's order page. Each renewed its session at about 14.4 min
  (`/auth/refresh` 200 after a 401) without going to its sign-in page, and its realtime socket closed and reopened.
  After the renewal: an order placed at 17.5 min appeared on the board; the order page switched live to « Commande
  annulée » (cancelled by the server 14 s after the renewal); the admin's « Commandes » read the new order. The
  courier's offer screen was confirmed in a second run with 60 s tokens: renewal at 62 s, the full-screen offer
  (« Accepter ») 2 s after the order was marked ready. Plan F-02.

### FE-03

**The customer cannot see the delivery code in any app** · Not Implemented · High · CODE · Status: Resolved on `main` (pull request #4, merged into `main` as `44ae073` on 2026-11-17, sync S-013; `main`'s code is identical to the verified branch head); fix on `fix/audit-blockers` (`70cfd3b`, version 0.20.7, pull request #4), verified there in a browser (sync S-008; numbered 0.20.5 until S-010)

- **Where:** `GET /v1/deliveries/:id/code` exists and works (LIVE); no SDK binding, no screen in web or mobile.
- **Why it matters:** the courier must enter the code to complete a delivery. Without it the only exit is "failed".
- **Fix:** SDK binding and a prominent code on the order page once the order is picked up.
- **Depends on:** `FE-01`.
- **Verify:** browser test shows the code after pickup; it disappears after delivery.
- **Sync S-006 note (2026-11-13), RUN on pull request #1's branch (`4c756e0`): still open there.**
  During a full delivery the customer's order page only said "Préparez votre code de livraison" and
  never showed the code. No message carried it either: the mock SMS store held only the login code,
  and the notifications were `order.confirmed` and `order.delivered`. `GET /v1/deliveries/:id/code`
  returns it to the customer (HTTP 200), but no screen calls it, on the web or in the mobile app.
  The courier app refuses a delivery without the right code, so a real delivery cannot be completed
  from the screens alone; the test run fetched the code through the API.
- **Sync S-008 note (2026-11-14), BRANCH + RUN:** order tracking now returns the delivery's id,
  the SDK reads `GET /v1/deliveries/:id/code`, and both customer apps show « Votre code de
  livraison » from pickup to handover, refreshed every 10 s (`70cfd3b`, version 0.20.5, pull
  request #4). Verified on an isolated database: unit tests (API, SDK), integration suite 94/94,
  and a browser journey: no code before pickup, a 4-digit code after it, the courier confirms
  with that code, the order is delivered, the code is gone. Hosted CI, Windows and Security
  checks green on that push. The mobile screen was type-checked and linted, not run on a device.

### TEST-01

**The API integration suite (93 tests) cannot run** · Broken · High · RUN · Status: Resolved on `main` (`46d8cae`, sync S-007: hosted `integration` job green on the push; 94/94 locally on a fresh database with the new refund test)

- **Where:** `apps/api/test/*.int.spec.ts`, `apps/api/test/vitest.int.config.ts`, `.github/workflows/ci.yml`.
- **Observed:** with the environment the CI job declares: `ConfigValidationError …
REFRESH_TOKEN_HASH_SECRET: Required`. With the secrets supplied: `TypeError: Cannot read
properties of undefined (reading 'get')` in `new RedisService(undefined)` — Vitest's esbuild does
  not emit decorator metadata, so Nest injects nothing. Both runs: 8 files failed, 93 tests skipped.
  In CI the job fails even earlier, at the seed step.
- **Why it matters:** no HTTP-level or database-level behaviour is checked automatically.
- **Fix:** transpile the integration tests with SWC (decorator metadata on), provide test secrets in
  the workflow, build workspace packages before seeding. All three exist on the unmerged branches.
- **Sync S-001 note (2026-11-11), branch only:** commit `ef13704` also resets the OTP rate-limit keys
  and opens the fixture restaurant all day before each test, removing two causes of order- and
  time-dependent failures. The branch reports 92 of 93 tests passing (walking-skeleton still red).
  On the branch: fix present, unverified (BRANCH). On `main`: unchanged, Open.
- **Depends on:** nothing.
- **Verify:** `pnpm --filter @djafat/api test:int` green locally and in CI.
- **Sync S-006 note (2026-11-13), RUN (hosted pipeline), branch only:** on `4c756e0`, pull request
  #1's `integration` job passes (run 43212219986). The commit reports 93/93 on a fresh local
  database; that was not re-run here.

### TEST-02

**No automated test runs the application's SQL or the UI** · Needs Improvement · High · RUN · Status: Open — SQL covered, UI not (sync S-021)

- **Where:** `apps/api/src/modules/*/*-test-support.ts` (≈2 000 lines of in-memory Prisma fakes);
  `apps/web` and `apps/admin` have no tests.
- **Observed:** all 1 146 unit tests pass, yet `SDK-01`, `PAY-03`, `PAY-01` and `PAY-02` were found
  within hours of running the real thing. The services rely heavily on raw SQL that the fakes
  imitate rather than execute.
- **Fix:** a small real-database suite for the money and dispatch paths; a browser suite (Playwright)
  for the three critical journeys; run both in CI.
- **Depends on:** `TEST-01`.
- **Verify:** the suites fail when the corresponding bug is reintroduced.
- **Sync S-021 re-check (2026-11-18), RUN:** partly addressed: the integration suite (97 tests on
  real PostgreSQL and Redis) runs the application's SQL in CI on every pull request. The UI is still
  barely tested — test files per app: web 1, admin 0, restaurant 3, courier 3, mobile 2.
- _(updated 2026-12-13, sync S-101)_ **Browser suite, RUN locally, on our local branch `feat/parcours-navigateur`
  (`516c25e`, FEAT-037, 0.44.0), not pushed:** `pnpm test:e2e` builds and starts the API, the worker, the site, both
  consoles and the courier web app against a test database, then Playwright (Chrome) plays a cash order from the site to
  « Livrée » (restaurant accepts and marks ready, the courier accepts, picks up and delivers with the customer's code)
  and an admin's cancel with reason and six-digit code. Passed 5 runs in a row on fresh databases. A CI job runs it on
  every pull request that touches code — not yet run on GitHub. Not covered yet: mobile money, phone orders, the mobile
  app. The fix is complete once the CI job has passed on `main`.
- _(updated 2026-12-13, sync S-103)_ **On `main`:** PR #66 merged as `b1f49ea` (0.44.1); the CI job « parcours dans un
  navigateur (e2e) » passed on its first hosted run (`49154819301`). The UI is now checked end to end for the order
  journey and an admin cancel; other journeys and the mobile app still are not.
- _(updated 2027-01-01, sync S-138)_ **RUN:** the 79 browser tests pass locally on 0.57.0 (2026-12-28), and their CI job on
  `main` at `6249b15`. Left: the **Verify** step, a bug put back on purpose to see the suites fail.

### CI-01

**Every CI workflow on `main` is red** · Broken · High · RUN · Status: Resolved on `main` (`46d8cae`, sync S-007: CI and Security both green on the push; the weekly scan of other branches and the allowlist stay with T-109)

- **Where:** `.github/workflows/ci.yml`, `.github/workflows/security.yml`.
- **Observed (GitHub, head `d1439c6`):** `check` fails at **Build** (`MOB-01`); `integration` fails
  at **Seed**; `gitleaks` reports leaks; `pnpm audit` fails (`DEP-01`). A local gitleaks scan of all
  109 commits on all refs found five hits, all test fixtures — two of them on `main`, in
  `packages/config/src/env.spec.ts`. No real secret was found.
- **Why it matters:** a permanently red pipeline stops signalling anything, and a real leak would be lost in the noise.
- **Fix:** resolve `MOB-01`/`TEST-01`/`DEP-01`; allowlist the two test fixtures in `.gitleaks.toml`;
  make green CI a merge requirement.
- **Depends on:** `MOB-01`, `TEST-01`, `DEP-01`.
- **Verify:** both workflows green on `main`.
- **Sync S-003 note (2026-11-11), RUN (hosted pipeline):**
  - On pull requests the `gitleaks` job stopped before scanning ("GITHUB_TOKEN is now required to
    scan pull requests"): the workflow passes no token, so pull requests went unscanned. Pull
    request #1 fixes this (commits `6d04e4e`, `397ca6b`: the run's token, with read-only
    `contents` and `pull-requests` permissions); commit `281c323` copies the same lines to pull
    request #2, and the two merge without a conflict in that file (merge test RUN). The check now
    passes on both (pull request #2: run 43046807317, gitleaks 8.24.3, 4 commits, no leaks).
  - The weekly scan reads every branch, not only `main`. Its last run (2026-11-09) flagged four
    test values: the two `env.spec.ts` fixtures on `main`, and two throwaway CI keys
    (`MFA_ENCRYPTION_KEY`, `DELIVERY_CODE_ENCRYPTION_KEY`) that commit `a68934d` adds to `ci.yml`
    on `fix/payment-reliability-backlog`, labelled as such there. The allowlist must cover all four.
    Locally, gitleaks 8.30.1 also flags one line of `apps/web/src/lib/offline-order.ts` on
    `claude/compassionate-franklin-k23vcj`; the pipeline's 8.24.3 does not.
  - The three other checks fail on pull request #2 at the same steps as on `main`: `check` at
    Build (`MOB-01`), `integration` at Seed, `pnpm audit` (`DEP-01`). On pull request #1 (head
    `804176f`) only `integration` fails.
  - The local pre-push scan does not make up for any of this: it reads nothing (`CI-02`).
- **Sync S-004 note (2026-11-12), RUN (hosted pipeline):** pull request #3 (`fix/next-15.5`) shows
  the same picture. Its gitleaks job failed for want of the token until commit `480ec14` copied the
  fix of pull requests #1 and #2; it now passes (run 43154793991, 2 commits, no leaks). `check`
  still fails at Build (`MOB-01`) after format, typecheck, lint and unit tests pass, `integration`
  at Seed, and `pnpm audit` on the advisories left outside `next` (`DEP-01`).
- **Sync S-005 note (2026-11-12), RUN (hosted pipeline):** on pull request #3, commit `6cbbad4`
  builds the API's workspace packages before seeding (the same step as pull request #1), and
  `c616695` fixes the Expo bundling (`MOB-01`). Run 43156964436: `check` passes; `integration` now
  gets past Seed and fails at Integration tests (`TEST-01`); `pnpm audit` still fails (`DEP-01`);
  gitleaks passes. Merging pull requests #1 and #3 now also conflicts in `ci.yml`: both add the
  build step, and pull request #1 adds a throwaway-secrets step next to it, so take pull request
  #1's file.

### OPS-01

**`pnpm infra:up` fails on a fresh machine and on ARM64** · Broken · High · RUN · Status: Open

- **Where:** `infra/docker-compose.yml` (`minio/minio:RELEASE.2024-12-18…`, `postgis/postgis:16-3.5`).
- **Observed:** the MinIO image cannot be pulled (`repository does not exist`), which aborts the
  whole `up`. Without MinIO, the PostGIS image fails on Apple Silicon (`no matching manifest for
linux/arm64`). The stack started only with MinIO skipped and PostgreSQL forced to `linux/amd64`.
  The compose file also publishes 5432, which collides with a locally installed PostgreSQL.
- **Why it matters:** the first command in the README does not work for a new developer.
- **Fix:** replace or remove the MinIO service (nothing uses it — `STOR-01`); use a multi-arch
  PostGIS image or declare `platform`; make the host port configurable.
- **Depends on:** nothing.
- **Verify:** on a clean machine, `pnpm infra:up && pnpm db:migrate && pnpm db:seed` succeeds on amd64 and arm64.
- **Sync S-001 note (2026-11-11), branch only:** the branch's **production** stack now picks a
  community multi-arch PostGIS image on ARM servers; its **development** compose file is unchanged,
  and its new local guide (`docs/TRAVAILLER-EN-LOCAL.md`) still starts with `pnpm infra:up`. Open.
- **Sync S-014 note (2026-11-17), CLAIM:** the owner's roadmap (`cabf058`, branch
  `feat/welcome-greeting`) says the `quay.io/minio/minio` image can no longer be downloaded (registry
  locked in mid-November), even locally; the local guide's troubleshooting already starts the stack
  without MinIO. Not checked by us.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged in `infra/docker-compose.yml`:
  `postgis/postgis:16-3.5` has no ARM64 image and MinIO is pinned to `RELEASE.2024-12-18…` (which
  the owner reports can no longer be pulled). Not re-run on a clean machine.
- **Sync S-047 note (2026-11-23), CLAIM:** a teammate re-tested the MinIO image on quay.io **and** Docker Hub:
  still refused (roadmap 0.24.5, `93252b8`). FEAT-022 (local branch) keeps photos on the server disk instead
  (FEAT-022-Q01), so photos no longer wait for MinIO; the development compose file is unchanged. Open.

### OPS-02

**No deployment path, supervision, backups or monitoring** · Not Implemented · High · CODE · Status: Open (partly addressed) — deployed with backups; monitoring and the weekly restore check installed on the server on 2027-01-01 according to the owner (`5255122`, not merged, not checked by us); alerts set there too and an outside check written, not merged (PR #106); nobody subscribed to the alerts yet _(updated 2027-01-01, sync S-150)_

- **Where:** `infra/deploy/.gitkeep` only; two Dockerfiles (API, worker) and none for the web apps.
- **Observed (code):** no production compose or infrastructure code, no TLS or reverse proxy, no
  backup or restore procedure, no process supervision (a dead worker went unnoticed for 26 hours
  during the pilot — `docs/36`), no alerting. See also `OBS-01`.
  The two existing Dockerfiles were not built; their runtime stage omits each app's own
  `node_modules`, which pnpm's isolated layout relies on, so the images may not start (Needs Verification).
- **Fix:** define the target (one server or managed services), then deliver compose/IaC, TLS,
  backups with a tested restore, restart policies and health checks, and a runbook. A one-server
  stack exists on the unmerged branch (not reviewed in depth).
- **Depends on:** hosting decision (condition H2 in `docs/16`).
- **Verify:** a staging deployment from a clean host following the runbook; a restore drill.
- **Sync S-001 note (2026-11-11), branch only:** the branch adds `infra/deploy/install.sh`, a
  one-command install for a single server (target: Oracle Cloud "Always Free", ARM). It installs
  Docker by piping `get.docker.com` to `sudo sh`, opens ports 80/443, pulls the code, generates the
  secrets file once and starts the stack. Points to check when it is run: the ARM PostGIS image is a
  community build referenced by tag, not digest; there is still no monitoring or alerting (the
  branch's roadmap lists it as to do); a live server lacks reference data ([`OPS-05`](#ops-05)).
  Partly addressed on the branch, unverified.
- **Sync S-009 note (2026-11-17), LIVE:** the one-server stack is deployed. The roadmap of 0.20.3
  reports the demo online since 2026-11-16 (Oracle Cloud, HTTPS on six addresses, checked from
  outside); on 2026-11-17 `djafat.com`, `api.djafat.com/v1/health` and the `admin.`, `resto.` and
  `livreur.` addresses answered HTTP 200 (status codes only, nothing else requested). The server
  runs in production mode with demo data, and its test SMS inbox is bound to the server's own
  localhost (`docker-compose.prod.yml`), so login codes cannot be read from outside. The stack has
  a backup service; monitoring, alerting and a restore drill are still not reported. Open, partly
  addressed.
- **Sync S-014 note (2026-11-17), CLAIM:** per the owner's roadmap (`cabf058`), the demo server is an
  Oracle Cloud **free trial** on x86 (the ARM "Always Free" offer was unavailable), so its life is
  limited unless migrated or paid; and object storage (photos) is blocked by the MinIO image above.
  Not checked by us.
- **Sync S-015 note (2026-11-17), RUN: shutdown.** On `main` since 0.20.11 the API exits about 2 s
  after SIGTERM (Prisma's disconnect is bounded, see S-012). Correction to S-012, which said NestJS
  10 was not affected: an old API process (NestJS 10, code of `4c756e0`) that had run for three days
  on the user's machine ignored SIGTERM for 10 s and had to be force-stopped. A deployment should
  still give the API a stop timeout and check that it exits; the cause in that old process was not
  investigated.
- **Sync S-021 re-check (2026-11-18), LIVE + CODE:** partly addressed: the one-server stack runs the
  demo (`djafat.com` and the API's health answered 200 today), with restart policies, a health check
  and a backup service (`infra/deploy/docker-compose.prod.yml`). Missing: monitoring and alerting, a
  restore drill, and a plan for the end of the trial server.
- **Sync S-030 (2026-11-18), RUN (locally), branch `fix/ops-monitoring`:** `healthcheck.sh` (sites, API,
  containers, disk, backup age, last restore check; alerts an ntfy topic only on a state change, plus a
  6-hour reminder) and `restore-check.sh` (restores the newest dump into a scratch database, checks
  migrations, users, ledger balance and PostGIS, drops it). Restore drill on a real dump of the test
  database (same PostgreSQL 16 + PostGIS 3.5 image): the guide's `pg_restore --clean` and a restore into
  an empty database both gave every table its original row count, a balanced ledger, 39 migrations, and
  Prisma "up to date". Health check tested against a fake ntfy receiver and simulated failures. Not done:
  installing the cron jobs on the server, an off-server backup copy. End of the trial server: see `OPS-06`.
- **Sync S-034 (2026-11-18), merges:** The scripts are on `main` since #22 (`3e92261`); installing the cron jobs on the server and an off-server backup copy are still to do. The end of the trial server is `OPS-06`.
- **Sync S-048 note (2026-11-24), CODE, branch only (FEAT-022, PR to come):** the nightly backup also
  archives the photos volume (under a temporary name, then renamed) and reports a missing volume;
  `restore-check.sh` fails when a photo referenced by the restored database is missing from the archive of
  the same night. Syntax-checked only; not run on the server. Status unchanged.
- **Sync S-147 note (2027-01-01), CLAIM, branch `docs/b-02-surveillance-installee` (`5255122`):** on the live server, `healthcheck.sh` runs
  every 5 minutes and `restore-check.sh` every Monday at 09:30 UTC (`crontab` of `ubuntu`, log lines quoted); neither had ever run there
  before. The first restore check of a production backup passed: 43 migrations, 13 accounts, a balanced ledger, no photo missing. Left:
  `ALERT_NTFY_URL` (without it the script only writes a log), an outside check, a timed full restore on a blank host (plan B-89). Not
  checked by us.
- **Sync S-150 note (2027-01-01), BRANCH and CLAIM, `fix/b-02-sonde-externe-et-alertes` (`068a9a5`, PR #106):** a GitHub workflow asks the
  API and the four sites every 10 minutes and e-mails a failure (read, never run: GitHub schedules only what is on `main`); on the
  server, `ALERT_NTFY_URL` is set and a simulated failure sent its alert. Left: a phone subscribed to the topic, a full restore timed
  on a blank host (B-89). The probe would take about 4,300 GitHub minutes a month if the repository became private again.

### SEC-02

**The only seed creates a super_admin on a known phone number** · Needs Improvement · High · LIVE · Status: Resolved on `main` (pull request #24, merged as `afaa7c2` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/live-bootstrap` (version 0.23.4), verified there (sync S-033)

- **Where:** `apps/api/prisma/seed.ts` (fixtures at L372–428 alongside roles, permissions, settings, ledger accounts).
- **Observed:** `pnpm db:seed` is the only way to create the roles, the 21 permissions and the chart
  of accounts the API needs — and the same run creates eight test users, including `admin` and
  `super_admin`, five test restaurants and enables the mock payment provider.
- **Why it matters:** seeding production as documented hands super_admin to whoever holds a
  published phone number, and turns on fake payments.
- **Fix:** split into a reference-data bootstrap (safe everywhere) and development fixtures (refused
  in production); add a documented one-off command to create the first super_admin.
- **Depends on:** nothing.
- **Verify:** the bootstrap on an empty database yields no users and no enabled mock provider.
- **Sync S-001 note (2026-11-11), branch only:** the branch's server stack runs the seed in demo mode
  only, and its seed still creates the eight fixture accounts unconditionally (`seed.ts` L477–533).
  The consequence for a live server is [`OPS-05`](#ops-05).
- **Sync S-009 note (2026-11-17), CODE:** the live demo runs this seed (`SEED_DEMO=1`), so its
  super-admin exists on the known number. Its login codes only reach the test inbox bound to the
  server's localhost, so the number cannot be used from outside; anyone with a shell on the server
  can. With `MODE=live` the seed does not run ([`OPS-05`](#ops-05)).
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: the seed creates its fixture accounts, the
  `super_admin` among them, unconditionally; the live demo runs it.
- **Sync S-033 (2026-11-18), RUN, branch `fix/live-bootstrap`:** the seed is split. `prisma/reference-data.ts`
  holds what every database needs (market, landmarks, roles, permissions, payment providers with sandbox ones
  off in production, commission default, settings, feature flags, ledger accounts); `seed-reference.ts` runs it
  at every deploy in every mode, creating only what is missing, so a setting changed on the server survives a
  deploy, while sandbox providers are forced off in production. `seed.ts` (demo and development) keeps today's
  behaviour, reference data with defaults put back plus the fixtures, and refuses `NODE_ENV=production` without
  `SEED_DEMO=1`. `create-super-admin.ts` grants the first super_admin to an account that signed in once
  (audited; refuses a second one without `--another`). On a fresh database: the reference run leaves 0 users,
  0 restaurants, only `cash` active; a second run changes no row count and keeps an edited setting and a
  provider switched on by hand; the fixtures are refused in production; the first login gets `customer`; the
  command grants the role and the console then answers 200. The old and the new demo seed, each on a fresh
  database, give identical row counts in all 60 tables, identical settings and providers; the full integration
  suite passed 112/112 on the new one. A bug found by these runs (a refusal exited before Prisma disconnected, leaving a
  query-engine process holding a connection) is fixed in the same commit.

### ADM-01

**The `finance` role cannot perform refunds or settlements** · Broken · High · LIVE · Status: Resolved on `main` (pull request #18, merged as `e3f0d03` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/admin-roles` (version 0.21.9), verified there (sync S-026)

- **Where:** `auth.controller.ts` (`mfa/setup`, `mfa/verify`: `admin`/`super_admin` only);
  `payments.controller.ts` refund and `settlements.controller.ts` record (`@RequireStepUp()`, role `finance` allowed).
- **Observed:** as `finance`: `POST /auth/mfa/setup` → 403; refund → 428 `STEP_UP_REQUIRED`;
  settlement → 428. The role is authorised for actions it has no means to unlock.
- **Fix:** let every role that faces a step-up enrol and verify (derive the list from `MFA_REQUIRED_ROLES`).
- **Depends on:** nothing.
- **Verify:** finance enrols, verifies, then refunds successfully.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: `mfa/setup` and `mfa/verify` still require
  `admin` or `super_admin`, so `finance` cannot pass the step-up its refunds need.
- **Sync S-026 (2026-11-18), RUN, branch `fix/admin-roles`:** `mfa/setup`, `mfa/verify` and `mfa/disable`
  admit `MFA_ENROLLABLE_ROLES` (admin, super_admin, finance; new in `@djafat/types`). A unit test reads every
  controller and checks that each role a step-up route asks a second factor from can enrol and verify; it
  failed on the old controller ("PaymentsController.refund: finance cannot enrol MFA"). Integration: a fresh
  finance account gets 428 on a refund, enrols and verifies, then gets 404 for an unknown payment instead of 428.
  A refund of a real payment by finance was not run.
- **Sync S-034 (2026-11-18), merges:** Console access for `finance` came with #21 (`83237aa`). Not run: a refund of a real payment by a finance account.

### ADM-02

**An `admin` can block a `super_admin`** · Needs Improvement · High · LIVE · Status: Resolved on `main` (pull requests #18 and #21, merged as `e3f0d03` and `83237aa` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present across `fix/admin-roles` (0.21.9: hierarchy, sessions, refresh) and `fix/admin-console-mfa` (0.23.0: step-up), verified there (syncs S-026, S-029)

- **Where:** `users.service.ts` `setStatus`; `users-admin.controller.ts` suspend/block/reactivate.
- **Observed:** `admin` blocked the `super_admin`, whose next request got 403, then reactivated it.
  No check on the target's role, none against acting on oneself, no step-up, and existing sessions are not revoked.
- **Why it matters:** one compromised admin session can lock out every higher-privileged account.
- **Fix:** forbid acting on an equal or higher role and on oneself; require step-up; revoke the target's sessions.
- **Depends on:** `ADM-03` for the step-up part.
- **Verify:** admin → super_admin block returns 403; admin → customer works after step-up.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: `setStatus` checks nothing about the
  target's roles (role grants are guarded, status changes are not).
- **Sync S-026 (2026-11-18), RUN, branch `fix/admin-roles`:** `setStatus` refuses one's own account and,
  unless the actor is super_admin, any account holding admin or super_admin (the rule `grantRole` already
  used; a super_admin may still act on another super_admin, or nobody could stop a compromised one).
  Suspend and block revoke every session of the target, and `/auth/refresh` now refuses an inactive account
  (it renewed tokens for blocked users before) and ends its sessions. Unit and integration tests: admin →
  super_admin block 403, self-block 403, a blocked customer's refresh token stays dead after reactivation.
  Still open: step-up on these routes, which waits for the console's MFA screen (`ADM-03`).
- **Sync S-029 (2026-11-18), RUN, branch `fix/admin-console-mfa`:** `suspend`/`block`/`reactivate` now carry
  `@RequireStepUp(MFA_REQUIRED_ROLES)`, the console prompting for the code. The unit test that pinned the old
  deliberate gap (its reason: no console step-up flow) is replaced by one asserting the gate. Integration:
  without a step-up 428, then the hierarchy scenarios with a stepped-up admin. Courier `suspend`/`reinstate`
  are still ungated.
- **Sync S-034 (2026-11-18), merges:** Both parts are on `main`: hierarchy, sessions and refresh with #18 (`e3f0d03`), step-up with #21 (`83237aa`).

### ADM-03

**Role management in the admin console cannot work: no MFA screen** · Broken · High · CODE · Status: Resolved on `main` (pull request #21, merged as `83237aa` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/admin-console-mfa` (version 0.23.0), verified there (sync S-029)

- **Where:** `apps/admin/src` (no file mentions MFA, TOTP or step-up); `app/admin/users/[id]/page.tsx` offers role grant and revoke.
- **Observed:** through the API, a role grant without step-up answers 428 (LIVE). The console has no
  enrolment or verification screen, so those buttons can only ever fail. The console also has no
  refund, settlement, restaurant-activation or order-action screens.
- **Fix:** MFA enrolment (QR) and step-up prompt in the console; then the missing operational screens.
- **Depends on:** `SDK-01`.
- **Verify:** grant a role from the console after entering a TOTP code.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: no file in `apps/admin/src` mentions TOTP,
  MFA or step-up.
- **Sync S-029 (2026-11-18), RUN, branch `fix/admin-console-mfa`:** a "Sécurité" page enrols MFA (the key
  grouped by four and an `otpauth://` link; no QR code, to avoid a new dependency) and opens the step-up
  window; any console action answered 428 opens a code prompt and is retried (`lib/step-up-flow.ts`, 6 unit
  tests): roles, account status, the new "Remboursements" page (hand refunds of `PAY-04`) and an "Annuler"
  button on the orders list. New `GET /v1/auth/mfa/status`. `finance` can now log in to the console (Finance,
  Remboursements, Sécurité pages). Rendered in Chromium against the test API: enrolment with a real TOTP code,
  the prompt on an order cancellation then the order cancelled in the database, the refunds page with and
  without a pending row. Still missing: restaurant activation and settlement screens.
- **Sync S-034 (2026-11-18), merges:** The step-up prompt was rendered on an order cancellation; the role-grant path uses the same prompt but was not rendered. Settlement and restaurant-activation screens are still missing (T-214).

### GOV-01

**`main` is 41 commits behind the active branch; a fix branch is orphaned** · Needs Improvement · High · RUN · Status: Resolved — both remote branches are in `main` (the collaborator's through PR #1, 2026-11-13; the owner's `fix/payment-reliability-backlog` through PR #37, 2026-11-28) and GitHub has only `main` (RUN, 2026-11-28: `git fetch --prune`, `git branch -r`) _(updated 2026-11-29, sync S-063)_; was Open — only the owner's old branch is left (sync S-021)

- **Where:** `origin/claude/compassionate-franklin-k23vcj` (+41 commits, 456 files, +31 592 lines,
  last commit 2026-11-10 18:10); `origin/fix/payment-reliability-backlog` (+2 commits, 2026-11-01,
  not contained in the other). _(updated 2026-11-11, sync S-001: was +37 commits, 449 files.)_
- **Sync S-001 note (2026-11-11):** the two branches now provably conflict — merging the fix branch
  into the larger one stops on 6 files, including `payments.service.ts` and the lockfile (RUN, in a
  throwaway clone). The larger branch also added its own reference roadmap, `docs/ROADMAP.md`.
- **Why it matters:** an audit or a fix made on `main` can duplicate or conflict with work that
  already exists; the webhook fix (`PAY-05`) lives only on the smaller branch. Several defects found
  today are present on both lines. Detail in [`UNMERGED_BRANCHES.md`](UNMERGED_BRANCHES.md).
- **Fix:** decide the integration line before any roadmap work: review and merge, or cherry-pick,
  with CI green as the gate.
- **Depends on:** repository owner's decision.
- **Verify:** one branch contains all accepted work; the others are deleted.
- **Sync S-021 re-check (2026-11-18), RUN:** mostly resolved: `main` is the reference branch and
  fully contains `claude/compassionate-franklin-k23vcj` (`git merge-base --is-ancestor`). Left: the
  owner's `fix/payment-reliability-backlog`, 6 commits not in `main` (its webhook and enablement
  fixes were re-applied as `PAY-05` and `PAY-01`, its PNG fix superseded), and the merged branch
  could be deleted. The owner's call.

### DLV-01

**Restaurants created through the API can never be dispatched to** · Not Implemented · High · LIVE · Status: Open

- **Where:** `catalog/dto/restaurant-management.schema.ts` (no coordinates), `geo.module.ts` (empty
  skeleton), `deliveries.service.ts` `runDispatchWave` (L289–303: no pickup coordinates → stays `searching_courier`).
- **Observed:** a restaurant created by `POST /v1/restaurants` has no `geom`; only seeded
  restaurants have coordinates, set by SQL. Addresses created by customers have coordinates only if
  the client sends them; there is no geocoding and no map.
- **Fix:** capture coordinates when creating/editing a restaurant (map pin), validate before
  activation; decide the geocoding approach.
- **Depends on:** nothing.
- **Verify:** an order for an API-created restaurant reaches a courier.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: the restaurant-creation schema still has no
  coordinates, and no route sets a restaurant's location.

### COUR-01

**Courier app tracks location only in the foreground; no push** · Partially Completed · High · CODE · Status: Open

- **Where:** `apps/courier/lib/location.ts` (foreground `watchPositionAsync`); notifications use a mock push provider.
- **Observed (code):** a courier is a dispatch candidate only with a position newer than 120 s
  (`courier_location_stale_seconds`). With the app in the background the position goes stale, and no
  push can announce an offer that expires after 30 s.
- **Fix:** background location task and real push; revisit the 30 s offer window for the field.
- **Depends on:** `MOB-01`.
- **Verify:** device test with the screen locked: an offer arrives and can be accepted.
- **Sync S-021 re-check (2026-11-18), CODE:** unchanged: `apps/courier/lib/location.ts` is still
  foreground only (it says so itself).
- _(updated 2026-12-27, sync S-126)_ **On our branch `feat/livreur-finitions` (`d8ac35a`, FEAT-046, plan R-20),
  CODE, and RUN in the browser only:** while the courier works — online, or busy with an offer or a delivery — the app
  keeps the screen on (`apps/courier/lib/screen-keeper.ts`, through `expo-keep-awake` on a phone and the browser's
  wake lock on the web), and lets it go at « Hors ligne » or sign-out, so a phone left on the « En ligne » screen
  should no longer lock itself — not tried on a phone (the new build, plan F-50). Background location and real push
  are still missing. Still open.
- _(updated 2026-12-27, sync S-128)_ The screen kept on while working is on `main` since PR #83 (`7b0484a`, 0.53.1);
  not tried on a phone (plan F-50). Background location and real push still missing; open.

### OPS-05

**On the active branch, a live server starts without roles, permissions or ledger accounts** · Broken · High · BRANCH · Status: Resolved on `main` (pull request #24, merged as `afaa7c2` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/live-bootstrap` (version 0.23.4), verified there (sync S-033) · Found in sync S-001, 2026-11-11

- **Where:** `origin/claude/compassionate-franklin-k23vcj` @ `804176f` — `infra/deploy/gen-secrets.sh`
  (`MODE=live` → `SEED_DEMO=0`), `infra/deploy/docker-compose.prod.yml` (service `migrate` runs the
  seed only when `SEED_DEMO=1`), `apps/api/prisma/seed.ts`, `apps/api/prisma/migrations/*`.
- **Observed (reading the branch, not run):** no migration inserts into `roles`, `permissions`,
  `role_permissions`, `currencies`, `countries`, `cities`, `payment_methods`, `payment_providers`,
  `platform_settings` or `ledger_accounts`; only `seed.ts` does. No application code creates them at
  start-up (the ledger only creates per-owner accounts on demand). The deployment guide's live-mode
  instructions mention the SMS provider and the merchant number, nothing about this data or the
  first administrator.
- **Consequences, as read:** the first login would fail — a new account is given the `customer`
  role, which references a `roles` row that does not exist. Payments would fail on the missing
  platform ledger accounts. There would be no market, no payment methods, and no administrator.
- **The trap:** the obvious workaround — running the seed on the live server — also creates the
  eight fixture accounts (`seed.ts` L477–533), including `admin` and `super_admin`. With a real SMS
  provider configured in live mode, the login codes for those numbers would be sent by SMS to
  whoever holds them.
- **Why it matters:** the branch is preparing a server install; demo mode works around the gap, live
  mode cannot work without a manual step that is unsafe as it stands.
- **Fix:** the same split as [`SEC-02`](#sec-02) — an idempotent reference-data bootstrap run in
  every mode (migration or dedicated step), demo fixtures only in demo mode, and a one-off command to
  create the first super_admin. Task T-302.
- **Depends on:** T-001 (where the fix is made).
- **Verify:** on the branch, `MODE=live` on an empty database: first login succeeds as `customer`, a
  test payment posts to the ledger, and no fixture account exists.
- **Sync S-021 re-check (2026-11-18), CODE:** now on `main`: with `MODE=live` the deploy runs the
  migrations only (`SEED_DEMO=0`), and no migration creates roles, permissions or ledger accounts,
  so a live server would start without them.
- **Sync S-033 (2026-11-18), RUN, branch `fix/live-bootstrap`:** the deploy's `migrate` step now runs
  `seed-reference.ts` in every mode. Verified on a fresh database as described under [`SEC-02`](#sec-02): the
  first login succeeds as `customer`, and no fixture account exists. A test payment on a live-style database was
  not run (it needs a restaurant created through the console first).
- **Sync S-034 (2026-11-18), merges:** Not run: a test payment on a live-style database (it needs a restaurant created through the console first).

### OPS-06

**The demo server is paid by Oracle's trial credits and will be reclaimed when the trial ends** · Needs Improvement · High · CLAIM + DOC · Status: Open _(added 2026-11-18, sync S-030)_

- **Where:** the live server (not inspected: no access); `docs/ROADMAP.md` phase 1 ("Serveur Oracle
  Cloud (essai gratuit, x86 — l'offre ARM « Always Free » restait indisponible…)");
  `infra/deploy/README.md` §1.
- **Observed:** per the project's own roadmap, the demo runs on an **x86 instance of the free
  trial**. Oracle's Free Tier documentation (read on 2026-11-18): "Paid resources that were provisioned
  with your credits during your free trial are reclaimed by Oracle unless you upgrade your account."
  The deployment guide also told readers to create an Ampere A1 instance of **4 OCPUs and 24 GB** as
  "sans limite de durée"; Oracle's current Always Free allowance is **2 OCPUs and 12 GB** (1,500
  OCPU-hours and 9,000 GB-hours a month), and above it "all existing OCI Ampere A1 Compute instances are
  disabled and then deleted after 30 days, unless you upgrade to a paid account".
- **Why it matters:** at the end of the trial (around 2026-12-16 if the account was opened on
  2026-11-16; the console shows the date) the demo would go down **with its backups**, which are on
  the server's own disk.
- **Fix:** decide before the date: upgrade the account to Pay As You Go (with a budget alert), or move
  to an Always Free A1 instance (2/12, if capacity allows) or a paid VPS; in every case copy backups off
  the server. Runbook: `docs/38-exploitation-demo.md` §3. The guide's numbers are corrected.
- **Depends on:** a DJAFAT decision (cost); console access.
- **Verify:** the console shows a Pay As You Go account (or the demo runs elsewhere), and an off-server
  backup copy exists and passes `restore-check.sh`.
- _(updated 2026-12-25, sync S-122)_ **Plan, BRANCH (PR #81, not merged):** the backups off the server and the keys of
  `.env.prod` (A-01, B-02, new B-89) and the move from demo to production (B-90) are launch blockers (P0) in the CTO
  review of 2026-12-23. The server not checked by us.

### FE-12

**The two consoles have no menu under 905 px, and the admin header is wider than the window up to about 1440 px** · Broken · High · RUN · Status: Resolved on `main` — PR #44 merged as `a2d2431` (the same code as the checked `2ff034a`, 0.32.0; `main`'s checks green); the server not checked _(added 2026-12-04, sync S-064; updated 2026-12-05, sync S-068; updated 2026-12-06, sync S-069)_

- **Where:** `packages/ui/src/navigation/Navigation.module.css` (`.headerNav { display: none }` below 905 px);
  `apps/admin/src/app/admin/layout.tsx` and `apps/restaurant/src/app/restaurant/layout.tsx` pass their links to that
  header only — neither uses the kit's bottom bar (`MobileNav`), which only the customer site has.
- **Observed:** RUN, 2026-11-29 and 2026-12-01, Chrome, connected with the test accounts: at 390 px the two consoles
  show their logo and « Déconnexion », and no way to reach « Historique », « Menu », « Horaires », « Relevé »… other
  than typing the address. The admin console (twelve links) makes the page 1517 px wide in a 1024 px window and
  1610 px in 1366 px on `main`; 1334 and 1427 px on `feat/refonte-ui-identite`, whose header no longer keeps an empty
  search column. It fits at 1920 px.
- **Why it matters:** a restaurant that follows its orders on a phone or a small tablet cannot open its menu or its
  opening hours.
- **Fix:** phase 1 of the interface overhaul, T-622: a menu for small screens in both consoles and a grouped admin menu.
- **Verify:** at 360, 390, 768, 1024 and 1366 px, every page of both consoles can be reached by its menu and the
  document is not wider than the window.
- **Sync S-065 note (2026-12-04), RUN on 0.31.0 (`c054317`, production builds):** the links visible in the header or a menu,
  the logo included, on eight restaurant pages and five admin pages. At 320, 390 and 768 px: one link. From 1024 px: nine
  for a restaurant, thirteen for an admin. The admin pages are 1334 px wide in 1024 px and 1427 px in 1366 px. The menus are
  drawn (FEAT-026, mock-ups in `docs/features/FEAT-026-navigation-consoles/assets/`), not built.
- **Sync S-068 note (2026-12-05), RUN on `2ff034a` (production builds of the branch, private environment):** both consoles
  use the kit's `AppShell` (FEAT-026). Twenty pages (eight restaurant, twelve admin) at 320, 360, 390, 768, 1024, 1366 and
  1920 px: the document is never wider than the window; the restaurant has tabs and « Plus » up to 768 px, a 96 px column at
  1024 px and the side menu from 1366 px; the admin a « Menu » button up to 768 px and the side menu from 1024 px; every page
  within two gestures; at 1366 × 650 the admin's twelve pages fit without scrolling. Evidence:
  `docs/features/FEAT-026-navigation-consoles/progress.md` and `assets/exec-*`. Resolved once merged and checked on `main`.
- **Sync S-069 note (2026-12-06):** PR #44 merged on 2026-12-05 as `a2d2431`. Its tree is the pull request's tip `5257448`
  (`git diff 5257448 a2d2431` is empty), whose code is the `2ff034a` measured above, and `main`'s CI and Security runs pass
  on it. Resolved on `main`; on the server once 0.32.0 is deployed, which this sync did not check.

---

## Medium

### SEC-03

**Anyone can lock any phone number out of login** · Needs Improvement · Medium · LIVE

- **Where:** `otp.service.ts` `verifyOtp` / `registerFailedAttempt`; `POST /v1/auth/otp/verify` has no per-IP limit.
- **Observed:** ten unauthenticated wrong codes for a number, then that number's code request → 423 `OTP_LOCKED` (15 minutes, repeatable).
- **Fix:** throttle verification per IP and per phone before counting; count only against an existing challenge.
- **Verify:** repeat; the victim can still request and verify a code.

### SEC-04

**Client-supplied `X-Forwarded-For` is trusted** · Needs Improvement · Medium · LIVE

- **Where:** `apps/api/src/main.ts` (`trustProxy: true`).
- **Observed:** a request with `X-Forwarded-For: 203.0.113.77` created the rate-limit key for that address. Audit rows record the same value.
- **Fix:** trust only the known proxy hops; configure per environment.
- **Verify:** spoofed header no longer changes the key when the API is reached directly.

### SEC-05

**Web apps keep access and refresh tokens in `localStorage`** · Needs Improvement · Medium · CODE

- **Where:** `apps/web|admin|restaurant/src/lib/auth-storage.ts`. The API sends a strict CSP only in production; the Next apps define none.
- **Why it matters:** any script injection yields a 30-day refresh token, including for administrators.
- **Fix:** httpOnly cookies behind a same-site backend-for-frontend, or at least a strict CSP and short-lived refresh for staff roles.
- **Verify:** tokens not readable from page scripts.
- _(updated 2026-12-20, sync S-115: [`SEC-11`](#sec-11) was such an injection path, on the customer's order page — fixed; this finding stays open, the Next apps still send no CSP)_

### SEC-06

**No general API rate limiting** · Not Implemented · Medium · CODE

- **Where:** `API_RATE_LIMIT_WINDOW_MS` / `API_RATE_LIMIT_MAX` are parsed and used nowhere. Only OTP requests and MFA verification are limited.
- **Fix:** global limiter (per IP and per user) with stricter limits on write and public search routes.
- **Verify:** burst test returns 429.

### SEC-07

**The "single ledger writer" rule is not enforced by the database** · Needs Improvement · Medium · LIVE

- **Where:** migrations `0007`, `0008`, `0029`; `ledger.repository.ts` (`SET LOCAL ROLE djafat_ledger`).
- **Observed:** connected as the application role (which owns the tables), a direct insert into
  `wallet_balances` and an unbalanced insert into `ledger_entries` were both accepted without
  `SET ROLE`. Updates and deletes are correctly blocked by the append-only trigger. No constraint checks that a group balances.
- **Fix:** run the application as a non-owner role; add a deferred constraint trigger for Σdebit = Σcredit per group.
- **Verify:** the same statements fail.

### SEC-08

**Access tokens survive logout and role revocation for up to 15 minutes** · Needs Improvement · Medium · LIVE

- **Where:** `actor-resolver.service.ts` (roles read from the token; session not checked).
- **Observed:** `GET /me` with a logged-out token → 200. Documented as accepted in the resolver's comment, which also wrongly says role changes apply on the next request.
- **Fix:** check session liveness (cached) and load roles from the database, at least for staff roles.
- **Verify:** logged-out or downgraded token is refused immediately.

### ORD-03

**Minimum order amount is displayed but not enforced** · Broken · Medium · LIVE

- **Where:** `carts.service.ts` `loadAndValidateCartForCheckout`; `restaurants.min_order_minor`.
- **Observed:** an 800 XAF order was accepted for a restaurant whose minimum is 1 000 XAF.
- **Fix:** refuse at order creation with a dedicated error code; show it in the cart.
- **Verify:** below-minimum order → 409.
- _(updated 2026-12-19, sync S-111)_ **Partly addressed in the site on our branch `feat/page-restaurant` (`28dd068`, FEAT-041, 0.48.0), RUN in
  a browser:** the cart page, the cart column and the mini-cart say « Plus que X pour le minimum » and grey
  « Commander » (« Il manque X ») under the minimum. The API still accepts such an order (unchanged): still open; the
  server part is plan B-61.

### ORD-04

**A restaurant owner can create additional restaurants** · Needs Verification · Medium · LIVE

- **Where:** `catalog-management.controller.ts` `POST /restaurants` (`restaurants:write`, held by `restaurant_owner`).
- **Observed:** an owner created "Shadow Resto" (`draft`, owned by them, no coordinates, no role scope, so they cannot manage it). Nothing can activate it afterwards from any UI.
- **Fix:** decide whether self-service onboarding is intended; if not, restrict creation to staff.
- **Verify:** owner → 403, or a complete onboarding flow exists.

### ORD-05

**Delivery fee is one flat global amount; no zones, taxes or promotions** · Partially Completed · Medium · LIVE

- **Where:** `pricing.service.ts` (`skeleton_flat_delivery_fee_minor`); tables `tax_rules` (empty, unread), no zones, no promotion tables.
- **Observed:** every order carries 1 000 XAF whatever the distance; the courier is paid exactly that.
- **Fix:** zone or distance pricing; decide on taxes and promotions.
- **Verify:** fee varies with the configured rule; snapshot stays frozen on the order.

### DLV-02

**No way to complete a delivery once the code is locked or expired** · Not Implemented · Medium · CODE

- **Where:** `deliveries.service.ts` (`MAX_PROOF_ATTEMPTS = 5`, 4-hour TTL; message says "contact support").
- **Fix:** staff action to re-issue a code or force-complete, audited and step-up protected.
- **Verify:** locked delivery can be completed by support.
- _(updated 2027-01-01, sync S-140)_ PR #101 leaves this open on purpose, and a unit test says so: a courier's retry never
  replaces nor extends a code that expired or locked. The team's action is still to build (B-60, F-84).
- _(updated 2026-12-25, sync S-122)_ **Plan, BRANCH (PR #81, not merged):** B-60 raised from P1 to P0 by the CTO review
  of 2026-12-23; the support screen becomes plan F-84 (from the admin order panel: reissue the code or finish the
  delivery), which waits B-60 — until then a procedure (A-19). Code unchanged on `main`.

### DLV-03

**Pickup is not atomic; a retry can leave a delivery without a code** · Needs Improvement · Medium · CODE · Status: Resolved on `main` — PR #101 merged as `f6df42f` (0.58.14) _(updated 2027-01-01, sync S-143)_

- **Where:** `deliveries.service.ts` `doMarkPickedUp` (L666–737): status update, second update, code issue and outbox write are separate statements; the replay branch returns early without issuing a code.
- **Fix:** one transaction; issue the code if none exists on replay.
- **Verify:** fault-injection test between the statements.
- _(updated 2027-01-01, sync S-140)_ **Fix present on the owner's branch `fix/delivery-unblock-and-atomic-pickup` (PR #101, `6f9463d`,
  0.58.14), BRANCH:** the status, the customer's code and the outbox event are written in one transaction; a retry finishes an
  interrupted pickup with its real time, and issues a code when none exists. The Verify step exists
  (`apps/api/test/pickup-atomicity.int.spec.ts`: a code that cannot be written rolls everything back) and passes on a real
  PostgreSQL in the pull request's CI; not run by us. Open until merged. Left, rare: two retries at the same instant on a
  delivery without a code can write two codes, since neither locks the row; only the newest works.
- _(updated 2027-01-01, sync S-143)_ **Resolved, RUN (GitHub):** merged on `main`; in the CI of `ec14d56`, on a real PostgreSQL,
  `pickup-atomicity.int.spec.ts` passes (3 of 3, 252 of 252 integration tests). Not run by us. The rare case above stays.

### OPS-03

**Readiness probe answers HTTP 200 when not ready** · Broken · Medium · LIVE

- **Where:** `common/health/health.controller.ts` `ready()`.
- **Observed:** with Redis stopped: body `"status":"not_ready"`, HTTP 200.
- **Fix:** return 503 when any check fails.
- **Verify:** same test → 503.

### WRK-01

**Missing background jobs, no cleanup, no worker health signal** · Not Implemented · Medium · CODE

- **Where:** `apps/worker/src/main.ts` (4 processors); `infra/queue/queue.constants.ts` declares 10 queue names, 7 unused.
- **Missing:** confirmation timeout (`ORD-02`), payment reconciliation, payouts, repair of stuck states (`ARCH-01`), and retention for `otp_codes`, `sessions`, `idempotency_keys`, `outbox`, `webhook_events`, `notifications`, `audit_logs`. The worker exposes no heartbeat; `ledger-assert` only logs.
- **Fix:** add the jobs with the features they belong to; a heartbeat and an alert on ledger violations.
- **Verify:** tables stop growing without bound; a stopped worker raises an alert.

### WRK-02

**The worker stops when its PostgreSQL connection dies during a job** · Broken · Medium · RUN · Status: Resolved on `main` — PR #86 merged as `281ad03` (0.58.1) _(added 2026-12-27, sync S-130; updated 2027-01-01, sync S-138)_

- **Where:** `apps/worker/src/db.ts` (`withTransaction`), `apps/worker/src/processors/dispatch.processor.ts` (`retrySearching`).
- **Observed (read, not run):** `pg-pool` listens for `error` on a client only while it is idle. A connection lost while
  a job holds it (PostgreSQL restarted, PgBouncer, the machine asleep) emits an `error` nobody listens to, and Node ends
  the process with every queue in it. The pool's own listener, already on `main`, covers idle clients only.
- **Why it matters:** order expiry, courier search and the outbox stop until the container restarts
  (`restart: unless-stopped` in production, so a short stop there; a manual one elsewhere), and nothing says so (`WRK-01`).
- **Fix:** on the branch, `withClient()` listens for as long as it holds a client and destroys a broken one; a 10 s
  connection time limit and TCP keepalive; `error` listeners on every BullMQ worker and queue.
- **Verify:** the branch's `db.spec.ts` and `processors.int.spec.ts` pass, and fail without the listener; the worker
  survives `pg_terminate_backend` during a job.
- _(updated 2027-01-01, sync S-138)_ **RUN locally on `main` (`6249b15`), real PostgreSQL and Redis:** the four resilience
  tests of `processors.int.spec.ts` pass (a backend terminated during a job: nothing written, the worker stays up, the next
  ticks complete). In a copy without `client.on('error', …)`, the same run ends with the unhandled « Connection terminated
  unexpectedly » that used to stop the worker. Only `db.spec.ts` (19 tests) runs in CI, not this suite (`TEST-03`).

### WRK-03

**The team is almost never told that no courier was found** · Broken · Medium · CODE · Status: Open on `main` _(added 2026-12-27, sync S-133)_

- **Where:** `apps/worker/src/processors/dispatch.processor.ts` (`retrySearching`); `deliveries.service.ts`
  (`runDispatchWave`).
- **Observed (read, not run):** only the API writes `delivery.searching_no_courier`, and it searches when the order becomes
  ready and after a refusal. With the default settings (3 waves, 8 km) the first search never reaches the limit; the next
  ones are the worker's, which widens the radius without ever writing the event. It is sent only when a courier refuses
  after enough worker searches, or when the restaurant has no position.
- **Why it matters:** an order nobody takes stays « Prête » in silence. Same cause as [`ARCH-02`](#arch-02).
- **Fix:** the worker writes the event once, when the last wave finds nobody. Meanwhile the admin console finds such orders
  by itself (FEAT-049).
- **Verify:** with no courier online, a ready order produces exactly one event after `dispatch_max_waves` searches.

### TEST-03

**Worker integration tests fail on a seeded database and are not in CI** · Broken · Medium · RUN

- **Where:** `apps/worker/test/processors.int.spec.ts`.
- **Observed:** 6 passed, 3 failed with `duplicate key … ledger_accounts_uk` (the tests insert accounts the seed already created). CI never runs this suite.
- **Fix:** isolate the fixtures; add the suite to CI.
- **Verify:** 9/9 on a seeded database, in CI.
- _(updated 2027-01-01, sync S-138)_ **RUN on `main` (`6249b15`), freshly seeded database:** 10 passed of 13; the same three
  tests fail on `ledger_accounts_uk`. Still not in CI.

### ARCH-02

**Dispatch logic exists twice (API and worker)** · Needs Improvement · Medium · CODE

- **Where:** `deliveries.service.ts` `runDispatchWave`, `couriers.service.ts`, and `apps/worker/src/processors/dispatch.processor.ts` ("mirrored 1:1").
- **Why it matters:** a rule changed in one copy silently diverges; this already caused a pilot defect that had to be fixed twice.
- **Fix:** one implementation — shared SQL in a package, or the worker as the only dispatcher.
- **Verify:** a single source for the candidate query.

### AUTH-03

**A malformed phone with a valid password crashed the registration (500)** · Broken · Medium · RUN · Status: Resolved on `main` — in PR #34 (`e93536b`); LIVE on a local API built from `main`'s code (2026-11-29): `POST /v1/auth/register` with `phone: "12"` and a valid password answers 422, on `phone` alone _(updated 2026-11-29, sync S-063)_; was fixed on `feat/inscription-ecrans` (`b9e7ef2` and before) _(added 2026-11-24, sync S-049)_

- **Where:** `apps/api/src/modules/auth/dto/register.schema.ts` (FEAT-020): the personal-password rule
  ran in a `superRefine` even when the phone (or name) had failed its own check, and received zod's
  `NEVER` instead of a string.
- **Observed:** a unit test of `RegisterSchema.safeParse({ …, phone: '12' })` with a valid password threw
  `TypeError: (context.phone ?? "").replace is not a function` on the code before the fix — the API
  would answer 500 instead of 422 on the phone field.
- **Fix (branch):** only the fields that passed their check reach the rule; regression test at the end of
  `register.schema.spec.ts`.
- **Verify:** the test passes on the branch; after the merge, `POST /auth/register` with `phone: "12"`
  and a valid password answers 422 on `phone`.

### SEC-09

**A restaurant owner could get another restaurant's logo or cover deleted** · Broken · High · CODE · Status: Resolved on `main` — in PR #34 (`e93536b`); RUN (2026-11-29): the integration test « SPEC-022-05 R1 » (an owner's `PATCH /restaurants/:id` with a `logoUrl` answers 403) passes on `main`'s API code _(updated 2026-11-29, sync S-063)_; was fixed on `feat/inscription-restaurants` (`6163d15`, never pushed before the fix) _(added 2026-11-25, sync S-050)_

- **Where:** `apps/api/src/modules/catalog/restaurant-application.service.ts` (`storePublicPhoto`, FEAT-022
  part 3 commit `72d155d`): the replaced photo was the `public-<uuid>` key read from the previous
  `logoUrl`/`coverUrl`, and an owner could still type any address there (`PATCH /restaurants/:id`).
- **Scenario:** an owner sets its logo address to another restaurant's photo, then uploads a logo: the other
  restaurant's file was deleted. Found by the independent review (round 1).
- **Fix (branch):** an owner can no longer send `logoUrl`/`coverUrl` (403, FEAT-022-Q20); a replaced photo is
  deleted only when no restaurant still shows it; tests in `restaurant-application.service.spec.ts` and
  `restaurants-management.service.spec.ts`, and in integration.
- **Verify:** after the merge, an owner's `PATCH /restaurants/:id` with a `logoUrl` answers 403.

### SEC-10

**A restaurant's staff member, owner of another, could reach the first one's papers** · Broken · High · CODE · Status: Resolved on `main` — in PR #34 (`e93536b`); RUN (2026-11-29): the integration test « SPEC-022-08 R5 » (a staff account's « Inscrire mon restaurant » answers 409) passes on `main`'s API code _(updated 2026-11-29, sync S-063)_; was fixed on `feat/inscription-restaurants` (`6163d15`, `957be96`) _(added 2026-11-25, sync S-050)_

- **Where:** `UsersService.getRestaurantScope` returned the first owner-or-staff grant (`LIMIT 1`, no order);
  the owner-only routes of FEAT-022 part 3 used it, and « Inscrire mon restaurant » (part 4) let a staff
  member of A become owner of B.
- **Scenario:** that account could be resolved to A and read A's Mobile Money number and papers, or change
  them. Found by the independent review (round 1).
- **Fix (branch):** the owner routes use the owner grant only (`getOwnedRestaurantScope`);
  `getRestaurantScope` is ordered, owner first; « Inscrire mon restaurant » is refused to a staff account
  (409, SPEC-022-08 v5, FEAT-022-Q25), and so are an admin grant of a restaurant role at a second
  restaurant and an owner's second `POST /restaurants` (`957be96`); unit and integration tests.
- **Verify:** after the merge, a staff account's `POST /me/roles/restaurant` answers 409.

### SEC-11

**The customer's delivery map wrote a restaurant's name as HTML** · Broken · High · RUN · Status: Resolved on `main` — PR #74 merged as `cd00c9e` (0.49.0, sync S-115; tree identical to the tested `fdd2b88`, all PR checks green)

- **Where:** `apps/web/src/components/LiveMap.tsx`, from `a218796` (2026-11-09) to `a54395c`:
  `.bindTooltip(tracking.restaurant.name)`. Leaflet writes a string tooltip as HTML.
- **Observed (RUN, 2026-12-20):** the test `LiveMap.spec.tsx` « revue FEAT-042 n° 2 », run against `a54395c`'s `LiveMap.tsx`,
  fails: the tooltip receives the raw string `Chez <img src=x onerror="alert(1)">…`. A restaurant's owner sets that
  name (`PATCH /restaurants/:id`, any 2–120 characters, `restaurant-management.schema.ts`).
- **Why it matters:** a script in a restaurant's name would run on each customer's order page, where the site keeps
  the customer's tokens in `localStorage` and sends no CSP ([`SEC-05`](#sec-05)). Found by FEAT-042's independent review.
- **Fix (`fdd2b88`):** the tooltips are elements whose text is set with `textContent`; the pins are the kit's icons
  turned into SVG from constants (`lib/icon-svg.ts`), never from data.
- **Verify:** the same test passes on `main` (RUN, 2026-12-20: 2/2, and in PR #74's CI).

### AUTH-02

**No profile update, phone change or account deletion** · Not Implemented · Medium · CODE

- **Where:** no `users` controller; `UsersService.deleteAndAnonymize` has no endpoint; OTP purposes `register`/`change_phone` behave like `login`.
- **Why it matters:** users cannot set a name; account deletion is a legal and app-store requirement.
- **Fix:** `PATCH /me`, phone change with re-verification, account deletion.
- **Verify:** each flow end to end.
- _(updated 2027-01-01, sync S-140)_ The site's new « Confidentialité » page (a draft, on our branch) tells people that they can ask
  for the deletion of their data. Nothing on the server does it yet: `deleteAndAnonymize` has no caller and leaves the
  addresses, the devices and the papers. Plan B-106, before the opening.

### NOTIF-01

**Notifications are stored but never shown or pushed** · Partially Completed · Medium · LIVE

- **Where:** `modules/notifications/*`; no SDK binding or screen; `mock-push.provider.ts`.
- **Observed:** nine notification rows were written during the live run; no device is ever registered.
- **Fix:** SDK binding and an inbox; a real push provider; an SMS fallback for key order events.
- **Verify:** an order event reaches a device.

### STOR-01

**No file upload: object storage is a stub** · Not Implemented · Medium · CODE

- **Where:** `infra/storage/object-storage.module.ts` (every method rejects; injected nowhere); table `files` unused.
- **Consequence:** logos, covers and product photos are free-text URLs typed into forms.
- **Fix:** S3-compatible adapter, signed uploads, image variants.
- **Verify:** upload a product photo from the restaurant console.
- **Sync S-047 note (2026-11-23), CODE + RUN, branch only (`wip/feat-022-part1`, not pushed):** FEAT-022 adds a
  disk adapter behind `ObjectStoragePort` (`FilesystemObjectStorage`), `GET /files/:key` (private files only by a
  5-minute HMAC link), and the courier's photo uploads (body = the photo, 5 MB, type from its bytes, metadata
  removed); tested in integration and in a browser. Restaurant logos and covers come with FEAT-022 part 3; product
  photos are not planned. Status unchanged until merged: Not Implemented on `main`.
- **Sync S-050 note (2026-11-25), CODE + RUN, branch only (`feat/inscription-restaurants`, PR to come):** restaurant
  logos and covers are uploaded from the restaurant console (`POST /restaurants/me/photos/:kind`, also for a
  restaurant created by the team), shrunk in the browser above 4 MB; an owner can no longer type their address
  (`SEC-09`). Product photos still not planned. Status unchanged until merged.

### OBS-01

**No error tracking, metrics or tracing; request IDs are not propagated** · Not Implemented · Medium · LIVE

- **Where:** `SENTRY_DSN` and `OTEL_*` are validated and unused; `common/logging/logging.module.ts`.
- **Observed:** a request sent with `x-request-id` received no such response header and a different `traceId` in the body. Server logs do contain full stacks for 500s.
- **Fix:** wire error tracking and basic metrics; honour and return the correlation header.
- **Verify:** an induced error appears in the tracker with the caller's ID.

### FE-04

**Customer web has no order history or profile page** · Partially Completed · Medium · RUN · Status: Resolved on `main` — PR #103 merged as `ee811dd` (0.59.2) _(updated 2027-01-01, sync S-146)_

- **Where:** `apps/web/src/app` (routes: home, restaurants, restaurant, product, cart, addresses, order detail, login).
- **Observed:** `/commandes` → the generic 404, whose text speaks of a missing restaurant or dish. `GET /orders/mine` exists and works.
- **Fix:** history list, profile page, accurate 404 copy.
- **Verify:** the history lists past orders.
- _(updated 2027-01-01, sync S-138)_ **RUN on our bench (production builds):** « Mes commandes » lists the orders in progress
  and the past ones, each opens its page, and « Profil » exists. Left: an unknown address of the site
  (`/page-qui-n-existe-pas`) still answers « Ce restaurant ou ce plat n’existe pas ».
- _(updated 2027-01-01, sync S-139)_ **Fixed on our branch `feat/front-avant-essais` (FEAT-051), RUN on the bench:** an unknown
  address says « Cette adresse n’existe pas sur DJAFAT »; an unknown restaurant or dish keeps its own words. Open until merged.

### PAY-08

**Cash settlement posts ledger groups in the wrong order** · Needs Verification · Medium · CODE

- **Where:** `deliveries.service.ts` `confirmDelivered` posts `funds_available` in its transaction; the cash `order_accrual` is posted afterwards by `payments.onDeliveryDelivered` through an in-process event. An order may also hold several pending payments.
- **Risk:** pending balances go negative in between and stay so if the second step fails. Unreachable today (`PAY-02`).
- **Fix:** settle cash in one transaction, accrual first; allow one open payment per order.
- **Verify:** integration test of a cash delivery; balances never negative.
- _(updated 2026-12-25, sync S-122)_ **Plan, BRANCH (PR #81, not merged):** the CTO review of 2026-12-23 finds this
  reachable and raises B-65 (cash settlement) from P1 to P0. Code unchanged on `main`.

### API-01

**Several client mistakes are answered with HTTP 500** · Needs Improvement · Medium · LIVE

- **Where:** `common/errors/all-exceptions.filter.ts` `classify`.
- **Observed:** `Content-Type: application/json` with an empty body → 500; a 2 MB body → 500 (should be 413); an unknown `methodCode` → 500 (foreign-key violation). A simultaneous first login for one phone would also 500 (code).
- **Fix:** map Fastify client errors by `statusCode`; translate Prisma `P2003`/`P2002` where the cause is input.
- **Verify:** each case returns 4xx with the standard envelope.
- **Sync S-012 note (2026-11-17), BRANCH + RUN:** on the NestJS 11 / Fastify 5 branch (`862ad24`), a
  2 MB body now answers 413 (checked on the built API); the other cases were not re-run.
- **Sync S-013 note (2026-11-17):** the 413 case is on `main` (pull request #7, `75db772`).

### API-02

**Browsers cannot send PUT, PATCH or DELETE to the API from another origin** · Broken · High · LIVE · Status: Resolved — on `main` since PR #27 and live: on 2026-11-28 a `PATCH` preflight from `https://djafat.com` to `https://api.djafat.com/v1/me` answers 204 with `access-control-allow-methods: GET, HEAD, POST, PUT, PATCH, DELETE` (LIVE) _(updated 2026-11-29, sync S-063)_; was fixed on branch `feat/compte-email-password` (FEAT-020, version 0.24.0) _(added 2026-11-21, sync S-035)_

- **Where:** `apps/api/src/main.ts`, the `@fastify/cors` registration: no `methods`, and that plugin's default is `GET,HEAD,POST`.
- **Observed (LIVE, 2026-11-21):** a preflight to `https://api.djafat.com/v1/me` from `https://djafat.com` for `PATCH` answers `access-control-allow-methods: GET,HEAD,POST`; the same locally (site :3000, API :3001). Production serves every app from its own subdomain and calls `https://api.<domain>/v1` (`infra/deploy/docker-compose.prod.yml`), so it is cross-origin there too.
- **Impact:** in a browser, every SDK call with those verbs is refused before reaching the API — « Mon profil » name (`PATCH /me`), the cart's quantity and removal (`PATCH`/`DELETE /carts/items/…`), address edit and deletion, the voice note, the restaurant's profile, hours, categories, products, availability and option groups, the admin's role revocation, and FEAT-020's `PUT /me/password`. Found when FEAT-020's browser run could not change a password.
- **Fix:** `methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']` (branch above).
- **Verify:** the preflight lists the six methods (RUN, locally, after the fix); FEAT-020's browser run then changed a password from « Mon profil » (RUN). After deployment: the same preflight on `api.<domain>`.

### DOC-03

**The local guide's placeholder secrets block local deliveries** · Broken · Medium · CODE · Status: Resolved on `main` (pull request #15, merged into `main` as `07dd23b` on 2026-11-18, sync S-032; `main`'s code is identical to the verified branch head); fix on `fix/env-init` (version 0.21.6), verified there (sync S-023) _(added 2026-11-14, sync S-008)_

- **Where:** `docs/TRAVAILLER-EN-LOCAL.md` §2 (`cp .env.example .env`, nothing about the secrets);
  `.env.example`; `deliveries.service.ts` `doMarkPickedUp` → `issueDeliveryCode`;
  `common/crypto/at-rest.ts` `keyOf`; `auth/crypto.util.ts` `encryptMfaSecret`.
- **Observed (CODE, not run):** the five secrets of `.env.example` are placeholders and the guide
  never says to replace them (`docs/36-pilot-e2e-scenario.md` does). The placeholder of
  `DELIVERY_CODE_ENCRYPTION_KEY` decodes to 22 bytes (computed with Node's decoder) and `keyOf`
  throws unless the key is 32 bytes. Pickup first moves the delivery to `on_the_way`, then issues the
  code; the encryption throws there, so the delivery stays on its way with no code and
  `confirmDelivered` can never succeed. MFA enrolment fails the same way on `MFA_ENCRYPTION_KEY`.
- **Why it matters:** a teammate who follows the guide cannot finish a delivery locally, and the
  failure appears mid-flow, not at start. Since 0.20.6 (pull request #4, `SEC-01`) the API at least
  lists the five placeholders in a warning at boot.
- **Fix:** make the guide produce real values (a small cross-platform script that fills `.env` from
  `.env.example` with random secrets, or one documented command per secret); consider making
  pickup and code issuance one transaction, so a failure cannot leave a delivery without a code.
- **Verify:** follow the guide on a fresh clone and deliver an order end to end.
- **Sync S-023 note (2026-11-18), RUN: fix on a branch.** `pnpm env:init` (`scripts/env-init.mjs`, plain Node)
  creates `.env` from `.env.example` if needed and gives the five secrets fresh random values wherever
  they are empty or placeholders (64 hex characters; AES keys that decode to 32 bytes); real values are
  kept and nothing is printed. The guide's step 2 and the Windows workflow use it. Verified: 5 tooling
  tests; a `.env` generated from the real `.env.example` booted the built API in production mode, where
  SEC-01 refuses weak secrets, with no complaint. Not run: a full delivery on a fresh clone.

### TEST-04

**The API integration suite fails intermittently on a local machine** · Needs Improvement · Medium · RUN · Status: Resolved on `main` (pull request #14, merged into `main` as `4336ef7` on 2026-11-18, sync S-032; `main`'s code is identical to the verified branch head); fix on `fix/test-loopback` (version 0.21.5), verified locally (sync S-022) _(added 2026-11-17, sync S-011)_

- **Where:** `apps/api/test` (`walking-skeleton`, `identity`, `webhook-forgery`); dispatch in
  `deliveries.service.ts` (`onOrderReady` → `createAndDispatch` → `runDispatchWave`).
- **Observed (RUN, 2026-11-17, fresh test database each run, same file order):** with pull request
  #4's code, 2 of 9 full runs failed. Once, `POST /v1/orders` in `webhook-forgery` never answered
  (30 s timeout). Once, `walking-skeleton`'s pickup answered 404 just after a successful accept, then
  `identity`'s order creation answered 404 (same customer). Pickup answers 404 only when the delivery is
  missing or no longer names that courier. No database session waited on a lock during that run
  (sampled every second). Four runs with diagnostics did not reproduce; the suite without pull request
  #4 passed 4 of 4; GitHub's CI has been green on every push. The failing requests' log lines were
  lost: the test process exits before its buffered log is written.
- **Why it matters:** an intermittent red build costs reruns and trust; the pickup 404 may hide a real
  race (a second `order.ready` dispatch wave changing the courier around the accept).
- **Fix:** capture the error codes (response body printed on failure, or synchronous logging in
  tests); check whether one order can trigger two dispatch waves.
- **Verify:** 20 consecutive full runs pass.
- **Sync S-012 note (2026-11-17), RUN + CODE: likely cause.** Every failure is a 404 (or no answer) on
  a route that exists, and the API never logged the request: a third case, `GET /v1/restaurants?search=`
  in `catalog`, did the same on the upgrade branch. Supertest opens the app on the IPv6 wildcard with a
  random port and then connects to `127.0.0.1`; on this machine several programs listen on random
  127.0.0.1-only ports, among them Prisma's query engine (`engineType = "binary"`, an HTTP server)
  started by every test file. macOS lets both binds coexist, so a request can reach the engine instead
  of the app; Linux refuses the second bind, which fits a CI that never fails. Not proven yet. Fix to
  try: start the test app with `app.listen(0, '127.0.0.1')` and point supertest at that address.
- **Sync S-022 note (2026-11-18), RUN: cause proven, fix on a branch.** A 30-line Node script reproduces it
  on this Mac: with a program listening on `127.0.0.1:P`, a second server still binds `[::]:P`, and a
  request to `127.0.0.1:P` reaches the first program; binding the second to `127.0.0.1` is refused
  (`EADDRINUSE`). `fix/test-loopback` starts the test app with `app.listen(0, '127.0.0.1')` (helper
  `apps/api/test/listen-on-loopback.ts`, used by all 11 files), so supertest and the Socket.IO clients
  reuse a port that is free on 127.0.0.1. Result: 5 consecutive full runs green (97/97 each), against 3
  failing runs out of 12 before. Verify asks for 20 consecutive runs: 5 done.

---

### FE-08

**An uploaded restaurant photo breaks the site's home page** · Broken · Medium · RUN · Status: Resolved on `main` (PR #36,
`4ff5a34`) _(updated 2026-11-28, sync S-059)_; fixed on the branch as `c7259e6`, `12a14f9` _(added 2026-11-28, sync S-058)_

- **Where:** `apps/web/next.config.mjs` (`images.remotePatterns` allowed only `placehold.co`);
  `infra/deploy/next.Dockerfile` (the runtime stage had no `NEXT_PUBLIC_API_BASE_URL`).
- **Observed:** FEAT-022 serves uploaded logos and covers from the API (`<API>/v1/files/public-…`). On the branch's
  stack, the home page answered « Une erreur est survenue » after a WhatsApp login, because `next/image` refuses an
  undeclared host in development; in production its image server answered 400 (« "url" parameter is not allowed »),
  so the photos did not show.
- **Fix:** allow the API's own host, path `/v1/files/**`, from `NEXT_PUBLIC_API_BASE_URL`, and pass that variable to
  the runtime stage too (`next start` reads `next.config.mjs` again). Checked: `/_next/image` answers 400 without the
  variable and accepts the photo with it; the home page loads (FEAT-023 capture). `NEXT_PUBLIC_API_BASE_URL` and
  `API_PUBLIC_URL` must keep the same host (`docs/TRAVAILLER-EN-LOCAL.md`).

### FE-10

**In production, the consoles' content touches the screen edges on phones** · Broken · Medium · RUN · Status: Resolved on `main` — PR #42 merged as `c054317` (tree identical to the verified tip `e01b729`; `main`'s checks green), on the server since 2026-12-04 _(updated 2026-12-04, sync S-065)_; was fixed on `feat/refonte-ui-identite` (`f7ac130`, 0.31.0) _(added 2026-12-04, sync S-064)_

- **Where:** `apps/admin/src/app/admin/layout.module.css` and `apps/restaurant/src/app/restaurant/layout.module.css`:
  `.main { padding: … 0 … }` on the kit's `Container`, whose own class sets the side padding. Same two root layouts: no
  style for links.
- **Observed:** RUN, 2026-11-30 — `main` (`639e4ce`) built and served with `next start`: the side padding of `<main>`
  is 0 px at 390 and 1366 px in both consoles; the development server gives 16 px (24 px from 600 px). Two classes with the same
  specificity style one element, so the order of the stylesheets decides, and Next.js does not order them the same way
  in development and in production. Plain links (« historique ») have the browser's blue.
- **Why it matters:** the deployed consoles are production builds, and nobody who works on the development server
  sees it. The same cause can move any page that puts its own class on a kit component.
- **Fix:** the two layouts set vertical padding only and their links take the site's style. A check in each Next.js app
  (`kit-overrides.spec.ts`, SPEC-025-06 R8) refuses a page class that re-declares, with a single class name, a property
  of the kit component it dresses; it found 24 such rules in the customer site, all made independent of the order.
- **Verify:** on a production build, 24 console pages at 390, 1024 and 1366 px: side padding 16, 24 and 24 px, and no
  other computed spacing changed against `main` (RUN, 2026-11-30, on the branch).

### FE-11

**Text and field borders were below the accessibility contrast minimum** · Needs Improvement · Medium · RUN · Status: Resolved on `main` — PR #42 merged as `c054317` (tree identical to the verified tip `e01b729`; `main`'s checks green), on the server since 2026-12-04 _(updated 2026-12-04, sync S-065)_; was fixed on `feat/refonte-ui-identite` (`f7ac130`, 0.31.0) _(added 2026-12-04, sync S-064)_

- **Where:** the palette of `packages/tokens/src/tokens.json` and its uses in `@djafat/ui`, the order-tracking banner
  (`apps/web/src/components/OrderTracker.module.css`) and both Expo apps.
- **Observed:** RUN — WCAG formula on `main`'s values: white on `#E8531B` (main buttons, order tracking) 3.69:1 and
  muted text `#8A8078` on white 3.86:1, where 4.5:1 is needed; field borders `#D2C6B4` on white 1.68:1, where 3:1 is
  needed.
- **Why it matters:** cheap screens in full sun are the normal conditions of use in N'Djamena.
- **Fix:** FEAT-025's palette — navy on the logo's orange 5.81:1, muted text 5.25:1, field borders 3.55:1 — with
  `packages/tokens/src/contrast.spec.ts` measuring every text, control and focus pair, and checks that refuse text in
  the logo's orange or in another colour than navy on it. The order tracker's steps to come stay pale (12 px at 70 %
  opacity, about 3.9:1 on the branch, 2.5:1 on `main`).
- **Verify:** `pnpm --filter @djafat/tokens test`; the buttons of both Expo apps: `lib/button-colours.spec.ts`.

### RT-02

**One dropped WebSocket request stops the API when it is reached directly** · Broken · Medium · RUN · Status: Resolved on `main` — PR #42 merged as `c054317` (tree identical to the verified tip `e01b729`; `main`'s checks green), on the server since 2026-12-04 _(updated 2026-12-04, sync S-065)_; was fixed on `feat/refonte-ui-identite` (`0be864d`, 0.31.0) _(added 2026-12-04, sync S-064)_

- **Where:** `engine.io` 6.6.10, through `socket.io` 4.8.3 (`apps/api`): advisory GHSA-v775-f652-7rv6, fixed in 6.6.12.
- **Observed:** RUN, 2026-12-04, on a private copy of the API at `034eaa2` (same lock file as `main`): a WebSocket
  request on a path Socket.IO does not serve, reset by the caller 150 ms later, leaves a socket error that nobody
  handles — `read ECONNRESET`, and the process ends with code 1. No account is needed. Through Caddy 2.8.4 with the
  production rule (`reverse_proxy`), 600 requests dropped at random moments did not stop it, and in production only
  Caddy is reachable from the internet (`infra/deploy/docker-compose.prod.yml`), hence Medium. Not tried on the server.
- **Why it matters:** every request in progress is lost, and the proxy is the only thing between the flaw and the
  internet. Anything that reaches the API's port directly (a teammate's network, another container) can do it.
- **Fix:** `engine.io` 6.6.13 with `ws` 8.23.1, which also limits the replies an unread connection can pile up in
  memory (GHSA-37g9-w4hg-h9qr; not reproduced here). The other December advisories: [`DEP-01`](#dep-01).
- **Verify:** `apps/api/test/realtime-broken-connection.int.spec.ts` — fails on the old version with that error, passes
  on the new one; the ten other realtime integration tests pass three times in a row. The built API survives 300
  requests dropped at random moments, directly and through Caddy.
- **Left:** reached directly, a dropped request that had also sent data can keep its socket inside the API (3 of 300),
  which then has to be killed to stop. Through Caddy: none of 600, and the API stops in 3 s.

### FE-14

**The owner's branch uploads a dish photo through a route that exists nowhere** · Broken · Medium · BRANCH · Status: Resolved on `main` — PR #49 merged as `3601f8f` (the same code as the checked `00c5b49`, 0.36.0; `main`'s checks green) _(added 2026-12-05, sync S-067; updated 2026-12-06, sync S-069; updated 2026-12-07, sync S-075; updated 2026-12-07, sync S-076)_

- **Where:** commit `0c4f0f8` (kcerha, 2026-12-05): `apps/restaurant/src/app/restaurant/menu/page.tsx` (`uploadProductPhoto`)
  calls `api.restaurant.products.uploadPhoto`, and `ProductFormModal.tsx` shows a « Photo du plat » picker. At the branch's
  tip `1e9b297`, `packages/sdk/src/restaurant.ts` has no such method (`products` offers `create`, `update`,
  `setAvailability` and the option groups) and no controller answers `POST /products/:id/photo`: only the body parser
  (`apps/api/src/infra/storage/photo-upload.ts`, `isPhotoUploadRoute`) names that route, and the new audit action
  `PRODUCT_PHOTO_UPLOADED` is written nowhere. `main` has neither.
- **Consequence:** the restaurant app cannot typecheck on that branch, so its CI cannot pass, and the picker could not
  upload anything. The commit message says the change was checked with screenshots: the SDK method and the controller
  probably exist in work not pushed yet (its notes name « D1.3.2 », a plan this repository does not hold).
- **Fix:** push the SDK method and the controller with the branch — the owner of the restaurant only, on its own product,
  stored like the logo and the cover, with tests — or take the picker out until they exist. For the repository's owner.
- **Verify:** on the branch, `pnpm --filter @djafat/restaurant typecheck` passes; an owner's photo is stored and shown in
  the menu; another restaurant's owner gets 404.
- **Sync S-069 note (2026-12-06), BRANCH (read with `git show`, not run):** `90eec3e` (kcerha, 19:26) pushes the half left
  behind: `uploadPhoto` in `packages/sdk/src/restaurant.ts` (the photo as the body, its type from `photoContentType`),
  `POST /products/:id/photo` in `catalog-management.controller.ts` (`@RequireAuth`, `@RequirePermission('menus:write')`, 200) and `ProductsManagementService.uploadPhoto`: `assertCanManage` on the product's restaurant before anything is
  stored, the file kept public like the logo and the cover, the address replaced under an advisory lock per product, the
  new file removed if the write fails and the old one once no product shows it, `PRODUCT_PHOTO_UPLOADED` audited.
  `PhotoStorage` comes from the global `ObjectStorageModule`, so the API can still start. The new dependency breaks the
  service's unit test, and `uploadPhoto` has no test of its own: [`TEST-09`](#test-09). The Verify step is not re-run.
- **Sync S-075 note (2026-12-07):** RUN — merged with `main` (`59a7a50`), the route, the SDK method and the picker work
  together. In Chrome on production builds (the merged API on a spare port, photos in a scratch folder), the owner of Chez
  Fatimé picks a JPEG in « Photo du plat »: the edit window shows it at once, the dish's `imageUrl` becomes
  `<API>/v1/files/public-….jpg`, the API serves it (200 `image/jpeg`), it is still there after a reload, and the customer
  site shows it through `next/image` (`main`'s `next.config.mjs`, kept in the merge's one conflict) with no refused request.

### TEST-08

**The owner's branch drops a sign-up step's name but one API test still expects it** · Broken · Medium · BRANCH · Status: Resolved on `main` — PR #49 merged as `3601f8f` (the same code as the checked `00c5b49`, 0.36.0; `main`'s checks green) _(added 2026-12-05, sync S-067; updated 2026-12-06, sync S-069; updated 2026-12-07, sync S-075; updated 2026-12-07, sync S-076)_

- **Where:** commit `1e9b297` (kcerha, 2026-12-05) splits the restaurant's step « Horaires et menu » (`hours_menu`) into
  `hours` and `menu` — `packages/core/src/onboarding/application-checklists.ts`, the SDK's texts, the restaurant's steps,
  an integration test — but `apps/api/src/modules/catalog/restaurant-application.service.spec.ts` (lines 63, 94 and 237)
  still looks for `hours_menu`.
- **Consequence:** read, not run: line 63 compares a step with a value its type no longer holds (a typecheck error) and
  the three expectations cannot match, so the API's typecheck and unit tests fail on the branch.
- **Fix:** the same split in those three places, then the API's unit tests. For the repository's owner.
- **Verify:** on the branch, `pnpm --filter @djafat/api typecheck` and `pnpm --filter @djafat/api test` pass.
- **Sync S-069 note (2026-12-06), BRANCH (read, not run):** `081c6e0` (kcerha, 19:28) looks for `hours` and `menu` apart,
  checks that each is done on its own (« D1.3.3 »), moves the photos and papers steps to indexes 3 and 4, and expects
  `missing: ['menu']` when the last dish goes during the review — consistent with the split. The `describe` titles still
  say « four steps » ([`DOC-04`](#doc-04)). The API's typecheck still fails on the branch, for another reason:
  [`TEST-09`](#test-09).
- **Sync S-075 note (2026-12-07):** RUN — merged with `main`, `verify --full` runs the API's unit tests and
  `account-onboarding.int.spec.ts` (which expects the five steps) without failure.

### TEST-09

**The owner's branch gives the product service a fourth dependency; its unit test still passes three** · Broken · Medium · BRANCH · Status: Resolved on `main` — PR #49 merged as `3601f8f` (the same code as the checked `00c5b49`, 0.36.0; `main`'s checks green) _(added 2026-12-06, sync S-069; updated 2026-12-07, sync S-075; updated 2026-12-07, sync S-076)_

- **Where:** commit `90eec3e` (kcerha, 2026-12-05) adds `private readonly photos: PhotoStorage` to the constructor of
  `ProductsManagementService` (`apps/api/src/modules/catalog/products-management.service.ts`), while
  `products-management.service.spec.ts` (lines 95, 104, 115, 126, 160, 180 and 191) still calls
  `new ProductsManagementService(prisma, auditStub(), restaurants…)`.
- **Consequence:** read, not run: `apps/api/tsconfig.json` includes `src/**/*.ts`, so the API's typecheck reports
  « Expected 4 arguments, but got 3 » (TS2554) seven times and the branch's CI cannot pass; vitest does not typecheck,
  so those seven tests would still run. `uploadPhoto` — an authorization, a lock, two clean-ups — has no test.
- **Fix:** a `PhotoStorage` stub in the seven calls, and tests of `uploadPhoto`: the owner's own product only, the old
  photo removed only when no product shows it, the new file removed when the write fails. For the repository's owner.
- **Verify:** on the branch, `pnpm --filter @djafat/api typecheck` and `pnpm --filter @djafat/api test` pass, tests of
  `uploadPhoto` among them.
- **Sync S-075 note (2026-12-07):** RUN — fixed by us in `17ee998` at the user's request (« Fuller fix, then merge »),
  although backend test code: the seven calls get a `PhotoStorage` stand-in (what they check is unchanged), and
  `uploadPhoto` has seven tests — a non-member refused before anything is stored, an unknown dish NotFound first, the
  owner's photo stored public and linked (audit logged), the replaced photo removed only when no other dish shows it and
  never when it is not DJAFAT's, the new file removed when saving fails. Each of three deliberate breaks (always delete,
  no clean-up, no owner check) fails its test; `pnpm --filter @djafat/api typecheck` passes.

### TEST-11

**The owner's PR #58 requires `isActive` on option groups; a restaurant test omits it** · Broken · Medium · RUN · Status: Fixed on the owner's branch (`c4b361d`, PR #58's checks all green) — never on `main`, not counted as open; closes when PR #58 merges _(added 2026-12-13, sync S-088; updated 2026-12-13, sync S-092)_

- **Where:** commit `37a912a` (kcerha, 2026-12-13) adds a required `readonly isActive: boolean` to
  `ManagementOptionGroup` in `packages/sdk/src/restaurant.ts`; `apps/restaurant/src/lib/menu.spec.ts` (line 25)
  declares `const PORTION: ManagementOptionGroup = { … }` without it, and the console's `tsconfig.json` includes
  `src/**/*.ts`. The owner's merge of `main` into the branch (`22cb8e2`) leaves that file unchanged.
- **Observed (RUN, 2026-12-13):** in a clean worktree of `37a912a` (frozen install, shared packages built),
  `pnpm --filter @djafat/restaurant typecheck` fails: `src/lib/menu.spec.ts(25,7): error TS2741: Property 'isActive'
is missing … but required in type 'ManagementOptionGroup'`. Not run by us: the API's tests, lint, build.
- **Why it matters:** PR #58's « lint · typecheck · test · build » job cannot pass. Its first commit could not even
  start the checks (a version conflict with `main`: GitHub runs no `pull_request` workflow while a pull request has
  conflicts); after `22cb8e2` (0.41.0) they run.
- **Fix:** `isActive: true` in that test's `PORTION` group — a frontend file, changed in PR #58 with `mainoufils`'s
  agreement (`docs/PLAN-DE-SUIVI.md`, B-31). For the repository's owner.
- **Verify:** on the branch, `pnpm --filter @djafat/restaurant typecheck` passes and PR #58's checks are green.
- **Sync S-089 note (2026-12-13):** hosted CI confirms it on `22cb8e2` — PR #58's « lint · typecheck · test · build »
  fails at `src/lib/menu.spec.ts(25,7): error TS2741` (run `49103263798`).
- **Sync S-091 note (2026-12-13):** fix present on the branch, unverified — the owner's `c4b361d` (his second merge
  of `main`) adds `isActive: true` to `PORTION` in `menu.spec.ts`; PR #58's checks were still running at this sync.
- **Sync S-092 note (2026-12-13):** verified by CI — on `c4b361d`, « lint · typecheck · test · build », integration and
  Windows all pass (runs `49116722225`, `49116722155`).

### TEST-12

**The owner's PR #61 requires `amountToCollect`; a courier test's offer omits it** · Broken · Medium · RUN · Status: Fixed on the owner's branch — `fc1f8be` adds `amountToCollect: null` to the test's context; PR #61's « lint · typecheck · test · build » and Windows checks passed on it (run `49152025123`), merged with its fix (PR #61, `c9cee04`) _(updated 2027-01-01, sync S-138)_; never broken on `main`, not counted as open _(added 2026-12-13, sync S-094)_

- **Where:** commit `1414633` (kcerha, 2026-12-13, B-10) adds a required `readonly amountToCollect: MoneyJson | null` to
  `DeliveryContext` in `packages/sdk/src/courier.ts`; `apps/courier/lib/offer.spec.ts` builds an offer with
  `satisfies DeliveryOffer` and its context has no `amountToCollect`.
- **Observed (RUN, 2026-12-13):** in a clean worktree of `1414633` (frozen install, shared packages built),
  `pnpm --filter @djafat/courier typecheck` fails: `lib/offer.spec.ts(27,5): error TS2375 … not assignable to type
'DeliveryContext'`, then four TS2345 on the calls (lines 50, 68, 74, 78). The branch's checks have not run yet: PR #61
  conflicts with `main` on the version (it says 0.41.0, `main` is 0.42.x).
- **Fix:** `amountToCollect: null` in that test's context — a frontend line, agreed in `docs/PLAN-DE-SUIVI.md` (B-10),
  made in PR #61 by the owner; then update from `main` with the next free version.
- **Verify:** on the branch, `pnpm --filter @djafat/courier typecheck` passes and PR #61's checks are green.

### FE-18

**Every page's first load is too heavy for slow 3G: main content after 11–15 s** · Needs Improvement · Medium · RUN · Status: Open on `main` _(added 2026-12-13, sync S-101)_

- **Where:** all web apps. Site: React and Next ≈ 100 KiB compressed, the brand font 59 KiB preloaded on every page,
  shared code ≈ 80 KiB (forms and phone checks 28 KiB, real-time client 14 KiB, loaded on every page), links' route
  prefetches. Courier web app: one 1.38 MB JavaScript file (386 KiB compressed) for every screen.
- **Observed (RUN, 2026-12-13, FEAT-037):** Lighthouse 12.8.2, low-end phone, HTTP cache emptied before each page,
  production builds of `0.44.0`'s branch on a test stack. Slow 3G (400 ms, 400 kbit/s, CPU ÷4): site pages 380–570 KiB,
  largest contentful paint 11.6–14.6 s (first paint 3.2–4 s); restaurant board 304 KiB, 11.2 s; courier app 400 KiB,
  12.1–12.5 s (first paint 9.6 s). Lighthouse's own « slow 4G » profile: 3.2–4.8 s everywhere. Accessibility 100 and
  layout shift under 0.1 on all nine pages after FEAT-037's fixes.
- **Why it matters:** N'Djamena's mobile networks are often closer to the 3G profile than to 4G at busy hours; a first
  visit then shows the page's content after more than 10 s.
- **Fix:** plan F-75 (site and consoles: font, per-page loading of forms and real-time code, prefetches, cover image,
  AVIF) and F-76 (courier app split per screen), each change measured before and after with
  `scripts/e2e/browser/measure.mjs`.
- **Verify:** the same measurement, cache emptied, under 10 s for the main content of each page on the slow-3G profile.
- _(updated 2026-12-13, sync S-104)_ **Partly addressed on our local branch `feat/premier-chargement` (`96826fb`,
  FEAT-038, 0.45.0), RUN:** site and restaurant console — font subset (59 → 37 KiB, same outlines), SDK and domain
  package (and the kit, for the site) bundled from their ES sources (site −15 to −58 KiB per page, console −17 KiB), no
  advance download when the phone reports a slow connection, AVIF photos, console menu thumbnails resized
  (733 → 258 KiB). With the browser's own network slowed (`measure.mjs --real`), `main` → branch: home 5.3 → 4.2 s,
  restaurant 11.5 → 6.3 s, dish 10.9 → 7.3 s, cart 13.8 → 12.8 s, order 13.7 → 12.5 s, account 12.2 → 11.1 s, board
  11.0 → 10.8 s. Still over 10 s: cart, order, account, console (content built in the browser after API calls, cart and
  addresses read twice — plan F-77; console renders nothing before its code — F-79; [`API-05`](#api-05)); the test bench
  serves HTTP/1.1 where production serves HTTP/2 (F-78). The admin console and the courier app (F-76) are not done.
- _(updated 2026-12-18, sync S-107)_ **Further on our local branch `feat/vitesse-suite` (`4edc4df`, FEAT-039, 0.46.0),
  RUN:** the site's cart page reads the cart and the addresses once each (3 API calls instead of 5): main content
  12.8 → 11.2 s with the browser's network slowed; the restaurant console sends a neutral loading screen, first paint
  9.1–9.3 → 3.8 s (its content arrives as before, 10.8 s). The courier app split per screen was measured and not kept:
  no faster (shared libraries are 97 % of its weight). Still over 10 s: the cart, an order, the account, the console's
  content, the courier app.
- _(updated 2026-12-19, sync S-109)_ **New reference, our local branch `feat/banc-http2` (`d61f94f`, FEAT-040, 0.47.0),
  RUN:** the bench now serves through Caddy (production's image and configuration) in HTTPS and HTTP/2. Same sources,
  old bench → new, browser's network slowed, two passes each: home 4.2 → 4.1–4.2 s, restaurant 6.3 → 7.1–7.2 s (the
  cover photo now shares the slow line with the dish thumbnails), dish 8.2 → 6.4 s, cart 11.3 → 10.9 s, order 12.8 →
  12.2–12.6 s, account 11.1 → 10.9–11.0 s, board 10.8 → 10.1–10.7 s, console menu 12.7 → 12.5 s, courier 13.5–14.9 →
  13.7–13.8 s. Lighthouse's simulated profile shows 2–10 s less on the new bench; the slowed browser stays the
  reference. The courier web app built with Expo's tree-shaking: 397 → 382 KiB sent, first screen 12.0 → 11.6 s. Leads
  found: Caddy compresses on the fly at a fast `zstd` level — the courier file precompressed with Brotli would be
  293 KiB (plan F-81, touches production's `Caddyfile`); an Expo upgrade (F-80). Still over 10 s: the cart, an order,
  the account, the console's content, the courier app. The demo's dish photos come from the internet (`pd.w.org`); on a
  slow connection Next's optimiser gives up after 7 s (three answered 500 in one simulated pass) — a bench limit, not a
  product defect.
- _(updated 2026-12-19, sync S-111)_ **Our branch `feat/page-restaurant` (`28dd068`, FEAT-041, 0.48.0), RUN, simulated profile only:** code
  sent +23 KiB on a restaurant's page (menu, cart column, dish panel), +10–11 KiB on the home page, a dish and the
  cart; accessibility 100 and layout shift at most 0.076 (as on `main`). Lighthouse's simulated LCP swings between runs
  of one build (restaurant 6.6 or 11.8 s): content streamed after a `loading.tsx` is revealed by React at once if it
  arrives before the browser's first frame, otherwise ~300 ms later, and the simulation then counts every request
  started meanwhile — the same race shows in 7 of 8 earlier simulated home measures. Compare code bytes, observed
  timings or the `--real` profile, not one simulated LCP. `--real` not re-run for FEAT-041. Figures: FEAT-041
  `progress.md`.
- _(updated 2026-12-26, sync S-123)_ **Re-measured on our branch `feat/site-finitions` (FEAT-045, 0.52.0,
  SPEC-045-06), RUN:** the final build against `main`, six passes per measure, accessibility 100 — within 26 ms of
  `main` everywhere: the home page 4,027.5 ms and a restaurant 5,773 ms with the browser's network slowed (`--real`),
  1,505.5 ms and 2,042 ms on Lighthouse's slow 4G; the LCP elements unchanged. `experimental.inlineCss` was tried and
  dropped (slower on a restaurant's page). Under 2.5 s on slow 4G (the target of `docs/03`), not on slow 3G: which
  profile counts is the user's call (FEAT-045-Q12); plan R-18 left unticked. Open.
- _(updated 2026-12-27, sync S-126)_ **Courier app, on our branch `feat/livreur-finitions` (`d8ac35a`, FEAT-046,
  plan F-81), RUN locally:** the web build writes Brotli (level 11) and zstd copies of its files, and the bench's Caddy
  sends them as they are (`precompressed br zstd`): the one script, 1,268,872 bytes (+3 %, the sign-up screens),
  arrives in 309,673 bytes, against 372,031 compressed on the fly for `main`'s build. Production's Caddy needs the
  same line (plan B-96, the owner's); until then it compresses on the fly, as before. Not re-measured on the slow-3G
  profile; open.
- _(updated 2026-12-27, sync S-127)_ **In 0.53.1 (`9601d7b`), RUN locally:** the script 1,268,883 bytes, 309,737 in
  Brotli and 325,548 in zstd; the 309,673 above was measured on 0.53.0. Open.
- _(updated 2026-12-27, sync S-128)_ The courier part is on `main` since PR #83 (`7b0484a`, 0.53.1); production sends
  the files compressed on the fly until its Caddy gets `precompressed br zstd` (plan B-96). Open.

### FE-19

**After a long sleep, the live connection is refused once and never comes back** · Broken · Medium · RUN · Status: Resolved on `main` for the site and the consoles — PR #90 merged as `288f2fa` (0.56.4) _(added 2026-12-27, sync S-134; updated 2026-12-27, sync S-136)_

- **Where:** `lib/realtime.ts` of the site, the restaurant console, the courier app and the customer app. The admin console
  got the rule with FEAT-049.
- **Observed (RUN, `main`'s production builds on our bench):** a page open and live, its access token expired, the socket
  cut. socket.io comes back, the server answers `44/rt {"message":"unauthorized"}`, and socket.io never tries a refused
  connection again. Restaurant board: « Hors ligne — mise à jour toutes les 20 s » for the 65 s watched, although its
  session had been renewed by the reading every 20 s. The order's page of the site: « Suivi en direct indisponible —
  rechargez… »; the restaurant accepted, and 40 s later the page still said « Commande reçue ».
- **Why it matters:** the normal case of a phone or a computer put to sleep for more than 15 minutes. New orders reach the
  restaurant up to 20 s late; the customer's page stops until it is reloaded. `FE-02`'s fix covered only a socket the
  server closes, not one it refuses.
- **Fix:** `liveReconnect` in `packages/sdk`: renew the session, then reconnect, at most once a minute; used by the site and
  the two consoles. The courier and customer Expo apps keep the old code: read, not run. They open a new socket when any
  request renews their token.
- **Verify:** the « FE-19 » tests of `restaurant-pages.spec.mjs` and `order-tracking.spec.mjs` pass; they fail on `main`'s
  build (seen).

### TEST-13

**The browser journey fails between 22:00 and 06:00 N'Djamena: no cash for a new customer** · Broken · Medium · RUN · Status: Resolved on `main` — fix on `main` since PR #68 (`e9c1321`, 0.45.0); the browser job passed on four CI runs started at night since, one of them on `main` _(updated 2026-12-26, sync S-125)_; was fixed on our local branch `feat/premier-chargement` (`96826fb`) _(added 2026-12-13, sync S-104)_

- **Where:** `scripts/e2e/browser/` (FEAT-037, on `main` since 0.44.1) with the seeded customer of a fresh database and
  the cash rule `scoreCustomerTrust` (`packages/core/src/trust/cod-trust.ts`, FEAT-015).
- **Observed (RUN, 2026-12-13 at 22:10 N'Djamena):** the order placed on the site lands on « Payez votre commande »,
  « Aucun moyen de paiement n'est disponible pour cette commande » — `GET /v1/payments/methods-for-order/:id` answers
  200 without cash. A brand-new verified account with no delivered order scores 40 − 15 (night) = 25 < 30: tier T0, no
  cash. In the day it scores 40 (T1). The CI job « parcours dans un navigateur » fails on any run started between 21:00
  and 05:00 UTC, on every branch based on `main`.
- **Fix:** the launcher ages the seeded customer's account by 30 days in the test database before the journey
  (`prisma db execute`; no route can), SPEC-037-01 v2 R7: 35 points at night, 50 in the day.
- **Verify:** `pnpm test:e2e` on a fresh database at night (done at 22:12, and with CI's variables only: 2 of 2), then
  the CI job green on a run started at night once merged.
- _(updated 2026-12-18, sync S-105)_ **Seen in CI (RUN, GitHub):** the job failed at that step on the owner's PR #61
  (run started 2026-12-14 22:08 UTC) and PR #65 (22:37 UTC), both based on `main`: `page.waitForURL` timed out after
  « Commander » (line 86).
- _(updated 2026-12-18, sync S-106)_ **On `main`:** PR #68 merged as `e9c1321` (0.45.0). Its browser job passed (a
  daytime run); the night case is verified locally, not yet in CI.
- _(updated 2026-12-26, sync S-125)_ **Verified in CI (RUN, GitHub):** four runs started at night since the merge,
  each on a commit that contains the fix, the browser job passing on its first attempt — `50581306154` (push to
  `main`, `cd00c9e`, the job at 04:33 UTC, 05:33 in N'Djamena), `50928504298` (PR #78, 00:47), `51209277390` (PR #79,
  01:33) and `51222015909` (PR #80, 02:49). Resolved.

### FE-20

**The cart answers in English for a sold-out dish, and never says the restaurant closed** · Broken · Medium · RUN · Status: Resolved on `main` — PR #103 merged as `ee811dd` (0.59.2) _(added 2027-01-01, sync S-138; updated 2027-01-01, sync S-146)_

- **Where:** `apps/web/src/app/panier/page.tsx`, line 170 (the total's refusal) and line 371 (the order's).
- **Observed (RUN, our bench):** the restaurant marks a dish of the cart « épuisé »: « Total indisponible — "Frites" is no longer
  available — remove it from your cart to continue. » The restaurant closes after the dish was added: the cart says nothing,
  « Commander » stays active, then « Impossible de créer la commande. Vérifiez votre panier et réessayez. » — the cart is
  fine, the restaurant is closed.
- **Why it matters:** two ordinary moments of a restaurant's day, on the page where the customer pays.
- **Fix:** French texts for the codes the server already sends (`CART_ITEM_UNAVAILABLE`, `CART_ITEM_INVALID_OPTIONS`,
  `RESTAURANT_CLOSED`). No server change.
- **Verify:** both situations on the bench, in French, each saying what to do.
- _(updated 2027-01-01, sync S-139)_ **Fixed on our branch `feat/front-avant-essais` (FEAT-051, SPEC-051-03), RUN on the bench:** the
  sold-out dish is named, with « Retirer » beside it; « Restaurant fermé » is said before ordering. Open until merged.

### FE-21

**A cancelled order leaves the restaurant's board without a word or a sound** · Broken · Medium · RUN · Status: Resolved on `main` — PR #103 merged as `ee811dd` (0.59.2) _(added 2027-01-01, sync S-138; updated 2027-01-01, sync S-146)_

- **Where:** the board of `apps/restaurant`; plan F-21 (its B-30 says the server already sends the events).
- **Observed (RUN, our bench):** the administrator cancels an accepted order: its card leaves the board 1.8 s later, no message,
  no sound. « Historique » opens on « Livrée »: the order shows only after « Annulée », then « Filtrer ».
- **Why it matters:** the kitchen may go on cooking, or look for an order that no longer exists.
- **Fix:** say it on the board until someone has read it.
- **Verify:** the same steps on the bench.
- _(updated 2027-01-01, sync S-139)_ **Fixed on our branch `feat/front-avant-essais` (FEAT-051, SPEC-051-04), RUN on the bench:** a bar
  and a sound on every page until « Vu », and a bell that keeps the day's news. Open until merged.

### FE-22

**« Appelez DJAFAT » without a number: courier app, restaurant Support page** · Needs Improvement · Medium · RUN · Status: Resolved on `main` — PR #103 merged as `ee811dd` (0.59.2) _(added 2027-01-01, sync S-138; updated 2027-01-01, sync S-146)_

- **Where:** signed-in courier app: `lib/steps.ts:123`, `lib/errors.ts:17`, `lib/home.ts:128`, `app/(app)/papers.tsx:87`;
  restaurant console: `app/restaurant/support/page.tsx`.
- **Observed (RUN, our bench):** after five wrong delivery codes, the courier reads « Trop de codes faux : appelez DJAFAT pour
  terminer la livraison. », with no number and no link. The restaurant's Support page says the online support is « pas encore
  disponible », and to call the customer « via les coordonnées fournies à la commande », which the console never shows (CODE).
- **Why it matters:** the courier is at the door with the food, and the team has no screen to finish the delivery either
  (plan B-60).
- **Fix:** the help link both apps already have on their sign-in pages.
- **Verify:** each message carries a link that opens WhatsApp or the phone.

## Low

- _(updated 2027-01-01, sync S-139)_ **Fixed on our branch `feat/front-avant-essais` (FEAT-051, SPEC-051-02), RUN on the bench:** « Appeler
  DJAFAT » and WhatsApp in the courier app and on the restaurant's Support page. In production they dial the order number until
  B-104. Open until merged.

### API-05

**The API never lets browsers keep a CORS permission: an extra round trip before most calls** · Needs Improvement · Low · RUN · Status: Open on `main` _(added 2026-12-13, sync S-104)_

- **Where:** the API's CORS setup (`apps/api`), answering `OPTIONS` preflights without `Access-Control-Max-Age`.
- **Observed (RUN, 2026-12-13, test stack):** `OPTIONS /v1/carts` with `Origin` and `authorization` → 204 with
  allow-origin, methods and headers, no max-age. Browsers keep such an answer 5 s by default, so the web apps (another
  origin than the API) ask again before most calls: one extra round trip each, about 0.4 s on slow 3G.
- **Fix:** `maxAge` in the CORS options (for example 7200 s, Chrome's ceiling); plan B-83.
- **Verify:** the header on a preflight; a second call to the same route within that time sends no `OPTIONS`.

### TEST-14

**`verify --full` runs the integration tests and the browser suite on one database: the admin journey fails** · Broken · Low · RUN · Status: Resolved on `main` — PR #73 merged as `a54395c` (0.48.1, sync S-114); fixed on `fix/verify-full-e2e-db` (`2e7c81e`): `e2e` gets its own fresh database and Redis index, and `verify --full` passes both steps (RUN) _(added 2026-12-19, sync S-111; updated 2026-12-19, sync S-113, S-114)_

- **Where:** `scripts/pipeline/verify.mjs` (`--full` runs `test:int`, then `e2e`, on the same `DATABASE_URL`);
  `apps/api/test/identity.int.spec.ts` (enrols the seeded admin in two-step login and leaves it on);
  `scripts/e2e/browser/order-journey.spec.mjs` SPEC-037-01-SC02 (enrols the same admin).
- **Observed (RUN, 2026-12-19, FEAT-041):** with PostgreSQL, Redis and Docker up, `verify --full` passes `test:int`,
  then `e2e` fails: `POST /auth/mfa/setup` → 409 « MFA is already enabled for this account » (two runs, same result).
  The browser suite alone on a fresh database, same build: 9 of 9. Earlier, the orders the integration tests leave on
  the restaurant board made SC01's locator ambiguous (fixed in FEAT-041: it targets the order's card). FEAT-037 to
  FEAT-040 have no `--full` report with both steps, so this is the first time they ran together. CI runs them as
  separate jobs on fresh databases: not affected.
- **Why it matters:** the local full check reports a new failure on every branch, which would hide a real browser
  regression.
- **Fix:** a fresh database for `e2e` in `verify --full`, as in CI (or turn the seeded admin's two-step login off
  before the journey).
- **Verify:** `verify --full` with PostgreSQL, Redis and Docker up: `test:int` and `e2e` both pass.
- **Fixed on the branch (RUN, 2026-12-19, sync S-113):** `scripts/pipeline/lib/e2e-isolation.mjs` gives `e2e` a
  database next to `DATABASE_URL`, `<name>_verify_e2e` (dropped, created, migrated, seeded), and a Redis index of its
  own (15, or 14 when `REDIS_URL` is already on 15), emptied; `test:int` keeps the given ones. 13 tests
  (`scripts/pipeline/test/e2e-isolation.test.mjs`). `verify --full` on an isolated test database: every step passes,
  `test:int` (74 s) then `e2e` (133 s) on `djafat_e2e_verify_e2e` and index 15. Not run on Windows.

### TEST-15

**The « Commande en cours » bar's unit test can read the page spacing before the bar has set it** · Needs Improvement · Low · RUN · Status: Open, on `main` since FEAT-042 (`fdd2b88`, 0.49.0); fix on `main` — PR #77 merged as `769d4e6` (0.51.1), green on PR #77 and on `main` after the merge, two CI runs; resolved after more green runs _(updated 2026-12-20, sync S-121)_; was on our branch `fix/tests-ci-instables` (`ca39cc9`): the test waits for the spacing (`waitFor`, same expected value); 24 of 24 runs pass, four in parallel (RUN) — open until merged and its Verify step run in CI _(updated 2026-12-20, sync S-120)_ _(added 2026-12-20, sync S-119)_

- **Where:** `apps/web/src/components/site/OrderBar.spec.tsx:73` (SPEC-042-02-SC01), `expect(space()).not.toBe('0px')`
  right after `await screen.findByRole('link', …)`. The bar sets `--djafat-order-bar-space` in a `useEffect`
  (`apps/web/src/components/site/OrderBar.tsx:107-110`), which runs after the link is already in the page.
- **Observed (RUN, 2026-12-20):** PR #76's Linux job « lint · typecheck · test · build » (run `50650831925`, job
  `156291926920`) failed on this assertion alone — « expected '0px' not to be '0px' », 1 of 473 site tests. The same
  commit passed when that job was run again. Locally the spec passed 32 times out of 32 (four loops in parallel), and
  the whole site suite passed in that branch's `verify --full`. FEAT-044 does not touch the bar, its spec or the parts
  of the shared fake API it uses.
- **Why it matters:** a red run without any defect, on Linux or Windows, can block a merge. Until it is fixed, the
  remedy is a fresh run, never a change to the expected value.
- **Fix:** let the test wait for the effect — `await waitFor(() => expect(space()).not.toBe('0px'))` — with the same
  expected value. The bar itself is correct: the spacing follows the bar once it is drawn.
- **Verify:** the spec passes repeatedly under load (for example 500 runs, several in parallel), and CI stays green on
  it.

### TEST-16

**In CI, the home page's long-order browser test loses the API answer it fetches again (« socket hang up »)** · Needs Improvement · Medium · RUN · Status: Resolved on `main` — PR #77's fix (`769d4e6`, 0.51.1): the browser job passed on its first attempt on all 12 CI runs that contain it, 20 to 26 Dec. (4 on `main`, 8 on pull requests) _(updated 2026-12-26, sync S-125)_; was open, on `main` since FEAT-043 (`91d781a`, 0.50.0); fix on `main` — PR #77 merged as `769d4e6` (0.51.1), green on PR #77 and on `main` after the merge, two CI runs; resolved after more green runs _(updated 2026-12-20, sync S-121)_; was on our branch `fix/tests-ci-instables` (`ca39cc9`): the answer is built in the test, no `route.fetch`; the browser suite passes locally (RUN) — open until merged and its Verify step run in CI _(updated 2026-12-20, sync S-120)_ _(added 2026-12-20, sync S-119)_

- **Where:** `scripts/e2e/browser/home-and-list.spec.mjs:199-204` (SPEC-043-03-SC08): `page.route` catches
  `/orders/mine?…status=delivered`, calls `route.fetch()` to get the real answer, then fulfils it with one delivered
  order.
- **Observed (RUN, 2026-12-20):** `main`'s CI on `bd98e83`, job « parcours dans un navigateur (e2e) », failed on this
  test in both attempts (run `50652635873`, 16:53 and 17:04 UTC): `route.fetch: socket hang up`, then the card
  « Votre dernière commande » never appears. The API log in the job's report has no request for
  `status=delivered` at that moment: the connection was dropped before the API, between Playwright and the local Caddy.
  The same tree passed this job on PR #76 (16:32 UTC), and on PR #75 and `6504ef8`; the whole browser suite passed
  locally on `bd98e83` at 18:08 N'Djamena (20 of 20, own database). Same runner image and Chrome
  (159.0.8154.58) in the passing and failing runs. No site code is involved: the failure is in the test's own fetch.
- **Why it matters:** `main` shows a red check after a merge whose tree passed every check; a real browser regression
  would look the same.
- **Fix:** do not fetch the answer again — fulfil with a body built in the test (`{ items: [order], page: 1, limit: 1,
total: 1 }`); the customer has no delivered order, so nothing real is lost. Keep the assertions.
- **Verify:** the browser job passes on several CI runs in a row (pull request and `main`).
- _(updated 2026-12-26, sync S-125)_ **Verified in CI (RUN, GitHub):** since PR #77's fix (`ca39cc9`), the browser job
  passed on its first attempt on every CI run whose commit contains it — 12 runs from 20 to 26 Dec.: on `main`
  `769d4e6`, `50e7a1b`, `97ac125` and `9473ae1`; on pull requests #77, #78 (`c1f47e2`), #79, #80 (three runs) and #82
  (two runs). None failed. Resolved.

### TEST-17

**In CI, the offline browser test can miss « Vous êtes hors connexion »** · Needs Improvement · Low · RUN · Status: Resolved on `main` — PR #77's fix (`769d4e6`, 0.51.1): the browser job passed on its first attempt on all 12 CI runs that contain it, 20 to 26 Dec. (4 on `main`, 8 on pull requests) _(updated 2026-12-26, sync S-125)_; was open, on `main` since FEAT-042 (`fdd2b88`, 0.49.0); fix on `main` — PR #77 merged as `769d4e6` (0.51.1), green on PR #77 and on `main` after the merge, two CI runs; resolved after more green runs _(updated 2026-12-20, sync S-121)_; was on our branch `fix/tests-ci-instables` (`ca39cc9`): the test waits for `networkidle` before going offline; the browser suite passes locally (RUN) — open until merged and its Verify step run in CI _(updated 2026-12-20, sync S-120)_ _(added 2026-12-20, sync S-119)_

- **Where:** `scripts/e2e/browser/order-tracking.spec.mjs:182-183` (SPEC-042-03-SC08): `ctx.setOffline(true)` then
  `expect(status).toHaveText(OFFLINE)` within 15 s.
- **Observed (RUN, 2026-12-20):** the second attempt of `main`'s CI on `bd98e83` (job `156301072623`): after going
  offline, the status showed « De nouveau en ligne » (7 polls), then nothing (12 polls), never the offline text. It
  passed in the first attempt, on PR #76, and locally (20 of 20 at 18:08 N'Djamena).
- **Cause (RUN, the job's trace)** _(updated 2026-12-20, sync S-120)_: at 1366 px the page sent four API requests on
  load; two of them (`/users/me/addresses`, `/notifications/unread-count`) answered about 8 ms after `setOffline(true)`.
  An answer means the network is back (SPEC-042-03 R3), so the banner went to « De nouveau en ligne » — the site
  followed its rule; the test switched off while the page was still loading.
- **Why it matters:** an intermittent red check; the offline banner itself is not shown to be broken (it appeared in
  every other run).
- **Fix:** find why the page reports « De nouveau en ligne » right after Chrome's offline switch (an `online` event or a
  successful request racing the switch), then make the test wait for the page to be idle before going offline.
- **Verify:** the browser job passes on several CI runs in a row.
- _(updated 2026-12-26, sync S-125)_ **Verified in CI (RUN, GitHub):** since PR #77's fix (`ca39cc9`), the browser job
  passed on its first attempt on every CI run whose commit contains it — 12 runs from 20 to 26 Dec.: on `main`
  `769d4e6`, `50e7a1b`, `97ac125` and `9473ae1`; on pull requests #77, #78 (`c1f47e2`), #79, #80 (three runs) and #82
  (two runs). None failed. Resolved.

### TEST-18

**In CI, the restaurant page's tab test can miss « Plats » after scrolling back up** · Needs Improvement · Low · RUN · Status: Resolved on `main` — PR #107 merged as `c6eb031` (fix `1bf8e9d`, 0.61.1); both parts of its Verify step done _(added 2026-12-27, sync S-126; updated 2027-01-02, sync S-153)_

- **Where:** `scripts/e2e/browser/restaurant-page.spec.mjs:129-160` (SPEC-041-01-SC01, SC02): a tap on « Boissons »,
  checks that the row sticks under the site's bar and that the section's title shows under it, then
  `page.mouse.wheel(0, -3000)` and « Plats » expected with `aria-current="true"` within 15 s. The page:
  `apps/web/src/components/menu/RestaurantMenu.tsx:80-150` — a touched tab stays marked until the person's own wheel,
  touch, pointer or key; each scroll then measures the section being read, once per frame.
- **Observed (RUN, GitHub, 2026-12-26):** `main`'s CI on `d88b5e2` (run `52020499696`), browser journey: 30 of 31
  passed; this test failed — « Plats » without `aria-current` on all 19 polls. The same tree (`39e9037`) passed about
  20 minutes earlier in PR #78's CI (run `52018385967`), and the test passed in our branch's `verify --full` on
  `bb7123e` (2026-12-27). Among the CI runs listed as failed since FEAT-041 merged (19 Dec.), the only other one
  (`50652635873`, 20 Dec.) failed on other tests ([`TEST-16`](#test-16), [`TEST-17`](#test-17)); a run that passed on
  a second attempt would not show there.
- **Likely cause (CODE, read, not reproduced):** the checks before the wheel can already hold while the smooth scroll
  started by the tap is in its last pixels; a wheel at that moment may not stop that scroll in Chrome, which then ends
  on « Boissons », so the section measured after the wheel is « Boissons » again.
- **Why it matters:** a red check on `main` without a defect shown in the page, which can block a merge. Until it is
  fixed, the remedy is a fresh run of the job, never a change to the expected value.
- **Fix:** let the test wait until the page has stopped scrolling (the same position over two frames, or `scrollend`)
  before the wheel, with the same expected values.
- **Verify:** the test passes repeatedly under load locally, and the browser job stays green on several CI runs in a
  row.
- _(updated 2026-12-27, sync S-127)_ **Passed** in PR #83's browser job on `bb10629` (run `52054373733`), and in
  `verify --full` on our branch's `729ce82` and `9601d7b`. Not fixed; open.
- _(updated 2026-12-27, sync S-128)_ **Passed** again in PR #83's browser job on `7ace2ed` (run `52058077904`) and in
  `main`'s CI on `7b0484a` (run `52059061694`). Not fixed; open.
- _(updated 2027-01-02, sync S-152)_ **Fix on `main`** (`1bf8e9d`, 0.61.1, PR #107): the test waits until the page has stopped before
  it turns the wheel; the expected values are the same. The browser job's test passed on PR #107, on `main` at `c6eb031` and on PR #108.
  Open until more green runs, as its Verify step asks.
- _(updated 2027-01-02, sync S-153)_ **Verified (RUN).** Locally, 40 times out of 40 with seven of the ten processors kept busy, on production
  builds and a private database. On GitHub, the test passed in five more browser jobs in a row: `0d32daa`, PR #109, `dbce13e`, PR #110 and
  `8f538aa`. The first failure itself was never reproduced, so its cause stays the one read in the code.

### TEST-19

**The browser runner's own test fails on macOS: it compares a temporary folder with its resolved path** · Needs Improvement · Low · RUN · Status: Open on `main` since PR #78 (`d88b5e2`, 0.52.2) _(added 2026-12-27, sync S-126)_

- **Where:** `scripts/e2e/browser/run.test.mjs:57-76` (« passes arguments, environment and cwd through correctly,
  with shell: false »): `assert.equal(path.resolve(out.cwd), path.resolve(cwd))` with `cwd = os.tmpdir()`.
- **Observed (RUN, 2026-12-27, macOS, Node 22.23.4):** `node --test scripts/e2e/browser/run.test.mjs` on our branch
  (`bb7123e`) and on `main`'s own files (`d88b5e2`, copied apart): 3 pass, 1 skipped (Windows only), this one fails —
  actual `/private/var/folders/…/T`, expected `/var/folders/…/T`. On macOS `/var` is a link to `/private/var`: the
  child's `process.cwd()` gives the resolved path, and `path.resolve` does not resolve links.
- **Why it matters:** a false failure for anyone who runs the test on a Mac. Neither `verify` (its tooling step runs
  `scripts/pipeline/test/*.test.mjs` only) nor any CI workflow runs this file, so nothing goes red today — and nothing
  runs the Windows fix's tests automatically either.
- **Fix:** compare `fs.realpathSync` of both paths; decide whether `verify` or CI should run the file.
- **Verify:** the test passes on macOS, Linux and Windows.

### TEST-20

**The deployment lock's own test never holds the lock: it fails where `flock` exists** · Needs Improvement · Low · RUN · Status: Fixed — PR #102 merged on `main` as `ec14d56` (0.58.15), together with PR #100 that had it; never counted as open _(added 2027-01-01, sync S-139; updated 2027-01-01, sync S-143)_

- **Where:** `infra/deploy/test/test-install-guards.sh`, the seventh case, « deux déploiements simultanés : le second refuse de
  démarrer ».
- **Observed (RUN, 2027-01-01, a Linux container without network, `flock` from util-linux):** 6 pass, this one fails — « le second
  déploiement a réussi malgré le verrou ». Skipped on the owner's computer (no `flock`), and he says so in his message.
- **Why:** `flock -n 9 -c 'sleep 10'` with a command locks a file named `9`, not the file descriptor; and the `sleep` it runs is
  the test's own stub, which ends at once. Nothing holds `backups/.deploy.lock`.
- **The lock itself works (RUN):** with the holder written `exec flock -n backups/.deploy.lock /bin/sleep 10`, 7 of 7 pass: the
  second deployment stops before touching anything.
- **Fix:** that line. No CI job runs this file.
- **Verify:** 7 of 7 on Linux.
- _(updated 2027-01-01, sync S-141)_ **Done (RUN by us, the same Linux container without network, no skip allowed): 7 of 7.** PR #102
  found the same two causes; the test now checks that the lock is held before it concludes, and a CI job runs the guards on every
  pull request with code. PR #100 must not be merged without it, or its own test stays wrong.

### TEST-21

**In CI, the courier sign-up browser test can lose the request it sends on itself (« socket hang up »)** · Needs Improvement · Low · RUN · Status: Resolved on `main` — PR #109 merged as `dbce13e` (fix `cd7eff2`, 0.62.1); its Verify step done _(added 2027-01-02, sync S-152; updated 2027-01-02, sync S-153)_

- **Where:** `scripts/e2e/browser/courier-signup.spec.mjs` (SPEC-046-02-SC06, « la réponse perdue »): `page.route` catches
  « Devenir livreur », sends it on with `route.fetch()`, then drops the answer.
- **Observed (RUN, GitHub, 2027-01-02):** `main`'s CI on `c6eb031`, browser job `164789469643`: `route.fetch: socket hang up`, 90 tests
  passed, this one failed. The same files had passed this job on PR #107, and passed it again on PR #108. In that run's API log, no
  « Devenir livreur » of this test completed, and the API served the tests after it (read by our other session).
- **Why:** the same weakness as [`TEST-16`](#test-16): the connection between Playwright and the local Caddy is dropped. No application code is
  involved. This test was left out of that fix because the server must really take the request.
- **Why it matters:** a red check on `main` without a defect.
- **Fix:** `route.fetch({ maxRetries: 1 })`: Playwright sends again only when the connection was reset. If the server had already taken the first
  request, the second would answer 409 and the test would fail on its own `[201]`: the expected value is unchanged.
- **Verify:** the test passes locally, then the browser job stays green on several CI runs in a row.
- _(updated 2027-01-02, sync S-152)_ **Checked on our branch (RUN):** a small server that drops the first connection gives the same
  `route.fetch: socket hang up` without the option, and a 201 on the second request with it; the four tests of the file pass on a private
  database and production builds. The CI runs are still to come.
- _(updated 2027-01-02, sync S-153)_ **Verified (RUN, GitHub):** with the fix, the browser job passed four times in a row, this test included:
  PR #109 (run `53219675183`), `main` at `dbce13e` (`53221938731`), PR #110 (`53261342048`) and `main` at `8f538aa` (`53263170825`).

### TEST-22

**The restaurant list's sort test failed once: « Mieux notés » is tapped and the address never changes** · Needs Verification · Low · RUN · Status: Open, cause unknown _(added 2027-01-02, sync S-153)_

- **Where:** `scripts/e2e/browser/home-and-list.spec.mjs:340-361` (SPEC-043-04-SC03): at 390 px, « Trier », then « Mieux notés »; the test
  waits for `/restaurants?sort=rating`.
- **Observed (RUN, our machine, 2027-01-02):** one failure in the first full browser run of `feat/contacts-enregistres`. In the trace, the tap is
  made and the page's data comes back with a 200, but the address does not change before the test's five minutes end.
- **Not reproduced:** it passed in the two full runs that followed, 20 times out of 20 alone, 40 times out of 40 under load,
  and in the last five browser jobs on GitHub (`0d32daa` to `8f538aa`).
- **Not linked to 0.63.0, as far as seen:** the trace holds no request for the contacts, and that version changes no file of this page.
- **Why it matters:** either a weak test, or a tap that a customer would have to repeat. Nothing tells which yet.
- **Fix:** none before a cause. At the next failure, keep the trace and compare the site's navigation with the answer received. Never raise the
  time limit or change the expected address.
- **Verify:** the cause is found and shown, or the test stays green on many CI runs in a row.

### FE-16

**At 360 px the courier app's « Gains aujourd'hui » tile cuts the amount (« 3 000 FC… »)** · Broken · Low · RUN · Status: Resolved on `main` — PR #62 merged as `b87251f` (0.42.1, sync S-095); fixed on `fix/plan-f70-f74-f52` (0.42.1, plan F-74): 20 px under 380 px, two lines at most; checked in Chrome at 360 px (« 4 000 FCFA » whole, « 125 000 FCFA » on two lines) and 390 px (unchanged); resolved once merged _(added 2026-12-13, sync S-090; updated 2026-12-13, sync S-094)_

- **Where:** `apps/courier/components/StatTile.tsx` (FEAT-033), the two tiles of the Accueil side by side.
- **Observed (RUN, 2026-12-13):** courier web build, Chrome at 360×780, private environment: « Gains aujourd'hui »
  shows « 3 000 FC… » and « 4 000 FC… » (captures `docs/features/FEAT-035-argent-du-pilote/assets/exec-livreur-accueil-*-360.png`);
  at 390 px the amount fits.
- **Why it matters:** the day's earnings are what a courier checks most; a cut amount reads as wrong.
- **Fix:** let the value shrink or wrap (or the two tiles stack) under about 380 px; plan `docs/PLAN-DE-SUIVI.md` F-74.
- **Verify:** at 360 px, « 10 000 FCFA » reads whole in the tile.

### FE-17

**A kit `Input` with an error still points its description at the hidden help text** · Needs Improvement · Low · RUN · Status: Resolved on `main` — PR #62 merged as `b87251f` (0.42.1, sync S-095); fixed on `fix/plan-f70-f74-f52` (0.42.1): `helpId` only when the help is rendered, with a test (`Input.spec.tsx`); resolved once merged _(added 2026-12-13, sync S-090; updated 2026-12-13, sync S-094)_

- **Where:** `packages/ui/src/form/Input.tsx`: `helpId` is set whenever `helpText` is given, but the help paragraph
  is not rendered while an error shows, so `aria-describedby` names an element that does not exist.
- **Observed (RUN):** the same code copied into `Select` (FEAT-035) failed its new test
  (`packages/ui/src/form/Select.spec.tsx`: expected the error id alone, got « help error »); fixed there, `Input` left
  as it was.
- **Why it matters:** screen readers skip a missing id, so nothing is read wrong; it is noise, and a trap for the next
  copy.
- **Fix:** set `helpId` only when the help is rendered (`helpText && !error`), as `Select` now does; plan F-73.
- **Verify:** an `Input` test like `Select.spec.tsx`'s second case passes.

### FE-05

**Seeded restaurant and product images do not render** · Broken · Low · LIVE — `seed.ts` uses `placehold.co` URLs that return SVG; `/_next/image` answers 400. Use `.png` URLs in the seed. Development only. _Sync S-007 note (2026-11-14): fix present on `fix/payment-reliability-backlog` (`cb84077`: the seed asks placehold.co for PNG), not on `main` (BRANCH)._ _Sync S-009 note (2026-11-17): fix present on `main` (`c804526`, 0.20.3): the seed's 21 addresses ask for `.png`, and migration 0038 rewrites the stored `placehold.co` ones (all old ones carry the query string its pattern needs). The commit reports the live image optimizer answering 200 `image/png`; not re-checked by us (CODE)._

### FE-06

**Interface polish gaps** · Needs Improvement · Low · LIVE · Status: Resolved on `main` — PR #82 merged as `9473ae1` (FEAT-045, 0.52.1; tree identical to `26d1937`, whose checks passed; `main`'s CI and Security green) _(updated 2026-12-26, sync S-125)_ — no favicon in the three apps (404); on a 390 px screen the header wraps "Déconnexion — Client Test"; the admin order list shows raw status identifiers; the courier list shows only a UUID; login errors are generic whatever the cause. _Sync S-020 note (2026-11-18), CODE: the favicon part is fixed on `main` (`b141593`, pull request #12): the three web apps use the « D » icon through Next.js's `app/icon.png`; each is the 2048 px, 521 KB original, heavy for a favicon (a 512 px version would do). Not checked in a browser._ _Sync S-024 note (2026-11-18): the three favicons are 512 px, 44 KB instead of 521 KB, on `fix/favicon-512` (version 0.21.7); same image, resized._ _Sync S-032 note (2026-11-18): the favicon item is on `main` (pull request #12 added the icons, #16 resized them to 512 px, merged as `034123a`); the other items stay open._ _Sync S-064 note (2026-12-04), RUN: on `feat/refonte-ui-identite` the three web apps take `djafat/icon.png` for their tab (48 px, 936 bytes) and home-screen icon (256 px), and the old `icon.png` files are gone; the admin order list still shows raw statuses (« delivered »)._ _Sync S-123 note (2026-12-26), RUN and CODE, our branch `feat/site-finitions` (FEAT-045, 0.52.0, plan F-73): every item reviewed — the site's icon served and its header on one line (production build, seen at 390 and 1366 px); the admin console's statuses in words, the courier named, clear sign-in errors (CODE). Two fallbacks remain, noted: no `/favicon.ico` file at the root, and « Livreur » followed by 8 characters when a courier has no name. To be marked Resolved when the branch merges._ _Sync S-125 note (2026-12-26): merged — Resolved; the two fallbacks stay noted here, without a finding of their own._

### DB-01

**Schema hygiene** · Needs Improvement · Low · LIVE — `user_roles` has no primary key (unique expression index instead); about 50 foreign keys have no supporting index (mostly currency references; notable: `orders.dropoff_address_id`, `order_items.product_id`, `refunds.requested_by`); the encrypted delivery code is stored in `delivery_proofs.reference`, a column documented as an object-storage key; `wallet_balances` has no non-negative check; the Prisma schema models 46 of 52 tables and declares none of the indexes.

### DOC-01

**Entry-point documents were out of date** · Needs Improvement · Low · RUN — the root `README.md` and the former `docs/README.md` said "Bloc 0 not started"; two files are numbered `36`, none `26`; `DJAFAT-architecture-complete.md` (714 KB) and `djafat-docs.zip` duplicate the dossier in the repository. Not corrected by the audit: on 2026-11-11 its own documents moved to `docs_2/` and `docs/` and the root `README.md` were restored to their committed state, so these files stay with their owners _(updated 2026-11-11)_.

### DOC-02

**Earlier "GO" verdicts covered the API only** · Needs Improvement · Low · LIVE — `docs/36-bloc-13-hardening.md` concludes "GO" for a pilot and `docs/36-pilot-e2e-scenario.md` reports 19/19. Both runs drove the API with `curl`; the same journey fails in a browser (`SDK-01`, `FE-01`), and the cited integration tests cannot run (`TEST-01`). _Sync S-001 note (2026-11-11): the active branch's new `docs/ROADMAP.md` makes the same kind of claim — pilot functions "faites et vérifiées en vrai", integration tests 92/93 — which this audit has not been able to verify (BRANCH)._ _Sync S-006 note (2026-11-13): run locally on `4c756e0`, the customer, restaurant, courier and admin journeys work end to end, with one gap the roadmap does not mention: the customer cannot see the delivery code (`FE-03`) (RUN)._ _Sync S-014 note (2026-11-17), BRANCH: the owner's roadmap on `feat/welcome-greeting` (`cabf058`) says the API is "techniquement terminé" and that every remaining item only waits for an external account, "aucun code à écrire". The audit still lists open findings that need code, among them `PAY-04` (no refund when a paid order is rejected or cancelled), `PAY-06` (no payouts), `ORD-01` (no cancellation), `ORD-02` (no confirmation timeout), `FE-02` (no token refresh), `ARCH-01` and `TEST-04`._

### OPS-04

**Install is refused on the current Node release** · Needs Improvement · Low · RUN — `engines.node` is `>=20 <25` with `engine-strict=true`; `pnpm install` stops on Node 26. Correct behaviour, undocumented: the README should name Node 22 and how to get it. _Sync S-123 note (2026-12-26), CODE: on `main` since PR #80 (0.51.3, `50e7a1b`), `engines.node` is `^20.19.0 || >=22.12.0 <25` (`plist` 5 is ESM-only) and the README's prerequisites name that range. Node 26 is still refused; within 20 to 24, only 20.19 and later in 20, and 22.12 to 24, are accepted. Not run._

### RT-01

**Realtime details** · Needs Verification · Low · LIVE — authentication, room authorisation and event delivery work on one instance (LIVE). Unproven with two instances; `subscribe` sends no acknowledgement, so a refused join is silent; the gateway accepts any origin. _Sync S-064 note (2026-12-04), RUN: two instances are proven — the integration tests `realtime-multi-instance` and `realtime-adversarial-combined` (two API instances, one Redis) pass ten out of ten, three times in a row. The silent refusal and the open origin remain._

### I18N-01

**Text is hard-coded in French** · Partially Completed · Low · CODE — `@djafat/i18n` is used by five files; most strings are inline. Arabic and right-to-left are not started (planned for V2).

### QA-01

**Accessibility and performance were not measured** · Needs Verification · Low — no Lighthouse, screen-reader or load test was run. First-load JavaScript is 105–143 kB per route (build output). _Sync S-064 note (2026-12-04), RUN: partly addressed on `feat/refonte-ui-identite` — contrast measured by a unit test (`FE-11`), keyboard focus and layout shift measured in Chrome on the production builds, the latter on a slow network (0 caused by the font; the greeting of a signed-in home page still moves the page by 0.07). Still never run: Lighthouse, a screen reader, a load test._ _(updated 2026-12-13, sync S-101)_ **Lighthouse RUN (FEAT-037, local branch `feat/parcours-navigateur`, `516c25e`):** nine pages (six of the site, two of the courier app, the restaurant board), low-end phone, slow 3G. First pass: accessibility 96 on the home page (a closed restaurant's badge, 2.51:1) and 98 on a restaurant's page (dish headings skip a level), layout shift 0.08–0.19 on the account, an order and a dish (the footer pushed down) — all fixed there; second pass, HTTP cache emptied per page: accessibility 100 and layout shift under 0.1 everywhere; the first load stays slow, new [`FE-18`](#fe-18). Still never run: a screen reader, a load test.

### CI-02

**The pre-push secret scan never reads the pushed commits** · Broken · Low · RUN — `.husky/pre-push` runs `gitleaks protect --staged`, which scans the staged changes; when `git push` runs, the index is normally empty. In a throwaway repository with a fake GitHub token committed and a clean index, the command scanned 0 bytes and reported no leaks, while a scan of the commit found the token. A secret is therefore caught only by CI, after it has left the machine. Fix: scan the commits no remote has yet, `gitleaks git --redact --config .gitleaks.toml --log-opts="HEAD --not --remotes"` (gitleaks 8.19 or later; the refs Git passes to the hook on standard input give the exact range when another branch is pushed). In the same throwaway repository it scanned exactly the unpushed commits and found the token (T-313). Found in sync S-003 (2026-11-11); the collaborator's branch leaves `.husky/` unchanged. _Sync S-064 note (2026-12-04), RUN: seen in practice. The first push of `feat/refonte-ui-identite` went through, then GitHub's scan refused it for the sample `Sec-WebSocket-Key` of the WebSocket standard, in a new test (a false alarm; the key is now generated at run time and the commit was rewritten before the merge). The command above, run with the CI's version (8.24.3), finds it in the old commits and nothing in the new ones; this Mac has no `gitleaks`, so the hook would have skipped it anyway._

### CI-03

**The pre-commit hook cannot run ESLint on `main`** · Broken · Low · RUN · Status: Resolved on `main` _(updated 2026-11-27, sync S-055)_ — `lint-staged` runs `eslint --fix` on staged code files from the repository root, but `eslint` is not a root dependency, and pnpm's isolated layout puts no `eslint` in the root `node_modules/.bin`. Any commit that touches a `.ts`, `.tsx`, `.js`, `.mjs` or `.cjs` file is refused with "eslint … failed without output (ENOENT)". This was seen on 2026-11-12 while committing pull request #3, so such commits on `main` must have been made without the hook. The root `eslint.config.mjs` itself works: with the workspace's ESLint 9.17.0 put on `PATH`, the hook ran in full. Fix: add `eslint` 9.17.0 to the root `devDependencies`, as `claude/compassionate-franklin-k23vcj` already does (T-407). Found in sync S-004. **Resolved:** the root `devDependencies` carry `eslint` 9.17.0 since
`b495b86`, on `main` with PR #1 (`46d8cae`, 2026-11-13); verified on 2026-11-27 by a 379-file merge commit through the
hook in a fresh worktree, with no extra `PATH` (9 ESLint batches of `lint-staged.config.cjs`).

### FE-07

**Typed routes are configured but never checked** · Broken · Low · RUN · Status: Resolved on `main` — PR #82 merged as `9473ae1` (FEAT-045, 0.52.1, plan F-73; tree identical to `26d1937`, whose checks passed; `main`'s CI green) _(updated 2026-12-26, sync S-125)_ — `apps/web` enables `typedRoutes`, but its `tsconfig.json` lists `.next` under `exclude`, and an exclusion overrides the `.next/types/**/*.ts` include. So the generated link types are loaded neither by `tsc` nor by `next build`. On `next` 15.5.29, a page linking to a route that does not exist built without error. With the generated types loaded, `tsc` reports that link, and one existing one: a plain `string` passed as `href` in `src/app/restaurants/[slug]/products/[productId]/page.tsx` (line 29). The same `tsconfig.json` is on `main` (CODE). Fix: remove `.next` from `exclude` (the `include` list only pulls in `.next/types`) and type that link; optionally run `next typegen` before `tsc` so the typecheck step catches it before the build (T-408). Found in sync S-004. _Sync S-123 note (2026-12-26), RUN, our branch `feat/site-finitions` (FEAT-045, 0.52.0, plan F-73): fix present — `.next` is no longer excluded in `apps/web/tsconfig.json`, and the site's `typecheck` runs `next typegen` before `tsc`. A link to `/nope`, tried for a moment, made both `tsc` and `next build` fail; both pass without it. The three links built from strings are typed (`as Route`), the product page's among them; `apps/web/src/lib/typed-routes.spec.ts` guards the setting (an expected type error on `/nope`). Open until the branch merges (T-408)._ _Sync S-125 note (2026-12-26): merged — Resolved; T-408 done._

### FE-09

**The home page's sections have no accessible name** · Needs Improvement · Low · RUN · Status: Resolved on `main` — PR #38 merged as `47f87ec` (tree identical to the verified branch tip `ad0e65f`; `main`'s CI and Security runs green) _(updated 2026-11-28, sync S-062)_; was fixed on `fix/ui-aria-passthrough` (`39ddfc3`) _(updated 2026-11-28, sync S-061)_ _(added 2026-11-28, sync S-060)_

- **Where:** `packages/ui` `Stack` (it renders only its own props: `aria-labelledby` and other `aria-*` attributes are
  dropped); used with `aria-labelledby` by `apps/web/src/app/page.tsx` for its sections.
- **Observed:** on the merge of `fix/payment-reliability-backlog`, the rendered home page has four `<section>` elements
  and no `aria-labelledby` at all (`curl` of `/`), so « Ouverts maintenant » and « Fermés pour le moment » are not
  announced as region names. `main`'s home page already used the same pattern before the merge.
- **Why it matters:** screen-reader users lose the landmarks that tell the open restaurants from the closed ones.
- **Fix:** let `Stack` pass `aria-*` attributes (and `id`) to its element; a `packages/ui` test that renders
  `<Stack aria-labelledby="x">` and finds the attribute.
- **Also affected** _(updated 2026-11-28, sync S-061)_: `Container` dropped them the same way — the site's loading pages (11 call sites) lost
  `aria-busy` and `aria-label`, as did the restaurant console's loading states through `Stack` (9). Both fixed on the branch.

### PAY-09

**Payment idempotency details** · Needs Improvement · Low · CODE — the idempotency scope for payments, cancels and refunds is global rather than per user; `payments.attempt_no` is never incremented; a stale `reserved` key (process died mid-request) blocks its key forever.

### TEST-05

**The mobile typecheck is silenced by a known-failure entry** · Needs Improvement · Low · CODE · Status: Resolved on `main` (pull request #17, merged as `0ab2644` on 2026-11-18, sync S-034; `main` @ `afaa7c2` is identical to the verified tip of the stack); fix present on `fix/mobile-typed-routes` (version 0.21.8), verified there (sync S-025) _(added 2026-11-17, sync S-014; on `main` since pull request #8, `57120ed`, sync S-019)_ — `cabf058` on `feat/welcome-greeting` records `@djafat/mobile#typecheck` in `scripts/pipeline/baselines/known-failures.json` as pre-existing ("expo-router's generated route-literal type is stale…"). On `main` it passes (RUN, 2026-11-17: `turbo run typecheck --filter=@djafat/mobile`, and in every `verify:fast` run that day; CI green): it fails only where Expo has generated its typed routes (`.expo/types`, gitignored), against calls such as `router.push(`/orders/${id}`)`. Once the entry is in, any real mobile type error is reported as pre-existing on every machine. Fix: write those calls in typed-route form (or regenerate the types) and drop the entry. Verify: with `.expo/types` generated, `pnpm --filter @djafat/mobile typecheck` passes. _Sync S-025 note (2026-11-18), RUN: reproduced (Expo's dev server generated `.expo/types`; the type check then failed with 9 errors, all calls cast to `` `/${string}` ``). The nine calls now use typed-route objects (`{ pathname, params }`), and login only follows an in-app `redirect` (`/(app)/…`). The type check passes with the generated types (0 errors) and without them, as in CI (0 errors); the `@djafat/mobile#typecheck`entry is removed from`known-failures.json`, together with the stale `@djafat/mobile#build`and`@djafat/courier#build`entries (both apps build:`expo export` succeeded for each). Navigation not run on a device.\_

### TEST-06

**A delivery-code unit test fails about once in a thousand runs** · Needs Improvement · Low · RUN · Status: Resolved on `main` — PR #39 merged as `ce50e45` (tree identical to the verified tip `c56b68d`; `main`'s checks green on `639e4ce`) _(updated 2026-12-04, sync S-064)_; was fixed on `fix/delivery-code-test-flake` (`afb8c79`, 0.30.2) _(updated 2026-11-28, sync S-062)_ _(added 2026-11-24, sync S-048)_

- **Where:** `apps/api/src/modules/deliveries/delivery-code-retrieval.spec.ts:68`,
  `expect(stored.valueHash).not.toContain(issued)`.
- **Observed:** `verify --full` of 2026-11-24 at `230d5eb` (FEAT-022 branch, which does not touch
  `deliveries`): « Expected: "6731" », the stored hash `9579fed16c7fe6731713…` contained the random 4-digit code
  by chance. A 64-character hex hash contains a given 4-digit string in roughly 1 run in 1,000; the next run
  passed.
- **Why it matters:** a red run without any defect, on a laptop or in CI (Linux and Windows).
- **Fix:** assert what the test means — the stored value is a hash (64 hex characters) and never the code —
  instead of searching the hash for the code's digits; keep the check on the encrypted reference.
- **Verify:** the spec passes repeatedly (e.g. 5,000 runs of that test) without a failure.
- **Seen in CI** _(updated 2026-11-28, sync S-055)_: PR #29's Linux job (run `46023953698`, 2026-11-27) failed on this
  assertion alone, 1 of 1,226 unit tests, with the identical pair — code « 6731 », hash `9579fed16c7fe6731713…`. The
  stored value is a keyed hash of the code with the test's fixed key, so the test fails whenever the random draw lands
  on one of the few codes (about 1 in 1,000) whose hash happens to contain their own digits. Now that GitHub's checks
  run again, it can block a merge; the remedy until T-618 is a fresh run, never a change to the expected value.
- **Corrected** _(2026-11-28, sync S-062)_, RUN: the stored value is a plain SHA-256 of the code, **not** a keyed hash
  (`deliveries.service.ts` `hashProof`; that is its own finding, [`DLV-04`](#dlv-04)). Hashing all 10,000 codes finds
  exactly five inside their own digest — `2947`, `3518`, `5245`, `6731`, `7213` — and with the generator's modulo bias
  (`readUInt16BE % 10000`) a draw lands on one of them 33 times in 65,536, about 1 in 1,986. The check was made
  **three** times per run of the unit suite, each on its own draw: `delivery-code-retrieval.spec.ts:68` and `:171`,
  and `deliveries-adversarial.spec.ts:191`. The suite therefore failed about once in 662 runs.
- **Fix (branch)** _(2026-11-28, sync S-062)_: the three checks call one helper, `expectCodeStoredSafely`
  (`deliveries-test-support.ts`): the hash is a 64-character hex digest and not the code; the reference is three
  base64 parts that give the code back with the key and fail to authenticate under another key. The five codes above
  are now tested on every run, issued through the production path that takes a known code (an order taken on the
  phone, FEAT-012).
- **Verification (branch)** _(2026-11-28, sync S-062)_, RUN: with every draw forced to `6731`, the unchanged specs fail
  at exactly the three lines with CI's message, and pass after the fix (40/40 for each of the five codes and for
  `4242`); three mutations of `issueDeliveryCode` that store the code readably (in `value_hash`, as the reference, or
  base64-encoded in the reference's place) each fail 9 or 10 of the 40 tests; 5,000 runs of the two spec files pass — 4,994 in one batch, and the 6 others, frozen while the laptop slept (lid closed on battery, `pmset` log) until a worker timed out before any assertion ran, when run again; no assertion failed in any run.

### TEST-07

**`verify --full` fails the three web builds when `.env` is exported** · Broken · Low · RUN · Status: Resolved on `main` — PR #40 merged as `639e4ce` (tree identical to the verified tip `086d2c0`; `main`'s checks green) _(updated 2026-12-04, sync S-064)_; was fixed on `fix/verify-build-and-whatsapp-follow-ups` (`619ab0f`, 0.30.3) _(updated 2026-11-29, sync S-063)_ _(added 2026-11-27, sync S-055)_

- **Where:** `.env.example:10` (`NODE_ENV=development`), the `build` step of `scripts/pipeline/verify.mjs`, and the
  route CLAUDE.md gives to the integration step (export `.env`, then `test:int`).
- **Observed:** `verify --full` at `b12a118` with `.env` exported: the `@djafat/web`, `@djafat/admin` and
  `@djafat/restaurant` builds stop while prerendering `/404` with « `<Html>` should not be imported outside of
  pages/\_document », Next.js's symptom of a build under a non-production `NODE_ENV`. The same builds pass with
  `NODE_ENV=production` (9/9 tasks).
- **Why it matters:** a red "NEW failure" without any defect, exactly when someone follows the documented route to
  the full verification.
- **Fix:** run the `build` step of `verify.mjs` with `NODE_ENV=production` (or without `NODE_ENV`), or document
  exporting only the database and Redis variables for `test:int`.
- **Verify:** `set -a; . ./.env; set +a; pnpm verify --full` reports `build` 16/16.
- **Also affected** _(2026-11-29, sync S-063)_, RUN: `@djafat/ui`'s tests, since `RestaurantCard.spec.tsx` arrived
  (PR #37, 2026-11-28). Under `NODE_ENV=development`, `next/image` checks the image's host against `next.config.js`
  (« hostname "example.test" is not configured »); with `NODE_ENV` unset or `test`, the file passes (5/5). Found by
  the first run of this fix, which had fixed the build alone.
- **Fix (branch)** _(2026-11-29, sync S-063)_: `verify.mjs` gives each step the `NODE_ENV` CI gives it, whatever the
  shell exports: none for the turbo steps, as in CI's check job (Vitest then uses `test`, `next build` and
  `expo export` use `production`; turbo passes `NODE_ENV` on, `globalEnv`), and `test` for the integration step, as
  in CI's integration job.
- **Verification (branch)** _(2026-11-29, sync S-063)_, RUN: `verify --full` at `1844fa1` with the worktree's `.env` exported — made by `pnpm env:init` from `.env.example`, so `NODE_ENV=development` — on a fresh database: 12 of 12 checks pass (`build` 16/16, `test` 24/24, integration 77 s), e2e unavailable (no versioned suite). The first version of the fix, build only, had failed `@djafat/ui#test` on the same route.

### DLV-04

**The delivery code's hash has no key: a copy of the database gives back every live code** · Needs Improvement · Low · RUN · Status: Open _(added 2026-11-28, sync S-062)_

- **Where:** `apps/api/src/modules/deliveries/deliveries.service.ts` `hashProof`:
  `createHash('sha256').update(code)` — no secret — for `delivery_proofs.value_hash` and
  `delivery_code_presets.value_hash`.
- **Observed:** found while fixing [`TEST-06`](#test-06). A delivery code has only 10,000 values; computing all
  their digests took 22 ms on a laptop (RUN), so any `value_hash` read from the database, a backup or a log maps
  straight back to its code. The `reference` column next to it is AES-256-GCM-encrypted precisely so that the database
  never holds the code readably (docs/36): the plain hash undoes that. The login codes are already hashed with a
  secret (`hashOtpCode`, HMAC-SHA-256 with `OTP_HASH_SECRET`); the delivery code is not.
- **Why it matters:** low today: a code lives 4 hours, is single-use and locks after five wrong tries, and only the
  assigned courier's session can submit it. But someone holding a database copy and that courier's session could mark
  an order delivered without the customer — the fraud path the code exists to close.
- **Fix:** hash with a key the database does not hold (HMAC-SHA-256 under a server secret), and accept rows written
  before the change until they expire (4 h) — or re-hash nothing and let them run out.
- **Verify:** a unit test: the stored hash equals the HMAC of the code under the configured key and differs from the
  plain SHA-256; a code issued before the change is still accepted until it expires. Task T-620.

---

Last updated: 2026-11-17 (sync S-014)

### DLV-05

**`POST /deliveries` answers 500 when the ready order creates its delivery at once** · Broken · Low · RUN · Status: Open on `main` _(added 2026-12-27, sync S-133)_

- **Where:** `deliveries.service.ts` (`createIfMissing`): it reads, then creates, and does not catch the duplicate.
- **Observed (our bench, `main`'s API code, 2026-12-27):** « Prête », then `POST /v1/deliveries` in the same instant: 500,
  `Unique constraint failed on the fields: (order_id)`. The delivery exists; asked again, the route gives it back.
- **Why it matters:** no screen calls the route today; the one planned (`F-37`) would show an error for nothing.
- **Fix:** read the delivery again when the creation finds a duplicate.
- **Verify:** the two calls at once give the same delivery.

### FE-13

**On phones, a restaurant's small logo is stretched into a tall strip** · Broken · Low · LIVE · Status: Resolved on `main` — PR #45 merged as `ac94f9d` (the same code as the checked `f9e79a6`, 0.33.0; `main`'s checks green); the server not checked _(added 2026-12-04, sync S-065; updated 2026-12-06, syncs S-070 and S-071)_

- **Where:** `apps/web/src/app/restaurants/[slug]/page.module.css`, `.headerCard` and `.logo`: a 72 px image in a flex row
  with no `align-self`, so it takes the height of the text beside it, and `object-fit: cover` crops it.
- **Observed:** LIVE, 2026-12-04, djafat.com at 390 px: the logo of « Chez Fatimé » is about 70 px wide and 190 px tall.
  Already so before FEAT-025 (137 px tall in its « avant » image): the longer text only makes it taller.
- **Fix:** `align-self: flex-start` on `.logo`. One line; to go with the customer site's next change (T-622).
- **Verify:** the logo is square at 320, 390 and 1366 px, with a short and a long description.
- **Sync S-070 note (2026-12-06), RUN on `f9e79a6` (production build of the branch, private environment):** FEAT-027 puts
  `align-self: flex-start` on `.logo` (SPEC-027-05 R8). Chez Fatimé (long description) and Le Sahel Grill (short) at
  320, 390 and 1366 px: the logo is 72 × 72 each time, beside text 112 to 219 px tall. Resolved once merged and checked
  on `main`.

### API-03

**The restaurant search finds whole words only: « pou » finds nothing** · Needs Improvement · Low · LIVE · Status: Resolved on `main` — PR #105 merged as `84908c5` (0.60.0); its Verify step run in S-148 _(added 2026-12-04, sync S-065; updated 2027-01-01, sync S-149)_

- **Where:** `apps/api/src/modules/catalog/catalog.service.ts` (`websearch_to_tsquery('french', …)` on restaurants and
  products, lines 320 and 326): full-text search without a prefix match. Category names match in part (`ILIKE`).
- **Observed:** LIVE, 2026-12-04, public `GET /v1/restaurants?search=`: « po », « pou », « poul » and « fat » find nothing;
  « poulet » finds two restaurants, « fatime » and « Fatimé » one, « grill » two.
- **Why it matters:** a search that suggests while the customer types cannot use it. The customer site's next top bar will
  filter the names of the restaurants and categories in the browser meanwhile.
- **Fix:** a prefix query (`to_tsquery('french', 'pou:*')`) or trigram matching; suggesting dishes too would help. For the
  repository's owner, who does the backend (`docs/ROADMAP.md`).
- **Verify:** « pou » finds the restaurants that « poulet » finds, and the answers stay fast on the seeded catalogue.
- **Sync S-070 note (2026-12-06):** FEAT-027 (`f9e79a6`, on its branch) works around it in the site: suggestions computed
  in the browser from the public lists, and the results page adds the restaurants whose name contains the text. The API
  itself still matches whole words, so a dish typed in part (« pou ») is still not found. Open, for the repository's
  owner.
- **Sync S-148 note (2027-01-01), RUN, BRANCH:** fixed by us, at the user's request, on `feat/recherche-debut-de-mot` (`34ad8f4`, 0.60.0):
  `search-words.ts`, a word-start pattern beside the full-text search, no migration. The Verify step was run: « pou » finds the two
  restaurants of « poulet »; 0.1 s with 500 restaurants and 20,000 dishes, each search reading every dish name. Much beyond that, a
  trigram index (`pg_trgm` is installed) would be the next step. Open on `main` until the pull request merges.

### DOC-04

**FEAT-022's spec still describes four restaurant steps; the owner's branch makes five** · Needs Improvement · Low · BRANCH · Status: Resolved on `main` — PR #49 merged as `3601f8f` (the same code as the checked `00c5b49`, 0.36.0; `main`'s checks green) _(added 2026-12-05, sync S-067; updated 2026-12-07, sync S-075; updated 2026-12-07, sync S-076)_

- **Where:** `docs/features/FEAT-022-inscription-par-type-de-compte/specs/SPEC-022-05.md` (title and R1-R3: « quatre
  étapes », « Horaires et menu » among them). Commit `1e9b297` changes that behaviour without a new version of the spec,
  and its test titles cite « D1.3.3 », which no document of the repository describes.
- **Why it matters:** the feature pipeline (`docs/pipeline/README.md`) makes the spec the oracle of the tests: read against
  SPEC-022-05, five steps look like a regression, and the admin's review of an application changes with them.
- **Fix:** a new version of SPEC-022-05 (five steps, the admin's review) pushed with the branch.
- **Verify:** `pnpm check:specs` passes and SPEC-022-05 describes the five steps.
- **Sync S-069 note (2026-12-06):** unchanged at `081c6e0` — SPEC-022-05 still says four steps, and so do the `describe`
  titles of `restaurant-application.service.spec.ts`, whose expectations that commit moved to five.
- **Sync S-075 note (2026-12-07):** fixed in `8213306`: SPEC-022-05 v6 (five steps; the logo is step 4, the papers step
  5; hours and menu never depend on each other), SPEC-022-07 v6 (« Valider » re-checks five), FEAT-022-VIS04 and the
  brief; `pnpm check:specs` reports no error. The welcome e-mail still says four: `API-04`.

### API-04

**The restaurant's welcome e-mail still lists four steps; the console shows five** · Needs Improvement · Low · CODE · Status: Resolved on `main` — PR #52 merged as `979fe4b` (0.38.0) on green checks _(added 2026-12-07, sync S-075; resolved 2026-12-12, sync S-079)_

- **Where:** `apps/api/src/modules/auth/providers/account-notice-text.ts` (lines 91–93): the welcome e-mail of a
  restaurant that signed up says « complétez les quatre étapes » and lists « 2. Horaires et menu », while `1e9b297` made
  the steps five (`RESTAURANT_STEPS`: `location`, `hours`, `menu`, `photos`, `papers`) and the console shows « Les 5
  étapes ». SPEC-022-03 R6 describes the e-mail as it is (« les quatre étapes »).
- **Why it matters:** a new restaurant reads four steps in its e-mail and finds five in the console.
- **Fix:** the e-mail lists the five steps, with a new version of SPEC-022-03 (R6) and the e-mail's test. For the
  repository's owner (backend).
- **Verify:** the e-mail's unit test expects the five steps; `pnpm check:specs` passes.
- **Sync S-076 note (2026-12-11):** `96d5375` (the owner, 2026-12-10, branch `fix/mail-bienvenue-etapes`) makes the
  e-mail say « complétez les cinq étapes » — « 2. Horaires d’ouverture », « 3. Menu, avec au moins un plat et son prix »,
  « 4. Logo et photo de couverture », « 5. Papiers… » — and its test (SPEC-022-03-SC06) expect them; read, not run.
  Still missing for **Verify**: SPEC-022-03 R6 and its scenario (lines 35 and 95) say « les quatre étapes » — a new
  version of the spec when the branch is merged.
- **Sync S-078 note (2026-12-12), RUN:** the branch merged with `main` on `merge/owner-december` (`7f6641b`) and
  SPEC-022-03 v4 written there (`820939e`: R6 and SC06 list the five steps). **Verify** met on that branch: the
  e-mail's unit test (SPEC-022-03-SC06, five steps) passes in `verify --full`, and `pnpm check:specs` reports no error.

### FE-15

**A network error shows the browser's English « Failed to fetch »** · Needs Improvement · Low · RUN · Status: Resolved on `main` — its Verify, the API cut in each web application, runs in `main`'s browser job since PR #82 (`9473ae1`, 0.52.1): 8 of 8 passed after the merge _(updated 2026-12-26, sync S-125)_; fix on `main` since PR #55 (`45303e8`, 0.40.0) _(added 2026-12-12, sync S-077; updated 2026-12-13, syncs S-084 and S-085)_

- **Fix on `feat/console-admin` (FEAT-034, SPEC-034-06):** `packages/sdk/src/http.ts` turns a failed `fetch` into
  `code: 'NETWORK'` with « Connexion au serveur impossible : vérifiez votre connexion, puis réessayez. », the browser's
  words kept in `details.cause`; every application shows the SDK's message, the server's own messages unchanged.
  Checked by `packages/sdk/src/sdk.spec.ts` (SPEC-034-06-SC01) and in the console's production bundle; the **Verify**
  below (the API stopped, each application) not run yet.

- **Where:** `packages/sdk` turns a failed `fetch` into an `ApiClientError` carrying the browser's own message, and the
  screens show `err.message` (`apps/restaurant/src/lib/application.ts` `errorText`; the same pattern in the other
  applications).
- **Observed (RUN, 2026-12-12):** in the restaurant console (production build, private environment), a dish photo the
  browser could not send showed « Failed to fetch » under the photo; the previous photo was kept, as SPEC-032-05 asks.
- **Why it matters:** a French-speaking user reads an English technical message instead of something like « Vérifiez
  votre connexion, puis réessayez. ».
- **Fix:** turn network failures into one French message in a single place (the SDK's error or `errorText`), keeping the
  server's own messages.
- **Verify:** with the API stopped, an action in each application shows the French message.
- _(updated 2026-12-26, sync S-123)_ **Verify run on our branch `feat/site-finitions` (FEAT-045, 0.52.0, plan F-04),
  RUN:** `scripts/e2e/browser/network-cut.spec.mjs` cuts the API inside the browser in the four web applications
  (site, admin console, restaurant console, courier app). Sign-in by code says « Connexion au serveur impossible.
  Vérifiez votre connexion Internet, puis réessayez. », and one action in each — the cart's total, the admin's orders,
  a dish's availability, the courier's « En ligne » — shows its French sentence; never « Failed to fetch » nor any
  other browser text. Passed on the bench (18 of 18 with the site's other browser tests) and in `verify --full`'s
  browser step on `ec76a2e` (2026-12-26). After the refusal, the courier app re-reads its state and its home shows
  « Connexion au serveur impossible. » — to review with that portal (FEAT-045-Q21). The test arrives with the branch:
  Resolved when it merges.
- _(updated 2026-12-26, sync S-125)_ **Merged (RUN, GitHub):** PR #82 as `9473ae1` (0.52.1). After the merge, `main`'s
  browser job ran the eight tests of `network-cut.spec.mjs` — sign-in by code in the four applications, the cart's
  total, the admin's orders, a dish's availability, the courier's « En ligne » — and all passed (run `51980862760`, 31
  of 31). Resolved. The courier app's home after the refusal is reviewed with that portal (FEAT-045-Q21).

### DOC-05

**SPEC-026-02 still describes the status link and the separate count FEAT-032 replaced** · Needs Improvement · Low · CODE · Status: **Resolved** on `main` by PR #55 (`45303e8`, 0.40.0) — check re-run there: `pnpm check:specs` passes, the dead code gone _(added 2026-12-12, sync S-077; updated 2026-12-12, sync S-078; updated 2026-12-13, syncs S-084 and S-085)_

- **Fix on `feat/console-admin` (FEAT-034, SPEC-034-06):** SPEC-026-02 v3 marks R2, R3 and R5 replaced by FEAT-032;
  `readNewOrders`, `NewOrdersReader` and `AVAILABILITY` removed from `restaurant-nav.ts`, the live badge checks kept.
  **Verify** run: `pnpm check:specs` passes, and the independent review found no live behaviour left without its test.

- **Where:** `docs/features/FEAT-026-navigation-consoles/specs/SPEC-026-02.md` (v2, implemented): R2 (« L'état est un
  lien vers « Profil », où se trouve « Fermer maintenant » »), R3 and R5 (the count read with `GET
/orders?status=placed&limit=1`, hidden on error). `apps/restaurant/src/lib/restaurant-nav.ts`: `readNewOrders` and the
  `AVAILABILITY` table, still tested in `restaurant-nav.spec.ts`, no longer used by the console.
- **Why it matters:** the spec is the contract, and it now contradicts SPEC-032-04 R1 (the pause switch) and SPEC-032-02
  R1 and R6 (the count from the console's own reading, the last count kept on error).
- **Fix:** SPEC-026-02 v3 marking those rules as replaced by FEAT-032; the dead code removed and its tests pointed at the
  live behaviour (FEAT-032 review, finding 5, deferred).
- **Verify:** `pnpm check:specs` passes; no test cites a removed behaviour.

- _(updated 2026-12-19, sync S-111)_ The owner's plan update (PR #71, `fa778c0`, merged as `bdcdeb7`) adds **F-82**: tell a network cut from an
  API down, a status banner, a persisted queue of retries reusing the same `Idempotency-Key`, never replaying a payment
  blindly. Plan only, no code; this finding stays as it is.

### TEST-10

**Two site sign-in tests run at the 5 s limit on Windows and fail at random** · Needs Improvement · Low · RUN · Status: Resolved on `main` — F-70's change on `main` since PR #82 (`9473ae1`, 0.52.1); three Windows runs in a row with it passed, the slowest sign-in test at 1.63 s, 1.53 s and 1.48 s _(updated 2026-12-27, sync S-128)_; fix on `main` since PR #55 (`45303e8`, 0.40.0) _(added 2026-12-12, sync S-078; updated 2026-12-13, syncs S-084 and S-085)_

- **Fix on `feat/console-admin` (FEAT-034, SPEC-034-06):** both files type with `userEvent.setup({ delay: null })`,
  their checks and vitest's 5 s limit unchanged (a 15 s limit tried first was removed at review). Locally the 11 tests
  pass, the longest in 0.8 s. The **Verify** below needs three Windows runs.

- **Where:** `apps/web/src/components/account/Helpers.spec.tsx` (SPEC-029-03-SC01, six code boxes typed one by one)
  and `Steps.spec.tsx` (SPEC-029-04-SC02 and SC04, a whole sign-up typed with `userEvent`), under vitest's default
  5 s per test.
- **Observed (RUN):** on the hosted Windows runner they take 4.4 to 5.3 s in passing runs (`fix/mail-bienvenue-etapes`,
  `merge/connexion-integration`); PR #51's first run failed on two of them at 5.9 s and 5.2 s (« Test timed out in
  5000ms »), and its re-run passed (4.9, 5.3, 4.6 s). Linux passes them in about half the time.
- **Why it matters:** a pull request can turn red for no change of its own, and « merge only on green » then costs a
  re-run, or invites ignoring a red Windows job.
- **Fix:** make the typing cheap (`userEvent.setup({ delay: null })`, or one `fireEvent.input` per field where typing
  is not what the scenario checks) or give these interaction tests their own time limit — never a weaker assertion.
- **Verify:** three Windows runs in a row pass, the slowest test well under the limit.
- **Sync S-089 note (2026-12-13):** a third file is at the limit. On PR #58's Windows run (`22cb8e2`, which holds
  `main`'s fix), `apps/web/src/components/account/Errors.spec.tsx` SPEC-029-02-SC07 timed out at 5 246 ms (run
  `49103263833`); the fix covers only `Helpers.spec.tsx` and `Steps.spec.tsx`. The same change is needed there
  (`docs/PLAN-DE-SUIVI.md` F-70) before the three-run check can count.
- **Sync S-094 note (2026-12-13):** `Errors.spec.tsx` now types with `delay: null` too, on `fix/plan-f70-f74-f52`
  (0.42.1): its 7 tests 740 → 443 ms locally, the checks and the 5 s limit unchanged. Three Windows runs still to see.
- **Sync S-095 note (2026-12-13):** first Windows run with the extended fix (PR #62, run `49126288519`): passed —
  `Errors.spec.tsx` 7 tests in 8.3 s (15.3 s on PR #53's run), `Helpers.spec.tsx` 5 in 6.6 s, `Steps.spec.tsx` 6 in
  11.3 s. Two more runs to see.
- **Sync S-098 note (2026-12-13):** second Windows run with the extended fix (PR #64, run `49139707600`): passed —
  `Errors.spec.tsx` 6.9 s, `Helpers.spec.tsx` 6.4 s, `Steps.spec.tsx` 9.7 s. One more run to see.
- **Sync S-123 note (2026-12-26):** FEAT-045 (our branch `feat/site-finitions`, 0.52.0, plan F-70) read the 26 passing
  Windows runs since the fix (13 to 24 Dec., no failure): the slowest sign-in test of each run took 1,494 to 4,163 ms,
  almost always SPEC-029-03-SC01 (4,163 ms on 18 Dec., run `50303183062`; at most 2.5 s since 20 Dec.). On that
  branch, SC01 and SC02 in `Helpers.spec.tsx` fill the account with one change per field (`setAccount`), their checks
  unchanged; `Steps.spec.tsx` and `Errors.spec.tsx` still type key by key. Locally SC01 211 → 150 ms. The branch's
  pull request gives the next Windows run; F-70 is ticked after it, not before. Open.
- **Sync S-124 note (2026-12-26):** first Windows run with F-70's change, PR #82 (`0e45cf2`, run `51977673478`):
  passed — SPEC-029-03-SC01 535 ms, the slowest sign-in test SPEC-029-04-SC01 at 1,625 ms; `Helpers.spec.tsx` 7 tests
  in 1,471 ms, `Errors.spec.tsx` 7 in 1,576 ms, `Steps.spec.tsx` 10 in 6,358 ms. F-70 ticked on our branch (0.52.1,
  `8de0191`). That push gives the second run with the change; one more after it makes three in a row. Open.
- **Sync S-125 note (2026-12-26):** second Windows run with F-70's change, PR #82 (`26d1937`, run `51979740191`):
  passed — SPEC-029-03-SC01 828 ms, the slowest sign-in test SPEC-029-04-SC01 at 1,530 ms; `Helpers.spec.tsx` 7 tests
  in 3,299 ms, `Errors.spec.tsx` 7 in 3,235 ms, `Steps.spec.tsx` 10 in 6,553 ms. PR #82 merged as `9473ae1` (0.52.1).
  The Windows workflow runs on pull requests only, not on `main`: the third run comes with our next pull request.
  Open.
- **Sync S-127 note (2026-12-27):** PR #83's first Windows run (`bb10629`, run `52054373640`) does not count: its
  « Unit tests » step stopped on the courier app's failure (20 of 24 tasks), before the site's tests ran. The third
  run comes with that pull request's next push. Open.
- **Sync S-128 note (2026-12-27):** third Windows run with F-70's change, PR #83 (`7ace2ed`, run `52058077892`):
  passed — SPEC-029-03-SC01 432 ms, the slowest sign-in test SPEC-029-04-SC01 at 1,478 ms; `Helpers.spec.tsx` 7 tests
  in 1,540 ms, `Errors.spec.tsx` 7 in 1,630 ms, `Steps.spec.tsx` 11 in 6,359 ms. Three runs in a row, the slowest test
  well under the limit: the **Verify** step holds. Resolved on `main` (PR #83 merged as `7b0484a`).

### FE-23

**The admin console shows the server's English refusals as they are** · Needs Improvement · Low · CODE · Status: Fix on `main`, PR #103 (`ee811dd`, 0.59.2), not seen on screen _(added 2027-01-01, sync S-138; updated 2027-01-01, sync S-146)_

- **Where:** about twenty places print `err.message`: refunds, payouts, users, couriers, orders, applications, phone order,
  settings, security, events (`apps/admin/src`); on the site, `panier/page.tsx:323`, `DoorPayment.tsx:87`,
  `lib/payment-change.ts:168`.
- **Observed:** most of the API's texts are in English (RUN, asked directly: « You cannot grant or revoke a role on your own
  account — ask another admin. », « Illegal order transition: on_the_way -> cancelled »). That the console prints them was read
  in its code, not seen on screen.
- **Also:** Finance still says « Virements — Non disponible dans cette version » for couriers too, although « Versements
  livreurs » exists.
- **Fix:** French texts from the codes; the server's text only as a last resort.
- **Verify:** the two refusals above, on screen, in French.
- _(updated 2027-01-01, sync S-139)_ **Fixed on our branch `feat/front-avant-essais` (FEAT-051, SPEC-051-06), unit tests only:** the
  refusals are said in French, from their code or the server's sentence. Open until merged.

### FE-24

**The site's home page rarely raises React error #418 and redraws itself** · Needs Verification · Low · RUN · Status: Open on `main`, cause not found _(added 2027-01-01, sync S-138)_

- **Where:** `/`, production build of `main`.
- **Observed (RUN, our bench):** 2 loads out of about 260: one while opening every page, one in 56 loads on purpose, none in
  160 more (half of them on a restaurant's page). The server's page and the browser's first drawing differ; React draws the
  page again, and it looks normal.
- **Why it matters:** the page is drawn twice, slower on a modest phone; nothing is lost.
- **Verify:** the cause found, then a few hundred loads without the error.
- _(updated 2027-01-01, sync S-142)_ Seen once on `/panier` too, a signed-in customer, in about 50 loads of our branch's production
  build: not only the home page.

### FE-25

**Signed in, « + » on a dish adds a new cart line each time; its counter stays at 1** · Broken · Medium · RUN · Status: Resolved on `main` — PR #103 merged as `ee811dd` (0.59.2) _(added 2027-01-01, sync S-140; updated 2027-01-01, sync S-146)_

- **Where:** `apps/web/src/lib/site-cart-store.ts` (`add`), since FEAT-041 (0.48.0); `POST /carts/items` always creates a line
  (`carts.service.ts`).
- **Observed (RUN, production build, signed-in customer):** three touches on « + » make three lines of one; the card still
  says 1. A visitor's cart, kept in the browser, was right. The total was right in both cases.
- **Why the tests missed it:** the pretend server in the unit tests added to the existing line; the real one does not.
- **Fix:** on our branch, the site raises the line that holds the same dish with the same options, up to 99, and the pretend
  server now does as the real one. On the server: plan B-105 (the Expo customer app, and two devices at once, still meet it).
- **Verify:** signed in, three touches on « + »: one line of three, the card says 3. Done on our branch by unit and browser
  tests; open until merged.

### FE-26

**In a browser, the courier app shows « Accueil » at the address of « Gains »** · Broken · Low · RUN · Status: Resolved on `main` — PR #103 merged as `ee811dd` (0.59.2) _(added 2027-01-01, sync S-140; updated 2027-01-01, sync S-146)_

- **Where:** `apps/courier/app/(app)/_layout.tsx`: expo-router writes the address while the tabs are not on screen yet, and
  takes the first file of the folder, `earnings`.
- **Observed (RUN, web build):** after the sign-in the address is `/earnings`; the page reloaded opens « Gains » instead of
  « Accueil ». The Android app shows no address.
- **Fix:** on our branch, the tabs are drawn one step after the session check, so the address is written again with them.
- **Verify:** sign in, read the address, reload: « Accueil » at `/home` both times. Done on our branch by a browser test and a
  real sign-in; open until merged.

### FE-27

**On a small phone, after a network cut, the checkout's button covers the end of the total** · Broken · Low · RUN · Status: Resolved on `main` — PR #103 merged as `ee811dd` (0.59.2) _(added 2027-01-01, sync S-143; updated 2027-01-01, sync S-146)_

- **Where:** `apps/web/src/app/panier/Checkout.module.css` (`.orderBar`), since FEAT-028 (0.34.0).
- **Observed (RUN, production build, Chrome):** when the order cannot leave, the button says « Réessayer l'envoi par Internet »: it
  covers 24 px of the amount at 360 px, 64 px at 320 px. « Il manque 3 500 FCFA » covers 8 px at 320 px.
- **Fix:** on our branch, the amount keeps its width and the button's text takes two lines; the bar is not taller.
- **Verify:** at 320 and 360 px, the order's request cut: the whole amount can be read. Done on our branch by a browser test that
  fails without the correction; open until merged.
