# Sync log

One entry per review of new commits against this documentation, newest first. The procedure is in
[`../README.md`](../README.md) §3; the commits each entry brought the documentation up to are in
[`LAST_REVIEWED_COMMIT`](LAST_REVIEWED_COMMIT). Documents changed by a sync carry a dated note
`(updated YYYY-MM-DD, sync S-nnn)` next to the statement that changed.

"Reviewed" is not "verified": every status below states its evidence level (vocabulary in
[`../README.md`](../README.md) §1).

---

## S-153 — 2027-01-02 — PR #109 and #110 merged (0.63.0 on `main`): DJAFAT's contacts are saved

**Trigger:** our own merges. **Range:** `c289a2a` (PR #109, documents, recorded by S-152 itself) and `b0a7b75` (PR #110, 54 files, our own commit).
`fix/audit-cumulative-0-58-10` moved to `04cc0b8`, a merge that brings nothing new.

- **Added:** `PUT /v1/admin/settings/contacts` (admin, super admin, second factor, history) and the public `GET /v1/config/contacts`; one row of
  `platform_settings`, **no migration**, no new environment variable or dependency. In the SDK, one shared read per application. The site, the
  restaurant console and the courier app show the saved contacts; an empty field, or a server that does not answer, keeps the build's. SPEC-030-04.
- **Changed:** saving the contacts in « Paramètres » no longer answers « Introuvable ». Mobile money still waits for its route (B-26, F-42).
- **Fixed:** [`TEST-18`](../FINDINGS.md#test-18) and [`TEST-21`](../FINDINGS.md#test-21) → `Resolved`, each Verify step done (RUN).
- **New finding:** [`TEST-22`](../FINDINGS.md#test-22), Low: the restaurant list's sort test failed once on our machine, cause unknown.
- **Removed:** nothing.
- **Checked (RUN) for 0.63.0:** 270 integration tests on a real database; 96 browser tests out of 96 in the third full run, after two runs whose
  failures came from the new test itself, `TEST-22` apart; `main` green on `8f538aa`, the browser job included.
- **Not verified:** the live server (nothing deployed; its own numbers still have to be set, B-107); a real phone; the owner's PR #104 and #106.
- **Counts:** 53 → 52 open, 65 → 67 resolved.

## S-152 — 2027-01-02 — PR #107 and #108 merged (0.62.0 on `main`), one browser test that loses its connection

**Trigger:** our own merges. **Range:** `c6eb031` (PR #107) and `0d32daa` (PR #108), both without a line of their own: every commit was read in
S-150 and S-151. Then our local branch `docs/audit-sync-s152`.

- **Added on `main`:** what S-151 lists for 0.61.0 and 0.62.0.
- **Fixed (on our branch):** new [`TEST-21`](../FINDINGS.md#test-21), Low: `main`'s CI on `c6eb031` failed on one browser test of the courier
  sign-up, which passed on PR #107 and on PR #108. The test sends its request again once when the connection drops.
  [`TEST-18`](../FINDINGS.md#test-18): its fix is on `main` (0.61.1), open until more green runs.
- **Removed:** nothing.
- **`main` after the merge:** green on `0d32daa`, the browser job included (RUN, GitHub).
- **Not verified:** the live server (nothing deployed); a real phone, tablet or screen reader.
- **Counts:** 52 → 53 open, 65 resolved.

## S-151 — 2027-01-01 — our own work: FEAT-052 (0.61.0 and 0.61.1, PR #107) and FEAT-053 (0.62.0)

**Trigger:** our own commits. **Range:** `845fc53` and `1bf8e9d` on `origin/feat/inscriptions-et-categories`, on top of S-149; then the
commit `f110ec2` of `feat/pages-d-information`, on top of them, read before its push. The server part read line by line, the screens through their specs
and reviews.

- **Merged on 2027-01-02:** PR #107 as `c6eb031`, the same files as `1bf8e9d`, every check green on Linux and Windows. What is
  marked BRANCH for 0.61.0 below is on `main` since; 0.62.0 is not.
- **Added (BRANCH), 0.61.0:** DJAFAT's own list of categories (`category_types`, migrations `0046` and `0047`, both only adding;
  60 rows brought by the reference data); `GET /category-types` (public), `GET/POST/PATCH /admin/category-types` (`admin`,
  `super_admin`, each write in the audit log, never a delete); `GET /restaurants?kind=`; the e-mail « dossier bien arrivé »; the welcome
  and pending pages; the courier app at every width. **0.62.0:** the restaurants' and the couriers' own terms and privacy pages in
  their portal; one layout for the site's five information pages.
- **Fixed (RUN), on the branch:** a dish could be saved in the section of another restaurant by giving its id; refused now (404), with an
  integration test. It was on `main` and no finding named it. The `admin-alerts` browser tests no longer fail at night;
  PR #106 fails on them (409 `PAYMENT_METHOD_UNAVAILABLE`) and should pass once it has `main` after PR #107 (not checked). 0.61.1: the
  test of the restaurant page's tabs waits for the page to stop gliding before it turns the wheel; no application code.
- **Changed (BRANCH):** `POST /menu-categories` takes only `{ kind }`, a restaurant no longer creates a category: a console tab open
  since before the deployment gets a 400 until it is reloaded. The sign-up of a courier or a restaurant no longer opens the site's terms.
- **Removed (BRANCH):** every field that asked for the web address of a picture; the note « Texte provisoire ». **The legal texts are
  still not read by a lawyer** (plan F-03, A-08): nothing on the pages says so any more.
- **At the deployment:** the migrations, then the reference data (plan B-108).
- **Not verified:** a real phone, tablet or screen reader; a real mail server; `main`'s own checks after the merge, still running when read.
- **Counts:** unchanged, 52 open, 65 resolved.

## S-150 — 2027-01-01 — the owner: alerts leave the server, and GitHub watches it from outside (B-02, PR #106)

**Trigger:** the reminder after a fetch. **Range:** the new `origin/fix/b-02-sonde-externe-et-alertes`, two commits by `kcerha`:
`068a9a5`, on top of PR #104, and `8eebc34`, `main` `84908c5` merged into it without a line of its own. Renumbered 0.60.1. All read.

- **Added (BRANCH):** `.github/workflows/uptime.yml`, every 10 minutes from GitHub: `/v1/health` and `/v1/ready` judged on their JSON
  body (so [`OPS-03`](../FINDINGS.md#ops-03) does not fool it), then the four public addresses. GitHub e-mails a failed run.
- **Changed (BRANCH):** the production MinIO image is pinned by digest, the one the server has run since 2026-11-29 (CLAIM); the test
  of the deployment lock leaves no `sleep` behind. **Changed on the server (CLAIM):** `ALERT_NTFY_URL` is set, and a simulated failure
  sent its alert, then the « back to normal ».
- **[`OPS-02`](../FINDINGS.md#ops-02) stays open**, partly addressed: nobody receives the alerts until the server's holder subscribes to
  the topic on a phone, and no full restore was timed on a blank host (plan B-89).
- **To say to the owner:** the repository is public today, so this probe is free. Private again, it would take about 4,300 minutes a
  month, more than the 2,000 free ones, and block every check, as on 2026-11-23. His PR #106 contains PR #104, and our 0.61.0 conflicts
  with both on the version and the journal only.
- **Removed:** nothing. **Not verified:** the server (no access); the probe has never run, GitHub schedules only what is on `main`;
  PR #106's build, browser and Windows checks were still running when read.
- **Counts:** unchanged, 52 open, 65 resolved.

## S-149 — 2027-01-01 — PR #105 merged: the search by the start of a word is on `main` (0.60.0)

**Trigger:** the merge, asked by the user; our own work. **Range:** `main` `ee811dd..84908c5`: our branch `feat/recherche-debut-de-mot`,
read in S-146 to S-148, and the merge, which adds no line of its own. The branch is deleted; the other branches unchanged.

- **Fixed (RUN), resolved on `main`:** [`API-03`](../FINDINGS.md#api-03). Its Verify step was run in S-148, speed included. Plan: F-08 and B-40
  ticked. **Added, removed:** nothing else.
- **Verified (GitHub):** every check of PR #105 on `3e767a9`, Linux and Windows, with the integration and the browser tests.
- **Not verified:** the live server, not deployed since; a real phone on a slow network.
- **Counts:** 53 → 52 open, 64 → 65 resolved.

## S-148 — 2027-01-01 — our own work: the search by the start of a word (0.60.0), and the owner's PR #104 renumbered

**Trigger:** our own commit, and the reminder after a fetch. **Range:** `34ad8f4`, on our branch `feat/recherche-debut-de-mot`, and
`6581f67` by `kcerha` on `origin/docs/b-02-surveillance-installee`: `main` `ee811dd` merged into it, the version 0.58.16 become 0.59.3,
nothing else. That branch is now pull request #104. `main` unchanged.

- **Fixed (RUN, BRANCH):** [`API-03`](../FINDINGS.md#api-03), the user asking for it although the backend is the owner's: « pou » finds what
  « poulet » finds, in the names of restaurants, dishes and categories. No migration, same answer format. Open until it merges.
- **Added (BRANCH):** on the site, « Au menu » while typing; on a phone, the magnifier works before the site's scripts load
  (SPEC-027-02 v4, SC10 to SC14). **Changed:** « % » typed alone finds nothing; it found every restaurant.
- **Learned:** the first version folded the accents of every dish and took 0.8 s on 500 restaurants and 20,000 dishes. Putting the
  accents in the pattern takes 0.1 s (whole words only, before: 0.01 to 0.04 s).
- **RUN:** the full verify, 13 checks of 13, on a database of its own: integration tests, and 89 browser tests, none skipped.
- **Not verified:** a real phone on a slow network; the live server, not deployed; the checks of the pull request.
- **Counts:** unchanged, 53 open, 64 resolved.

## S-147 — 2027-01-01 — the owner: the server's monitoring runs, and a real backup was restored (B-02)

**Trigger:** the reminder after a fetch. **Range:** the new `origin/docs/b-02-surveillance-installee`, one commit, `5255122` by `kcerha`,
on `main` `ec14d56`; documents only, all of it read. `main` is `ee811dd`, unchanged since S-146, and its checks after the merge of PR #103
pass, browser and integration tests included. No pull request for this branch yet.

- **Changed on the live server (CLAIM, his commands and log lines are quoted):** `healthcheck.sh` runs every 5 minutes and
  `restore-check.sh` every Monday at 09:30 UTC, after the daily backup; before that, neither had ever run there.
- **Done once (CLAIM):** the restore check of the production backup of the same day: 43 migrations, 13 accounts, a balanced ledger,
  PostGIS, 6 photos and none missing; the scratch database dropped, the live one untouched. **Added, removed:** nothing in the code.
- **[`OPS-02`](../FINDINGS.md#ops-02) stays open**, partly addressed: no alert leaves the server (`ALERT_NTFY_URL`), nothing watches it
  from outside, no full restore on a blank host. The first two are for the server's holder.
- **To say to the owner:** his branch calls itself 0.58.16 and `main` is now 0.59.2: it conflicts on `package.json` and the journal of
  `docs/ROADMAP.md`, nothing else.
- **Not verified:** anything on the server (we have no access).
- **Counts:** unchanged, 53 open, 64 resolved.

## S-146 — 2027-01-01 — PR #103 merged: FEAT-051 is on `main` (0.59.2)

**Trigger:** the merge, asked by the user; our own work. **Range:** `main` `ec14d56..ee811dd`: our branch `feat/front-avant-essais`, every
commit read in S-137 to S-145, and the merge, which adds no line of its own. The branch is deleted; the other branches unchanged.

- **Fixed (RUN), resolved on `main`:** [`FE-04`](../FINDINGS.md#fe-04), [`FE-20`](../FINDINGS.md#fe-20), [`FE-21`](../FINDINGS.md#fe-21), [`FE-22`](../FINDINGS.md#fe-22),
  [`FE-25`](../FINDINGS.md#fe-25), [`FE-26`](../FINDINGS.md#fe-26) and [`FE-27`](../FINDINGS.md#fe-27). Their Verify steps were run on our bench (S-139, S-140,
  S-143).
- **Still open:** [`FE-23`](../FINDINGS.md#fe-23), fixed on `main` too, but by unit tests only: the two refusals were not seen on screen. In production,
  « Appeler DJAFAT » of the restaurant and the courier dials the order number until plan B-104.
- **Verified (GitHub):** every check of PR #103 on `9a461dd`, Linux and Windows, with the integration and the browser tests.
- **Not verified:** the live server, not deployed since; a real phone; the legal value of the texts (the user's specialists, F-03).
- **Counts:** 60 → 53 open, 57 → 64 resolved.

## S-145 — 2027-01-01 — our own work: the customer phone app says what signing up or ordering accepts (0.59.2)

**Trigger:** our own commit. **Range:** `4af1cd3`, local, on top of `bbe70a0`, the head of our branch `feat/front-avant-essais` and of pull
request #103, opened the same day. Nobody else's commit; `main` and the other branches unchanged.

- **Added (BRANCH):** the line of F-89 under « Créer mon compte » and « Commander » in the Expo app (`TermsNotice`, `lib/terms.ts`), with
  three unit tests; the two texts open in the phone's browser. **Removed, fixed:** nothing.
- **RUN:** the app bundles for iOS and Android; both screens seen in Chrome at 390 and 320 px, from a throwaway web copy with a fake
  server. [`MOBILE.md`](../applications/MOBILE.md) still said that the app cannot be bundled: corrected.
  [`MOB-01`](../FINDINGS.md#mob-01) stays open: no device.
- **Not verified:** a real phone or a simulator; the app against a real server; the checks of pull request #103, still running.
- **Counts:** unchanged, 60 open, 57 resolved.

## S-144 — 2027-01-01 — `main` merged into our branch, the full verify passes on the result

**Trigger:** our own merge, before the pull request. **Range:** `c7c2ca3` (`main` `ec14d56` into `feat/front-avant-essais`) and
`168fb35` (its results in FEAT-051). Both sides were read in S-137 to S-143; the merge adds no line of its own.

- **Changed:** two conflicts, `package.json` (0.59.1 kept) and `docs/ROADMAP.md` (the rows of both sides kept). `apps/api`, `apps/worker` and
  the lock file are `main`'s, unchanged.
- **Verified (RUN):** the full verify on `c7c2ca3`, in two parts on fresh private databases: 13 of 13, with `check:audit`, the integration
  tests and the 85 browser tests. The merged code of DLV-03 is part of it.
- **Not verified:** a real phone; the live server; the Linux and Windows checks of the pull request, which start with it.
- **Counts:** unchanged, 60 open, 57 resolved.

## S-143 — 2027-01-01 — the owner's PR #97 to #102 on `main` (0.58.15); our branch pushed; one search field; the checkout's total

**Trigger:** the reminder, after the merges and the push of our branch. **Range:** `main` `6249b15..ec14d56`, the owner's (`kcerha`): each
commit was read in S-138 to S-141, and the merges add no line of their own. Our branch `feat/front-avant-essais`: `55571cc`, written
for the user in another session, all of it read; then our `699439b` (0.59.1, local). PR #96, #53, #58 and #89 unchanged.

- **Fixed on `main`:** the pickup is one transaction ([`DLV-03`](../FINDINGS.md#dlv-03) resolved: its test passes on a real PostgreSQL in
  the CI of `ec14d56`); the deployment guards run in CI, 7 of 7 ([`TEST-20`](../FINDINGS.md#test-20)); the audit check passes again
  ([`DEP-01`](../FINDINGS.md#dep-01) stays open: exceptions to review by 2027-01-05).
- **Changed (BRANCH):** the bar's field is the site's only search; on the list it shows the current search, keeps « Ouvert maintenant » and
  the sort, and clears; the page says what was searched. **Removed (BRANCH):** the big field of the home page and the list (`SearchForm`,
  `SearchSuggestField`); no test deleted without its replacement.
- **Seen (CODE):** under 905 px the search is a button that needs the page's scripts. The old big field was a plain form that worked before
  they arrived; on a slow phone, the first seconds now have no search. The user's choice; not counted.
- **Found and fixed (BRANCH):** [`FE-27`](../FINDINGS.md#fe-27), the checkout's button over the end of the total on a small phone.
- **Not verified:** DLV-03 and the merged commits by us; `main` merged into our branch, which has not been done; a real phone; the live server.
- **Counts:** 60 → 60 open (`DLV-03` closed, `FE-27` added), 56 → 57 resolved.

## S-142 — 2027-01-01 — our own work: the site says that ordering or creating an account accepts the terms (F-89)

**Trigger:** our own commit. **Range:** our local branch `feat/front-avant-essais`, `21708a8`; nobody else's commit. Nothing pushed.

- **Added:** one line under « Créer mon compte » and « Commander », with the two texts opened in another tab (`TermsNotice`, plan
  F-89, confirmed by the user); two unit tests, two browser tests. **Removed:** nothing.
- **Fixed:** on a small phone, what the keyboard reached could stay behind the checkout's fixed bar; possible before, more often
  with the taller bar. The new browser test fails without the correction.
- **Seen:** [`FE-24`](../FINDINGS.md#fe-24) once more, on `/panier` this time: it is not only the home page. Cause still not found.
- **Not verified:** the words (the user's specialists, F-03); a real phone. Not read: the single search field (FEAT-051-Q15),
  another session's work on the same branch, not committed yet; next sync.
- **Counts:** unchanged, 60 open, 56 resolved.

## S-141 — 2027-01-01 — the owner's PR #102: the deployment guards run in CI

**Trigger:** the reminder after a fetch. **Range:** `origin/ci/deploy-guards-on-linux`, one commit, `0ffbf3d` by `kcerha`, on top of
PR #101. `main` and the other branches unchanged. All of it read.

- **Added (BRANCH):** a CI job for the tests of `install.sh` and `healthcheck.sh`, `pnpm test:deploy`, and
  `DEPLOY_TESTS_STRICT=1`, which makes a skipped test fail. **Removed:** nothing.
- **Fixed (BRANCH, run by us in a Linux container without network):** [`TEST-20`](../FINDINGS.md#test-20), 7 of 7; and 16 of 16 for
  `healthcheck.sh`.
- **Seen:** the message says PR #65 still changes `test-restore-check.sh`; that pull request is merged and already in this branch.
- **Not verified:** a real deployment; the build, browser and Windows jobs of this pull request, still running when read.
- **Counts:** unchanged, 60 open, 56 resolved.

## S-140 — 2027-01-01 — the owner's PR #101: the pickup in one transaction; our 0.59.0 committed, two older front bugs

**Trigger:** the reminder after a fetch, and our own commits. **Range:** `origin/fix/delivery-unblock-and-atomic-pickup`, one commit,
`6f9463d` by `kcerha`, on top of PR #100; our local branch `feat/front-avant-essais`, `6249b15..b3a4f41` (`60ded52`, documents only;
`db6a48f`, 0.59.0; `1881eba`, the two bugs; `b3a4f41`, the four pages and the contact details). `main` and the other branches
unchanged. All of the owner's commit read.

- **Fixed (BRANCH, not merged):** [`DLV-03`](../FINDINGS.md#dlv-03): the status, the customer's code and the event are written
  together; a cut in the middle of a pickup can be finished. Its three tests on a real PostgreSQL pass in its CI.
- **Changed (BRANCH):** an order that cannot follow its lost delivery to « cancelled » is written as an error in the log, no longer
  a hidden debug line. [`DLV-02`](../FINDINGS.md#dlv-02) stays open, on purpose. **Added:** 12 unit tests, 3 integration tests.
  **Removed:** nothing.
- **Our own work:** FEAT-051 (0.59.0), described by S-139, is committed. Since then: two bugs already on `main`, found at the start
  of the user's own testing, new [`FE-25`](../FINDINGS.md#fe-25) and [`FE-26`](../FINDINGS.md#fe-26), fixed on our branch; complete
  drafts of « Conditions », « Confidentialité », « À propos » and « Contact » (F-03); DJAFAT's new numbers and e-mail.
- **Seen while writing the texts:** the privacy page promises a deletion on request that the server cannot do yet
  ([`AUTH-02`](../FINDINGS.md#auth-02), [`DB-01`](../FINDINGS.md#db-01); plan B-106), and the customer's sign-up never asks to accept
  the terms (plan F-89, for the user to decide).
- **Not verified:** PR #101 by us (read, not run); the legal value of the texts (the user's specialists); the live server, which
  keeps the old numbers until plan B-107; a real phone.
- **Counts:** 58 → 60 open, 56 resolved.

## S-139 — 2027-01-01 — the owner's PR #100: deployment guards, the version and the commit in `/v1/health`

**Trigger:** the reminder after a fetch. **Range:** `origin/fix/deploy-safety-and-sha`, one commit, `4ba784e` by `kcerha`, on top of
PR #99. `main` and the other branches unchanged. All of it read.

- **Added (BRANCH):** `commit` in `GET /v1/health`, two build arguments of the API image, a lock and a final check in
  `install.sh`, six unit tests, seven guard tests in shell.
- **Changed (BRANCH):** `install.sh` stops when `git pull` fails; it used to go on with the old code. The health answer's
  `version` is the real one; production answered `0.0.0`. **Removed:** nothing.
- **RUN by us (Linux container, no network, everything stubbed):** 6 of 7 guard tests pass; the seventh fails because it never
  takes the lock. With a correct holder, 7 of 7: the lock works. New [`TEST-20`](../FINDINGS.md#test-20), on that branch only.
- **Our own work, not committed:** FEAT-051 on `feat/front-avant-essais` fixes [`FE-20`](../FINDINGS.md#fe-20) to
  [`FE-23`](../FINDINGS.md#fe-23) and the rest of [`FE-04`](../FINDINGS.md#fe-04); they stay open until it merges.
- **Not verified:** a real deployment, the live server; his six unit tests were read, not run by us (they pass in his CI).
- **Counts:** unchanged, 58 open, 56 resolved.

## S-138 — 2027-01-01 — eight pull requests of the owner on `main` (0.58.7); every portal checked

**Trigger:** the user asked what is left on the front side, then to count the owner's new commits. **Range:** `main`
`19f1da5..6249b15` (PR #61, #86, #65, #67, #93, #92, #94, #95) and the open `fix/audit-cumulative-0-58-10` (PR #99),
`fix/ua-parser-js-1-0-42` (#97), `fix/minimatch-11-0-25` (#98), `docs/whatsapp-sortant-cible` (#96), all by `kcerha`. PR #53,
#58 and #89 unchanged. All read.

- **Added:** `amountToCollect` and `doorTransferDeclared` in the courier's delivery (B-10); the monitoring and restore-check
  scripts (B-02); the contract of `courierId` for the team (B-20: text only, nothing coded).
- **Fixed:** the worker survives a lost PostgreSQL connection ([`WRK-02`](../FINDINGS.md#wrk-02) resolved, RUN by us with and without
  the fix); a refund in progress reserves its amount (B-101); too large a body or too long a list is refused before its
  validation (B-102); `node-forge` 1.5.0.
- **Removed:** nothing: no test, route or migration.
- **Changed (BRANCH):** PR #99 updates `ws`, `js-yaml`, `glob`, `minimatch` and `ua-parser-js`, and accepts thirteen advisories
  until 2027-01-05; PR #96 writes that the pilot signs in by e-mail and password.
- **Front, RUN:** 1,746 unit tests; the 79 browser tests (0.57.0 here, 0.58.7 in CI); every page of the four portals, each
  role, 390 and 1,366 px: no crash, no broken image. New: [`FE-20`](../FINDINGS.md#fe-20) to [`FE-24`](../FINDINGS.md#fe-24);
  [`FE-04`](../FINDINGS.md#fe-04) partly addressed. F-38's screen is already written: it waits for B-22 only (RUN, the contract's
  answer simulated).
- **RUN, failing on `main`:** `check:audit`, 36 errors ([`DEP-01`](../FINDINGS.md#dep-01)), until PR #99 is merged; three worker tests,
  already known ([`TEST-03`](../FINDINGS.md#test-03)).
- **Not verified:** the live server and a real phone; B-02's scripts on the server (`OPS-02` unchanged); B-101 and B-102 by us (their
  tests pass in CI); PR #96 to #99 were read, not run.
- **Counts:** 54 → 58 open, 55 → 56 resolved.

## S-137 — 2026-12-27 — PR #91 merged: the admin order panel ready for the address, the payment and the history (0.57.0)

**Trigger:** the merge, asked by the user; our own work. **Range:** `main` `288f2fa..19f1da5` — `ee48fd6` (S-136), `908df93`
(FEAT-050) and the merge. The branch is deleted; the other branches unchanged.

- **Added:** in the SDK, `admin.orders.get` and `admin.payments.ofOrder`, on the contract of PR #89; in the admin console, the
  address, the payment (read only) and the folded history of an order; four browser tests. **Removed:** nothing.
- **Changed:** the panel asks the two new routes first and falls back on `GET /orders/:id` when they answer 404, so today it
  looks as before. SPEC-034-03 is v3. No finding opened or resolved.
- **Verified (RUN):** `verify --full` 13/13; PR #91's checks, Linux and Windows; a real order on the bench, both routes 404.
- **Not verified:** the new parts against a real server, which has no such routes until B-22 (F-40 stays unticked); the live
  server; a real phone.
- **Counts:** unchanged, 54 open, 55 resolved.

## S-136 — 2026-12-27 — PR #90 merged: the live connection comes back after a long sleep (0.56.4 on `main`)

**Trigger:** the merge, asked by the user; our own work. **Range:** `main` `f1ab843..288f2fa` — `f25b62d` (S-134, S-135),
`5f8a73b` (0.56.4) and the merge. The branch is deleted; the other branches unchanged.

- **Added:** `liveReconnect` in the SDK, two browser tests « FE-19 ». **Changed:** the site and the two consoles use it.
- **Fixed (RUN):** [`FE-19`](../FINDINGS.md#fe-19) resolved on `main` for the site and the consoles: its Verify step passed in
  `verify --full` (13/13) and in PR #90's checks, Linux and Windows. The two Expo apps keep the old code (read, not run).
- **Read (code, for the contract of PR #89):** `POST /payments/:id/refund` refuses the merchant wallets (`refund: false`), so
  B-22 alone gives no mobile money refund; `GET /admin/orders` and `GET /admin/users/:id` are closed to `finance`. Said to
  the owner before he codes.
- **Not verified:** the live server; a real phone.
- **Counts:** 55 → 54 open, 54 → 55 resolved.

## S-135 — 2026-12-27 — two of the owner's branches take `main` (0.56.0); the contract of three admin routes

**Trigger:** the reminder, before the push of `fix/resto-temps-reel`. **Range:** `origin/fix/worker-pg-resilience`
`573be85..efcd6ed` (one merge) and `origin/fix/b-02-monitoring-restore` `5a993e6..207409a` (three merges and `6a4de4e`), and the new
`origin/docs/admin-contracts-b21-b22-b98` (`4b681bc`), all by `kcerha`. `main` and the other branches unchanged.

- **Changed (BRANCH):** `fix/worker-pg-resilience` (PR #86) takes `main` in and calls itself 0.56.1, no conflict; its worker
  code unchanged. Its checks passed on GitHub, the browser journey and Windows included.
- **Fixed (BRANCH, read, not run):** on `fix/b-02-monitoring-restore` (PR #65, now 0.56.2, no conflict), `6a4de4e`:
  `restore-check.sh` could write `OK` after a failed query (`fail` ended only a subshell) or after a signal (the trap did
  not end the run). Queries go through `sql_into`, signals exit 129/130/143; scenarios 9 and 10 added. By his message 10/10
  under dash with the fix, 7/10 without; these tests are not in CI. PR #65's CI was still running when read.
- **Added (BRANCH, documentation only):** `docs/admin-contracts-b21-b22-b98` (PR #89, 0.56.3): `docs/40` writes the contract
  of B-22 (`GET /admin/orders/:id`, `GET /admin/payments?orderId=`), B-21 (orders by code and by day) and B-98 (sorting the
  four staff lists). Not implemented: after the P0s, by his message.
- **Not verified:** none of these branches was run by us; nothing ran on the server (`OPS-02` unchanged). `WRK-02` stays open until
  PR #86 is merged.
- **Counts:** 55 open, 54 resolved, unchanged.

## S-134 — 2026-12-27 — PR #88 merged: the delivery alerts of the admin console (0.56.0 on `main`)

**Trigger:** the merge, asked by the user (« Yes sure »); our own work. **Range:** `main` `99a5b11..f1ab843` — `36da3b3`
(S-132 and S-133), `55db218` (FEAT-049, 0.56.0) and the merge, whose tree is `55db218`'s. The branch is deleted; the other
branches unchanged.

- **Added:** for administrators and support, a bar on every page of the console for an order « Prête » for 5 minutes
  without a courier and for a failed delivery (kept until « Vu »), a list, a sound that can be muted; `socket.io-client`
  in `apps/admin`; `admin.deliveries.get` and `Order.customerId` in the SDK (route and field already on the server).
- **Changed:** the plan: the alert part of F-45 done, B-99 and B-100 added. **Removed:** nothing.
- **RUN:** `verify --full` 13/13 before the commit; the checks of PR #88 (Linux and Windows) and `main`'s CI `52133503751`
  and Security `52133503711` passed.
- **Findings:** `WRK-03` and `DLV-05` stay open: the console works around the first, nothing changes on the server.
- **Changed (BRANCH):** `fix/worker-pg-resilience` (`573be85`, PR #86, 0.55.3) now conflicts with `main` in `package.json`
  and `docs/ROADMAP.md` only (the version; a trial merge).
- **Not verified:** a real phone; the live server (0.56.0 not deployed by us).
- **Added (finding, RUN on our bench):** [`FE-19`](../FINDINGS.md#fe-19), Medium, on `main` — a live connection refused
  after a long sleep never comes back (site, restaurant console); fixed on `fix/resto-temps-reel` (0.56.4), not merged.
- **Counts:** 54 → 55 open, 54 resolved.

## S-133 — 2026-12-27 — the worker fix takes `main` again (0.55.3); the « no courier » alert is almost never sent

**Trigger:** the reminder, at the start of the admin console's delivery alerts (FEAT-049). **Range:**
`origin/fix/worker-pg-resilience` `82693a7..573be85`, one commit by `kcerha`: the merge of `main` (0.55.2) into the
branch. `main` and the other branches unchanged.

- **Changed (BRANCH):** the version lines resolved as 0.55.3; `apps/worker` is byte for byte that of `82693a7`. Against
  `main`: 8 files, +667 / −51, no conflict (GitHub: mergeable).
- **Changed, RUN (GitHub):** on `573be85`, Windows `52124056154`, Security `52124056135` and, in CI `52124056180`,
  lint·typecheck·test·build and integration passed; the browser journey was still running when read.
- **Added (finding, CODE):** [`WRK-03`](../FINDINGS.md#wrk-03), Medium, on `main` — the worker's courier search never
  sends `delivery.searching_no_courier`; found while reading the events for FEAT-049.
- **Added (finding, RUN on our bench):** [`DLV-05`](../FINDINGS.md#dlv-05), Low, on `main` — `POST /deliveries` answers 500
  when « Prête » creates the same delivery at the same instant.
- **Not verified:** the branch was not run by us. `WRK-02` stays open on `main` until PR #86 is merged.
- **Counts:** 52 → 54 open, 54 resolved.

## S-132 — 2026-12-27 — PR #87 merged: the restaurant console finished with the plan (0.55.2 on `main`)

**Trigger:** the merge, asked by the user (« Yes commit push and merge »); our own work. **Range:** `main`
`8359f7b..99a5b11` — `f6e42d8` (S-130 and S-131), `7ba4250` (FEAT-048, 0.55.0), `d545d8b` (0.55.1), `fb59d14` (0.55.2)
and the merge, whose tree is `fb59d14`'s. The branch is deleted; the other branches unchanged.

- **Added:** the sign-up of a restaurant in its console (F-87), « Inscrire mon restaurant avec ce compte », the offline
  banner (F-82, the screen's part), browser tests of the console's pages at 7 widths (R-25).
- **Changed:** one `DataTable` in `packages/ui` for both consoles (R-24); `held-session` and `become-role` moved from the
  courier app to the SDK; the customer Expo app creates customer accounts only.
- **Removed:** the site's restaurant form and its « Restaurant » card; the choice of the account's type.
- **Fixed, RUN (GitHub, before the merge):** « Retirer » out of the screen on « Horaires » at 320 and 360 px (there since
  FEAT-032); in the new tests, an answer asked again from the API was lost once (« socket hang up », as in
  [`TEST-16`](../FINDINGS.md#test-16)): built by the test now.
- **Verification:** the 8 checks on `fb59d14` and `main`'s CI (`52120428142`) and Security (`52120428210`) passed; `verify
--full` 13 of 13 on 0.55.0's code. Not verified: a real phone; the customer Expo app's screen.
- **Counts:** unchanged, 52 open, 54 resolved. PR #86 (0.54.2) stays open: its version lines will conflict with `main`.

## S-131 — 2026-12-27 — the worker fix has a pull request (#86), its checks pass

**Trigger:** the reminder, during the restaurant console's work (`feat/resto-finitions`). **Range:**
`origin/fix/worker-pg-resilience` `0ba4036..82693a7`, one commit by `kcerha`: the merge of `main` (0.54.1) into the
branch. `main` and the other branches unchanged.

- **Changed (BRANCH):** the conflicts in `package.json` and `docs/ROADMAP.md` resolved as 0.54.2; `apps/worker` is
  byte for byte that of `0ba4036` (no difference between the two). Against `main`: 8 files, +667 / −51.
- **Changed, RUN (GitHub):** PR #86, opened by the owner; on `82693a7`, CI `52101606369` (lint·typecheck·test·build,
  integration, browser journey), Windows `52101606348` and Security `52101606406` passed. What S-130 noted (« no pull
  request, no CI run », the version behind) no longer holds.
- **Added, Removed, Fixed:** nothing. [`WRK-02`](../FINDINGS.md#wrk-02) stays open on `main` until #86 is merged: the
  branch's own tests passed on GitHub; the finding's Verify step was not re-run by us.
- **For our branch:** 0.54.2 is taken; the restaurant console goes out as 0.55.0.
- **Counts:** unchanged, 52 open, 54 resolved.

## S-130 — 2026-12-27 — `main` at 0.54.1 (S-129's record); a worker fix on a new branch

**Trigger:** the reminder, before the restaurant console's work (`feat/resto-finitions`). **Range:** `main`
`b3cf7c4..8359f7b` — `bcaed06` (ours: S-129 and the version, no code) and the merge of PR #85; new branch
`origin/fix/worker-pg-resilience`, one commit, `0ba4036`, by `kcerha`. The other branches and PR #53, #58, #61, #65,
#67 unchanged.

- **Added (BRANCH):** on the new branch, `withClient()`, `isTransientDbError()` and `createPool()` in
  `apps/worker/src/db.ts`, 19 unit tests against a fake PostgreSQL server and 4 integration tests.
- **Changed (BRANCH):** the pool waits 10 s at most for a connection, with TCP keepalive; a lost database is logged as a
  warning, any other failure stays an error; BullMQ's `error` events are listened to; the shutdown also closes the
  `order-confirmation-timeout` queue. No business rule, route, migration, dependency or setting changes.
- **Removed:** nothing. The unit test of the dispatch processor mocks `withClient` instead of `pool.connect`, its checks
  unchanged.
- **Fixed:** nothing on `main`. New finding [`WRK-02`](../FINDINGS.md#wrk-02), Medium, on `main` (CODE): fix present on
  the branch, unverified.
- **Unverified:** the branch's tests were not run by us, and GitHub has no CI run or pull request for it. To tell its
  author: its version 0.53.2 is behind `main` (0.54.1), so `package.json` and `docs/ROADMAP.md` conflict.
- **Counts:** 51 → 52 open, 54 resolved.

## S-129 — 2026-12-27 — PR #84 merged (0.54.0 on `main`): the admin console finished with the plan

**Trigger:** the merge of PR #84 on all-green checks (the user's « merge it once the Linux and Windows checks are
green »), our own work. This record goes up on its own as 0.54.1 (root version and roadmap journal only). **Range:** `main` `7b0484a..b3cf7c4` — `f0eeaac`
(S-128, `docs_2/` only), `b0f1aa1` (FEAT-047, 93 files) and the merge `b3cf7c4`, whose tree is `b0f1aa1`'s
(`8fabadb`). The owner's branches and PR #53, #58, #61, #65, #67 unchanged (fetched after the merge).

- **Changed, RUN (GitHub):** PR #84's checks on `b0f1aa1`: 8 passed (CI `52094064090`: scope, lint·typecheck·test·build,
  integration, the browser journey; Security `52094064051`: gitleaks, pnpm audit; Windows `52094064065`: scope, the
  local setup), the documentation job skipped by scope. Merged at 10:31 UTC as `b3cf7c4`, the branch deleted. `main`'s
  CI on it (`52095319854`, 10 min 26 s) and Security (`52095319869`) passed.
- **Added (on `main`, CODE and RUN; details in `docs/features/FEAT-047-admin-fin-du-plan/`):** the admin console
  finished with the plan —
  - F-88: sign-up in the console (form, code by e-mail, « Compte créé » with the phone number to give an
    administrator); no session kept, the device token kept. A refused account (no staff role) goes back to the form.
    The existing `POST /auth/register`; no new route.
  - F-36: « Sécurité » for the whole team — « Vos sessions », « Se déconnecter de tous les appareils », and turning
    two-step sign-in off with a fresh code; the SDK gains `auth.mfaDisable`, `auth.logoutAll`, `auth.closeSession` on
    existing routes.
  - R-21: « Panier moyen » and « Livreurs en ligne » on the home page. R-23: Ctrl K search (users and restaurants).
    The offline banner (F-82, the screen part), through the kit's `AppShell` (`search`, `banner`; unchanged without
    them). R-25: every page, the sign-in and sign-up and the dialogs measured at 7 widths in `pnpm test:e2e`.
  - The browser runner (`scripts/e2e/browser/run.mjs`) sets the bench database's `otp_rate_limit_per_ip` to 200 an
    hour: the suite asks for 34 codes, over the default 30 when the browser and Node share one address (Linux CI,
    host network). Bench data only; the API's default is unchanged.
- **Waiting on the owner:** R-22 (server sorting, plan B-98), F-34 (refund from the order panel needs the payment id,
  B-22), orders in Ctrl K (B-21).
- **Removed:** nothing.
- **Fixed:** no finding changes status. `applications/ADMIN.md` gains a dated note.
- **Unverified:** the production line for the console (deployment is the owner's); the live addresses not re-checked.
- **Counts:** unchanged, 51 open, 54 resolved.

## S-128 — 2026-12-27 — PR #83 merged (0.53.1 on `main`); `TEST-10` resolved

**Trigger:** the merge of PR #83 on all-green checks (the user's « merge it once the Linux and Windows checks are
green »), recorded at the head of our next branch, `feat/admin-finitions` (the admin console, FEAT-047). **Range:**
`main` `d88b5e2..7b0484a` — the branch's commits, read in S-126 and S-127, and the merge `7b0484a`, whose tree is
`7ace2ed`'s (`0089703`). The owner's branches and PR #53, #58, #61, #65, #67 unchanged (fetched after the merge).

- **Changed, RUN (GitHub):** PR #83's checks on `7ace2ed`: 8 passed (CI: scope, lint·typecheck·test·build,
  integration, the browser journey; Security: gitleaks, pnpm audit; Windows: scope, the local setup), the
  documentation job skipped by scope. Merged at 04:50 UTC as `7b0484a`. `main`'s CI on it (`52059061694`) and
  Security (`52059061604`) passed, the browser journey included ([`TEST-18`](../FINDINGS.md#test-18) did not recur).
- **Added (on `main`):** the courier app finished with the plan (FEAT-046, 0.53.0 and 0.53.1), described in S-126
  and S-127; the notes on [`FE-18`](../FINDINGS.md#fe-18) and [`COUR-01`](../FINDINGS.md#cour-01) and in
  `applications/COURIER.md`, `WEB.md` and `SHARED_PACKAGES.md` now say « on `main` ».
- **Removed (on GitHub):** the owner's four merged branches — `fix/e2e-windows-node-spawn` (PR #78),
  `security/plist-expo-audit` (#79), `security/audit-baseline-cron-domutils` (#80), `docs/plan-commercial-p0-revision`
  (#81) — deleted, seen at a later fetch the same day (`main` still `7b0484a`); each tip is in `main`
  (`git merge-base --is-ancestor`), so nothing is lost; their lines leave `LAST_REVIEWED_COMMIT`.
- **Removed (on `main`):** the site's courier sign-up form; the site's own copy of the connectivity code (now in the
  SDK); `signupUrl`'s courier case.
- **Fixed:** [`TEST-10`](../FINDINGS.md#test-10) resolved, RUN: three Windows runs in a row with F-70's change passed
  — PR #82 (`51977673478`, `51979740191`) and PR #83 (`52058077892`, on `7ace2ed`), the slowest sign-in test at
  1.63 s, 1.53 s and 1.48 s against vitest's 5 s; PR #83's first Windows run (`52054373640`) stopped before the site's
  tests and does not count. [`FE-18`](../FINDINGS.md#fe-18) and [`COUR-01`](../FINDINGS.md#cour-01): their courier
  parts on `main`, both still open.
- **Learned:** a run that stops at its first failing package (turbo) says nothing about the packages after it; only
  the runs that reached a finding's tests count for it.
- **Counts:** 52 → 51 open (Low 17 → 16), 53 → 54 resolved.
- **Notes added:** [`TEST-10`](../FINDINGS.md#test-10) (resolved), [`TEST-18`](../FINDINGS.md#test-18),
  [`FE-18`](../FINDINGS.md#fe-18), [`COUR-01`](../FINDINGS.md#cour-01); `tasks/BACKLOG.md` (T-628: `TEST-10`'s
  condition met); `applications/COURIER.md`, `WEB.md`, `SHARED_PACKAGES.md`; `PROJECT_STATUS.md` (« Last synced »).
- **Not verified:** nothing tried on a phone (with plan F-50); production's Caddy (B-96); nothing deployed by us.
- **Marker:** `HEAD` and `origin/main` at `7b0484a`; the rest unchanged.

---

## S-127 — 2026-12-27 — our 0.53.1: the two failures of PR #83's first CI fixed (FEAT-046)

**Trigger:** before our branch's second push to PR #83, in the sequence the user approved on 2026-12-27 (commit,
merge `main`, checks, the review and PR documents, this sync, the secret scan, push, pull request, merge when green).
**Range:** `HEAD` `9075a42..f7d2a4f` — `bb10629` (S-126, docs_2 only), `729ce82` (0.53.1: the courier's compression
script without its `#!` line; the version and its journal line), `9601d7b` (the phone field's `minWidth: 0`; the
journal line names both fixes) and `f7d2a4f` (the feature's review, PR, progress and verification documents; the
plan's sizes); not pushed yet. `origin/main` still `d88b5e2`; the owner's branches and PR #53, #58, #61, #65, #67
unchanged (fetched 2026-12-27, 04:34 UTC).

- **Changed, RUN (GitHub):** PR #83 opened on `bb10629` (0.53.0). Passed: scope (CI and Windows), gitleaks, pnpm
  audit, integration, lint·typecheck·test·build; « docs » skipped by design. Two new failures of our branch, never on
  `main`:
  - Windows, « local setup on Windows » (run `52054373640`), its « Unit tests » step:
    `apps/courier/scripts/precompress.spec.mjs` did not load (« SyntaxError: Invalid or unexpected token »), the
    courier's 26 other test files passed; turbo stopped there (20 of 24 tasks), before the site's tests.
  - Linux, the browser journey (run `52054373733`): 43 passed, 1 failed, 1 not run — SPEC-046-07-SC01, the sign-up's
    « Vous » at 320 px: the phone field ran from 77 to 343 px. `restaurant-page.spec.mjs`
    ([`TEST-18`](../FINDINGS.md#test-18)) passed.
- **Fixed (ours, CODE and RUN locally; the tests unchanged):**
  - `729ce82`: `precompress.mjs` loses its first line `#!/usr/bin/env node`, unused (the build imports the script;
    alone it runs as `node scripts/precompress.mjs <folder>`). With the CRLF line endings of a Windows checkout,
    Vitest fails on that line: reproduced on macOS with the file in CRLF (the same error); after the fix its 9 tests
    pass with the file in CRLF and in LF.
  - `9601d7b`: `apps/courier/components/PhoneInput.tsx` (the sign-in, the sign-up, the courier's file and Mobile
    Money) — its text box gets `minWidth: 0`. A text box in a row stays about 20 characters of its font wide unless
    allowed to shrink, and Linux's fonts are wider than macOS's, where the test passed (the box already ran 7 px past
    the form's edge, not past the window). Reproduced on macOS with Verdana forced: 89 → 350 px. After the fix the box
    ends at 304 px, the form's edge, with the build's fonts and with Verdana, and the tests' own measure finds nothing
    past the window at the 7 widths, on the sign-in and on « Vous ».
- **Changed, RUN (local):** `verify --full` on `9601d7b` (committed), 04:26–04:33 UTC: 13 of 13 pass (browser 286 s,
  integration 73 s). The courier's web build in 0.53.1: the script 1,268,883 bytes, 309,737 in Brotli, 325,548 in
  zstd ([`FE-18`](../FINDINGS.md#fe-18) note).
- **Removed:** nothing.
- **Learned:** a layout measured with macOS's fonts only can pass locally and fail on Linux; forcing a wider font
  (Verdana) shows it before a push. A file Vitest imports must not start with `#!` while a Windows checkout writes
  CRLF.
- **Counts:** unchanged — 52 open, 53 resolved.
- **Notes added:** [`FE-18`](../FINDINGS.md#fe-18) (the sizes in 0.53.1), [`TEST-10`](../FINDINGS.md#test-10) (PR
  #83's first Windows run does not count), [`TEST-18`](../FINDINGS.md#test-18) (passed in PR #83's run);
  `applications/COURIER.md` (0.53.1); `PROJECT_STATUS.md` (« Last synced »).
- **Not verified:** PR #83's checks on the new commits (they come with the push), among them the third Windows run
  [`TEST-10`](../FINDINGS.md#test-10) waits for; nothing tried on a phone (with plan F-50); production's Caddy
  (B-96).
- **Marker:** `HEAD` at `f7d2a4f`; the rest unchanged.

---

## S-126 — 2026-12-27 — PR #78 merged (0.52.2 on `main`); our branch `feat/livreur-finitions` (FEAT-046, 0.53.0)

**Trigger:** before pushing our branch, in the sequence the user approved on 2026-12-27 (commit, merge `main`, checks,
the review and PR documents, this sync, the secret scan, push, pull request, merge when green). **Range:**
`origin/main` `9473ae1..d88b5e2` — `d8c5d7e` (the owner: `main` 0.52.1 merged into `fix/e2e-windows-node-spawn`,
« 0.52.2 » and its journal line) and `d88b5e2` (PR #78 merged, the same tree, `39e9037`); `c1d8309`, `701482d`,
`e271226` and `c1f47e2` were read in S-122 and S-123. `origin/fix/e2e-windows-node-spawn` `c1f47e2..d8c5d7e`. `HEAD`
`9473ae1..9075a42` — `6324c7d` (S-125, docs_2 only), `d8ac35a` (FEAT-046, 0.53.0, 138 files), `bb7123e` (`main` merged
in: `package.json` and `docs/ROADMAP.md` resolved by hand, `run.mjs` merged by git), `9075a42` (the feature's review
and PR documents); none pushed yet. PR #53, #58, #61, #65, #67 and the Copilot branch unchanged (fetched 2026-12-27).

- **Added (`main`, read as a branch in S-122, now merged):** the browser runner starts the API and the worker without a
  shell, by Node's own path (`scripts/e2e/browser/run.mjs`: `start(…, shell)`; `children`, `start` and `stopAll`
  exported; runs only as the main module), and `run.test.mjs` (136 lines, 5 tests). Neither `verify`
  (`pipeline-tooling` runs `scripts/pipeline/test/*.test.mjs`) nor any CI workflow runs that file; run by hand on
  macOS: 3 pass, 1 skipped (Windows only), 1 fails, with `main`'s own files too — new
  [`TEST-19`](../FINDINGS.md#test-19), Low.
- **Added (ours, CODE and RUN on the branch; details in `docs/features/FEAT-046-livreur-fin-du-plan/`):** the courier
  app finished with the plan —
  - F-86: sign-up in the courier app (two steps, the code by e-mail, « Compte livreur créé », then the courier's file);
    « Devenir livreur avec ce compte » for an account without the role, its session held in memory only, through the
    SDK's new `holdDenied`. The existing `POST /auth/register` and `POST /me/roles/courier`; no new route.
  - R-20: the screen kept on while the courier works ([`COUR-01`](../FINDINGS.md#cour-01) note). `expo-keep-awake`
    ~14.1.4 declared by `apps/courier`; already in the tree through Expo, the lock file gains only that reference.
  - The offline banner in the courier app; its logic moved from the site into the SDK
    (`packages/sdk/src/connectivity.ts`).
  - F-81: the courier web build precompressed (Brotli 11, zstd) and served as is by the bench
    ([`FE-18`](../FINDINGS.md#fe-18) note); the production line goes to the owner (plan B-96).
  - R-25 for the courier screens: `courier-app.spec.mjs` and `courier-signup.spec.mjs` measure them at 7 widths. For
    the owner: B-96, and B-97 — three integration files draw « 66 xx xx xx » at random and can hit the fixed numbers.
- **Removed (our branch):** the site's courier sign-up form (`/compte?inscription=livreur` and
  `/profil?devenir=livreur` open the customer sign-up); `apps/web/src/lib/connectivity.ts` (moved to the SDK with its
  tests); `signupUrl`'s courier case.
- **Changed, RUN (GitHub):** PR #78's checks on `d8c5d7e` passed (CI `52018385967`, Windows `52018385983`, Security
  `52018386030`). `main`'s CI on `d88b5e2` (`52020499696`) failed: browser journey 30 of 31,
  `restaurant-page.spec.mjs:129`, the same tree having passed 20 minutes earlier — new
  [`TEST-18`](../FINDINGS.md#test-18), Low. `main`'s Security run passed (`52020499758`).
- **Changed, RUN (local, our branch):** `verify --full` on `bb7123e` (committed, up to date with `main`), 03:46–03:53
  UTC: 13 of 13 pass, `restaurant-page.spec.mjs` included, the browser step on its own database. `pnpm check:audit`
  (its `audit` step): no advisory beyond the baseline. gitleaks 8.24.3, like the CI job, on `6324c7d` and `d8ac35a`:
  no leak; the whole range again before pushing.
- **Fixed:** nothing on `main`. On our branch, in part: [`FE-18`](../FINDINGS.md#fe-18) (the courier app's bytes) and
  [`COUR-01`](../FINDINGS.md#cour-01) (the screen kept on while working; background location and push still missing);
  both stay open.
- **Learned:** the same tree can pass on the pull request and fail on `main` minutes later; a merge on green checks
  still needs `main`'s run read afterwards.
- **Counts:** 50 → 52 open (Low 15 → 17), 53 resolved.
- **Notes added:** [`FE-18`](../FINDINGS.md#fe-18), [`COUR-01`](../FINDINGS.md#cour-01); `applications/COURIER.md`,
  `applications/WEB.md` and `applications/SHARED_PACKAGES.md` (FEAT-046 on the branch); `UNMERGED_BRANCHES.md` (#78
  merged); `PROJECT_STATUS.md` (« Last synced »).
- **Not verified:** nothing tried on a phone (the screen lock, Android's back button, TalkBack: with plan F-50);
  production's Caddy (B-96); `TEST-18`'s cause, read, not reproduced. Our branch's hosted Linux and Windows runs come
  with its pull request, the third Windows run [`TEST-10`](../FINDINGS.md#test-10) waits for among them.
- **Marker:** `HEAD` at `9075a42`; `origin/main` at `d88b5e2`; `origin/fix/e2e-windows-node-spawn` at `d8c5d7e`; the
  rest unchanged.

---

## S-125 — 2026-12-26 — PR #82 merged (0.52.1 on `main`)

**Trigger:** the merge of PR #82 on all-green checks (the user's « merge when green »), recorded at the head of our
next branch, `feat/livreur-finitions` (the courier app). **Range:** `main` `97ac125..9473ae1` — the branch's commits,
read in S-123 and S-124, and the merge `9473ae1`. The owner's branches unchanged (fetched; nothing pushed since
S-124).

- **Merged:** `9473ae1`; its tree is identical to `26d1937`'s (`a491cbe`), the commit PR #82's last checks ran on. RUN
  (GitHub): lint · typecheck · test · build, local setup on Windows, integration, browser journey, gitleaks, pnpm
  audit, scope — all pass, on `0e45cf2` and again on `26d1937`; « docs (format · specs) » skipped by design. After the
  merge, `main`'s CI (run `51980862760`) and Security (`51980862769`) on `9473ae1`: success, every job that ran (the
  browser journey 31 of 31); the documentation job skipped by scope. Branch `feat/site-finitions` deleted (GitHub and
  local); the local draft branches `wip/045-f05`, `wip/045-f06` and `wip/045-f73` (`ee6a587`, folded into `922bed3`)
  and four scratch worktrees removed.
- **Resolved on `main`, as S-123 planned at the merge:** [`FE-07`](../FINDINGS.md#fe-07) (typed routes checked; T-408
  done), [`FE-15`](../FINDINGS.md#fe-15) (its Verify, the API cut in each web application, passes in `main`'s browser
  job) and [`FE-06`](../FINDINGS.md#fe-06) (every item fixed; two fallbacks noted).
- **Stale statuses fixed (RUN, GitHub; seen while recounting):** [`TEST-13`](../FINDINGS.md#test-13) — fix on `main`
  since PR #68 (`e9c1321`, 0.45.0); the browser job passed on four runs started at night since, the first on `main`
  (`cd00c9e`, 05:33 in N'Djamena). [`TEST-16`](../FINDINGS.md#test-16) and [`TEST-17`](../FINDINGS.md#test-17) — the
  browser job passed on its first attempt on all 12 CI runs that contain PR #77's fix (4 on `main`, 8 on pull
  requests). All three resolved. [`TEST-15`](../FINDINGS.md#test-15) stays open: its Verify also asks for a local run
  under load, not done.
- **Changed, RUN (GitHub):** [`TEST-10`](../FINDINGS.md#test-10) — the second Windows run with F-70's change passed
  (PR #82 on `26d1937`, run `51979740191`): SPEC-029-03-SC01 828 ms, the slowest sign-in test 1,530 ms. Two of three;
  the Windows workflow runs on pull requests only, so the third comes with our next one.
- **Counts:** 56 → 50 open (Medium 25 → 23, Low 19 → 15), 47 → 53 resolved. Recounted from the entries: the same
  figures, with `TEST-11` and `TEST-12` (the owner's branches only) left out, as the earlier syncs did.
- **Added / Removed:** nothing beyond S-123 and S-124.
- **Not verified:** nothing deployed by us; the live server is behind `main`.
- **Marker:** `HEAD` and `origin/main` at `9473ae1`; the owner's lines unchanged.

---

## S-124 — 2026-12-26 — our 0.52.1: F-70 ticked on the Windows run of PR #82

**Trigger:** our own commit, before pushing it to PR #82 (approved by the user: tick F-70 as 0.52.1, then merge when
green). **Range:** `HEAD` `21d50d9..8de0191` — `0e45cf2` (S-123, docs_2 only, pushed with the branch) and `8de0191`
(0.52.1: `package.json`, `docs/ROADMAP.md`, `docs/PLAN-DE-SUIVI.md`, FEAT-045's `progress.md`, `review.md`, `pr.md`,
`clarifications.md`; documentation only). `origin/main` (`97ac125`) and the owner's branches unchanged.

- **Changed, RUN (GitHub):** PR #82, opened on `0e45cf2`, passed every check — integration, lint · typecheck · test ·
  build, the Windows setup, the browser journey, gitleaks, pnpm audit (the documentation job skipped, as on any pull
  request that touches code). Its Windows run gives F-70's times: [`TEST-10`](../FINDINGS.md#test-10) note.
- **Added, Removed, Fixed:** nothing in the code. Counts unchanged: 56 open, 47 resolved.
- **Not verified:** the Windows run of `8de0191` itself, still to come; `TEST-10` needs two more runs with the change.
- **Marker:** `HEAD` at `8de0191`; the rest unchanged.

---

## S-123 — 2026-12-26 — the owner's PR #79 to #81 merged; our branch `feat/site-finitions` (FEAT-045, 0.52.0)

**Trigger:** before pushing our branch, in the sequence the user approved (commit, update from `main`, checks, this
sync, push). **Range:** `origin/main` `769d4e6..97ac125` — PR #80 merged as `50e7a1b` (it contains #79's `8c18756`, so
#79 shows merged), PR #81 as `97ac125` after `a926c73` (`main` merged in) and `58165f4` (« 0.51.4 »);
`origin/fix/e2e-windows-node-spawn` `c1d8309..c1f47e2` (`701482d`, `e271226`: `main` merged in; `c1f47e2` « 0.51.5 »);
`origin/docs/plan-commercial-p0-revision` `549bac7..58165f4`; `HEAD` `0a16ba7..21d50d9` — `422e33a` (S-122, docs_2
only), `922bed3` (FEAT-045, 0.52.0), `199c1cc` (`main` merged in, three conflicts), `ec76a2e` (the plan's summary
lines), `21d50d9` (the feature's review and PR documents), none pushed yet; three of them rebuilt before any push
(below). PR #53, #58, #61, #65, #67 and the Copilot branch unchanged.

- **Added (ours, CODE and RUN on the branch; details in `docs/features/FEAT-045-site-fin-du-plan/`):** the customer
  site finished with the plan —
  - F-04: `scripts/e2e/browser/network-cut.spec.mjs`, the API cut inside the browser in the four web apps
    ([`FE-15`](../FINDINGS.md#fe-15)).
  - F-06: « Payer autrement » — a mobile money payment still waiting can be cancelled to pay another way (the existing
    `POST /payments/:id/cancel`, through a new `api.payments.cancel` in the SDK); the browser remembers the payments
    it started (`djafat.payments`: number, operator, key and request, no amount). For the owner: B-92 to B-95 (a
    payment is found only in the browser that started it, B-93; the API still accepts cancelling a cash payment, B-94,
    or one declared paid, B-95).
  - F-73: typed routes checked ([`FE-07`](../FINDINGS.md#fe-07)); [`FE-06`](../FINDINGS.md#fe-06) reviewed.
  - F-85: the site for customers only — no invitation to the other portals: the home page's « Travailler avec DJAFAT »
    band, the profile's card of the same name and the sign-up's account-type choice are gone; the courier and
    restaurant sign-up forms open only from those portals' links until each portal has its own (plan F-86, F-87; F-88
    for the admin team, to decide — the user's decision of 2026-12-26, FEAT-045-Q36).
  - F-70: two sign-in tests fill the account in one change per field ([`TEST-10`](../FINDINGS.md#test-10)), ticked
    after the pull request's Windows run. R-18 measured, not ticked ([`FE-18`](../FINDINGS.md#fe-18)). F-05 withdrawn
    by the user (one way to sign out). New browser test `site-pages.spec.mjs`; `measure.mjs` gains `--visitor`,
    `--runs`, `--out`, `--slow4g`.
- **Added (`main`, read as branches in S-122, now merged):** `plist` 5.0.1; the seven advisories accepted until
  2027-01-05 ([`DEP-01`](../FINDINGS.md#dep-01)); `engines.node` `^20.19.0 || >=22.12.0 <25`
  ([`OPS-04`](../FINDINGS.md#ops-04)); the CTO review of the plan. `58165f4` adds only the plan's record of #80's
  merge and the 0.51.4 journal line.
- **Removed (our branch):** `apps/web/src/components/account/AccountTypeChoice.tsx` and the two « Travailler avec
  DJAFAT » blocks above.
- **Fixed (our branch, open until it merges):** [`FE-07`](../FINDINGS.md#fe-07) — fix present and its Verify step run
  (a link to `/nope` fails `tsc` and `next build`); [`FE-15`](../FINDINGS.md#fe-15) — its Verify step run in the four
  apps; [`FE-06`](../FINDINGS.md#fe-06) — every item reviewed, two fallbacks noted. Nothing resolved on `main`. Counts
  unchanged: 56 open, 47 resolved.
- **Changed, RUN:** pnpm audit passes again — on `main` (CI and Security runs of `50e7a1b` and `97ac125`), on PR #78
  and, locally, on our branch (`pnpm check:audit`, 2026-12-26 16:22 UTC: 69 advisories, all baselined).
  `verify --full` on `ec76a2e` (our branch, up to date with `main`, committed, nothing uncommitted): 13 of 13 pass,
  the browser step on its own database.
- **Learned:** gitleaks' `generic-api-key` rule flags a payment idempotency key written out in a test
  (`key: 'pay-o-1-…'`, entropy 3.57): not a secret, but the pull request's gitleaks job scans every commit of the PR,
  so it would have failed. The test now builds the key like its Airtel Money neighbour (same value, same assertions),
  and the unpushed commits were rebuilt with only that change (`922bed3`, `199c1cc`, `ec76a2e`, formerly `0ce4b33`,
  `0f3084f`, `1bd1bef`); nothing was added to `.gitleaks.toml`.
- **Notes added:** [`FE-06`](../FINDINGS.md#fe-06), [`FE-07`](../FINDINGS.md#fe-07), [`FE-15`](../FINDINGS.md#fe-15),
  [`FE-18`](../FINDINGS.md#fe-18), [`TEST-10`](../FINDINGS.md#test-10), [`DEP-01`](../FINDINGS.md#dep-01),
  [`OPS-04`](../FINDINGS.md#ops-04); T-408 and T-501; `DEPLOYMENT_AND_ENVIRONMENT.md` (the Node range);
  `UNMERGED_BRANCHES.md` (#78 to #81); `PROJECT_STATUS.md` (« Last synced »).
- **Not verified:** our branch's checks are local (macOS); its hosted Linux and Windows runs come with its pull
  request (`TEST-10` needs that Windows run). PR #78 not run by us: GitHub's results above. The owner's reading of the
  accepted advisories, as in S-122.
- **Marker:** `HEAD` at `21d50d9`; `origin/main` at `97ac125`; `origin/fix/e2e-windows-node-spawn` at `c1f47e2`;
  `origin/docs/plan-commercial-p0-revision` at `58165f4`; the rest unchanged.

---

## S-122 — 2026-12-25 — the owner's PR #78 to #81: the journey runner on Windows, two dependency branches, the CTO review of the plan

**Trigger:** the sync reminder after `git fetch`, during the user's review of the frontend work left to do. **Range:**
four new branches of the owner, none merged — `origin/fix/e2e-windows-node-spawn` (`c1d8309`, from `a54395c`),
`origin/security/plist-expo-audit` (`8c18756`), `origin/security/audit-baseline-cron-domutils` (`8c18756`, `bc09edc`,
`335e07a`, `dc15e47`) and `origin/docs/plan-commercial-p0-revision` (`68e20dc`, `549bac7`), the last three from
`769d4e6`; `HEAD` `769d4e6..0a16ba7` (S-121, docs_2 only). `origin/main` (`769d4e6`) and PR #53, #58, #61, #65, #67
unchanged.

- **Added (BRANCH, read, not run by us; details in [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md)):**
  - PR #78 — the browser-journey runner (`scripts/e2e/browser/run.mjs`) starts the API and the worker without a shell
    on Windows (a Node path with a space broke under `cmd.exe`); new `run.test.mjs`. No version of its own. Every
    check passes except pnpm audit.
  - PR #79 « 0.51.2 » — `plist` pinned to 5.0.1 (`GHSA-rwwr-mcmf-whxp`, high, Expo's build tooling). Its pnpm audit
    still fails on the seven advisories below.
  - PR #80 « 0.51.3 », contains #79 — those seven advisories accepted in the audit baseline with a reason and a review
    by 2027-01-05; `engines.node` now `^20.19.0 || >=22.12.0 <25` (`plist` 5 is ESM-only). Every check passes, pnpm
    audit included.
  - PR #81 (the plan only) — the CTO review of 2026-12-23: B-88 (new), B-60 and B-65 become launch blockers (P0),
    with the backups off the server (A-01, B-02, B-89) and demo to production (B-90); decisions A-15 to A-19; launch
    rules 1 to 8. For the front: new F-84 (resolve a failed delivery or a locked code from the admin order panel) and
    an alert subset of F-45. Documentation checks pass; pnpm audit fails.
- **Changed, RUN (GitHub):** pnpm audit fails on `main`'s lock file — seven advisories published after `main`'s weekly
  run of 2026-12-21, which still passed it: `cron-parser` via BullMQ and six `domutils` via `react-native-svg` (run
  `51663814239`, PR #81, plan only: 7 errors). Every pull request fails it until #80 is on `main`
  ([`DEP-01`](../FINDINGS.md#dep-01)). That weekly run (`50791996657`) failed on gitleaks again: the full-history scan
  finds the known test fixtures, as every week since 2026-11-09 (`T-109`, unchanged).
- **Removed:** `docs/plan-notifications-resilience` (merged as PR #71) deleted on GitHub.
- **Fixed:** nothing on `main`. Counts unchanged: 56 open, 47 resolved.
- **Notes added, all « plan, BRANCH », the code unchanged:** [`DEP-01`](../FINDINGS.md#dep-01),
  [`PAY-04`](../FINDINGS.md#pay-04) (the failure after pickup is now B-88), [`ARCH-01`](../FINDINGS.md#arch-01) (B-91,
  rule 8), [`PAY-08`](../FINDINGS.md#pay-08) (B-65), [`DLV-02`](../FINDINGS.md#dlv-02) (B-60, F-84),
  [`OPS-06`](../FINDINGS.md#ops-06) (B-89, B-90).
- **Not verified:** none of the four branches checked out or run by us; the results above are GitHub's. Whether the
  accepted advisories can be reached is the owner's reading (`dc15e47` says what was examined and what was not).
- **Marker:** `HEAD` at `0a16ba7`; the four branches followed at `c1d8309`, `8c18756`, `dc15e47` and `549bac7`; the
  rest unchanged.

---

## S-121 — 2026-12-20 — PR #77 merged (0.51.1 on `main`)

**Trigger:** the merge of PR #77 on all-green checks (the user's « yes sure » to the fix). **Range:** `main`
`bd98e83..769d4e6` — `341ccd9` (S-119), `ca39cc9` (reviewed in S-120), `118e80b` (S-120) and the merge `769d4e6`. The
owner's branches unchanged (fetched).

- **Merged:** `769d4e6`; its tree is identical to `118e80b`'s, the commit PR #77's checks ran on. RUN
  (`gh pr checks 77`): lint · typecheck · test · build, local setup on Windows, integration, browser journey, gitleaks,
  pnpm audit, scope — all pass; « docs (format · specs) » skipped by design. After the merge, `main`'s CI and Security
  on `769d4e6`: success (every job, the browser journey included). Branch `fix/tests-ci-instables` deleted (GitHub and
  local); the local `docs/audit-sync-s119` deleted (its commit is on `main`).
- **Fixed:** [`TEST-15`](../FINDINGS.md#test-15) to [`TEST-17`](../FINDINGS.md#test-17) — the fixes are on `main`, green
  on two CI runs (PR #77 and `main`); still open until more green runs. Counts unchanged: 56 open, 47 resolved.
- **Added / Removed:** nothing beyond S-120.
- **Not verified:** nothing deployed by us; the live server is behind `main`.
- **Marker:** `HEAD` and `origin/main` at `769d4e6`; the owner's lines unchanged.

---

## S-120 — 2026-12-20 — three unreliable tests made safe (0.51.1, our branch)

**Trigger:** our own commit, before the push the user asked for (« yes sure » to the fix). **Range:**
`fix/tests-ci-instables` `bd98e83..ca39cc9` — `341ccd9` (S-119, docs_2 only) and `ca39cc9` (ours, 5 files). `main`
(`bd98e83`) and the owner's branches unchanged (fetched).

- **Fixed (ours, on the branch, fix present):** [`TEST-15`](../FINDINGS.md#test-15) — the order bar's unit test waits
  for the spacing (24 of 24 runs pass, four in parallel); [`TEST-16`](../FINDINGS.md#test-16) — the home page's
  long-order test builds the delivered-orders answer instead of fetching it again; [`TEST-17`](../FINDINGS.md#test-17)
  — the offline test waits for `networkidle` before going offline. The job's trace showed the cause of `TEST-17`: two
  answers arrived 8 ms after the switch. Expected values unchanged; no site, server or SDK code changed.
- **Checks (RUN, local):** browser suite on its own database, all pass (141 s); `pnpm verify:fast` all pass.
- **Added / Removed / Changed:** version 0.51.1 and its journal line in `docs/ROADMAP.md`; nothing else.
- **Not verified:** the three findings stay open until the pull request is merged and CI passes on several runs.
- **Marker:** `HEAD` at `ca39cc9`, `origin/main` at `bd98e83`; the owner's lines unchanged.

---

## S-119 — 2026-12-20 — FEAT-044 merged (0.51.0 on `main`)

**Trigger:** the user's « commit, push and merge ». **Range:** `main` `6504ef8..bd98e83` — `f654a73` (S-118, docs_2
only), `210803d` (ours, 96 files, FEAT-044) and the merge `bd98e83`. The owner's branches unchanged (fetched).

- **Added (ours):** FEAT-044 in the customer site (R-17 of `docs/REFONTE-CE-QUI-RESTE.md`, the end of the overhaul's
  phase 2). The address book (`/adresses`) and « Mon profil » (`/profil`) follow the sign-in's error rule (FEAT-029).
  An address needs a district, a landmark picked from the list or the phone's position, and a Chad number for the
  recipient (prefilled with the account's); older addresses that miss something show « À compléter » and stay usable.
  A question comes before typed changes are lost or an address is deleted; the profile's codes use six boxes. New pure
  checks in `packages/sdk` (`address-form.ts`; `emailChangeErrors` and `codeCheckError` in `account-form.ts`; exports
  only added). No server change: the API still accepts an incomplete address — plan B-87 in `docs/PLAN-DE-SUIVI.md`,
  for the owner. Specs, review (20 findings: 2 major, 10 minor, 8 notes), checks and screenshots in
  `docs/features/FEAT-044-formulaires/`.
- **Looked for:** no new route, migration, dependency or environment variable; no test deleted or skipped; the `docs/`
  edits are the version's journal line, R-17 ticked and B-87.
- **New:** [`TEST-15`](../FINDINGS.md#test-15) (Low, on `main` since FEAT-042): the « Commande en cours » bar's unit
  test reads the page spacing right after the link appears, before the bar's effect sets it. It failed once in PR #76's
  Linux job and passed when that job was run again; 32 of 32 local runs passed.
- **Removed / Fixed:** nothing removed; no finding closed. Counts 53 → 56 open (`TEST-15` to `TEST-17`), 47 resolved.
- **Merged:** PR #76 as `bd98e83`; its tree is identical to `210803d`'s (`863c149`), the commit the checks ran on. RUN
  (`gh pr checks 76`): lint · typecheck · test · build (on its second run), local setup on Windows, integration,
  browser journey, gitleaks, pnpm audit, scope — all pass; « docs (format · specs) » skipped by design. After the
  merge, `main`'s runs on `bd98e83`: Security success; CI failure in the browser job only, twice (run `50652635873`: SPEC-043-03-SC08 in both attempts, SPEC-042-03-SC08 in the second) — every other job passed. The same tree passed on PR #76; the browser suite passed locally on `bd98e83` (20 of 20, 18:08 N'Djamena): new [`TEST-16`](../FINDINGS.md#test-16) (Medium) and [`TEST-17`](../FINDINGS.md#test-17) (Low). Branch `feat/formulaires` deleted (GitHub and local); the local
  `docs/audit-sync-s118` deleted too (its commit is on `main`).
- **Note:** S-118 is recorded twice below, and in `CHANGELOG.md` — two sessions recorded the same review. Both entries
  are kept: history is not rewritten.
- **Not verified:** nothing on a real phone; nothing deployed by us; the live server is behind `main`.
- **Marker:** `HEAD` and `origin/main` at `bd98e83`; the owner's lines unchanged.

---

## S-118 — 2026-12-20 — PR #75 merged (0.50.1 on `main`)

**Trigger:** the merge of PR #75 (« merge it when green »), then the start of the next branch. **Range:** `main`
`cd00c9e..6504ef8` — `5f2441d` (S-115, docs_2 only), `91d781a` (FEAT-043, reviewed in S-116), `22dadfe` (S-116),
`a6f2866` (« Livrer chez vous », reviewed in S-117), `1d14023` (S-117) and the merge `6504ef8`. The owner's branches
unchanged (fetched).

- **Merged:** `6504ef8`; its tree is identical to `1d14023` (`git diff` empty), the commit PR #75's checks ran on. RUN
  (`gh pr checks 75`): lint · typecheck · test · build, local setup on Windows, integration, browser journey, gitleaks,
  pnpm audit, scope — all pass; « docs (format · specs) » skipped by design. Branch `feat/accueil-liste` deleted.
- **Added / Removed / Fixed:** nothing new to review (no code beyond S-116 and S-117). Counts unchanged: 53 open,
  47 resolved.
- **Not verified:** nothing deployed; the live server is still behind `main`.
- **Marker:** `HEAD` and `origin/main` at `6504ef8`; the owner's lines unchanged.

---

## S-118 — 2026-12-20 — FEAT-043 and « Livrer chez vous » merged (0.50.1)

**Trigger:** the user's « merge it when green ». **Range:** `main` `cd00c9e..6504ef8` — the merge of PR #75, whose
commits S-115 to S-117 already cover (`5f2441d`, `91d781a`, `22dadfe`, `a6f2866`, `1d14023`).

- **On `main`:** PR #75 merged as `6504ef8` on all-green checks of `1d14023` (lint · typecheck · test · build,
  integration, Windows, the browser suite, gitleaks, audit; docs skipped by scope); the merged tree is the tested tree
  (`e912b15`). After the merge, `main`'s CI and Security runs on `6504ef8`: success. Version 0.50.1.
- **Added / Removed / Fixed:** nothing beyond S-116 and S-117. Counts unchanged: 53 open, 47 resolved.
- **Not verified:** the site on a real phone; nothing is deployed by us.
- **Branches:** `feat/accueil-liste` deleted from GitHub and locally. The owner's PR #53, #58, #61, #65, #67 unchanged.
- **Marker:** `HEAD` and `origin/main` at `6504ef8`; the owner's lines unchanged.

---

## S-117 — 2026-12-20 — « Livrer chez vous » (0.50.1, PR #75)

**Trigger:** our own commit, before the push the user asked for. **Range:** `feat/accueil-liste` `91d781a..a6f2866` —
`22dadfe` (S-116, docs_2 only) and `a6f2866` (ours, 6 files). `main` and the owner's branches unchanged (fetched).

- **Changed (ours, on the branch):** the site's bar says « Livrer chez vous » when no address is known (a visitor, a
  customer without an address, addresses that cannot be read) instead of « Livrer à N'Djamena »; a customer with an
  address keeps « Livrer à Moursal ». SPEC-027-01 now version 2 (R4, SC02, the error case). RUN: `pnpm verify:fast`
  all pass (Node 22), the header's 14 component tests among them, one new.
- **Added / Removed / Fixed:** no finding opened or closed. Counts unchanged: 53 open, 47 resolved.
- **Not verified:** not looked at in a browser (a wording change inside the same element); PR #75's CI not read here.
- **Marker:** `HEAD` at `a6f2866`, `origin/main` at `cd00c9e`; the owner's lines unchanged.

---

## S-116 — 2026-12-20 — FEAT-043 on our branch (0.50.0, PR #75)

**Trigger:** the reminder hook, before a small change asked by the user. **Range:** `feat/accueil-liste`
`5f2441d..91d781a` — `91d781a` (ours, 86 files, FEAT-043), pushed, PR #75 open. `main` (`cd00c9e`) and the owner's
branches unchanged since S-115 (fetched).

- **Added (ours, on the branch):** FEAT-043 in the customer site (R-14, R-15 of `docs/REFONTE-CE-QUI-RESTE.md`) —
  three trust points and « Votre dernière commande » on the home page; « Recommander » reads the order and each dish
  before touching the cart (the cart is no longer emptied when nothing can come back); the restaurant list's sticky row
  (« Ouvert maintenant », « Trier », categories). No server change. Specs, review, checks and screenshots in
  `docs/features/FEAT-043-accueil-liste/`; plan B-86 (a real category filter) in `docs/PLAN-DE-SUIVI.md`.
- **Changed:** the signed-in home page's greeting keeps its place from the first paint (an inline script, exception
  noted in `docs/12` §D.3); layout shift 0.16 → 0.084 per the feature's own measurement (RUN on the branch, not re-run
  here).
- **Removed / Fixed:** no finding opened or closed. Counts unchanged: 53 open, 47 resolved.
- **Not verified here:** the feature's checks are those of its `pr.md` (local `verify --full`, all pass); PR #75's CI on
  GitHub not read by this sync; nothing on a real phone.
- **Marker:** `HEAD` at `91d781a`, `origin/main` at `cd00c9e`; the owner's lines unchanged.

---

## S-115 — 2026-12-20 — FEAT-042 merged (0.49.0)

**Trigger:** the user's « commit, push and merge ». **Range:** `main` `a54395c..cd00c9e` — `0a3fb89` (S-114, docs_2
only), `fdd2b88` (ours, 96 files, FEAT-042) and the merge of PR #74. The owner's branches unchanged since S-114.

- **Added (ours, on `main`):** FEAT-042 in the customer site — the order page puts the order's step first, with drawn
  icons, a help section (WhatsApp, call) shown only when the numbers are given at build time, drawn map pins; a
  « Commande en cours » bar on every page until delivery, live; an offline banner, then « De nouveau en ligne »;
  `socket.io-client` loaded only when a live channel opens; no emoji left in `apps/web/src` (a test keeps it so); four
  Lucide icons in `packages/tokens`. No server change. Specs, review, checks and screenshots in
  `docs/features/FEAT-042-suivi-commande/`.
- **Fixed:** new [`SEC-11`](../FINDINGS.md#sec-11), High — on `main` since `a218796` (2026-11-09), the customer's
  delivery map wrote the restaurant's name, which its owner sets, as HTML. Found by FEAT-042's review, fixed in
  `fdd2b88`. RUN: its test fails on `a54395c`'s map and passes on `main`. Resolved on `main`; counts 53 open (unchanged),
  47 resolved. [`SEC-05`](../FINDINGS.md#sec-05) note: still open, the Next apps send no CSP.
- **Changed:** [`UI_UX_AUDIT.md`](../UI_UX_AUDIT.md) §2 note — the site now tells the customer when it is offline;
  nothing is retried (the owner's F-82). Plan: B-85 and F-83 (call the courier) added to `docs/PLAN-DE-SUIVI.md`.
- **On `main`:** PR #74 merged as `cd00c9e` on all-green checks of `fdd2b88` (lint · typecheck · test · build,
  integration, Windows, the browser suite, gitleaks, audit; docs skipped by scope); the merged tree is the tested tree
  (`88b864d`). After the merge, `main`'s CI and Security runs on `cd00c9e`: success. Version 0.49.0.
- **Not verified:** the site on a real phone (the user's test, pending); nothing is deployed by us.
- **Branches:** `feat/suivi-commande` deleted from GitHub and locally. The owner's PR #53, #58, #61, #65, #67 unchanged.
- **Marker:** `HEAD` and `origin/main` at `cd00c9e`; the owner's lines unchanged.

---

## S-114 — 2026-12-19 — PR #73 merged (0.48.1)

**Trigger:** the user's « merge it when green ». **Range:** `main` `6881e0b..a54395c` — the merge of PR #73, whose commits
S-112 and S-113 already cover (`2c1aefc`, `2e7c81e`, `62d5352`).

- **On `main`:** PR #73 merged as `a54395c` on all-green checks of `62d5352` (lint · typecheck · test · build,
  integration, Windows, the browser suite, gitleaks, audit; docs skipped by scope); the merged tree is the tested tree
  (`31fbc3d`). After the merge, `main`'s CI and Security runs on `a54395c`: success. Version 0.48.1.
- **Resolved:** [`TEST-14`](../FINDINGS.md#test-14) on `main` — its Verify step was run on the branch (RUN, S-113),
  and the merged tree is that tree. Counts 54 → 53 open, 46 resolved.
- **Branches:** `fix/verify-full-e2e-db` deleted from GitHub and locally. The owner's PR #53, #58, #61, #65, #67
  unchanged; `docs/plan-notifications-resilience` still on GitHub.
- **Marker:** `HEAD` and `origin/main` at `a54395c`; the owner's lines unchanged.

---

## S-113 — 2026-12-19 — our fix for TEST-14 (0.48.1)

**Trigger:** our own commit. **Range:** `fix/verify-full-e2e-db` `6881e0b..2e7c81e` — `2c1aefc` (S-112, docs_2 only) and
`2e7c81e` (ours, 11 files with the docs_2 ones, +407 / −14). `main` and the owner's branches unchanged since S-112.

- **Fixed:** [`TEST-14`](../FINDINGS.md#test-14) on the branch. `verify --full` gives `e2e` a database of its own
  next to `DATABASE_URL` (`<name>_verify_e2e`, dropped and created through Prisma, migrated, seeded) and a Redis
  index of its own (15, or 14), emptied; `test:int` keeps the given ones. The new `scripts/pipeline/lib/e2e-isolation.mjs`
  has no dependency and refuses a name that does not end in `_verify_e2e` or that it could not write safely in SQL;
  13 tests. `docs/pipeline/README.md` says the checks are read-only except for these two test spaces.
- **Changed (plan, ours):** a proposed split of F-82 in `docs/PLAN-DE-SUIVI.md` (the site's banner in our FEAT-042,
  the retry queue and the server side for the owner), to confirm with them; the order of the redesign's rest in
  `docs/REFONTE-CE-QUI-RESTE.md` (FEAT-042, then FEAT-043). Version 0.48.1.
- **Verified (RUN):** `verify --full` on an isolated test database, mock providers: every step passes, `test:int`
  (74 s) then `e2e` (133 s) on `djafat_e2e_verify_e2e` and index 15; `check:pipeline` 91 of 91; `verify:fast` (no
  package affected: lint, typecheck, unit tests skipped). Not run: the hosted CI, Windows.
- **Marker:** `HEAD` at `2e7c81e`, `origin/main` at `6881e0b`; the owner's lines unchanged.

---

## S-112 — 2026-12-19 — PR #72 merged (0.48.0)

**Trigger:** the user's « yes, merge it ». **Range:** `main` `bdcdeb7..6881e0b` — the merge of PR #72, whose commits
S-111 already read (`4af3b9b`, `28dd068`, `36f0bbc`).

- **On `main`:** PR #72 merged as `6881e0b` (15:39 UTC) on all-green checks of `36f0bbc` (lint · typecheck · test ·
  build, integration, Windows, the browser suite, gitleaks, audit; docs skipped by scope); the merged tree is the
  tested tree (`880c134`). After the merge, `main`'s CI and Security runs on `6881e0b`: success. Version 0.48.0,
  FEAT-041 on `main`. Not deployed (the live server is still about 0.38–0.39).
- **Verified (RUN, hosted CI):** the browser suite with `restaurant-page.spec.mjs` (9 tests) on CI's own database —
  [`TEST-14`](../FINDINGS.md#test-14) does not occur there, as expected.
- **Findings:** [`ORD-03`](../FINDINGS.md#ord-03)'s site part and the [`FE-18`](../FINDINGS.md#fe-18) note now
  describe `main`; `TEST-14` still open on `main` (fix in progress on `fix/verify-full-e2e-db`).
- **Branches:** `feat/page-restaurant` deleted from GitHub and locally. The owner's
  `docs/plan-notifications-resilience` (merged as PR #71) still on GitHub; PR #53, #58, #61, #65, #67 unchanged.
- **Marker:** `HEAD` and `origin/main` at `6881e0b`; the owner's lines unchanged.

---

## S-111 — 2026-12-19 — the owner's PR #71 (plan) and our FEAT-041 (0.48.0)

**Trigger:** the user's « push it and open the PR ». **Range:** `main` `2984527..bdcdeb7` — the owner's `fa778c0`
(`docs/PLAN-DE-SUIVI.md` only), merged by them as PR #71 (`bdcdeb7`, identical to Git's own merge of its parents);
`feat/page-restaurant` `bdcdeb7..28dd068` — `4af3b9b` (S-110, rebased) and `28dd068` (ours, 111 files), described by
`docs/features/FEAT-041-page-restaurant/`.

- **Changed (the owner's, plan only):** new F-82 (network cuts and safe retries: banner, persisted queue reusing the
  same `Idempotency-Key`, no blind replay of payments); B-27, B-30 and B-46 clarified as real-time only, « nothing to
  code on the backend » (their claim, read in the diff, not checked). No code. [`FE-15`](../FINDINGS.md#fe-15) note.
- **Added (ours):** the restaurant page redone — category tabs and menu search, « + » on every dish, the dish over the
  menu (intercepted route), « Retirer ce plat ? » / « Vider le panier ? » / « Commencer un nouveau panier ? », the
  minimum order shown, a cart column and a mini-cart on a computer, one cart state per page followed across tabs; kit
  `Toast` action and key, `ProductCard` action, `useOverlay` stacking; `restaurant-page.spec.mjs`; plan B-84; R-01 to
  R-09 and R-12 ticked in `docs/REFONTE-CE-QUI-RESTE.md`. No server, `packages/core`, SDK or Prisma change.
- **Findings:** new [`TEST-14`](../FINDINGS.md#test-14) (Low, local `verify --full`); [`ORD-03`](../FINDINGS.md#ord-03)
  partly addressed in the site (the API still accepts); [`FE-18`](../FINDINGS.md#fe-18) note (FEAT-041's weight, the
  simulated LCP's race). Counts 53 → 54 open.
- **Verified:** `verify --full` (14:36 UTC, before the rebase): every step passes except `e2e` (TEST-14); the browser
  suite alone on a fresh database, 9 of 9; `verify:fast` all green (14:51 UTC); a mouse check of the mini-cart removal;
  20 captures and `measure.mjs` (simulated) on the post-review build. Not run: the hosted CI (pushed now), Windows, a
  real phone, `measure.mjs --real`.
- **Branches:** `docs/plan-notifications-resilience` merged, still on GitHub. The owner's PR #53, #58, #61, #65, #67
  unchanged since S-105.
- **Marker:** `HEAD` at `28dd068`, `origin/main` at `bdcdeb7`; the owner's other lines unchanged.

---

## S-110 — 2026-12-19 — PR #70 merged (0.47.0)

**Trigger:** the user's « push … and merge it once every Linux and Windows check is green ». **Range:** `main`
`af095e6..2984527` — the merge of PR #70, whose commits S-109 already read (`179d61b`, `d61f94f`, `45e1bfe`).

- **On `main`:** PR #70 merged as `2984527` on all-green checks of `45e1bfe` (lint · typecheck · test · build,
  integration, Windows, the browser suite, gitleaks, audit; docs skipped by scope). Version 0.47.0. FEAT-040 on `main`.
  Not deployed (nothing to deploy: the bench and the courier's web build only).
- **Verified (RUN, hosted CI):** the e2e job's Linux path — Caddy pulled (`caddy:2.8.4-alpine`) and started on the
  host network, the apps built for `https://localhost:3311/v1`, 4 tests green including SPEC-040-01-SC01 (every app
  in `h2`, compressed). This closes the gap S-109 left open. Still not run: Windows with Docker Desktop, a real phone.
- **Findings:** [`FE-18`](../FINDINGS.md#fe-18) new reference now on `main` (figures in S-109); still open.
- **Branches:** `feat/banc-http2` deleted from GitHub and locally; the checkout is detached at `2984527`. The owner's
  PR #53, #58, #61, #65, #67 unchanged since S-105.
- **Marker:** `HEAD` and `origin/main` at `2984527`; the owner's lines unchanged.

---

## S-109 — 2026-12-19 — our FEAT-040 (0.47.0), not pushed

**Trigger:** our own commits (« F-78, F-76 »). **Range:** `feat/banc-http2` `af095e6..d61f94f` — `179d61b` (S-108, plus
FEAT-040's `feature.md` committed with it) and `d61f94f` (ours, 21 files), described by
`docs/features/FEAT-040-banc-http2-livreur-allege/`. The owner's branches and PR #53, #58, #61, #65, #67 unchanged
since S-105 (fetched 2026-12-19).

- **Added (ours):** Caddy 2.8.4 in Docker in front of the browser bench (`scripts/e2e/browser/run.mjs`), HTTPS and
  HTTP/2, production's configuration; servers moved to ports 3320–3323; `served-like-production.spec.mjs`; the e2e step of
  `verify --full` « unavailable » without Docker; `apps/courier/scripts/build-web.mjs` (web export with Expo's
  tree-shaking, `experimentalImportSupport` for the web only). Plan F-78 and F-76 ticked; F-80 (Expo 53 → 58) and F-81
  (precompressed courier files) added.
- **Removed (ours):** the launcher's small static server for the courier app (Caddy serves the files).
- **Findings:** [`FE-18`](../FINDINGS.md#fe-18) new reference on the branch (figures there); still open. No other
  change.
- **Verified:** `verify:fast` all green (24 tasks), `check:pipeline` 78/78, `check-specs` 0 errors; the browser suite (4
  tests) through Caddy on a fresh database and full rebuild; the launcher without Docker (exit 2, message);
  `measure.mjs` simulated once and `--real` twice on each bench, `--real` twice before and after tree-shaking. Not run:
  the hosted CI (not pushed — the Linux path, Caddy on the host network, has not run yet), Windows with Docker Desktop,
  a real phone.
- **Marker:** `HEAD` at `d61f94f`; the other lines unchanged.

---

## S-108 — 2026-12-18 — PR #69 merged (0.46.0)

**Trigger:** the user's « push and merge ». **Range:** `main` `e9c1321..af095e6` — the merge of PR #69, whose commits S-106
and S-107 already read (`1f0688e`, `4edc4df`, `93be5c6`).

- **On `main`:** PR #69 merged as `af095e6` on all-green checks of `93be5c6` (lint · typecheck · test · build,
  integration, Windows, the browser suite with its new console test, gitleaks, audit; docs skipped by scope). Version
  0.46.0. FEAT-039 on `main`. Not deployed.
- **Findings:** [`FE-18`](../FINDINGS.md#fe-18) further addressed on `main` (figures in S-107); still open.
- **Branches:** `feat/vitesse-suite` deleted from GitHub and locally; the checkout is detached at `af095e6`. The owner's
  PR #61, #65 and #67 unchanged since S-105; each takes the next version (above 0.46.0) when it updates from `main`.
- **Marker:** `HEAD` and `origin/main` at `af095e6`; the owner's lines unchanged.

---

## S-107 — 2026-12-18 — our FEAT-039 (0.46.0), not pushed

**Trigger:** our own commit (« F-77, F-79, F-76 »). **Range:** `feat/vitesse-suite` `e9c1321..4edc4df` — `1f0688e` (S-106,
docs_2 only) and `4edc4df` (ours, 21 files), described by `docs/features/FEAT-039-vitesse-suite/`. The owner's branches
unchanged since S-105.

- **Added (ours):** shared reads of the cart and the addresses in the site's API client (`apps/web/src/lib/shared-reads.ts`,
  `api.ts`); the restaurant console's neutral loading screen (`ConsoleLoading`), sent by the server; a Playwright test of
  that screen (JavaScript off). Plan F-77 and F-79 ticked; F-76 updated (tried, not kept).
- **Tried and removed (ours):** the courier app split per screen (`asyncRoutes` for the web, then with the first screen's
  files asked at once) — no faster than the single file; `apps/courier` unchanged.
- **Findings:** [`FE-18`](../FINDINGS.md#fe-18) further addressed on the branch (figures there). No other change.
- **Verified:** `verify:fast` all green (24 tasks), `check:pipeline` 78/78, `check:audit` 0 errors; the browser suite
  (3 tests) on full rebuilds; `measure.mjs --real` twice before (`main`) and twice after. Not run: the hosted CI (not
  pushed), a real phone.
- **Marker:** `HEAD` at `4edc4df`; the other lines unchanged.

---

## S-106 — 2026-12-18 — PR #68 merged (0.45.0)

**Trigger:** the user's « push and merge ». **Range:** `main` `b1f49ea..e9c1321` — the merge of PR #68, whose commits
S-103 to S-105 already read (`ef83d22`, `96826fb`, `03a80f4`, `cb813b2`, `90e7fbc`).

- **On `main`:** PR #68 merged as `e9c1321` on all-green checks of `90e7fbc` (lint · typecheck · test · build,
  integration, Windows, the browser journey, gitleaks, audit; docs skipped by scope). Version 0.45.0. FEAT-038 on
  `main`. Not deployed.
- **Findings:** [`TEST-13`](../FINDINGS.md#test-13) fixed on `main` — its Verify still needs a browser-job run started
  between 21:00 and 05:00 UTC (this one ran in the day). The `semver` advisory fixed on `main`
  ([`DEP-01`](../FINDINGS.md#dep-01) note: `check:audit` 0 errors in CI). [`FE-18`](../FINDINGS.md#fe-18) partly
  addressed on `main` (figures in S-104); [`API-05`](../FINDINGS.md#api-05) open (backend, B-83).
- **Branches:** `feat/premier-chargement` deleted from GitHub and locally; the checkout is detached at `e9c1321`. The
  owner's PR #61 (« 0.44.3 »), #65 (« 0.44.4 ») and #67 (« 0.44.2 ») are below `main`'s 0.45.0: each takes the next
  number when it updates from `main`, which also brings them the night fix.
- **Marker:** `HEAD` and `origin/main` at `e9c1321`; the owner's lines unchanged.

---

## S-105 — 2026-12-18 — a `semver` advisory fixed on our branch; the owner's PR #61, #65 and new #67

**Trigger:** the user's « push and merge », four days after S-104, and the sync reminder after `git fetch`. **Range:**
`feat/premier-chargement` `96826fb..cb813b2` (`03a80f4` S-104, docs_2 only; `cb813b2`, ours: `package.json`, lock file,
ROADMAP); `origin/feat/b10-cod-amount-to-collect` `c622e07..d9d1ee8` (`8dec4f1`, `d9d1ee8`);
`origin/fix/b-02-monitoring-restore` `93d96b5..5a993e6`; new `origin/feat/b20-courier-order-contract` (`2bc64aa`).
`origin/main` unchanged (`b1f49ea`).

- **Fixed (ours):** `GHSA-rfgr-cjwv-66j6` (`semver`, moderate), published after S-104 against the unchanged lock file —
  `pnpm.overrides` pins 6.3.2 and 7.8.6 ([`DEP-01`](../FINDINGS.md#dep-01) note); `check:audit` back to 0 errors.
- **Seen in CI:** [`TEST-13`](../FINDINGS.md#test-13) on the owner's PR #61 and #65 (browser job started after 22:00
  N'Djamena). Fixed on our branch; their next run after our merge should pass.
- **The owner's branches (read, not run by us):** PR #61 « 0.44.3 » — `doorTransferDeclared` for the courier,
  cancellation facts ignore marker rows; integration now green. PR #65 « 0.44.4 » — interruption test proven on Linux.
  New PR #67 « 0.44.2 » — the B-20 contract, documentation only. Details in
  [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md).
- **Verified:** `verify:fast` all green after the lock file change (24 tasks); gitleaks 8.24.3 (re-downloaded, checksum
  checked) on the branch's commits: no leak. Not run locally: the browser journey (Docker not running; the CI job runs
  it on the pull request).
- **Marker:** `HEAD` at `cb813b2`; `origin/feat/b10-cod-amount-to-collect` at `d9d1ee8`;
  `origin/fix/b-02-monitoring-restore` at `5a993e6`; `origin/feat/b20-courier-order-contract` followed at `2bc64aa`.

---

## S-104 — 2026-12-13 — our FEAT-038 (0.45.0), not pushed; the owner's PR #61 and #65 on top of `main`

**Trigger:** our own commit (F-75, « The next frontend task I'd suggest is F-75 ») and the sync reminder after
`git fetch`. **Range:** `feat/premier-chargement` `b1f49ea..96826fb` — `ef83d22` (S-103, docs_2 only) and `96826fb`
(ours, 60 files), described by `docs/features/FEAT-038-premier-chargement/`; `origin/feat/b10-cod-amount-to-collect`
`b1f49ea..c622e07` (`3d8c309`, `c622e07`) and `origin/fix/b-02-monitoring-restore` `b1f49ea..93d96b5`.

- **Added (ours):** the kit's `PageLink` (no advance download on a slow connection, all site and kit links, an ESLint
  rule), the Latin subset of the brand font, ES-source bundling of the SDK and domain package (and the kit, site only)
  with `sideEffects`, AVIF on the site, resized thumbnails on the console's menu, `measure.mjs --real` and `--pages`.
  Plan: F-75 ticked; new F-77, F-78, F-79, B-83.
- **Fixed (ours):** the browser journey's night failure ([`TEST-13`](../FINDINGS.md#test-13), new, on `main` since
  0.44.1) — the launcher ages the seeded customer by 30 days; SPEC-037-01 v2.
- **Findings:** new [`TEST-13`](../FINDINGS.md#test-13) (Medium) and [`API-05`](../FINDINGS.md#api-05) (Low, no
  `Access-Control-Max-Age`); [`FE-18`](../FINDINGS.md#fe-18) partly addressed on the branch (figures there).
- **The owner's PRs:** both moved onto `b1f49ea`. PR #61 (`c622e07`, « 0.44.2 ») green except integration, same line
  as before; PR #65 (`93d96b5`, « 0.44.3 ») all green. Until our fix is merged, the browser job fails on any branch whose
  CI starts between 21:00 and 05:00 UTC. Not run by us.
- **Verified:** `pnpm verify:fast` all green (24 tasks), `check:pipeline` 78/78, `check:audit` 0 errors; the journey
  on full rebuilds (day and night, and with CI's variables only); Lighthouse in three profiles, `main` built in a
  separate worktree for the real-throttling comparison. Not run: the hosted CI (not pushed), a real phone.
- **Marker:** `HEAD` at `96826fb`; `origin/feat/b10-cod-amount-to-collect` at `c622e07`;
  `origin/fix/b-02-monitoring-restore` at `93d96b5`; the other lines unchanged.

---

## S-103 — 2026-12-13 — PR #66 merged (0.44.1)

**Trigger:** the user's « push and merge ». **Range:** `main` `3a65cf5..b1f49ea` — the merge of PR #66, whose commits
S-098 to S-102 already read (`a433388`, `6ebc5d9`, `516c25e`, `285b722`, `bdb6011`, `17108fb`).

- **On `main`:** PR #66 merged as `b1f49ea` on all-green checks of `17108fb` (lint · typecheck · test · build,
  integration, Windows, the new « parcours dans un navigateur (e2e) », gitleaks, audit; docs skipped by scope). Version
  0.44.1. FEAT-037 on `main`. Not deployed.
- **Findings:** [`TEST-02`](../FINDINGS.md#test-02) — the browser suite now runs in CI on every pull request that touches
  code; its first hosted run passed (run `49154819301`), so the UI part is addressed for the order journey and an admin
  cancel; still open for the other journeys (mobile money, phone orders) and the mobile app.
  [`QA-01`](../FINDINGS.md#qa-01) — the Lighthouse measurement and its fixes are on `main`; screen reader and load test
  still never run. [`FE-18`](../FINDINGS.md#fe-18) unchanged (open).
- **Branches:** `feat/parcours-navigateur` deleted from GitHub and locally; the checkout is detached at `b1f49ea` (the
  other worktree holds `main`). The owner's PR #61 and #65 both claim 0.43.1, below `main`'s 0.44.1: each takes the next
  free number when it updates from `main`.
- **Marker:** `HEAD` and `origin/main` at `b1f49ea`; the owner's lines unchanged.

---

## S-102 — 2026-12-13 — FEAT-037's first CI run; the fix (0.44.1)

**Trigger:** our own commit after PR #66's first checks. **Range:** `feat/parcours-navigateur` `516c25e..bdb6011` (ours, 4
files). PR #66 (`285b722`): lint · typecheck · test · build, integration, Windows, gitleaks and audit passed; the new
« parcours dans un navigateur (e2e) » job failed — the API refused to start, its config requiring
`OBJECT_STORAGE_*` and `PAYMENT_WEBHOOK_BASE_URL`, which the job does not set (locally the test `.env` did).
**Fixed:** `scripts/e2e/browser/run.mjs` sets placeholders when they are missing (photos on disk, simulated payments).
**Verified (RUN, local):** the journey with only the CI job's variables (`env -i`, fresh database): 2 of 2. Not yet run
on GitHub. No finding changed. **Marker:** `HEAD` at `bdb6011`; the other lines unchanged.

---

## S-101 — 2026-12-13 — our FEAT-037 (0.44.0), not pushed; the owner's PR #61 on top of `main`

**Trigger:** our own commit (« Yes sure go on », F-71 and F-72) and the sync reminder after `git fetch`. **Range:**
`feat/parcours-navigateur` `3a65cf5..516c25e` — `a433388` and `6ebc5d9` (S-098 to S-100, docs_2 only) and `516c25e`
(ours, 23 files), described by `docs/features/FEAT-037-parcours-navigateur-et-mesures/`;
`origin/feat/b10-cod-amount-to-collect` `3a65cf5..fc1f8be` (two commits of the owner, `3c4051f` and `fc1f8be`).

- **Added (ours):** `pnpm test:e2e` and `scripts/e2e/browser/` (launcher, Playwright journey, Lighthouse measurement),
  `@playwright/test` 1.57.0 as a root dev dependency, a CI job « parcours dans un navigateur (e2e) » for pull requests
  that touch code, `verify`'s e2e step now runs it. Plan F-71 and F-72 ticked, new F-75 and F-76.
- **Fixed (ours):** a closed restaurant's badge faded with its photo (contrast 2.51:1); dish names `h4` → `h3`; the site
  footer pushed down while a page loads (`#contenu` at least one screen tall); 88 px dish photos fetched at 256 px
  (`images.imageSizes` gains 192).
- **Findings:** new [`FE-18`](../FINDINGS.md#fe-18) (Medium, on `main`): first load 11–15 s on slow 3G.
  [`TEST-02`](../FINDINGS.md#test-02) and [`QA-01`](../FINDINGS.md#qa-01) partly addressed on our branch (RUN locally).
  [`TEST-12`](../FINDINGS.md#test-12) fixed on the owner's branch (its CI typecheck passed).
- **The owner's PR #61:** moved onto `main`, plus the door-payment case of `amountToCollect` (`payment.door_claimed`,
  marker row in `OrderStatusHistory`) and the `TEST-12` line; claims 0.43.1 like PR #65; its integration job fails on its
  own new test — details in [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md). Not run by us.
- **Verified:** `pnpm verify:fast` all green (24 tasks), `pnpm check:pipeline` 78/78, `pnpm check:audit` 0 errors; the
  journey 5 runs in a row; Lighthouse twice plus once in slow 4G. Not run: the hosted CI (not pushed), a real phone, a
  screen reader.
- **Marker:** `HEAD` at `516c25e`; `origin/feat/b10-cod-amount-to-collect` at `fc1f8be`; the other lines unchanged.

---

## S-100 — 2026-12-13 — the owner's PR #65 moved onto `main` (0.43.1)

**Trigger:** the sync reminder after `git fetch`. **Range:** `origin/fix/b-02-monitoring-restore` `16a126e` → `6faa072`, the
same commit moved onto `main` (`3a65cf5`): `git diff 16a126e 6faa072 -- infra` is empty, so the scripts and their tests
are those read in S-098; only the version (now 0.43.1) and its ROADMAP line changed. All its checks passed (lint ·
typecheck · test · build, integration, Windows, gitleaks, audit; docs skipped by scope) and GitHub says it can be merged.
No finding changed on `main`: `OPS-02` and `OPS-03` stay as they are until it is merged and installed.
**Marker:** `origin/fix/b-02-monitoring-restore` at `6faa072`; the other lines unchanged.

---

## S-099 — 2026-12-13 — the owner's PR #65 rewritten

**Trigger:** the sync reminder after `git fetch`. **Range:** `origin/fix/b-02-monitoring-restore` `2eace77` → `16a126e`, a
rewrite of the same commit on the same base `f18809e` (`git range-diff`: only the ROADMAP line, now formatted by
Prettier). Still version 0.42.3: it conflicts with `main` (0.43.0), so GitHub runs no check on it. No finding changed.
**Marker:** `origin/fix/b-02-monitoring-restore` at `16a126e`; the other lines unchanged.

---

## S-098 — 2026-12-13 — PR #64 merged (0.43.0); the owner's PR #65 (B-02)

**Trigger:** the user's « Yes push and merge », and the sync reminder after `git fetch`. **Range:** `main`
`f18809e..3a65cf5` — the merge of PR #64, whose commits S-096 and S-097 already read (`ad50ab0`, `53d3759`, `007e0bc`);
`origin/fix/b-02-monitoring-restore` `f18809e..2eace77` (one commit of the owner, 6 files).

- **On `main`:** PR #64 merged as `3a65cf5` on all-green checks (lint · typecheck · test · build, integration, Windows,
  gitleaks, audit; the docs job skipped by scope). Version 0.43.0. FEAT-036 on `main`. Not deployed.
- **Findings:** [`TEST-10`](../FINDINGS.md#test-10) — second Windows run with the extended fix passed (2 of 3).
- **Added (BRANCH, PR #65):** the monitoring and restore-check scripts hardened, with shell tests — details in
  [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md). Its main check fails on Prettier (`docs/ROADMAP.md`) only; it
  claims 0.42.3, `main` is 0.43.0. `OPS-02` and `OPS-03` unchanged on `main`.
- **Branches:** `feat/telephones-sms` deleted from GitHub and locally; the owner has PR #53, #58, #61, #65 and the Copilot
  branch.
- **Marker:** `HEAD` and `origin/main` at `3a65cf5`; `origin/fix/b-02-monitoring-restore` followed at `2eace77`; the
  owner's other lines unchanged.

---

## S-097 — 2026-12-13 — our FEAT-036 (0.43.0), not pushed

**Trigger:** our own commit (« start F-32 »). **Range:** `feat/telephones-sms` `f18809e..53d3759` — `ad50ab0` (S-096,
docs_2 only) and `53d3759` (ours, 31 files), described by `docs/features/FEAT-036-telephones-sms/` (`progress.md` holds
the Chrome evidence).

- **Added:** the admin Finance page's « Téléphones SMS » tab (the merchant phones, « Ajouter un téléphone » with the
  secret shown once, the SMS put aside with « Saisir un reçu »), the Accueil's silent-phones line, the count on the tab;
  SDK functions for three existing routes (FEAT-016). No route, table or dependency added. Plan F-32 ticked; backend
  needs B-80 (switch a phone off, new secret), B-81 (mark an SMS handled), B-82 (check `SMS_GATEWAY_ENCRYPTION_KEY` on the
  server).
- **Observed (RUN, private environment):** an API without `SMS_GATEWAY_ENCRYPTION_KEY` refuses to add a phone with 503
  « SMS ingestion is not configured on this server. » (`sms-ingest.service.ts` `key()`); `infra/deploy/gen-secrets.sh`
  creates the key, so a server set up with it should have one — not checked on djafat.com (plan B-82).
- **Findings:** none changed.
- **Verified:** `pnpm verify:fast` all green (24 tasks); Chrome on the production build with a simulated phone sending
  signed SMS (details in FEAT-036 `progress.md`). Not run: the hosted CI (not pushed), a real Android forwarding app.
- **Marker:** `HEAD` at `53d3759`; `origin/main` `f18809e` and the owner's lines unchanged.

---

## S-096 — 2026-12-13 — PR #63 merged (0.42.2); the branch deleted

**Trigger:** the user's « Merge mine ». **Range:** `main` `b87251f..f18809e` — the merge of PR #63, whose commits S-095
already read (`98147bf`, version 0.42.2; `39632c3`, docs_2 only).

- **On `main`:** PR #63 merged as `f18809e` on green checks (docs « format · specs », gitleaks, audit; the code jobs
  skipped by scope, no code changed). Version 0.42.2.
- **Findings:** none changed.
- **Branches:** `docs/audit-sync-s095` deleted from GitHub and locally; the owner's four branches unchanged (PR #53,
  #58, #61, and the Copilot harness without a pull request) — not merged, at the user's choice (« Merge mine »).
- **Marker:** `HEAD` and `origin/main` at `f18809e`; the owner's lines unchanged.

---

## S-095 — 2026-12-13 — PR #62 merged (0.42.1); the branch deleted; version 0.42.2

**Trigger:** the user's « Commit push and merge ». **Range:** `main` `c28705d..b87251f` — the merge of PR #62, whose
commits S-093 and S-094 already read (`0760f82`, `d0eec50`, `df066ed`).

- **On `main`:** PR #62 merged as `b87251f` on all-green checks (lint · typecheck · test · build, integration, Windows,
  gitleaks, audit; the docs job skipped by scope). Version 0.42.1. Not deployed.
- **Findings:** [`FE-16`](../FINDINGS.md#fe-16) and [`FE-17`](../FINDINGS.md#fe-17) resolved on `main` (50 open, 45
  resolved); [`TEST-10`](../FINDINGS.md#test-10): one Windows run of three with the extended fix, passed.
- **Branches:** `fix/plan-f70-f74-f52` deleted from GitHub and locally; the owner's four branches unchanged (PR #53,
  #58, #61, and the Copilot harness without a pull request).
- **Ours:** `98147bf` — version 0.42.2 and its ROADMAP line, for the push of this sync (the user's « Commit and push »).
- **Marker:** `HEAD` at `98147bf`, `origin/main` at `b87251f`; the owner's lines unchanged.

---

## S-094 — 2026-12-13 — our 0.42.1 (plan F-02 checked, small fixes); the owner's PR #61 (B-10)

**Trigger:** our own commit before pushing (« Commit push and merge »), and the sync reminder after `git fetch`.
**Range:** `fix/plan-f70-f74-f52` `c28705d..d0eec50` — `0760f82` (S-093, docs_2 only) and `d0eec50` (ours, 14 files);
`origin/feat/b10-cod-amount-to-collect` `0eb7736..1414633` (one commit of the owner, 12 files).

- **Fixed:** [`FE-02`](../FINDINGS.md#fe-02) resolved on `main` — Verify run in browsers (four apps, 18 min, real 900 s
  tokens; the courier's offer also checked with 60 s tokens), no code change; [`FE-16`](../FINDINGS.md#fe-16) and
  [`FE-17`](../FINDINGS.md#fe-17) fixed on our branch (checked in Chrome / by a test), resolved once merged;
  [`TEST-10`](../FINDINGS.md#test-10) fix extended to `Errors.spec.tsx` (Windows runs still to see).
- **Added (ours):** the courier app's French words for refusals sent in English (plan F-52, `lib/errors.ts`).
- **Added (BRANCH, PR #61):** `DeliveryContext.amountToCollect` (plan B-10) — details in
  [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md). **New finding** [`TEST-12`](../FINDINGS.md#test-12) (RUN):
  the courier app's typecheck fails on that branch.
- **Verified:** `pnpm verify:fast` all green on our changes (24 tasks); Chrome checks as above. Not run: the hosted CI
  for our branch (before push), PR #61's checks (blocked by the version conflict).
- **Marker:** `HEAD` at `d0eec50`; `origin/main` `c28705d`; `origin/feat/b10-cod-amount-to-collect` followed at
  `1414633`; the owner's other lines unchanged.

---

## S-093 — 2026-12-13 — PR #60 merged (0.42.0, FEAT-035); the branch deleted

**Trigger:** the user's « Push and merge ». **Range:** `main` `0eb7736..c28705d` — the merge of PR #60, whose commits
S-089 to S-092 already read (`c224a45`, `68707bc`, `2d5dbaa`, `cbbbfd7`, `0526f32`).

- **On `main`:** PR #60 merged as `c28705d` on all-green checks (lint · typecheck · test · build, integration, Windows,
  gitleaks, audit; the docs job skipped by scope). Version 0.42.0. FEAT-035 on `main`: receipts and couriers' cash in the
  admin, cash in the courier app; the kit `Select` shows errors. Not deployed.
- **Findings:** none changed (`FE-16`, `FE-17` open on `main`; `TEST-10` and `TEST-11` as in S-092).
- **Branches:** `feat/argent-du-pilote` deleted from GitHub and locally; GitHub has `main` and the owner's
  `feat/030b-company-documents` (PR #53), `feat/option-groups-editable` (PR #58), `feat/copilot-development-harness`.
  PR #58 and the harness (both 0.41.0) now meet our 0.42.0 in `package.json` and the ROADMAP: each takes the next free
  number when it updates from `main` (plan §5).
- **Marker:** `HEAD` and `origin/main` at `c28705d`; the owner's three lines unchanged.

---

## S-092 — 2026-12-13 — PR #53 updated from `main`; both owner PRs green

**Trigger:** the sync reminder after `git fetch`, before pushing FEAT-035. **Range:** `origin/feat/030b-company-documents`
`fb3f225..c493c3b` (the owner's merge of `main` `0eb7736`).

- **Changed:** `c493c3b` is identical to Git's own merge of its parents; the branch keeps 0.40.3.
- **Verified (CI):** PR #53 all checks pass (Windows included, `TEST-10` no longer hits it); PR #58 (`c4b361d`) all checks
  pass — [`TEST-11`](../FINDINGS.md#test-11) fixed on the branch, closes when it merges.
- **Marker:** `origin/feat/030b-company-documents` at `c493c3b`; the other lines unchanged.

---

## S-091 — 2026-12-13 — the owner's Copilot harness branch; PR #58 updated

**Trigger:** the sync reminder after `git fetch`, before pushing FEAT-035 (« Push and merge »). **Range:**
`origin/feat/copilot-development-harness` `0eb7736..1014ec1` (one commit of the owner, 26 files);
`origin/feat/option-groups-editable` `22cb8e2..c4b361d` (his merge of `main`).

- **Added (BRANCH, not run):** the GitHub Copilot harness and `pnpm check:copilot` in `verify` and CI; no application
  code — details in [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md).
- **Fixed (BRANCH, unverified):** [`TEST-11`](../FINDINGS.md#test-11) — `isActive: true` added in `c4b361d`; PR #58's
  checks still running.
- **Changed:** `c4b361d` compared with Git's own merge: only the two conflicted files and the test line differ; both
  journal rows kept.
- **Overlap with our `feat/argent-du-pilote`:** `package.json` and `docs/ROADMAP.md` (version lines) only. Three branches
  now claim a version: PR #58 and the harness 0.41.0, ours 0.42.0.
- **Marker:** `HEAD` `68707bc`, `origin/main` `0eb7736`, `origin/feat/030b-company-documents` `fb3f225` unchanged;
  `origin/feat/option-groups-editable` at `c4b361d`; `origin/feat/copilot-development-harness` followed at `1014ec1`.

---

## S-090 — 2026-12-13 — our FEAT-035 (0.42.0), not pushed

**Trigger:** our own commit. **Range:** `feat/argent-du-pilote` `c224a45..68707bc` — one commit of ours (67 files),
described by `docs/features/FEAT-035-argent-du-pilote/` (feature, specs, `progress.md` with the Chrome evidence).

- **Added:** the admin Finance page's « Reçus mobile money » tab (list, « Saisir un reçu », « Versement d'un livreur »
  for admins), the « Espèces » column and « Bloqué » on Livreurs, the courier app's cash band, line and Gains card;
  SDK functions for five existing routes and `courierCashLevel`; the kit `Select` gets `error` and `helpText`. No route,
  table or dependency added. Plan F-30, F-31, F-51 ticked; backend needs B-15, B-29 added.
- **New findings:** [`FE-16`](../FINDINGS.md#fe-16) (360 px tile cuts the amount, courier app) and
  [`FE-17`](../FINDINGS.md#fe-17) (kit `Input` description), both Low, both already on `main`.
- **Fixed / Removed:** no finding changed status.
- **Verified:** `pnpm verify:fast` all green (format, specs, hygiene, arch, lint, typecheck, unit tests on 24 tasks);
  Chrome on production builds against a private API (details in FEAT-035 `progress.md`). Not run: `verify --full`,
  a real phone, the hosted CI (not pushed).
- **Marker:** `HEAD` at `68707bc`; `origin/main` `0eb7736`, `origin/feat/030b-company-documents` `fb3f225`,
  `origin/feat/option-groups-editable` `22cb8e2` unchanged.

---

## S-089 — 2026-12-13 — PR #59 merged (0.40.3); PR #58's checks

**Trigger:** the user's « commit, push and merge ». **Range:** `main` `48576e0..0eb7736` — the merge of PR #59, whose
commits S-088 already read (`2545f23`, `0a95f03`, `1b484a5`).

- **On `main`:** PR #59 merged as `0eb7736` on green checks (docs « format · specs », gitleaks, audit; the code jobs
  skipped by scope, no code changed). Version 0.40.3 on `main`; `docs/PLAN-DE-SUIVI.md` and the ROADMAP link to it.
- **PR #58 (`22cb8e2`), hosted checks:** « lint · typecheck · test · build » fails on `TEST-11` exactly
  (`menu.spec.ts(25,7) TS2741`, run `49103263798`) — confirmed by CI; « local setup on Windows » fails on a timeout in
  `Errors.spec.tsx` (SPEC-029-02-SC07, 5 246 ms, run `49103263833`), a third site sign-in file at vitest's limit that
  `TEST-10`'s fix does not cover — noted on `TEST-10`. Integration, gitleaks and audit pass.
- **Findings:** no status changed (`TEST-10` and `TEST-11` stay open; notes added).
- **Branches:** `docs/plan-de-suivi` deleted from GitHub and locally; GitHub has `main` and the owner's
  `feat/030b-company-documents` (PR #53) and `feat/option-groups-editable` (PR #58). Our 0.40.3 and PR #58's 0.41.0
  now meet in `package.json` and the ROADMAP: PR #58 updates from `main` once more (plan §5).
- **Marker:** `HEAD` and `origin/main` at `0eb7736`; `origin/feat/030b-company-documents` at `fb3f225`;
  `origin/feat/option-groups-editable` at `22cb8e2`.

---

## S-088 — 2026-12-13 — our follow-up plan (0.40.3) and the owner's PR #58

**Trigger:** the user's « commit, push and merge », and the sync reminder after `git fetch` showed a new remote
branch. **Range:** `docs/plan-de-suivi` `48576e0..0a95f03` — `2545f23` (S-087, docs_2 only) and `0a95f03` (ours);
`origin/feat/option-groups-editable` `979fe4b..22cb8e2` — two commits of the owner (`kcerha`), 2026-12-13: `37a912a`
(19 files) and `22cb8e2` (his merge of `main`).

- **Added (ours, `0a95f03`):** `docs/PLAN-DE-SUIVI.md` — what is left for the frontend (`mainoufils`), the backend (the
  owner) and the rest: 109 tasks (F-, B-, A-, P0 to P3), the common API contract rules, an order by week. Built from a
  match of the 183 API routes against the SDK and the screens (about 155 called through the SDK), the ROADMAP, the
  feature folders and this audit. `docs/ROADMAP.md` links to it; version 0.40.3.
- **Added (BRANCH, PR #58):** option groups editable and switchable — four routes, migration `0043` (additive), the
  public menu hiding switched-off groups, `GROUP_INACTIVE` in the cart check, four SDK functions; details in
  [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md). B-31 of the plan.
- **New finding:** [`TEST-11`](../FINDINGS.md#test-11) (RUN on `37a912a`): the restaurant console's typecheck fails —
  `menu.spec.ts` builds a `ManagementOptionGroup` without the now required `isActive`; unchanged by `22cb8e2`.
- **Changed:** the owner's merge `22cb8e2` resolved the version conflict with 0.41.0 (our 0.40.3 and his 0.41.0 will
  meet once more in `package.json` and the ROADMAP: the second to merge updates from `main`, plan §5). PR #58's checks
  started after it; before it none could run.
- **PR #53:** its red Windows job is `TEST-10`, fixed on `main` after its base — an update from `main` should clear
  it. Still `fb3f225`.
- **Live (read-only, public addresses, 2026-12-13 about 10:50 UTC):** the API up for 14.9 h (restarted about
  2026-12-12 20:00 UTC); `/v1/admin/settings` and `/v1/admin/outbox/stuck` answer 401 (0.38.0 routes present);
  `https://admin.djafat.com/admin/events` 404 (FEAT-034, 0.40.0, absent); the site's `/commandes` and `/a-propos`
  200 — the server runs 0.38.x or 0.39.x, not 0.31.0. `/v1/health` reports `version` « 0.0.0 ».
- **Fixed / Removed:** nothing on `main`; no finding status changed.
- **Not verified:** PR #58's API unit and integration tests, lint and build (not run by us); migration `0043` not
  applied anywhere by us — applying it after `0044` (already on the live database) not checked.
- **Marker:** `HEAD` at `0a95f03`; `origin/main` stays `48576e0`; `origin/feat/030b-company-documents` at `fb3f225`;
  `origin/feat/option-groups-editable` followed at `22cb8e2`.

---

## S-087 — 2026-12-13 — PR #57 merged (0.40.2); the branch deleted

**Trigger:** the user's « Push and merge ». **Range:** `main` `1df4314..48576e0` — the merge of PR #57, whose commits
S-086 already read (`ca58f28`, version 0.40.2; `7536831`, docs_2 only).

- **On `main`:** PR #57 merged as `48576e0` on green checks (docs « format · specs », gitleaks, audit; the code jobs
  skipped by scope, no code changed). Version 0.40.2 on `main`.
- **Findings:** none changed (`TEST-10` still one green Windows run of three).
- **Branches:** `docs/audit-sync-s086` deleted from GitHub and locally; GitHub has `main` and the owner's
  `feat/030b-company-documents` (PR #53, open, `fb3f225`).
- **Marker:** `HEAD` and `origin/main` at `48576e0`; `origin/feat/030b-company-documents` at `fb3f225`.

---

## S-086 — 2026-12-13 — PR #56 merged (0.40.1); the branch deleted; version 0.40.2

**Trigger:** the user's « push commit and merge », then « Push and merge » for this sync. **Range:** `main`
`45303e8..1df4314` — the merge of PR #56, whose commits S-085 already read (`8bda7fb`, version 0.40.1; `d1d2090`,
docs_2 only); and `docs/audit-sync-s086` `1df4314..ca58f28` — our version commit 0.40.2 (`docs/ROADMAP.md` and
`package.json` only).

- **On `main`:** PR #56 merged as `1df4314` on green checks (docs « format · specs », gitleaks, audit; the code jobs
  skipped by scope, no code changed). Version 0.40.1 on `main`.
- **Findings:** none changed — the Windows job did not run, so `TEST-10` still has one green Windows run of three.
- **Branches:** `docs/audit-sync-s085` deleted from GitHub and locally; GitHub has `main` and the owner's
  `feat/030b-company-documents` (PR #53, open, `fb3f225`).
- **Marker:** `HEAD` at `ca58f28`; `origin/main` at `1df4314` until this sync's pull request is merged;
  `origin/feat/030b-company-documents` at `fb3f225`.

---

## S-085 — 2026-12-13 — PR #55 merged (0.40.0); the branch deleted; version 0.40.1

**Trigger:** the user's « commit, push and merge », then « push commit and merge » for this sync. **Range:** `main`
`999eab8..45303e8` — the merge of PR #55, whose commits S-083 and S-084 already read (`2125375`, `659c3c1`,
`041e979`); and `docs/audit-sync-s085` `45303e8..8bda7fb` — our version commit 0.40.1 (`docs/ROADMAP.md` and
`package.json` only: the version line and the journal row for this push).

- **On `main`:** PR #55 merged as `45303e8` on green checks (Linux « lint · typecheck · test · build », integration,
  Windows, gitleaks, audit). FEAT-034 (the admin console, phase 6) and version 0.40.0 on `main`; T-628 merged.
- **Resolved on `main`:** `DOC-05` — its check re-run on `45303e8`: `pnpm check:specs` passes (0 errors), `readNewOrders`
  and `restaurant-nav.ts`'s `AVAILABILITY` table gone (the profile page's own `AVAILABILITY_LABEL` and `_TONE` are live
  and unrelated).
- **Fix on `main`, not yet resolved:** `FE-15` (the French network message; its check — the API stopped, each
  application — not run); `TEST-10` (first Windows run on PR #55: `Helpers.spec.tsx` 4.1 s for 5 tests and
  `Steps.spec.tsx` 7.0 s for 6, the slowest test 2.07 s — SPEC-029-03-SC01, 4.4 to 5.3 s before; two more Windows
  runs to go).
- **Branches:** `feat/console-admin` deleted from GitHub and locally; GitHub has `main` and the owner's
  `feat/030b-company-documents` (PR #53, open, `fb3f225`).
- **Not verified:** the admin console on a real phone; the deploys since 0.32.0.
- **Marker:** `HEAD` at `8bda7fb`; `origin/main` at `45303e8` until this sync's pull request is merged;
  `origin/feat/030b-company-documents` at `fb3f225`.

---

## S-084 — 2026-12-13 — our FEAT-034 commit (admin console, 0.40.0)

**Trigger:** our own commit, as the procedure asks (« Our own commits count too »).
**Range:** `feat/console-admin` `999eab8..659c3c1` — `2125375` (S-083, docs_2 only) and `659c3c1` (FEAT-034, phase 6 of
the interface overhaul, version 0.40.0).

- **Added (CODE + RUN, ours, interfaces only):** the admin console's new Accueil (what waits for the team with counts and
  links, the day in four tiles read from the order list, the stuck events' line), Commandes in eight tabs by step with
  their count (a « Étape » select under 600 px, the user's choice), the restaurant chosen by name, « Afficher plus »
  without duplicates, a panel per order with « Annuler la commande » (reason and second factor, full admins only), a
  read-only « Événements bloqués » page over the existing `GET /admin/outbox/stuck` (new SDK wrapper), French words for
  the codes on the other pages, couriers by name and number, cards and 44 px targets on phones, drawn icons. No file
  under `apps/api`, `apps/worker`, `packages/core`, no migration. `verify --full` without new failure (E2E
  unavailable); checked in Chrome on production builds (private environment); independent review: 1 major (below), 9
  minors and 9 notes, fixed but for three rare cases.
- **Fixed on `feat/console-admin` (open on `main` until the pull request is merged):** `FE-15` — one French message for
  network failures in the SDK (unit test; the finding's own check, the API stopped in each application, not run);
  `DOC-05` — SPEC-026-02 v3, `readNewOrders` and `AVAILABILITY` removed with their dead tests (`check:specs` passes, the
  review found no live behaviour without its test); `TEST-10` — the two site test files type with `delay: null`, same
  checks and limit (11 tests locally, the longest 0.8 s; its check needs three Windows runs).
- **Changed:** the kit's tab list (`packages/ui`) now contains its hidden count words — they widened pages at 600 to
  905 px (seen in the admin console); the restaurant board and the site's account tabs were not re-captured. The SDK's
  `Order.courierId` becomes optional.
- **Learned (for the owner, not findings of the code we changed):** `GET /orders/:id` does not give the courier
  (`OrderDto` has no `courierId`, although our SDK type declared one) and no staff route maps an order to its delivery,
  so the panel cannot show who delivers; `GET /admin/restaurants` is for `admin` and `super_admin` only, so support
  reads the public catalogue (published restaurants); a `failed` outbox row is still retried every 5 minutes. On the
  roadmap's backend line, with the order search, the order's address, payment and history, and the counts in one route.
- **Owner:** PR #53 (`feat/030b-company-documents`, `fb3f225`) unchanged; it touches no file of FEAT-034.
- **Not verified:** the Windows runs for `TEST-10`; the console on a real phone; the deploys since 0.32.0.
- **Marker:** `HEAD` at `659c3c1`; `origin/main` stays at `999eab8` until the merge; `origin/feat/030b-company-documents`
  at `fb3f225`.

---

## S-083 — 2026-12-12 — PR #54 merged (0.39.1); the branch deleted

**Trigger:** the user's « Commit push and merge ». **Range:** `main` `979fe4b..999eab8` — the merge of PR #54, whose
commits S-079 to S-082 already read.

- **On `main`:** PR #54 merged as `999eab8` on green checks (Linux, integration, Windows, gitleaks, audit) — the first
  run's Windows job failed on our emoji test (S-082) and passed after `910948b`. FEAT-033 (the courier app, phase 5)
  and version 0.39.1 on `main`; T-627 merged.
- **Branches:** `feat/application-livreur` deleted from GitHub and locally; GitHub has `main` and the owner's
  `feat/030b-company-documents` (PR #53, open).
- **Not verified:** the courier app on a real phone; the deploys since 0.32.0.
- **Marker:** `HEAD` and `origin/main` at `999eab8`; `origin/feat/030b-company-documents` at `fb3f225`.

---

## S-082 — 2026-12-12 — our fix for PR #54's Windows check (0.39.1)

**Trigger:** our own commit. **Range:** `feat/application-livreur` `20f9458..910948b`.

- **Fixed (CODE + RUN, ours):** PR #54's « local setup on Windows » job failed in `apps/courier/lib/courier-emoji.spec.ts`
  — the check that keeps the greeting's « 👋 » only in the Accueil compared the path with `/`, Windows writes `\`.
  `910948b` compares paths from `apps/courier` with `/` everywhere (version 0.39.1); a stray emoji elsewhere still
  fails the test (deliberate break). The Linux, integration, gitleaks and audit jobs had passed.
- **Added / Removed / Changed:** nothing else. **Findings:** none changed.
- **Marker:** `HEAD` at `910948b`.

---

## S-081 — 2026-12-12 — our FEAT-033 commit (0.39.0); the owner opened PR #53

**Trigger:** our own commit, as the procedure asks (« Our own commits count too »).
**Range:** `feat/application-livreur` `979fe4b..20f9458` — `5b0b686` (S-079 and S-080, docs_2 only) and `20f9458`
(FEAT-033, phase 5 of the interface overhaul, version 0.39.0).

- **Added (CODE + RUN, ours, interfaces only):** the courier app's new screens — Accueil with the « En ligne » switch and
  the day in two tiles, the offer over every screen that rings and vibrates every 4 s, the delivery in four steps with
  a map drawn from OpenStreetMap tiles, the problem sheet, Gains explained, Courses with day totals, drawn icons; the
  dependency `expo-audio` ~0.4.9 (no new advisory, `check:audit`), Android `VIBRATE`, `RECORD_AUDIO` blocked; seven
  Lucide icons in `packages/tokens`. No file under `apps/api`, `apps/worker`, `packages/core`, no migration.
  `verify --full` without new failure (E2E unavailable); checked in Chrome on the web build (private environment).
- **Learned (for the owner, not findings of the code we changed):** the dispatcher marks a courier `busy` while an offer
  waits and frees them only in its 10 s sweep, whose `offer_expired` event carries no `courierId` (the app now reads
  again); no route marks the courier « arrived at the restaurant », so a failure cannot be declared before pickup
  (`failed` only from `pickup_in_progress`, `picked_up`, `on_the_way`); the cash to collect is not in the course.
  Written in `docs/features/FEAT-033-application-livreur/progress.md` and on the roadmap's backend line.
- **Owner:** PR #53 opened on `feat/030b-company-documents` — the same `fb3f225` read in S-080, no new commit.
- **Fixed / Removed:** nothing on `main`.
- **Not verified:** the courier app on a real phone (chime, vibration, the tiles' header, `Modal`, the Android manifest).
- **Marker:** `HEAD` at `20f9458`; `origin/main` stays at `979fe4b` until the merge; `origin/feat/030b-company-documents`
  at `fb3f225`.

---

## S-080 — 2026-12-12 — the owner's new branch `feat/030b-company-documents`

**Trigger:** the sync reminder after `git fetch` showed a new remote branch.
**Range:** `origin/feat/030b-company-documents` `979fe4b..fb3f225` — one commit of the owner (`kcerha`), 2026-12-12,
16 files under `apps/api` (BRANCH: read, not run, not merged, no pull request).

- **Added (BRANCH):** `POST /admin/settings/company/documents/:kind` (`rccm` or `nif`; auth, step-up, `admin` or
  `super_admin`; the body is the file: PDF, JPEG or PNG, 5 MB at most, 413/415 otherwise) and `GET` of the same path
  (a 5-minute link, `admin` or `super_admin`). Migration `0045_company_documents`: four nullable columns on
  `company_profile` (key and sent date of each document) — additive. Storage: `PhotoStorage.storeDocument`, a PDF
  signature check, the binary-body allow-list extended; the photo routes unchanged. Unit tests added beside each part.
- **Matches our SDK:** the paths, the raw body, the `{ url, expiresInSeconds }` link and `company.rccmDocument` /
  `nifDocument` `{ uploadedAt }` are those `packages/sdk/src/admin-settings.ts` (FEAT-030) already calls — read, not
  run. The admin « Paramètres » page would save the documents once this is on `main`.
- **Noted, not a finding:** a PDF is stored as sent (no metadata cleaning exists for that format, the commit says so);
  only admins can send one, behind step-up.
- **Fixed / Removed / Changed:** nothing on `main`; no finding changes.
- **Not verified:** nothing was run (not merged); migration `0045` not applied anywhere by us.
- **Marker:** `HEAD` and `origin/main` stay at `979fe4b`; `origin/feat/030b-company-documents` followed at `fb3f225`.

---

## S-079 — 2026-12-12 — PR #52 merged (0.38.0); every merged branch deleted

**Trigger:** the user's « merge it to main and delete after merging them to main, remain only with main updated ».
**Range:** `main` `3776247..979fe4b` — the merge of PR #52, whose commits S-078 already read.

- **Fixed:** `API-04` resolved on `main` (the e-mail with five steps, SPEC-022-03 v4).
- **Added / Changed / Removed:** nothing beyond S-078's record.
- **Branches:** `merge/owner-december` and the owner's `fix/mail-bienvenue-etapes`, `feat/030c-order-rules`,
  `feat/outbox-stuck-observability` deleted from GitHub (none had a commit outside `main`); GitHub marked PR #50 merged.
  Eight old local branches, all merged, deleted. GitHub has only `main`.
- **Not verified:** the « Paramètres » saves end to end; the deploys since 0.32.0.
- **Marker:** `HEAD` and `origin/main` at `979fe4b`; the deleted branches' lines removed.

---

## S-078 — 2026-12-12 — PR #51 merged (0.37.0); the owner's three branches merged on our branch (0.38.0, same push)

**Trigger:** the user's « sync so that I can have all the latest push done by my friend » and « Merge all three ».
**Range:** `main` `74cb492..3776247` (the merge of PR #51); `merge/owner-december` `3776247..5f63329` (ours: three
merges of the owner's branches and three commits).

- **On `main`:** PR #51 merged as `3776247` on green checks — the Windows job first failed (two site sign-in tests at
  5.9 s and 5.2 s, « Test timed out in 5000ms », not touched by the pull request) and passed on a re-run. T-626 merged;
  `FE-15` and `DOC-05` open on `main`; the `DEP-01` baseline entries on `main`.
- **Added (CODE + RUN, the owner's, merged):** `GET /admin/settings`, `PUT /admin/settings/company`, `PUT
/admin/settings/order-rules` (step-up, history), migration `0044_company_profile` (applied on a fresh database); `GET
/admin/outbox/stuck`. Their unit tests pass in `verify --full`.
- **Fixed:** `API-04` — the e-mail (`96d5375`) and its spec (SPEC-022-03 v4, `820939e`); **Verify** met on the branch,
  resolved when merged.
- **Changed:** `packages/sdk` — `updateOrderRules` sends `codCapT1Minor`…`codCapT3Minor` and `unpaidOrderTtlSeconds`, as
  the owner's strict schema takes them; the proposed nested `codCapsMinor` would have been refused (SPEC-030-03 v2,
  `dbdd889`). `GET /admin/settings` already had the SDK's shape (empty `mobileMoney`, `null` contacts until their
  routes exist).
- **New finding:** `TEST-10` (two site tests at the 5 s limit on Windows).
- **Not verified:** the « Paramètres » saves end to end (a step-up code needed); a real device; the deploys since 0.32.0.
- **Marker:** `HEAD` at `5f63329`; `origin/main` at `3776247`; the owner's three branch lines kept (still on GitHub,
  now contained in `HEAD`).

---

## S-077 — 2026-12-12 — FEAT-032 built on our branch (0.37.0, same push); the owner's two new branches

**Trigger:** the user's « Accept the advisories like before, then commit, push and merge ». **Range:** `3601f8f..42df39c`
on `feat/console-restaurant` (ours, `mainoufils`); `origin/feat/030c-order-rules` (`3ef4ad4`, `3bdd2a0`) and
`origin/feat/outbox-stuck-observability` (`94ac222`), the owner's, both from `3601f8f`.

- **Added (CODE + RUN, our branch):** FEAT-032 — the restaurant console's order board in tabs with their counts under
  905 px, the ringing every 4 s on every console page, the refusal's required reason, the pause switch with its question
  and reminder, the dish panel (photo, option groups), up to three slots a day with night and whole-day slots, the
  statement's tiles and delivered counts, history cards on phones; kit `AdaptiveDialog`, `useMediaQuery`, `Switch`
  `tone`, `Tabs` counts, the `AppShell` status switch; 7 icons. Checked in Chrome on the production build and by
  `verify --full` (no new failure, E2E unavailable).
- **Changed:** `useOverlay` keeps the focus when its page re-renders and only the top overlay answers Escape and Tab; the
  Profile page loses its pause button; the status line of FEAT-022 loses its emoji (SPEC-022-05 v7).
- **Removed:** `ProductFormModal.tsx` and its « URL de l'image » field.
- **Fixed:** no open finding (FEAT-032 answers the user's requests); `DEP-01`: five advisories accepted with their reason
  (`db52a98`).
- **New findings:** `FE-15` (a network error shows « Failed to fetch »), `DOC-05` (SPEC-026-02 describes rules FEAT-032
  replaced; dead code left).
- **The owner's branches (BRANCH: read, not run):** FEAT-030.A and .C — `GET /admin/settings`, `PUT
/admin/settings/company`, `PUT /admin/settings/order-rules`, migration `0044_company_profile`, the paths the admin page
  already calls; `GET /admin/outbox/stuck`. No finding changes; no file shared with our branch.
- **Not verified:** the owner's branches (not run); a real tablet or phone; the deploys since 0.32.0.
- **Marker:** `HEAD` at `42df39c`; `origin/main` at `3601f8f`; lines for `origin/fix/mail-bienvenue-etapes` (`96d5375`),
  `origin/feat/030c-order-rules` (`3bdd2a0`) and `origin/feat/outbox-stuck-observability` (`94ac222`).

---

## S-076 — 2026-12-07 — PR #49 merged: the owner's branch on `main`, then deleted (0.36.0)

**Trigger:** the user's « Merge my friend branch and delete it, make main up to date ». **On `main` since S-075:** PR #49
merged as `3601f8f` (2026-12-07 09:05 UTC), the same code as the checked `00c5b49` (its checks green on Linux, Windows,
integration, gitleaks and audit) — `FE-14`, `TEST-08`, `TEST-09` and `DOC-04` resolved on `main`, `API-04` open there,
T-623 done. **The owner's branch** `feat/connexion-integration` had nothing left outside `main` (`081c6e0` is an ancestor
of `3601f8f`, no commit since 2026-12-05); at the user's request it is deleted from GitHub. GitHub now has only `main`,
and no pull request is open. **Added / Removed / Changed:** nothing beyond S-075's record. **Findings:** recounted — 50
open (`API-04`), 40 resolved. **Not verified:** the deploys of 0.32.0 to 0.36.0; a real phone; an upload on the server.
**Marker:** `HEAD` at `3601f8f`, `origin/main` at `3601f8f`; the owner's branch line removed.

**Extended 2026-12-11** (not committed yet, so the same sync): a `git fetch` showed the owner's new branch
`origin/fix/mail-bienvenue-etapes` — one commit, `96d5375` (2026-12-10), `apps/api` only (the welcome e-mail and its
test). **Fixed (BRANCH, unverified):** `API-04`'s e-mail lists the five steps; SPEC-022-03 R6 still says four (noted
under `API-04`). **Added / Removed / Changed:** nothing else; `main` unchanged at `3601f8f`. **Marker:** a line for
`origin/fix/mail-bienvenue-etapes` at `96d5375`.

---

## S-075 — 2026-12-07 — PR #48 merged; the owner's branch merged with `main` (0.36.0, same push)

**Trigger:** the user's « Merge his branch and check it », then « Fuller fix, then merge ». **On `main` since S-074:** PR #48
merged as `691e63c` (2026-12-07 07:01 UTC), the same code as the checked `9390eeb` plus the S-074 entry (`82fc15b`); its
checks green on Linux, Windows, integration, gitleaks and audit — T-625 merged. **The owner's branch**
`feat/connexion-integration` unchanged at `081c6e0`: four commits not on `main` (`0c4f0f8`, `1e9b297`, `90eec3e`, `081c6e0`,
2026-12-05) on the base `c12e590` (2026-11-25), 81 commits behind; no pull request, no CI run since 2026-11-27. **Our
commits** on `merge/connexion-integration` (from `691e63c`; the owner's branch itself left untouched): `59a7a50` merges it —
one conflict, `apps/web/next.config.mjs`, where `main`'s version is kept: it already lets `next/image` load the API's own
host for `/v1/files/**`, where an uploaded dish photo is served, and it keeps FEAT-031's `pd.w.org` and FEAT-025's
development-only pages; `17ee998` gives the product service's seven tests a `PhotoStorage` stand-in and adds seven tests of
`uploadPhoto` (`TEST-09`; backend test code, at the user's request); `8213306` makes SPEC-022-05 and SPEC-022-07 describe the
five steps (v6, `DOC-04`), with FEAT-022-VIS04 and the brief; `061e884` version 0.36.0 and its ROADMAP line. **Fixed in this
pull request** (resolved once it is merged): `FE-14`, `TEST-08`, `TEST-09`, `DOC-04`; T-623 done with it.
**Verification:** `verify --full` on an isolated database (`djafat_s067`, Redis 11, mock providers): at `59a7a50` (the merge
alone) one new failure, the API's typecheck (the seven TS2554 of `TEST-09`); at `061e884` no new failure, E2E unavailable.
Chrome on production builds of the merged code (its API on a spare port, photos in a scratch folder): a new restaurant's
five steps (API and console « Les 5 étapes »), the step pages' links (« Retour aux 5 étapes », « Ensuite : le menu »), « 5.
Papiers et paiement »; the owner's dish photo shown at once in « Photo du plat », kept after a reload, served by the API (200
`image/jpeg`) and shown by the customer site through `next/image`, with no refused request. The new tests fail against
three deliberate breaks of `uploadPhoto`. `pnpm check:audit` on the day (58 advisories, all baselined); gitleaks 8.24.3 over
the commits to push (the owner's four and ours): nothing found. **New finding:** `API-04` (Low, on this branch): the
restaurant's welcome e-mail still says « quatre étapes » and « 2. Horaires et menu » (`account-notice-text.ts`); on the
owner's list in `docs/ROADMAP.md`. **Not verified:** the deploys of 0.32.0 to 0.36.0; a real phone; an upload on the server
(its `OBJECT_STORAGE_DIR` volume). **Marker:** `HEAD` at `061e884`, `origin/main` at `691e63c`,
`origin/feat/connexion-integration` at `081c6e0`.

---

## S-074 — 2026-12-06 — FEAT-029, FEAT-030 and FEAT-031 built: sign-in and sign-up, the admin « Paramètres », the demo's photos (0.35.0, same push)

**Trigger:** our own commit, at the user's « commit, push and merge as well as once ». **Our commit:** `9390eeb` — three
features in one push (version 0.35.0). **FEAT-029** (phase 3 of the interface overhaul), frontends: one sign-in layout
for the site, both consoles and the courier app (a dish photo beside the form from 905 px; a WhatsApp help line except
on the admin), messages shown when a field is left and gone as soon as it is fixed, « N points à corriger » on sending,
the code in six boxes over one field (also the admin's step-up), the new password's rules ticked while typing, the phone
grouped while typed, courier and restaurant sign-ups in numbered steps; the timing rule is pure logic in `@djafat/sdk`
(`form-checks`), the kit gains seven components and eleven Lucide icons; the order number reaches the restaurant
console's and the courier app's builds (`infra/deploy`). **FEAT-030**: the admin « Paramètres » page (mobile money, DJAFAT's
RCCM and NIF, order rules, contacts) and `api.admin.settings`, against routes proposed to the owner (SPEC-030-03, on his
list in `docs/ROADMAP.md`); on 404 the page waits and says so. **FEAT-031**: the demo's restaurants and dishes with free
(CC0) dish photos and three more dishes (`apps/api/prisma/seed.ts`, data only, at the user's request; an older database
keeps any uploaded photo), four restaurants per row on computers (the home page in one grid), a footer of five links and
its four pages. No file of `apps/api/src`, `apps/worker`, `packages/core`, no migration. **Fixed:** none of this audit's
findings; T-201 unchanged; T-625 added (done in this pull request). **Verification:** `verify --full` on an isolated
database (`djafat_s067`, Redis 11, mock providers), no new failure, E2E unavailable; Chrome on the production builds
(private environment): the four sign-in screens at the seven widths, the sign-up and its messages, the admin's step-up,
« Paramètres » waiting and then end to end with simulated answers, the home grid at the seven widths, the footer's pages;
`pnpm check:audit` on the day (58 advisories, all baselined); secret scan of the commits to push (gitleaks 8.24.3):
nothing found; reviews in the three features' `review.md` (ours). **New findings:** none. **Not verified:** a real phone, a
screen reader, the « Paramètres » routes on a real server (they do not exist yet), the deploys. **Marker:** `HEAD` at
`9390eeb`, `origin/main` at `0a2dff4`, `origin/feat/connexion-integration` at `081c6e0`.

---

## S-073 — 2026-12-06 — PR #47 merged: the one-page checkout on `main` (0.34.0)

**Trigger:** the audit check at the user's request for phase 3 and the admin « Paramètres », before our next commits. **On
`main` since S-072:** PR #47 merged as `0a2dff4` (2026-12-06 15:45 UTC), the same code as the checked `ffcdd5f` plus the
S-072 entry (`395c861`); `main`'s CI and Security runs green — T-624 done, T-201's web part on `main`. **The owner's
branch** `feat/connexion-integration` unchanged at `081c6e0` (`TEST-09`, `DOC-04` still open, S-069). **Fixed:** none of
this audit's findings. **New findings:** none. **Not verified:** the deploys of 0.32.0, 0.33.0 and 0.34.0; a real phone.
**Marker:** `HEAD` at `0a2dff4`, `origin/main` at `0a2dff4`, `origin/feat/connexion-integration` at `081c6e0`.

---

## S-072 — 2026-12-06 — FEAT-028 built: the one-page checkout (0.34.0, same push)

**Trigger:** our own commit, at the user's « commit, push and merge ». **On `main` since S-071:** PR #46 merged as
`1917a63` — FEAT-028's documents and mock-ups (0.33.1), described in S-071. **Our commit:** `ffcdd5f` — FEAT-028 (phase 2 of
the interface overhaul), frontends only: `/panier` becomes the checkout (« Livrer à » with « Changer », the payment chosen
before « Commander », the server's summary, a bar fixed above the tabs on phones, two columns on computers); after
« Commander », cash is paid at once, or mobile money on the same page (the time left on the order's 15 minutes, the
order's operators, the server's instructions, « J'ai payé », another way to pay); cash refused → mobile money; time's up →
« Recommander »; the order page's payment choices without emojis (two Lucide icons added to the kit); SPEC-027-04 v4 (the
quote is a `POST`); version 0.34.0. No file of `apps/api`, `apps/worker`, `packages/core`, no migration, existing routes
only. **Fixed:** none of this audit's findings (`FE-01` was resolved in S-007); T-201 progress for the web, T-624 added.
**Verification:** `verify --full` on an isolated database (`djafat_s067`, Redis 11, mock providers), no new failure, E2E
unavailable; Chrome on the production build (private environment with Airtel Money and Tigo Cash enabled and test merchant
numbers): `/panier` and the payment step at the seven widths, every flow end to end (cash refusal and time-out with
platform settings lowered for the test, then restored); `pnpm check:audit` on the day (58 advisories, all baselined);
secret scan of the commits to push (gitleaks 8.24.3): nothing found; review in
`docs/features/FEAT-028-commande-en-une-page/review.md` (ours). **New findings:** none. **Not verified:** a real phone, a
screen reader, a transfer actually received by DJAFAT (the private environment receives no operator SMS), the deploys.
**Marker:** `HEAD` at `ffcdd5f`, `origin/main` at `1917a63`, `origin/feat/connexion-integration` at `081c6e0`.

---

## S-071 — 2026-12-06 — PR #45 merged, `FE-13` resolved on `main`; the one-page checkout drawn (0.33.1, same push)

**Trigger:** the audit check at the user's « build it », after « Commit push and merge » for the FEAT-028 documents. **On
`main` since S-070:** PR #45 merged as `ac94f9d` (2026-12-06 11:16 UTC), the same code as the checked `f9e79a6`; `main`'s CI
and Security runs green — `FE-13` resolved on `main` (49 open findings, 36 resolved), T-622 done. **Our commit:** `f1190ef` —
documents only: FEAT-028 (phase 2 of the interface overhaul, the one-page checkout: `/panier` becomes the checkout, the
payment chosen before « Commander », mobile money paid on the same page with the time left on the order's 15 minutes),
its mock-ups drawn on the real pages, the features index brought up to FEAT-028, four API needs on the owner's list
(`docs/ROADMAP.md`), version 0.33.1. No code. **Noticed:** SPEC-027-04 names `GET /v1/carts/quote`; the route is `POST`
(the SDK and the code agree) — a wording slip in a merged spec, to correct with FEAT-028's specs. **New findings:** none.
**Not verified:** the deploy of 0.32.0 and 0.33.0. **Marker:** `HEAD` at `f1190ef`, `origin/main` at `ac94f9d`,
`origin/feat/connexion-integration` at `081c6e0`.

---

## S-070 — 2026-12-06 — FEAT-027 built: the customer site's bar, the visitor's cart and « Mes commandes » (0.33.0, same push)

**Trigger:** our own commit, at the user's « Commit, push and merge ». **Our commit:** `f9e79a6` — FEAT-027 (phase 1, part 2 of
the interface overhaul), frontends only: the customer site's bar (« Livrer à » and its panel, search suggestions computed in
the browser, the bell, the counted cart, the account menu), four tabs, a visitor's cart kept in the browser and handed over
to the account at the first signed-in read, « Mes commandes » with « Recommander », the Compte page, « Voir le panier »;
the SDK's `notifications` (`list`, `unreadCount`, `markRead`) on the existing routes; the kit's `MobileNav` `activePaths`,
`Popover` `label` and `useOverlay` exported; five Lucide icons; component tests with jsdom and Testing Library
(development dependencies of `apps/web`); version 0.33.0. No file of `apps/api`, `apps/worker`, `packages/core`, no
migration. **Fixed (on the branch):** `FE-13`, RUN — 72 × 72 at 320, 390 and 1366 px for a long and a short description;
open until the pull request is merged. **Verification:** `verify --full` on an isolated database (`djafat_s067`, Redis 11,
mock providers), no new failure, E2E unavailable; Chrome on the production build: 19 pages × 7 widths, as a visitor and
signed in, no page wider than the window and the end of every page visible; the flows end to end (seen there and fixed: the
bell asked for 50 orders where the API allows 25); `pnpm check:audit` on the day (58 advisories, all baselined); secret scan
of the commits to push (gitleaks 8.24.3, the repository's `.gitleaks.toml`): nothing found; review in
`docs/features/FEAT-027-navigation-site/review.md` (ours: the spec-reviewer was not run). **New findings:** none; `API-03`
stays open (the site works around it, the API still matches whole words). **Not verified:** a real phone, a screen reader,
the sign-in form in Chrome (the session was opened through the API). **Marker:** `HEAD` at `f9e79a6`, `origin/main` at
`a2d2431`, `origin/feat/connexion-integration` at `081c6e0`.

---

## S-069 — 2026-12-06 — the owner's branch pushes its photo route and the five steps' test; `FE-12` resolved on `main`

**Trigger:** the audit check at the user's « continue ». **Range:** `081c6e0 --not 2ff034a 54e03fb 1e9b297` — two commits by
kcerha on `feat/connexion-integration`, 2026-12-05 19:26 and 19:28 (+01:00), both citing T-623; 5 files outside `docs_2/`,
every diff read. **Added:** the half of the dish photo that `0c4f0f8` left behind (`90eec3e`): `uploadPhoto` in
`packages/sdk/src/restaurant.ts`, `POST /products/:id/photo` in `catalog-management.controller.ts` (signed in,
`menus:write`) and `ProductsManagementService.uploadPhoto` — the product's restaurant checked with `assertCanManage` before
anything is stored, the file public like the logo and the cover, the address replaced under a lock per product, the new
file removed if the write fails and the old one once no product shows it, `PRODUCT_PHOTO_UPLOADED` audited; `publicKeyOf`
exported for it. **Changed:** `restaurant-application.service.spec.ts` follows the five steps (`081c6e0`). **Removed:**
nothing. **Fixed (BRANCH, read, not run — fix present, unverified):** `FE-14`, `TEST-08`. **New finding:** `TEST-09`
(Medium, BRANCH) — the product service's constructor now takes `PhotoStorage` and its unit test still builds it with three
arguments, seven times, so the API's typecheck fails on the branch; `uploadPhoto` has no test. `DOC-04` unchanged: SPEC-022-05
and the test's titles still say four steps. T-623 in progress. **Also on `main` since S-068:** PR #44 merged as `a2d2431`
(2026-12-05 16:32), the same tree as its tip `5257448`, so the code is the checked `2ff034a`; `main`'s CI and Security runs
green — `FE-12` resolved on `main`, counts 50 open and 35 resolved; whether 0.32.0 is on the server was not checked.
**Overlap with our work:** none — FEAT-027 (in progress, uncommitted) touches the customer site, the kit, the tokens,
`packages/sdk/src/index.ts` and a new `notifications.ts`; the branch touches `packages/sdk/src/restaurant.ts` and the API.
**Not verified:** the branch's build and tests (no checkout, no install), the photo route against a running API.
**Marker:** `HEAD` and `origin/main` at `a2d2431`, `origin/feat/connexion-integration` at `081c6e0`.

---

## S-068 — 2026-12-05 — FEAT-026 built: the consoles' menus and the courier app's tabs (0.32.0, same push)

**Trigger:** our own commit, at the user's « commit, push and merge mine ». **Our commit:** `2ff034a` — FEAT-026 (phase 1,
part 1 of the interface overhaul), frontends only: the kit's `AppShell` (top bar, tabs and « Plus » or a « Menu » button
under 905 px, a narrow column or the side menu from 905 px, panels, « Aller au contenu », counters), the restaurant and
admin layouts on it, the courier app's tabs, `react-native-svg` 15.11.2, version 0.32.0. No file of `apps/api`,
`apps/worker`, `packages/core`, `packages/sdk`, no migration. **Fixed (on the branch):** `FE-12`, RUN — twenty pages at the
seven widths in Chrome on the production builds; it stays open until the pull request is merged. **Verification:**
`verify --full` on an isolated database (`djafat_s067`, Redis 11, mock providers), no new failure, E2E unavailable;
`pnpm check:audit` on the day (58 advisories, all baselined); review in `docs/features/FEAT-026-navigation-consoles/review.md`
(the independent reviewer stopped before reporting — the usage limit, then the user — so the judgment part is ours).
**New findings:** none. **Not verified:** the courier app on a real phone, its VoiceOver announcement. **Marker:** `HEAD`
at `2ff034a`, `origin/main` at `54e03fb`, `origin/feat/connexion-integration` at `1e9b297`.

---

## S-067 — 2026-12-05 — the owner's branch `feat/connexion-integration`: a dish photo and five sign-up steps, not yet buildable

**Trigger:** the audit check at the user's « continue », after the owner pushed a new branch. **Range:** `1e9b297 --not
105f052 c054317` — two commits by kcerha, 2026-12-05 15:28 and 15:29 (+01:00), on a branch that starts from `c12e590`
(2026-11-25); 15 files outside `docs_2/`, every diff read. **Added:** a « Photo du plat » picker in the restaurant's
product form and a local update of the menu after the upload (`0c4f0f8`); `POST /products/:id/photo` in the photo body
parser; the audit action `PRODUCT_PHOTO_UPLOADED`; the API's host in the customer site's `next/image` patterns.
**Changed:** the restaurant's sign-up goes from four steps to five, `hours_menu` split into `hours` and `menu` (`1e9b297`:
core, SDK texts, the steps' pages, one integration test). **Removed:** nothing. **Fixed:** none of this audit's findings.
**New findings (BRANCH, read with `git show`, not checked out or run):** `FE-14` (Medium — the menu page calls
`api.restaurant.products.uploadPhoto`, which neither the branch nor `main` defines, and no controller answers the route),
`TEST-08` (Medium — `restaurant-application.service.spec.ts` still expects `hours_menu` in three places), `DOC-04` (Low —
SPEC-022-05 still says four steps); none counted as open, the branch is not merged; T-623 for the owner. **Overlap with
our work:** none — FEAT-026 changes the restaurant console's layout, four lines of its Profil page and new files, the
branch the sign-up pages, the product form and the menu page. **Also on `main` since S-066:** `893c33c` (documents only)
and PR #43 merged as `54e03fb`. **Not verified:** the branch's build and tests (a checkout and an install were not run),
whether the missing route exists in the owner's unpushed work. **Marker:** `HEAD` and `origin/main` at `54e03fb`,
`origin/feat/connexion-integration` at `1e9b297`.

---

## S-066 — 2026-12-05 — three advisories of the night: `minimatch` fixed for the API, two accepted (0.31.1, same push)

**Trigger:** our own commit, made before pushing S-065's branch because the audit check found three advisories published
overnight. **Our commit:** `105f052` — `minimatch` 11.0.9 → 11.0.10, the only package that moves in the lock file (the API
reaches it through `@fastify/static`; the change is a prototype-free copy of the options, read in the two packages); `tar`
and `glob` accepted in the baseline (fixed only in new major versions, reached only through the Expo and React Native
tools); a clause in 0.31.1's journal line. **Fixed:** none of this audit's findings by itself; `DEP-01` and T-105 noted.
**Verification:** `pnpm check:audit` — 58 advisories, none new; `verify:fast` passes; the secret scan of the commits to push
(gitleaks 8.24.3) finds nothing. Not run here: the API's integration tests with the new `minimatch` (they run on the pull
request). **New findings:** none. **Marker:** `HEAD` at `105f052`, `origin/main` at `c054317`.

---

## S-065 — 2026-12-04 — PR #42 merged and deployed (0.31.0); the consoles' navigation drawn (FEAT-026, 0.31.1), documents only

**Trigger:** PR #42 merged at the user's request, then the server updated by the user; next, their choice of the overhaul's
phase 1. **On `main` since S-064:** PR #42 as `c054317`, whose tree is the verified tip's (`e01b729`); every check green
on the pull request (Linux, integration, Windows, gitleaks, audit) and on `main` (CI, Security). PR #41, the same work with
one commit that the secret scan refused, is closed; both branches are deleted, so GitHub has only `main`. **Fixed on
`main`:** `FE-10`, `FE-11`, `RT-02`; T-621 completed. **Deployed:** 2026-12-04, about 13:58 UTC, with `pg_dump` then
`./install.sh`. **LIVE, read-only, public addresses only:** `theme-color` `#FFFFFF`, the logo and font served, `/galerie`
404; in Chrome, seven pages at 390 and 1366 px without an error, no broken image and no page wider than the window; the
realtime connection opens through Caddy and refuses a visitor without an account; the API not restarted. This network
refused many connections that afternoon, to Google and GitHub as often as to djafat.com (measured side by side): the site
itself answered each time it was reached. **Our commit:** `52882cf` — FEAT-026 written and drawn (draft), the roadmap in two
deliveries for phase 1, who does what, version 0.31.1. **Decided by the user:** the consoles before the customer site; only
the interfaces for us, the backend for the repository's owner. **New findings:** `FE-13` (Low, LIVE — a restaurant's small
logo stretched on phones, already so before FEAT-025) and `API-03` (Low, LIVE — the search finds whole words only), the
second for the owner. **Measured again:** `FE-12` on 0.31.0. **The owner's work:** nothing new (last activity on GitHub:
2026-11-25). **Not verified:** signing in or ordering on the live server, the consoles there once signed in, a real phone.
**Marker:** `HEAD` at `52882cf`, `origin/main` at `c054317`.

---

## S-064 — 2026-12-04 — PR #39 and PR #40 merged (0.30.3); the interface overhaul's phase 0 (FEAT-025) and the December security advisories (0.31.0) on `feat/refonte-ui-identite`, pull request opened

**Trigger:** the user's "commit, push and deploy" of FEAT-025, and the question whether the friend (the repository's
owner) is doing the same work. **On `main` since S-063:** PR #39 (0.30.2) merged as `ce50e45`, whose tree is the
verified tip's (`c56b68d`), and PR #40 (0.30.3) as `639e4ce`, whose tree is `086d2c0`'s: nothing beyond what S-062 and
S-063 reviewed; `main`'s push runs on `639e4ce` are green. **Fixed on `main`:** `TEST-06` and `TEST-07`; T-618 and
T-617 completed. **The owner's work:** all of it is in `main`. GitHub has no other branch, no open pull request, issue
or fork, and the owner's last activity there is of 2026-11-25; work that was never pushed cannot be seen. So that two
people do not do the same thing, `docs/ROADMAP.md` now lists the overhaul's phases and who has taken them.
**Our commits:** `f7ac130` — FEAT-025; `034eaa2` — version 0.31.0, its journal line and the phases to come; `0be864d` —
the security advisories; `396a2c7` — the verification record and the pull request text. **Added** (on the branch): the logo and icon of `djafat/` in every application, unchanged and
read from that folder; the logo's palette with a contrast test for every pair; Plus Jakarta Sans, served by each web
application; twelve Lucide icons copied with their licence; `BrandLogo`, `AuthBrand` and `Icon` in `@djafat/ui`; the test
entry `@djafat/tokens/scan`; `/galerie`, in development only; `lib/button-colours.ts` in both Expo apps; the
integration test `realtime-broken-connection`. **Removed:** the three old `app/icon.png`. **Changed:** 24 page styles of
the customer site no longer depend on the order of the stylesheets; `docs/DESIGN-SPEC-EXTRACT.md` (the owner's sheet of
the first palette) says it is no longer in force. No route, migration or environment variable; no new runtime dependency.
**Fixed** (on the branch): `FE-10`, `FE-11`, `RT-02`. **New findings, all on `main`:** `FE-10` (Medium), `FE-11`
(Medium), `FE-12` (High — the consoles have no menu under 905 px), `RT-02` (Medium — one dropped WebSocket request stops
the API when it is reached directly). **Dependencies (`DEP-01`):** 29 advisories published after 2026-12-01 against an
unchanged lock file: nine fixed, 20 accepted with their reason (`tar`, `minimatch`: build tools), 65 → 56 in all. **Also
proven:** two API instances on one Redis (`RT-01`, partly). **LIVE, read-only, public addresses only:** the server was
updated on 2026-11-29 about 08:45 UTC (up for 5.1 days), `GET /v1/geo/neighbourhoods` answers 200, SMS is still offered,
the site still has the old `theme-color`. **Verification:** `verify --full` at `0be864d` in a clean copy of the commit, on a
fresh database: 12 of 12 checks pass, e2e unavailable (no versioned suite); at `034eaa2`, the same run failed `audit`
only. The new integration test fails on the old `engine.io` and passes on the new one; the crash was reproduced on a
private copy of the API, then gone. The steps of the three production Dockerfiles, run from clean copies of the commit:
everything builds, the pages serve the logo and the icon, `/galerie` answers 404, the API starts without any Expo
package; `expo prebuild` creates the Android project of both Expo apps. FEAT-025 itself: 34 page comparisons, 175 logos and 36 pages of
computed styles in Chrome, on production builds (`docs/features/FEAT-025-refonte-ui-fondations/progress.md`). **The secret
scan:** the first push had every check green but that one, a false alarm — the sample key of the WebSocket standard in
the new test. The key is now generated at run time and the commit was rewritten before the merge, so it never enters
`main`'s history ([`CI-02`](../FINDINGS.md#ci-02): the local hook could not have caught it). The first branch,
`feat/refonte-ui-fondations` (PR #41, closed), is replaced by `feat/refonte-ui-identite` with the same content; its tip
`14090ac` was read in this sync, and it is to be deleted on GitHub. **Not
verified:** a real phone (round Android icon, iPhone home screen, slow first visit); the API's Docker image itself (the
container could not reach the npm registry from this network; its steps ran outside Docker); the crash on the
production server (not tried, on purpose). **Tasks:** T-621 (this pull request), T-622
(navigation, next). **Marker:** `HEAD` at `396a2c7`, `origin/main` at `639e4ce`.

---

## S-063 — 2026-11-29 — `TEST-07` fixed and two FEAT-023 review notes done (0.30.3); the next actions rewritten

**Trigger:** the user's list of next actions, after T-618 (S-062): T-617, the two small follow-ups of FEAT-023's review,
and a refresh of `PROJECT_STATUS.md` §11. Nothing new on GitHub (`origin/main` still `47f87ec`). **Our commits**
(stacked on S-062's branch): `619ab0f` — `verify.mjs` gives each step CI's `NODE_ENV`, none for the turbo
steps and `test` for the integration step (`TEST-07`; a first version that fixed the build alone still failed
`@djafat/ui`'s tests under the exported `NODE_ENV=development`); `bd1989d` — `Button` and `BigButton` take a decorative `icon`, so « Ouvrir WhatsApp » shows VIS02's
🟢 while its name stays the label (review note R3-1), and `whatsappAnnouncer` (`@djafat/sdk`) makes an iPhone say each
state of the WhatsApp view once instead of re-announcing the wait at every minute (R3-3); `1844fa1` — version 0.30.3
and its journal line. **Fixed** (on the branch): `TEST-07`. **Re-checked and resolved on `main`** (their status
lines still said "not on `main`"): `API-02` (LIVE, 2026-11-28: the server's preflight allows PUT, PATCH and DELETE;
T-613 completed), `GOV-01` (GitHub has only `main`; T-001 completed), `AUTH-03` (LIVE on a local API at `main`'s
code: 422 on `phone`), `SEC-09` and `SEC-10` (their integration tests pass on `main`'s API code). **Also seen LIVE,
read-only:** `GET /v1/geo/neighbourhoods` answers 404 (FEAT-022 not deployed), `/v1/auth/methods` still offers SMS
(T-614's server part not done), the API had been up for 5.3 days. **Documents:** `PROJECT_STATUS.md` §11 rewritten
(merge the two pull requests, deploy `main`, SMS off and monitoring on the server, the Oracle trial, external
accounts, next code), §10, a dated note in §1, the header; the findings totals recounted from the entries (50 open,
29 resolved — they had not followed the syncs since S-055); `BLOCKED_TASKS.md`: T-001 lifted. **Verification:**
`verify --full` at `1844fa1` with `.env` exported (`NODE_ENV=development` kept) on a fresh database: 12 of 12 checks pass, e2e unavailable (no versioned suite) — the first run, with the build-only fix, had failed `@djafat/ui#test`; the integration tests of `SEC-09` and `SEC-10` pass by name; the courier web app in Chrome at 390 px: 🟢 on « Ouvrir WhatsApp », the dot `aria-hidden`, the name
Chrome computes « Ouvrir WhatsApp »; the SDK test « SPEC-023-05 R9 — an iPhone says each state once » fails (1 of 17)
when the announcer follows the text instead of the state. Not verified: VoiceOver on an iPhone, TalkBack, the customer
app on a screen (it has no web form). **New findings:** none. **Marker:** `HEAD` at `1844fa1`, `origin/main` at
`47f87ec`.

---

## S-062 — 2026-11-28 — PR #38 merged (0.30.1); `TEST-06` fixed on `fix/delivery-code-test-flake` (0.30.2); new `DLV-04`

**PR #38** (S-061's record): merged at 15:40 UTC as `47f87ec`, whose tree is the branch tip's (`ad0e65f`); the
branch is deleted on GitHub, and `main`'s push runs on `47f87ec` (CI, Security) are green. **Fixed on `main`:**
`FE-09` (verified on the branch, identical code); T-619 completed. **Our commits** (the user's list of next actions,
T-618 first): `afb8c79` — the three "never stored in plaintext" checks of the delivery code
(`delivery-code-retrieval.spec.ts:68` and `:171`, `deliveries-adversarial.spec.ts:191`) no longer search the
SHA-256 digest for the code's digits: one helper, `expectCodeStoredSafely`, checks a 64-character hex digest that is
not the code and an encrypted reference that opens only with the key, and the five codes that sit inside their own
digest are tested on every run; `5e8e05d` — version 0.30.2 and its journal line. A test correction on its own pull
request, as T-618 asks. **Fixed** (on the branch): `TEST-06`. **Corrected:** `TEST-06`'s facts — the hash is a plain
SHA-256 (no key), five codes of 10,000 match, and the check was made three times per run: the unit suite failed about
once in 662 runs. **Verification:** with the code generator forced to `6731`, the unchanged specs fail at exactly
the three lines with CI's message, and the corrected ones pass for each of the five codes; three mutations of
`issueDeliveryCode` that store the code readably each fail 9 or 10 of the 40 tests; 5,000 runs of the two spec files pass — 4,994 in one batch; 6 froze while the laptop slept (lid closed, `pmset` log) and timed out before any assertion, then passed when run again; `verify --full` at `5e8e05d` on a fresh database (2026-11-29): 11 of 12 checks pass, `format` failed on this record's own table (`PROJECT_STATUS.md`, not re-padded) and passes once formatted; e2e unavailable (no versioned suite).
**New finding:** `DLV-04` (Low) — the delivery code's hash has no key, so a copy of the database gives back every
live code (all 10,000 digests computed in 22 ms); task T-620. **Marker:** `HEAD` at `5e8e05d`, `origin/main` at
`47f87ec`.

---

## S-061 — 2026-11-28 — PR #37 merged (0.30.0); `FE-09` fixed on `fix/ui-aria-passthrough` (0.30.1), pull request opened

**PR #37** (S-060's record): every check green on Linux and Windows; merged with a merge commit, `e691424`, whose tree
is the branch's; `merge/payment-reliability-backlog` and the owner's `fix/payment-reliability-backlog` deleted (all
six of the owner's commits are in `main`). `main` is DJAFAT 0.30.0; its push runs on `e691424`: CI and Security
green. GitHub now has only `main`. **Our commits** (the user chose to fix `FE-09`): `39ddfc3` — `Stack` and
`Container` accept `aria-*`, `id` and `role` and pass them to their element (they rendered only their own props, and
TypeScript does not check hyphenated JSX attributes); `6e3c21c` — version 0.30.1 and its journal line. **Fixed**
(on the branch): `FE-09` — the home page's three sections are named by their headings, and the loading states of the
site (11 call sites of `Container`) and of the restaurant console (9 of `Stack`) keep `aria-busy` and `aria-label`.
**Verification:** three new tests (a section named by its heading, a busy loading state, a named busy `main`) fail
against the old components (3 failed, 3 passed) and pass with the fix (6/6); the rendered home page carries
`aria-labelledby` on its three sections, each pointing at its heading; `verify --full` at `6e3c21c` on a fresh database: 12 of 12 checks pass, e2e unavailable (no versioned suite). **Marker:** `HEAD` at `6e3c21c`,
`origin/main` at `e691424`; no branch line — the pull request's commits are in `HEAD`'s history.

---

## S-060 — 2026-11-28 — the owner's `fix/payment-reliability-backlog` merged by us (0.30.0); pull request opened

**Trigger:** the user asked to bring `main` fully up to date and to merge `fix/payment-reliability-backlog` (`kcerha`,
six commits of 1–9 Nov on `d1439c6`; `main` had moved 266 commits). **Our commits:** `0f39dd9` merges the branch into
`main` + S-059; `dd560d5` makes it 0.30.0 with its journal line. **Kept in `main`'s newer form** (the branch's side
left out, each change already on `main`): `6cf7c9b` — webhook signature before the idempotency row (`PAY-05`) and
provider enablement at creation (`PAY-01`), ported on 2026-11-17 (`a017f48`); `a68934d` — integration suite in CI,
replaced by `main`'s own (`int-setup.ts`; the branch's `setup.int.ts`, `open-restaurant.helper.ts` and fixed CI keys,
which gitleaks flags, `CI-01`, are not brought in); `1600bdb` — `fetch` binding (`SDK-01`, fixed differently) and OTP
error causes on `/connexion` (now a redirect to `/compte`, FEAT-020); `cb84077` — PNG seed images (superseded by
`c804526`, `FE-05`). **Added:** `0d60445` — open restaurants ranked first under every sort, the photo of a closed one
dimmed, the home page split into « Ouverts maintenant » / « Fermés pour le moment », the open count on the list page;
`92e8d52` — `docs/DESIGN-SPEC-EXTRACT.md`. **Verification:** `restaurant-sort.spec.ts` 13/13,
`RestaurantCard.spec.tsx` 5/5; the API orders open restaurants first under all four sort keys (2 open, 1 closed, 1
paused in the test database); in Chrome at 390 and 1280 px, the two sections in order and only the two closed cards
dimmed, no error page, « 4 restaurants · 2 ouverts sur cette page » on the list; `verify --full` at `dd560d5` on a fresh database: 12 of 12 checks pass, e2e unavailable (no versioned suite). **New finding:** `FE-09`
(Low) — `Stack` drops `aria-labelledby`, so the home page's sections have no accessible name (already so on `main`).
**Marker:** the branch's line removed — its six commits are in `HEAD`'s history; it is to be deleted once the pull
request is merged.

---

## S-059 — 2026-11-28 — PR #36 merged: free WhatsApp login (FEAT-023) and the `FE-08` fix on `main` (0.29.0)

**Trigger:** our PR #36 (`feat/whatsapp-gratuit`), recorded in S-058, merged. Its checks on `28a5e3a`: lint,
typecheck, test and build on Linux, integration (PostgreSQL + Redis), local setup on Windows, gitleaks, pnpm audit
and both scope jobs green; the docs-only job skipped as designed. Merged with a merge commit, `4ff5a34`, whose tree is
the branch's (`28a5e3a`): nothing beyond what S-058 reviewed. The branch is deleted. `main` is DJAFAT 0.29.0; its push
runs on `4ff5a34`: CI and Security green. **Fixed on `main`:** `FE-08` (the fix verified on the branch, identical code). **Added /
Removed:** as in S-058. **New findings:** none. **Marker:** `origin/feat/whatsapp-gratuit` removed (branch deleted);
`HEAD` and `origin/main` moved to `4ff5a34`. Not deployed to the server; WhatsApp stays off in production until the
Meta account exists.

---

## S-058 — 2026-11-28 — our FEAT-023 (free WhatsApp login, 0.29.0) on `feat/whatsapp-gratuit`; pull request opened

**Trigger:** our own commits outside `docs_2/` — the FEAT-023 branch, rebased onto `main` `413bedc` — and the pull
request to `main` opened with them. **On `main` since S-057:** PR #35 (`docs/audit-s057`: S-057's record and version
0.28.5) merged as `413bedc`; its branch is deleted. **Added** (on the branch, not on `main` yet): free WhatsApp login
(FEAT-023) — the customer sends DJAFAT, from WhatsApp, a written message holding the code shown on screen, and the
screen signs in by itself; DJAFAT sends nothing on WhatsApp; table `whatsapp_codes` (migration `0042`); routes
`POST /v1/auth/whatsapp/start`, `POST /v1/auth/whatsapp/status` and `POST /v1/me/phone/whatsapp`; a number confirmed
on no account gets « Créer un compte » (number filled in), never a new account; the account e-mail « Nouvelle
connexion par WhatsApp » after each WhatsApp login; a skippable « Confirmer mon numéro par WhatsApp » step after a
sign-up with a foreign number; the same view in both consoles and the courier app; WhatsApp failures counted on a
lock of their own (`whatsapp:<number>`). **Removed:** FEAT-008's paid reply (« Code DJAFAT » answered with a code),
its route `POST /v1/auth/whatsapp/verify`, its WhatsApp delivery providers, `WHATSAPP_MAX_CODES_PER_HOUR`.
**Fixed:** an uploaded restaurant logo or cover broke the site's home page — new finding `FE-08`, on `main` since the
sign-up stack, fixed on the branch (`c7259e6`, `12a14f9`). **Verification:** `verify --full` at `aea1461` on a fresh database: 12 of 12 checks pass, e2e unavailable (no versioned suite); integration on a fresh
database, `whatsapp-login.int.spec.ts` 6/6 (signed webhook, wait, session, alert e-mail, and the lock with ten wrong
SMS codes on the real route); browser 22/22 on the branch's stack (site, restaurant console, courier web app, the
customer's message simulated); independent review rounds 1 and 2 corrected, round 3 cut short by the usage limit.
Not seen: the customer Expo app on a phone, a real Meta account, the real alert e-mail. WhatsApp stays off in
production until DJAFAT's Meta account exists. **Marker:** `origin/feat/whatsapp-gratuit` added.

---

## S-057 — 2026-11-28 — repository public again: PR #29 merged (0.28.4); follow-up 0.28.5

**Trigger:** the user said the repository is public again (`gh api` confirms `visibility=public`). **PR #29**
(`ci/cheaper-runs`): its three workflows on `1d6858c` were re-run — integration, Linux lint/typecheck/test/build
(this time without the `TEST-06` flake), local setup on Windows, gitleaks, pnpm audit and both scope jobs green, the
docs-only job skipped as designed for a pull request that touches code; merged with a merge commit, `982cdf2`, and
the branch deleted. `main` is DJAFAT 0.28.4; its push runs on `982cdf2`: Security and CI green. Left on
GitHub: `main` and the owner's `fix/payment-reliability-backlog`. **Our own commit** `e7f1128`: version 0.28.5 and its
journal line, for this follow-up (documentation only). **Removed:** `ci/cheaper-runs` and its marker line. **Added /
Fixed / New findings:** none.

---

## S-056 — 2026-11-28 — repository private again: PR #29 left open; `claude/compassionate-franklin-k23vcj` deleted

**Observed:** the repository is private again (`gh api repos/aliabbasaleh/djafat` gives `visibility=private`; it was
public on 2026-11-27), and GitHub refuses every job again (« recent account payments have failed or your spending
limit needs to be increased »): PR #29's second run (`3e8d441`, 2026-11-28 04:01 UTC) failed in 1-2 s without
starting. **Decided by the user:** #29 stays open until its checks can run (repository public again or billing
fixed) and merges once Linux and Windows are green; `claude/compassionate-franklin-k23vcj` is deleted (0 commits ahead
of `main`, merged with PR #1 on 2026-11-13); the owner's `fix/payment-reliability-backlog` stays for them to decide
([`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md) §2). **Removed:** that branch and its marker line. **Added /
Fixed / New findings:** none. The roadmap item on GitHub's checks, ticked in #29, is true again by the time #29 can
merge, since its merge needs the checks to run.

---

## S-055 — 2026-11-27/28 — the sign-up stack merged into `main` (PR #34); PR #29 brought up to date as 0.28.4

**Trigger:** the user said the repository is now public, so GitHub's checks run again, and asked to merge all the
branches. **PR #34** (`feat/connexion-integration` → `main`, opened by us on the teammate's branch with S-053, S-054
and 0.28.3 on top): five checks green (Linux lint, typecheck, test and build; integration on PostgreSQL + Redis;
local setup on Windows; gitleaks; pnpm audit); merged with a merge commit, `e93536b`. `main` is DJAFAT 0.28.3 and
holds FEAT-021, FEAT-022 parts 1 to 4 and FEAT-024; its own push runs (CI, Security) are green on `e93536b`.
**Pull requests:** GitHub marked #28 merged (its head is in `main`); #31, #32 and #33 are closed with a pointer to #34
(GitHub refuses to retarget a branch that has no new commits; #31 closed itself when its base branch was deleted);
the branches `feat/connexion-integration`, `feat/equipe-connexion-email`, `feat/inscription-par-type`,
`feat/inscription-ecrans` and `feat/inscription-restaurants` are deleted. **PR #29** (`ci/cheaper-runs`): `main`
merged in (`e245d2c`), version 0.28.4 (renumbered from 0.24.6), its S-042 records slotted under S-043, and the
roadmap item on GitHub's checks ticked. **Verified (RUN), before the merge, at `b12a118`:** `verify --full` on a
separate database (`djafat_auth1127`, Redis index 11, mock e-mail and SMS) — every check passes, the whole
integration suite included (87 s), except `build`, which failed only because `NODE_ENV=development` was exported
from `.env` (new [`TEST-07`](../FINDINGS.md#test-07)); rebuilt with `NODE_ENV=production`: 9/9. Then the sign-up and
sign-in of the four account types in headless Chrome against production builds: 31 checks of 31
([`../TESTING_AND_QUALITY_ASSURANCE.md`](../TESTING_AND_QUALITY_ASSURANCE.md) §5). The batched pre-commit hook ran on
a real 379-file merge (9 ESLint and 8 Prettier batches, 32 s, nothing changed), once the worktree had its packages
built and its dependencies installed. **Fixed:** [`CI-03`](../FINDINGS.md#ci-03), resolved on `main` since PR #1
(root `eslint` 9.17.0) and now verified by that commit, which needed no extra `PATH`; T-407 done. **New findings:**
`TEST-07`. **Not verified:** the customer mobile app on a phone (it has no web build); real e-mail delivery; the
deployment of 0.28.x to the server (not done yet). **CI on PR #29 (2026-11-28 note):** the first run failed only on the
known flake [`TEST-06`](../FINDINGS.md#test-06), with the same code and hash as when it was found; new task T-618;
the run is repeated, the test untouched.

---

## S-054 — 2026-11-27 — the teammate's integration branch checked out; three roadmap lines restored, version 0.28.3

**Trigger:** the user asked to commit and sync the teammate's work. **Range:** `origin/feat/connexion-integration`
unchanged at `c12e590` (kcerha, reviewed in S-053); `origin/fix/login-method-icons` gone from GitHub. The main
checkout now sits on a local `feat/connexion-integration` that tracks it. **Correction to S-053:** comparing
`c12e590` with Git's own merge of the same parents (`git merge-tree --write-tree c6e5ac1 dab6e0f`) shows that
resolving the `docs/ROADMAP.md` conflict also put back the pre-0.24.5 text of three lines that had merged cleanly
from `main`: « E-mail réel » and « Gmail officiel de DJAFAT » un-ticked, and the MinIO line without its 23 Nov
re-test of both registries. Every other file of the merge is Git's merge result exactly, apart from the batching
described in S-053, and the version is the stack's 0.28.2. **Our own commits** (local, not pushed): `e9a2c76`, the
S-053 record cherry-picked from the local `feat/whatsapp-gratuit`, where it was first committed (`f5417d5`); and
`a4cfd23`, version 0.28.3, which restores the three lines from `main` word for word and adds the 0.28.3 journal line.
**Removed:** `fix/login-method-icons` — PR #26 was closed unmerged on 2026-11-23 by the owner as superseded (its SVG
icons are in FEAT-020's `apps/web/src/components/account/ChannelIcons.tsx`); its marker line is dropped. **Added /
Fixed / New findings:** none. **Checked (RUN):** the batched pre-commit config on a real commit (`a4cfd23`, macOS):
lint-staged read `lint-staged.config.cjs` and ran one Prettier call on the two quoted paths; `verify:fast` at
`a4cfd23`: specs, hygiene, arch pass, the other four skipped (nothing uncommitted). **Not verified:** the ESLint
batches in a real commit (no TypeScript file staged); Windows.

---

## S-053 — 2026-11-26 — teammate merge of the PR #33 stack into `main` (`feat/connexion-integration`)

**New branch** `origin/feat/connexion-integration` by **kcerha**, one commit `c12e590` (2026-11-25): a merge
of `origin/feat/inscription-restaurants` (`dab6e0f`, the PR #33 stack, reviewed in S-045 to S-052) into
`main` (`c6e5ac1`, reviewed). No pull request yet. Against its two parents the merge brings four files.
**Added:** `lint-staged.config.cjs` — the pre-commit commands leave `package.json` for a config that runs
them in batches (Prettier 40 files, ESLint 25 per call), same commands and flags; written because a
375-file merge made the type-aware ESLint run out of memory and passed the Windows command-line limit.
**Changed:** `scripts/pipeline/hooks/stop.mjs` checks Prettier in batches of 40 (same flags and timeout per
batch, stops at the first failing batch); `docs/ROADMAP.md` conflict resolved — the stack's 0.25.0 to
0.28.2 rows with `main`'s 0.24.5 and 0.24.4 rows and their commits (`93252b8`, `631b433`), `main`'s
wording of the « Comptes clients » row, the stack's FEAT-021 row. **Removed:** the `lint-staged` block of
the root `package.json` (moved). **Fixed / New findings:** none (`CI-03` untouched by this commit).
**Checked (RUN):** the config's functions, called on 60 paths, give 2 Prettier and 3 ESLint commands with
quoted paths; one file gives the same two commands as before. **Not verified:** a real commit through the
batched hook; Windows.

---

## S-052 — 2026-11-25 — favicons from the new icon, FEAT-022 decisions confirmed, version 0.28.2

**Our own commit** `0a78bdc` on `feat/inscription-restaurants` (PR #33). **Changed:** the favicons of the site,
the admin console and the restaurant console (`apps/*/src/app/icon.png`) now come from the new DJAFAT icon
(orange « D » on white, 512 px, 9 KB); the user confirmed FEAT-022-Q18 to Q22 and Q25, recorded as decided
(`clarifications.md`, SPEC-022-05 v5). **Checked:** the three running sites serve the new file
(`/icon.png`, 9018 bytes); `verify:fast` clean. **Added / Removed / Fixed / New findings:** none.
**Not verified:** how browsers render the new favicon at 16–32 px (not looked at).

---

## S-051 — 2026-11-25 — new brand images (logo, icon), version 0.28.1

**Our own commit** `50a8469` on `feat/inscription-restaurants` (PR #33), the user's image changes in `djafat/`
committed at their request: `logo.png` replaced (2023×777), `icon.png` added (1254×1254), the four old « D »
icons and the five posters removed. **Checked:** no code or document uses the removed files (`git grep`); the
apps' favicons (`apps/*/src/app/icon.png`) are separate and unchanged; `check:hygiene` clean. **Added / Removed:**
the images above. **Fixed / Changed:** none. **New findings:** none. **Not verified:** nothing to run — images
only. The main checkout now sits on `feat/inscription-restaurants` (the top of the PR stack).

---

## S-050 — 2026-11-25 — FEAT-022 part 3 (restaurants: four steps, decisions, changes after approval), version 0.28.0

**Our own commits** `72d155d` to `4bebbc5` on `feat/inscription-restaurants` (above PR #32), described in
`docs/features/FEAT-022-inscription-par-type-de-compte` (`review.md`, `progress.md`, `verification.md`,
`pr.md`). **Added:** the restaurant console guides a signed-up restaurant in four steps (map point stored in
PostGIS, hours and menu, logo and cover uploaded from the device, RCCM or NIF and ID photos, Mobile Money),
then « Envoyer pour validation »; steps locked during the review except the menu; « Demandes à vérifier »
opens and decides restaurants (approval re-checks the four steps); after an approval a new Mobile Money
number or paper waits in `application_changes`, accepted with the step-up code; staff payouts read the
approved number through a new port (`COURIER_PAYOUT_ACCOUNT_PORT`, no new module edge); « Mes gains » and
« Mes papiers » in the courier app; admin « Quartiers » page; new dependency `leaflet` 1.9.4 in
`apps/restaurant` (the customer site's version); no migration. **Fixed before any push (independent review,
round 1):** two new findings — `SEC-09` (an owner could get another restaurant's public photo deleted) and
`SEC-10` (a restaurant's staff member who registered a restaurant could reach the first one's papers) — plus
dishes counted that customers never see, and « Papiers » withdrawing the other field's waiting change;
round 2 (5 minor): the status frozen during the review, one restaurant per account also through
`POST /restaurants` and admin role grants (`grantRole` now refuses a restaurant role at a second
restaurant — a change to Bloc 9 role management); round 3: ready for PR, one note fixed (`70733f3`).
**Verified:** `verify --full` at `70733f3` (see
`verification.md`), 33 integration tests of the feature on a fresh database (plus the catalog and admin-role
suites, 88 in all), a browser run (28 checks). **Not verified:** the map's tiles (no network access in the
test browser), real e-mail delivery. `STOR-01`: restaurant photos now uploaded on the branch.
**Merge condition:** after PR #32, together with it.

---

## S-049 — 2026-11-24 — FEAT-024 (checked inputs) and FEAT-022 part 4 (sign-up screens), version 0.27.0

**Our own commits** `be136f8` to `5a3cf4a` on `feat/inscription-ecrans` (above PR #31), described in
`docs/features/FEAT-024-saisies-verifiees` and `docs/features/FEAT-022-inscription-par-type-de-compte`
(`review.md`, `progress.md`, `verification.md`, `pr.md`). **Added:** SMS login codes go only to a Chad
mobile (a foreign number is offered WhatsApp when in service, or the e-mail; a fixed line 22… is
refused), checked at the single SMS sending point; foreign numbers stay accepted for accounts; the number
of an account cannot be a fixed line; Mobile Money is a Chad mobile; person names are letters only;
« Vouliez-vous dire … ? » for a mistyped e-mail provider; « +235 » in front of every phone field (five
apps). Sign-up by account type on the site and in the customer app (customer, courier, restaurant),
welcome e-mail, footer links, « Pas encore de compte ? » on the team logins, a provisional terms page,
« Devenir livreur » / « Inscrire mon restaurant » in « Mon profil » (`POST /me/roles/*`). **Fixed:** a
malformed phone with a valid password crashed the registration schema (500 instead of 422, new finding
AUTH-03, fixed on the branch); an admin can no longer decide their own courier application (403).
**Verified:** `verify --full` at `83c65db` (no new failure, E2E unavailable), 25 integration tests of the
features on a fresh database, a browser run (30 checks). Independent review in three rounds, ready for
PR. **Not verified:** the customer app's new screens (no web build of `apps/mobile`); real e-mail
delivery. **Merge condition:** together with FEAT-022 part 3 only (user's decision).

---

## S-048 — 2026-11-24 — FEAT-022 parts 1-2 reviewed, corrected, version 0.26.0; PR #29 becomes 0.24.6

**Our own commits** `ad01d05` to the reports commit on `wip/feat-022-part1` (pushed as
`feat/inscription-par-type`), described in `docs/features/FEAT-022-inscription-par-type-de-compte`
(`review.md`, `progress.md`, `verification.md`). Independent review in two rounds. **Fixed:** a signed-up
restaurant's owner could publish it without DJAFAT (blocking; now 409 `RESTAURANT_NOT_APPROVED`); photo
uploads read a body only on their routes and for a valid access token; a full disk answers 507
`STORAGE_FULL` without a leftover file; JPEGs lose what phones append after the image and keep only their
orientation; same-name restaurant sign-ups no longer collide (rare residue noted); private photo links stay
out of the logs; a switch to a bicycle asks before deleting vehicle photos. **Changed:** the nightly backup
writes the photos archive under a temporary name and reports a missing volume; `restore-check.sh` requires
every photo the restored database refers to (OPS-02 note). **Verified:** `verify --full` on the final code
commit (see `verification.md`), 16 integration tests of the feature on a fresh database, a browser run (23
checks, 15 screenshots). **Not verified:** a real phone (camera, gallery); `restore-check.sh` on the server.
The first full run at `230d5eb` hit a pre-existing flaky assertion outside the feature (new finding TEST-06);
the repeated run is the one reported.

**Our merge** `262b8cf` on `ci/cheaper-runs` (PR #29): `main` merged in, version 0.24.6 (0.24.5 was taken
by PR #30); documentation and version only. GitHub still refuses to start any job (billing).

---

## S-047 — 2026-11-23 — `main` 0.24.5 (FEAT-020 live, MinIO re-checked); FEAT-022 part 2 (local branch)

**`main`, a teammate's commit** `93252b8` (kcerha), merged as PR #30 (`c6e5ac1`, by the repository owner),
documentation only (`docs/ROADMAP.md`, `package.json`). **Changed:** version 0.24.5; the roadmap says FEAT-020
runs on djafat.com with DJAFAT's real Gmail (`EMAIL_PROVIDER=smtp`, a real code received), and the MinIO image is
still refused on quay.io and Docker Hub (re-tested 2026-11-23). Evidence: CLAIM for both; for the e-mail, our own
registration request to `api.djafat.com` was accepted earlier the same day (LIVE) and the user confirmed the
mailbox receives it — the receipt itself was not seen by us. Statuses: T-611 done in production (above
evidence); OPS-01 note added. **Consequence:** PR #29 (`ci/cheaper-runs`) also carries 0.24.5 and must take
0.24.6 before its merge; PR #28 and the FEAT-022 branch need `main` merged in (roadmap journal, version line).

**Our own commits** `9b246ba` to `08c1ae3` on `wip/feat-022-part1` (not pushed), described in
`docs/features/FEAT-022-inscription-par-type-de-compte/progress.md` (part 2). **Added:** the courier's
application (`/couriers/me/application`: form, photos sent as the request body, submit with the missing items),
the admin queue « Demandes à vérifier » (both tabs, courier detail, approve or refuse with a reason, decision
e-mails, 5-minute photo links for admins only), the courier app's « Avant votre première course », the console
pages. **Fixed on the way:** `AllExceptionsFilter` dropped an `HttpException`'s `details`; Helmet's same-origin
resource policy hid API images from the consoles; console sub-pages sent full admins to the first entry (since
0.23.0); the courier app's `BigButton` never said « disabled » in a browser. STOR-01 partly addressed (private
photos; logos in part 3; product photos not planned). **Verified:** unit tests, 15 integration tests of
`account-onboarding.int.spec.ts` on a fresh database, a browser run (18 checks). **Not verified:** the full
`verify` (running), a real phone (camera, gallery), the independent review (running).

---

## S-046 — 2026-11-23 — FEAT-022 part 1: neighbourhoods, photos on disk, typed sign-up (local branch)

Our own commits `dd1187c` to `5d68967` on `wip/feat-022-part1` (not pushed). **Added:** migration 0041
(neighbourhoods, courier and restaurant applications, changes awaiting an admin — additive; existing couriers and
restaurants get an approved application); `packages/core` onboarding rules (vehicles, 18-year minimum, checklists,
place-name key); `GET /geo/neighbourhoods`, `/admin/neighbourhoods`; `FilesystemObjectStorage` behind
`ObjectStoragePort`, `GET /files/:key` (private files only through a 5-minute HMAC link), an `uploads` volume in
production, archived nightly; `POST /auth/register` typed (courier, restaurant) creating the courier or restaurant in
the account's transaction through `common/ports`. **Changed:** a courier whose application is not approved cannot go
online (409 `COURIER_NOT_APPROVED`); team-created couriers are unaffected. **Verified:** `verify:fast` all pass;
integration on a fresh database 129/129 (7 new). **Not verified:** a real upload over HTTP (the upload routes come in
part 2), the backup of the volume on the server. No new finding.

---

## S-045 — 2026-11-23 — FEAT-022 specs adjusted (docs only)

Short entry (our own docs commits `8484208`, the next one): SPEC-022-01 v2 — the restaurant console and the courier app
login screens open the matching sign-up form (the user: one scenario everywhere); SPEC-022-04 v2 — photo metadata
stripped without re-encoding; SPEC-022-02 and 08 v2 — a taken phone number is said openly, as FEAT-020 does. No code,
no new finding.

---

## S-044 — 2026-11-23 — FEAT-022 specs on `feat/inscription-par-type`; two branches followed

Short entry (our own docs commits): `8a37b2e` (intake of FEAT-022: every criterion mapped to the code; nothing stores
files yet — `ObjectStoragePort`'s adapter is a placeholder) and `b792d43` (nine specs, the user's decisions Q01 to Q06,
the brief in four slices). No code. Branches now followed: `origin/feat/equipe-connexion-email` (`1ce673a`, PR #28,
reviewed in S-043) and `origin/ci/cheaper-runs` (`d5c6500`, PR #29, reviewed in S-042 on that branch). No new
finding.

---

## S-043 — 2026-11-23 — FEAT-020 on `main`; FEAT-021 team login, reviewed twice (0.25.0)

Our own commits on `feat/equipe-connexion-email`, rebased onto `main` `038c723` (PR #27, FEAT-020). The rebase gave
new hashes to commits already read: `d63658f` is the docs commit of S-038, `049a695` its sync; S-042 lives on the
parallel branch `ci/cheaper-runs`. Read: `1f87e5c` and `7cf482a` (team login by e-mail and password in the admin
console, the restaurant console and the courier app, through `packages/sdk/src/team-login.ts`; production may start
with `SMS_PROVIDER=disabled` when `EMAIL_PROVIDER=smtp`; the SMS cut-over procedure), `6ca5b97` (the consoles'
side margin at 390 px, a defect already on `main`), `d830024` and `3e3bc0d` (two independent reviews corrected:
one role check for every way in, phone-code SDK methods, the pre-cut check FEAT-021-Q11), `ae07a59` and `2bf457c`
(screenshots), `6ffb0d4` (0.25.0), and the PR content. Verified: `verify --full` on a fresh database, no new failure
(e2e unavailable); the pre-cut query run read-only on the local database lists 13 seeded team accounts and none of
the 5 with an e-mail and a password. No new finding; `AUTH-01` unchanged (no real SMS sender), but login no longer
depends on it once SMS is switched off.

---

## S-042 — 2026-11-23 — PR #27 merged into `main`; cheaper CI on `ci/cheaper-runs` (0.24.5)

Our own commits. `origin/main` moved to `038c723`, the merge of PR #27 (FEAT-020, 0.24.4), merged without GitHub's
checks (S-041); the remote branch `feat/compte-email-password` is deleted. On the new branch `ci/cheaper-runs`:
`3f5d5ad` adds a `scope` job to the CI and Windows workflows (`scripts/pipeline/ci-scope.mjs`, 7 tests) — nothing
heavy on a draft pull request, only the format and spec checks when the whole pull request is documentation — and
Security now cancels a pull-request run replaced by a newer push. Verified locally: `pnpm check:pipeline` 78/78,
`verify:fast` all pass, the three workflows parse with the intended jobs. Not verified: a real GitHub run (no job
starts until the owner fixes billing). No new finding.

---

## S-041 — 2026-11-23 — PR #27 merged without GitHub's checks (0.24.4)

Short entry (our own docs commit `631b433`): version 0.24.4 records in `docs/ROADMAP.md` that PR #27 (FEAT-020) is
merged at the user's request although GitHub started none of its jobs — the owner account's Actions minutes are used
up. Evidence kept: the local full verify on `4a785d0`, hosted Linux, integration, audit and gitleaks green on
`379db20`, and the four test files changed since then re-run locally. Not verified: the Windows job, and CI on
`main`. No new code finding; `PROJECT_STATUS.md` and the backlog say CI must run again on `main`.

---

## S-040 — 2026-11-23 — FEAT-020: Windows CI timeouts (0.24.3)

Short entry (our own commit): on PR #27 the Windows runner timed out two tests that hash real passwords
(5 s limit); the four such test files get 30 s, no assertion changed. Linux, integration, audit and secret
scanning had passed. No new finding.

---

## S-039 — 2026-11-22 — FEAT-020: independent review, corrections, ready for PR

(S-038 belongs to the branch `feat/equipe-connexion-email`, not merged yet.)

|                 |                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| **Trigger**     | The user chose « Ship it now »: independent review, then pull request                                         |
| **Range**       | `origin/main` unchanged (`96a88d3`, fetched); our branch `feat/compte-email-password`, `44d0fa4` to `610ca13` |
| **Size**        | 3 commits: auth, web, admin (phone orders), core (trust rule), types, SDK, docs                               |
| **Evidence**    | RUN — `verify --full` on `4a785d0`: no new failure, e2e unavailable; review 3 « prêt pour PR »                |
| **Reviewed by** | Claude, in the session that wrote FEAT-020; three rounds of the `spec-reviewer` sub-agent                     |

### Fixed (on the branch, before any merge)

- An open redirect after login (a tab, a newline or `/..//` in `?redirect=`), measured by the reviewer.
- A phone order confirmed a number only typed at an e-mail sign-up and filed the caller's order in that
  account; it is now refused, 409 `PHONE_NOT_CONFIRMED` (user's decision FEAT-020-Q27).
- Registration, « Mot de passe oublié ? » and e-mail code login told whether an address had an account
  (lock, budget, delivery error, timing); they now behave the same for any address.
- Changing the e-mail of an account with a password asked nothing: it now asks the current password,
  alerts the old address and forgets remembered devices; its codes are bound to the account (Q28).

### Changed

- Cash on delivery: a verified e-mail counts like a confirmed number for trust level T1 (Q26).

### Not verified

- The production server (no access from here); the « Mon profil » screen was checked by screenshot only.

---

## S-038 — 2026-11-22 — three features confirmed by the user (FEAT-021 to FEAT-023)

Short entry (our own docs commit on `feat/equipe-connexion-email`): the user's requests of 2026-11-22, transcribed and
confirmed — team login by e-mail and password with SMS off (T-614), sign-up by account type with validation (T-615),
free WhatsApp login (T-616). No code yet; no new finding.

---

## S-037 — 2026-11-22 — our docs commit on the FEAT-020 branch (0.24.2)

Short entry (our own commit `d6481b8`, already described): the user received the registration code in DJAFAT's
Gmail inbox (Inbox, not spam), so SPEC-020-01-SC06 is proven locally (MANUAL, screenshot shown in the session, not
versioned); a bare `EMAIL_FROM` replaces the « DJAFAT » sender name, so `.env.example` and the local guide now say to
leave it empty. No new finding; no change on GitHub besides our branch.

---

## S-036 — 2026-11-22 — our docs fix on the FEAT-020 branch (0.24.1)

Short entry (our own commit, already described): the app password must be pasted without spaces or quoted;
first real Gmail send accepted (RUN). No new finding; no change on GitHub besides our branch.

---

## S-035 — 2026-11-21/22 — the collaborator's `fix/login-method-icons`; our FEAT-020 branch

|                 |                                                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**     | The user asked to pull the collaborator's work, then to build customer accounts (FEAT-020)                                              |
| **Range**       | `origin/main` unchanged since S-034 (`96a88d3`); new `origin/fix/login-method-icons` `628dce4`; our branch `feat/compte-email-password` |
| **Size**        | 0 new commits on GitHub; our change: auth, users, migration 0040, SDK, web, mobile, docs                                                |
| **Evidence**    | RUN — `git fetch -v` up to date; FEAT-020 checks in its `progress.md`; API-02 LIVE preflight                                            |
| **Reviewed by** | Claude, in the session that wrote FEAT-020                                                                                              |

### Added

- `origin/fix/login-method-icons` (kcerha, 2026-11-21, version 0.23.6, not merged, no pull request seen):
  `628dce4` replaces the emoji of the login method tabs (`apps/web/src/app/connexion/page.tsx`) by three
  inline SVG icons (no dependency); roadmap line and version. Reviewed from the diff (CODE); our FEAT-020
  replaces that page by a redirect, so the icons were moved into `components/account/ChannelIcons.tsx`
  and shown in the account screens' channel buttons (RUN: browser pass of 2026-11-22). Merging both
  branches conflicts on `connexion/page.tsx`, `docs/ROADMAP.md` and `package.json` (resolution in the
  FEAT-020 `pr.md`).
- FEAT-020 on its branch (see `history/CHANGELOG.md`); tasks T-611 to T-613.

### Removed

- none

### Fixed

- On the branch: [`API-02`](../FINDINGS.md#api-02) (CORS methods).

### Changed

- The branch's version is 0.24.0; it carries migration 0040, so a server or a local copy updated to it must run its
  migrations.

### New findings

- [`API-02`](../FINDINGS.md#api-02) — Broken, High, LIVE.

---

## S-034 — 2026-11-18 — pull requests #17 to #24 merged

|                 |                                                                             |
| --------------- | --------------------------------------------------------------------------- |
| **Trigger**     | Merges at the user's request ("merge the prs"), then `git fetch`            |
| **Range**       | `origin/main` `034123a..afaa7c2` — 8 merge commits, no content of their own |
| **Size**        | the content of #17 to #24, already reviewed in syncs S-025 to S-033         |
| **Evidence**    | RUN — checks read before each merge; `git diff ac0ccca afaa7c2` empty       |
| **Reviewed by** | Claude, in the session that merged them                                     |

### Added

- none (merges)

### Removed

- The eight merged branches, on GitHub and locally.

### Fixed

- On `main`: `TEST-05`, `ADM-01`, `ADM-02`, `ORD-01`, `PAY-04`, `ORD-02`, `ADM-03`, `SEC-02`, `OPS-05`.

### Changed

- `main` moves from 0.21.7 to 0.23.4; it now carries migration 0039 (refunds), so a server or a local copy
  updated to it must run its migrations (`install.sh` and `./local.sh update` do).

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `UNMERGED_BRANCHES.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT` (the `HEAD` and `origin/main` lines).

### Not verified

- Nothing new was run: the merged code is the code verified on the branches (identical tree).

### Marker

`HEAD` → this sync's version commit; `origin/main` → `afaa7c2`.

---

## S-033 — 2026-11-18 — live-server bootstrap without test accounts

|                 |                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request (next step agreed: SEC-02 + OPS-05)                   |
| **Range**       | `fix/live-bootstrap` (stacked on pull request #23)                                          |
| **Size**        | 1 commit: `apps/api/prisma` (split seed, guard, first-admin command), deploy compose, guide |
| **Evidence**    | RUN — fresh-database checks (37 assertions), integration suite 112/112, `verify:fast`       |
| **Reviewed by** | Claude, in the session that wrote the commit                                                |

### Added

- `prisma/reference-data.ts`, `prisma/seed-reference.ts`, `prisma/seed-guards.ts`, `prisma/create-super-admin.ts`;
  scripts `db:seed:reference`, `admin:create-super-admin`.

### Removed

- none (the reference part of `seed.ts` moved to `reference-data.ts`)

### Fixed

- `SEC-02`, `OPS-05` on the branch.

### Changed

- The deploy's `migrate` step runs the reference data in every mode; `seed.ts` refuses production without
  `SEED_DEMO=1`; the flat delivery fee setting moved from the fixtures to the reference data (same value).

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `UNMERGED_BRANCHES.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

- On the live demo server (no access); a test payment on a live-style database (needs a restaurant created
  through the console first).

### Marker

`HEAD` → this sync's version commit.

---

## S-032 — 2026-11-18 — pull requests #13 to #16 merged

|                 |                                                                             |
| --------------- | --------------------------------------------------------------------------- |
| **Trigger**     | Merges at the user's request ("yeah merge them"), then `git fetch`          |
| **Range**       | `origin/main` `96c36b9..034123a` — 4 merge commits, no content of their own |
| **Size**        | the content of #13 to #16, already reviewed in syncs S-021 to S-024         |
| **Evidence**    | RUN — checks read before each merge; `git diff ed35760 034123a` empty       |
| **Reviewed by** | Claude, in the session that merged them                                     |

### Added

- none (merges)

### Removed

- The branches `docs/audit-s021`, `fix/test-loopback`, `fix/env-init`, `fix/favicon-512` on GitHub.

### Fixed

- On `main`: `TEST-04` (#14), `DOC-03` (#15); the favicon item of `FE-06` (#16).

### Changed

- `main` moves from 0.21.3 to 0.21.7.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `UNMERGED_BRANCHES.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT` (both the `HEAD` and the `origin/main` lines).

### Not verified

- Nothing new was run: the merged code is the code verified on the branches (identical tree).

### Marker

`HEAD` → this sync's version commit; `origin/main` → `034123a`.

---

## S-031 — 2026-11-18 — tracking report of the day

|                 |                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------- |
| **Trigger**     | The user's request ("report on the changelog to track everything"), after a `git fetch`           |
| **Range**       | No new commit upstream: `origin/main` still `96c36b9`; our own report commit on `docs/audit-s031` |
| **Size**        | 1 commit, documentation only                                                                      |
| **Evidence**    | `git log origin/main..origin/fix/ops-monitoring` (20 commits); CI states read on GitHub           |
| **Reviewed by** | Claude, in the session that wrote the commit                                                      |

### Added

- The report entry at the top of `history/CHANGELOG.md`; `UNMERGED_BRANCHES.md` §2d (the open stack).

### Removed

- none

### Fixed

- none (no code)

### Changed

- `PROJECT_STATUS.md` points to the report and to the urgent `OPS-06`.

### New findings

- none

### Documents updated

`history/CHANGELOG.md`, `UNMERGED_BRANCHES.md`, `PROJECT_STATUS.md`, `history/LAST_REVIEWED_COMMIT`;
outside `docs_2/`: `docs/ROADMAP.md`.

### Not verified

- Nothing new was run; the report gathers what syncs S-021 to S-030 verified.

### Marker

`HEAD` → this sync's version commit.

---

## S-030 — 2026-11-18 — monitoring, tested restore, Oracle trial end, external accounts

|                 |                                                                                          |
| --------------- | ---------------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request ("fix those also")                                 |
| **Range**       | `fix/ops-monitoring` (stacked on pull request #21)                                       |
| **Size**        | 1 commit: `infra/deploy` (2 scripts, guide, env template), `docs/38`, `docs/39`, roadmap |
| **Evidence**    | RUN locally (restore drill, script tests); DOC (Oracle documentation, read 2026-11-18)   |
| **Reviewed by** | Claude, in the session that wrote the commit                                             |

### Added

- `infra/deploy/healthcheck.sh`, `infra/deploy/restore-check.sh`, `ALERT_NTFY_URL` in the generated
  `.env.prod`; `docs/38-exploitation-demo.md`, `docs/39-comptes-externes.md`.

### Removed

- none

### Fixed

- `OPS-02` partly (scripts present, tested locally, not installed on the server).

### Changed

- `infra/deploy/README.md`: Always Free is 2 OCPUs / 12 GB (was written 4 / 24); a monitoring section.

### New findings

- `OPS-06` (High): the demo server is paid by the trial credits and will be reclaimed at the end of the
  trial unless the account is upgraded.

### Documents updated

`FINDINGS.md` (index, counts, `OPS-02`, `OPS-06`, `AUTH-01`, `PAY-07`), `PROJECT_STATUS.md`,
`tasks/BACKLOG.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

- Anything on the live server (no access): its real shape, the trial end date, the scripts under cron.

### Marker

`HEAD` → this sync's version commit.

---

## S-029 — 2026-11-18 — admin console: MFA, step-up prompt, refunds and order cancel

|                 |                                                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request ("fix those also")                                                                           |
| **Range**       | `fix/admin-console-mfa` (stacked on pull request #20)                                                                              |
| **Size**        | 1 commit: admin console (layout, 2 new pages, orders, user page, step-up), API (MFA status, step-up on status changes), SDK, tests |
| **Evidence**    | RUN — unit tests, integration suite 112/112, console rendered in Chromium                                                          |
| **Reviewed by** | Claude, in the session that wrote the commit                                                                                       |

### Added

- `GET /v1/auth/mfa/status`; SDK `mfaStatus`/`mfaSetup`/`mfaVerify`; console pages `/admin/security`,
  `/admin/refunds`; `StepUpProvider`/`useStepUp`; order cancel button.

### Removed

- The unit test asserting `suspend`/`block`/`reactivate` are not step-up-gated (replaced, see Changed).

### Fixed

- `ADM-03` on the branch; `ADM-02` step-up part.

### Changed

- `suspend`/`block`/`reactivate` require a step-up; `finance` can log in to the console.

### New findings

- none (courier `suspend`/`reinstate` stay ungated: noted under `ADM-02`)

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

- A finance account in the browser; the step-up prompt on role and status changes (same code path as the
  order cancellation, rendered).

### Marker

`HEAD` → this sync's version commit.

---

## S-028 — 2026-11-18 — session renewal in the SDK and all five apps

|                 |                                                                              |
| --------------- | ---------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request ("fix those also")                     |
| **Range**       | `fix/token-refresh` (stacked on pull request #19)                            |
| **Size**        | 1 commit: SDK (`http.ts`, tests), session wiring and socket hooks in 5 apps  |
| **Evidence**    | RUN — SDK unit tests, `verify:fast`, live check against the API (4 s tokens) |
| **Reviewed by** | Claude, in the session that wrote the commit                                 |

### Added

- `ApiClientOptions.session` (`SessionRenewal`), `RenewedTokens`, `webLocksMutex`, `renewSession()` in the SDK;
  `updateTokens` / `updateStoredTokens` and renewal listeners in the apps.

### Removed

- `setApiAccessToken` in the Expo apps (replaced by `setApiSession`).

### Fixed

- `FE-02` on the branch (not yet merged).

### Changed

- Socket hooks read the token at each connection and renew after an expiry close.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

- The React hooks in a browser or on a device (the live check reproduces their logic in Node); two real
  browser tabs renewing at once.

### Marker

`HEAD` → this sync's version commit.

---

## S-027 — 2026-11-18 — order cancellation, automatic refunds, confirmation timeout

|                 |                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request ("fix those also")                                                                  |
| **Range**       | `fix/order-cancel-refund` (stacked on pull request #18)                                                                   |
| **Size**        | 1 commit: core, types, config, API (orders, payments, deliveries, ledger), worker, SDK, web, mobile, migration 0039, docs |
| **Evidence**    | RUN — unit tests, `verify:fast`, API integration suite 111/111, worker job against PostgreSQL                             |
| **Reviewed by** | Claude, in the session that wrote the commit                                                                              |

### Added

- Routes `POST /v1/orders/:id/cancel`, `POST /v1/admin/orders/:id/cancel`, `GET /v1/admin/refunds`,
  `POST /v1/admin/refunds/:id/complete`; `OrderRefundsService`; worker job `order-confirmation-timeout`;
  setting `order_confirmation_timeout_seconds` (900); migration `0039_refunds_for_ended_orders`; cancel
  buttons (web, mobile); `docs/37-annulations-remboursements.md`.

### Removed

- none

### Fixed

- `ORD-01`, `PAY-04`, `ORD-02` on the branch (not yet merged).

### Changed

- System transitions: order `placed → cancelled` (`confirmation_timeout`); delivery pre-pickup statuses →
  `cancelled` (`order_cancelled`). `refunds.requested_by` may be null (system refund).

### New findings

- none (limits listed in `docs/37` §6)

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

- The full chain worker → Redis stream → API in one run; the buttons in a browser or on a device; a real
  merchant-wallet refund.

### Marker

`HEAD` → this sync's version commit.

---

## S-026 — 2026-11-18 — finance can enrol MFA; staff hierarchy on account status

|                 |                                                                      |
| --------------- | -------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request ("fix those also")             |
| **Range**       | `fix/admin-roles` (stacked on pull request #17)                      |
| **Size**        | 1 commit: auth, users, admin controller, types, tests, version files |
| **Evidence**    | RUN — unit tests, `verify:fast`, API integration suite 103/103       |
| **Reviewed by** | Claude, in the session that wrote the commit                         |

### Added

- `MFA_ENROLLABLE_ROLES` in `@djafat/types`; a unit test that checks every step-up route against the MFA
  routes; six integration scenarios in `admin-rbac.int.spec.ts`.

### Removed

- none

### Fixed

- `ADM-01` on the branch (not yet merged); `ADM-02` partly (hierarchy, self-protection, session
  revocation; step-up still missing).

### Changed

- `/auth/refresh` refuses a suspended, blocked or deleted account (403 `ACCOUNT_INACTIVE`) and revokes
  its sessions. Suspend and block revoke every session of the target.

### New findings

- none (the refresh gap is recorded under `ADM-02`)

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md` (T-213, T-303), `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

- A refund of a real payment by a finance account, and a settlement; the admin console (no MFA screen
  yet, `ADM-03`).

### Marker

`HEAD` → this sync's version commit.

---

## S-025 — 2026-11-18 — the mobile type check honest again

|                 |                                                                                         |
| --------------- | --------------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request (the owner's area: pull request for their review) |
| **Range**       | `fix/mobile-typed-routes` (stacked on pull request #16)                                 |
| **Size**        | 1 commit: 5 mobile screens, `known-failures.json`, version files                        |
| **Evidence**    | RUN — type check with and without generated routes; both Expo builds                    |
| **Reviewed by** | Claude, in the session that wrote the commit                                            |

### Added

- none

### Removed

- The three entries of `known-failures.json` (`@djafat/mobile#typecheck`, and the stale
  `@djafat/mobile#build` and `@djafat/courier#build`).

### Fixed

- `TEST-05` on the branch (not yet merged).

### Changed

- Nine navigation calls in the mobile app use typed-route objects; login follows only an in-app
  `redirect`.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

- The navigation on a device.

### Marker

`HEAD` → this sync's version commit.

---

## S-024 — 2026-11-18 — lighter favicons

|                 |                                                 |
| --------------- | ----------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request           |
| **Range**       | `fix/favicon-512` (stacked on pull request #15) |
| **Size**        | 1 commit: 3 images, version files               |
| **Evidence**    | RUN — image size and dimensions; looked at      |
| **Reviewed by** | Claude, in the session that wrote the commit    |

### Added

- none

### Removed

- none

### Fixed

- `FE-06`: the favicons' weight (512 px, 44 KB each).

### Changed

- `apps/{web,admin,restaurant}/src/app/icon.png`: same image, resized.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

- The favicon in a browser tab (CI builds the apps).

### Marker

`HEAD` → this sync's version commit.

---

## S-023 — 2026-11-18 — real local secrets with `pnpm env:init`

|                 |                                                                                 |
| --------------- | ------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request                                           |
| **Range**       | `fix/env-init` (stacked on pull request #14)                                    |
| **Size**        | 1 commit: a script, its test, the root command, the guide, the Windows workflow |
| **Evidence**    | RUN — tooling tests; production boot with a generated `.env`                    |
| **Reviewed by** | Claude, in the session that wrote the commit                                    |

### Added

- `scripts/env-init.mjs` (`pnpm env:init`) and `scripts/pipeline/test/env-init.test.mjs`.

### Removed

- none

### Fixed

- `DOC-03` on the branch (not yet merged).

### Changed

- `docs/TRAVAILLER-EN-LOCAL.md` step 2 and the Windows workflow use `pnpm env:init` instead of copying
  `.env.example`.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

- A full delivery on a fresh clone; the Windows run (CI will do it).

### Marker

`HEAD` → this sync's version commit.

---

## S-022 — 2026-11-18 — the cause of `TEST-04`, and its fix

|                 |                                                              |
| --------------- | ------------------------------------------------------------ |
| **Trigger**     | Our own commit, at the user's request                        |
| **Range**       | `fix/test-loopback` (stacked on pull request #13)            |
| **Size**        | 1 commit: a test helper, 11 integration files, version files |
| **Evidence**    | RUN — reproduction script; 5 full integration runs           |
| **Reviewed by** | Claude, in the session that wrote the commit                 |

### Added

- `apps/api/test/listen-on-loopback.ts`: starts the test app on 127.0.0.1.

### Removed

- none

### Fixed

- `TEST-04` on the branch (verified locally; not yet merged).

### Changed

- All 11 integration files start their app through the helper; the two realtime files listen on
  127.0.0.1.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

- 20 consecutive runs (5 done); CI on Linux was never affected.

### Marker

`HEAD` → this sync's version commit.

---

## S-021 — 2026-11-18 — the open Critical and High findings re-checked

|                 |                                                                            |
| --------------- | -------------------------------------------------------------------------- |
| **Trigger**     | The user asked for a re-check of the open findings against today's `main`  |
| **Range**       | no new commit; `main` at `8ceb437`                                         |
| **Size**        | 21 findings (3 Critical, 18 High)                                          |
| **Evidence**    | RUN where the Verify step could run here (audit, CI, demo); CODE otherwise |
| **Reviewed by** | Claude, in the audit session                                               |

### Added

- none

### Removed

- none

### Fixed

- none fully. Partly addressed since the audit: `AUTH-01` (code ready, waits for an SMS provider
  account), `MOB-01` (bundles; no device run), `PAY-06` (courier payouts), `PAY-07` (manual merchant
  wallets), `TEST-02` (SQL tested in CI), `OPS-02` (deployed with backups), `GOV-01` (only the
  owner's old branch left).

### Changed

- Statuses of the seven above; a dated re-check note on all 21.
- Unchanged after re-check: `PAY-04`, `ORD-01`, `ORD-02`, `FE-02`, `ARCH-01`, `OPS-01`, `SEC-02`,
  `ADM-01`, `ADM-02`, `ADM-03`, `DLV-01`, `COUR-01`, `OPS-05`, `DEP-01` (37 advisories, 1 critical).

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

Device steps (`MOB-01`, `COUR-01`), a real SMS handset (`AUTH-01`), a clean-machine install
(`OPS-01`), payouts and payments run end to end (`PAY-06`, `PAY-07`): code read only.

### Marker

`HEAD` → this sync's version commit.

---

## S-020 — 2026-11-18 — the owner's pull request #12: logo, favicons, `picomatch` baseline

|                 |                                                                           |
| --------------- | ------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, at the user's prompt, after a fetch                      |
| **Range**       | `origin/main` `57120ed..8ceb437`                                          |
| **Size**        | 3 commits by `kcerha` and the merge of #12; 7 files                       |
| **Evidence**    | RUN — CI and Security on `8ceb437`, `pnpm audit --prod`; CODE — the diffs |
| **Reviewed by** | Claude, in the audit session                                              |

### Added

- Favicons: `apps/web`, `apps/admin`, `apps/restaurant` get `src/app/icon.png` (the 2048 px « D » icon,
  521 KB each).

### Removed

- The arrowhead at the end of the logo's curve (`djafat/logo.png`), judged too close to Amazon's
  trademarked smile-arrow. The branch `fix/logo-arrowhead-and-favicons`, deleted after its merge.

### Fixed

- `FE-06`, favicon part (CODE; not checked in a browser).

### Changed

- `DEP-01`: one more baseline entry, `GHSA-fc5q-39xc-vjpf|picomatch` (high, through Expo's CLI, no
  patched version published). Version 0.21.2 on `main`; our #11 renumbered 0.21.3.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `UNMERGED_BRANCHES.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

The favicons and the edited logo in a browser.

### Marker

`origin/main` → `8ceb437`; `HEAD` → this sync's version commit.

---

## S-019 — 2026-11-17 — the owner's pull request #8 merged into `main`

|                 |                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, after a fetch                                                                 |
| **Range**       | `origin/main` `29d3d04..57120ed`                                                               |
| **Size**        | `7d2c5a2` (merge by `kcerha`, roadmap journal only) and the merge of #8 (no change of its own) |
| **Evidence**    | RUN — CI and Security on `57120ed`; CODE — combined diffs                                      |
| **Reviewed by** | Claude, in the audit session                                                                   |

### Added

- On `main`: the greeting (`<Greeting>` in `@djafat/ui`, the four apps), Windows quoting of every
  argument in `scripts/pipeline`, the roadmap updates (demo online, Tigo Cash and Moov Money in demo,
  the "100 % API" list), and `@djafat/mobile#typecheck` in `known-failures.json`. DJAFAT 0.21.0.

### Removed

- The branch `feat/welcome-greeting`, deleted after its merge.

### Fixed

- none

### Changed

- `TEST-05` applies to `main` now; evidence CODE.
- Our S-018 entry is renumbered 0.21.1 together with this one (pushed first as 0.20.17).

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `UNMERGED_BRANCHES.md`,
`history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The greeting in a browser.

### Marker

`origin/main` → `57120ed`; the line of `feat/welcome-greeting` removed; `HEAD` → this sync's
version commit.

---

## S-018 — 2026-11-17 — pull requests #9 and #10 on `main`; #8 brings in `main` again

|                 |                                                                                          |
| --------------- | ---------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, after the merges and a fetch                                            |
| **Range**       | `origin/main` `75db772..29d3d04`; `origin/feat/welcome-greeting` `6198a89..7cfeaa6`      |
| **Size**        | 2 merges on `main` (no changes of their own); 1 merge by `kcerha` (roadmap journal only) |
| **Evidence**    | RUN — the checks of #9 and #10; CODE — combined diffs                                    |
| **Reviewed by** | Claude, in the audit session                                                             |

### Added

- On `main`: the audit update (#9, 0.20.12–0.20.13) and the brand files (#10, 0.20.14–0.20.16).

### Removed

- The branches `docs/audit-s013` and `chore/brand-assets`, deleted after their merges.

### Fixed

- none

### Changed

- `feat/welcome-greeting` brings in `main` up to #9 (`7cfeaa6`); it conflicts again with `main`
  on the version and the journal until it brings in #10.

### New findings

- none

### Documents updated

`PROJECT_STATUS.md`, `UNMERGED_BRANCHES.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

- Pull request #8's checks.

### Marker

`origin/main` → `29d3d04`; `origin/feat/welcome-greeting` → `7cfeaa6`; the line of
`chore/brand-assets` removed; `HEAD` → this sync's version commit.

---

## S-017 — 2026-11-17 — the logo file renamed

|                 |                                                                     |
| --------------- | ------------------------------------------------------------------- |
| **Trigger**     | Our own commit, at the user's request                               |
| **Range**       | `chore/brand-assets` (pull request #10), one commit after `3d2a55d` |
| **Size**        | 1 rename, version files                                             |
| **Evidence**    | CODE — same file content under the new name                         |
| **Reviewed by** | Claude, in the session that wrote the commit                        |

### Added

- none

### Removed

- none

### Fixed

- none

### Changed

- `djafat/ogo.png` renamed `djafat/logo.png` (version 0.20.16); S-016 names the file as it was then.

### New findings

- none

### Documents updated

`PROJECT_STATUS.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

- nothing

### Marker

`HEAD` and `origin/chore/brand-assets` → this sync's version commit.

---

## S-016 — 2026-11-17 — the owner's branch brings in `main`; our brand assets

|                 |                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, after a fetch and our own push                                                |
| **Range**       | `origin/feat/welcome-greeting` `cabf058..6198a89`; `origin/chore/brand-assets` (new) `155b946` |
| **Size**        | 1 merge by `kcerha` (38 files from `main`); 1 commit of ours (10 images, version files)        |
| **Evidence**    | CODE — combined diff of the merge; our commit's content                                        |
| **Reviewed by** | Claude, in the audit session                                                                   |

### Added

- `155b946` (0.20.14, pull request #10): brand files in `djafat/` (`ogo.png`, four "D" icons,
  `posters/1-5.png`).

### Removed

- none

### Fixed

- none

### Changed

- `feat/welcome-greeting` now contains `main`; the merge resolves only the roadmap journal and keeps
  0.21.0. Pull request #8 mergeable; merge it after #9 and #10.

### New findings

- none

### Documents updated

`PROJECT_STATUS.md`, `UNMERGED_BRANCHES.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

Pull request #8's checks (still running at sync time).

### Marker

`origin/feat/welcome-greeting` → `6198a89`; new line `origin/chore/brand-assets` → this sync's
version commit; `HEAD` → the same.

---

## S-015 — 2026-11-17 — `main` green after the merges; a correction on shutdown

|                 |                                                                                       |
| --------------- | ------------------------------------------------------------------------------------- |
| **Trigger**     | The end of the day's work: hosted runs on `main` finished; the user's local run moved |
| **Range**       | no new commit on GitHub besides ours                                                  |
| **Size**        | —                                                                                     |
| **Evidence**    | RUN — hosted CI and Security on `main`; HTTP checks on the local run                  |
| **Reviewed by** | Claude, in the audit session                                                          |

### Added

- none

### Removed

- none

### Fixed

- none

### Changed

- S-013's "not verified" is now verified: CI and Security green on `main` at `75db772`.
- The user's local run follows `main` (0.20.11): migration 0038 applied, seed re-run, six apps up;
  `/v1/ready` 200, 413 on a 2 MB body, Helmet headers, phone login, `/v1/me` 200, no API log error.
- Correction to S-012: NestJS 10 is not immune to a shutdown hang either (an old process ignored
  SIGTERM for 10 s); note on `OPS-02`.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The cause of the old process's hang; the pull request #9 merge itself (after this entry).

### Marker

`HEAD` → this sync's version commit; the other lines unchanged.

---

## S-014 — 2026-11-17 — the owner's new branch `feat/welcome-greeting`

|                 |                                                    |
| --------------- | -------------------------------------------------- |
| **Trigger**     | The shared hook, after a fetch (new remote branch) |
| **Range**       | `origin/feat/welcome-greeting` `e82eb80..cabf058`  |
| **Size**        | 1 commit by `kcerha`, 13 files                     |
| **Evidence**    | BRANCH; one RUN (mobile typecheck on `main`)       |
| **Reviewed by** | Claude, in the audit session                       |

### Added

- `<Greeting>` (`@djafat/ui`) on the client home page (signed in), the restaurant board, the admin
  dashboard and the courier home; Windows quoting of every argument in `scripts/pipeline`; the
  mobile typecheck recorded as a known failure; roadmap: demo online, Tigo Cash and Moov Money
  active in demo with fictitious merchant numbers, a "100 % API" checklist; version 0.21.0.

### Removed

- none

### Fixed

- none of the findings (the admin import fixes a break the same commit introduced)

### Changed

- `DOC-02`, `OPS-01`, `OPS-02`: notes on the roadmap's claims (see `FINDINGS.md`).

### New findings

- `TEST-05` (Low, BRANCH): `@djafat/mobile#typecheck` silenced through `known-failures.json`; it
  passes on `main` and in CI, and fails only where Expo generated its typed routes.

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `UNMERGED_BRANCHES.md`,
`history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The greeting in a browser; the branch's builds and checks (it has no pull request yet); the MinIO
and trial-server claims.

### Marker

New line `origin/feat/welcome-greeting` → `cabf058`.

---

## S-013 — 2026-11-17 — pull requests #2, #3, #4 and #7 merged into `main`

|                 |                                                                                     |
| --------------- | ----------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, after the merges (made at the user's request)                      |
| **Range**       | `origin/main` `9058e33..75db772`                                                    |
| **Size**        | 4 merge commits, none with changes of its own                                       |
| **Evidence**    | RUN — the checks of each pull request; `main`'s tree equals the verified head of #7 |
| **Reviewed by** | Claude, in the audit session                                                        |

### Added

- On `main`: the audit (`docs_2/`, pull request #2), Next.js 15.5.29 (#3), the five fixes (#4) and
  NestJS 11 / Fastify 5 (#7). DJAFAT 0.20.11.

### Removed

- The branches `docs/audit-sync`, `fix/next-15.5`, `fix/audit-blockers` and
  `fix/api-nest11-fastify5`, deleted after their merges.

### Fixed

- Resolved on `main`: `PAY-01`, `PAY-03`, `SEC-01` (production), `FE-03`, `PAY-05`.

### Changed

- `DEP-01`: the `next` and API parts are on `main`; left: the Expo tool chain, `postcss`, `zod`.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `tasks/COMPLETED_TASKS.md`,
`UNMERGED_BRANCHES.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

`main`'s own CI and Security runs on `75db772` were still running when this entry was written.

### Marker

`origin/main` → `75db772`; the lines of the four deleted branches removed; `HEAD` → this sync's
version commit.

---

## S-012 — 2026-11-17 — the API on NestJS 11 and Fastify 5

|                 |                                                                                       |
| --------------- | ------------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit, before its push                                                       |
| **Range**       | `fix/api-nest11-fastify5` `a017f48..862ad24` (new branch, stacked on pull request #4) |
| **Size**        | 1 commit, ours, 8 files                                                               |
| **Evidence**    | BRANCH + RUN                                                                          |
| **Reviewed by** | Claude, in the session that wrote the commit                                          |

### Added

- `862ad24` (0.20.11): NestJS 11.2.10 and Fastify 5.12.8 in the API with their plugins; Prisma's
  disconnect bounded to 2 s on shutdown (three unit tests); `typescript` 5.7.3 declared by the lint
  package; 36 obsolete entries removed from the audit baseline.

### Removed

- none

### Fixed

- On the new branch, not on `main`: the API part of `DEP-01` (no advisory left in the API's stack);
  the 413 case of `API-01`.
- Found and fixed there: NestJS 11 calls Prisma's disconnect last on shutdown, and Prisma 6.2's
  `$disconnect()` never settles a moment after SIGTERM, so the API kept serving after SIGTERM.
  Reproduced outside NestJS (at once it returns, 300 ms later it hangs). `main` (NestJS 10) calls it
  first and is not affected.

### Changed

- `TEST-04`: a third failure of the same shape (`GET /v1/restaurants?search=` → 404, never logged by
  the API); likely cause recorded (port collisions with 127.0.0.1-only listeners on macOS).

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `UNMERGED_BRANCHES.md`,
`history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The hosted checks of the new branch (still to come); the `TEST-04` cause; a browser run against the
upgraded API.

### Marker

New line `origin/fix/api-nest11-fastify5` → `862ad24`; the other lines unchanged.

---

## S-011 — 2026-11-17 — `PAY-01` fixed on #4; new `TEST-04`

|                 |                                                |
| --------------- | ---------------------------------------------- |
| **Trigger**     | The shared hook, after our own push            |
| **Range**       | `origin/fix/audit-blockers` `2319186..a017f48` |
| **Size**        | 1 commit, ours, 7 files                        |
| **Evidence**    | BRANCH + RUN                                   |
| **Reviewed by** | Claude, in the session that wrote the commit   |

### Added

- `a017f48` (0.20.10): payment creation refuses a provider the payment screen would not list for the
  order (`409 PAYMENT_METHOD_UNAVAILABLE`) and stores the provider's own method. The unit test
  harness starts from an enabled configuration and filters configs as Prisma does. New tests:
  `payments-provider-enablement.spec.ts` (14), `payment-enablement.int.spec.ts` (2).
  `docs/24-bloc-5-payment.md` says the rule now covers creation.

### Removed

- none

### Fixed

- On `fix/audit-blockers` (pull request #4), not on `main`: `PAY-01`, verified there.

### Changed

- none

### New findings

- `TEST-04` (Medium, RUN): the integration suite failed intermittently in 2 of 9 local runs of pull
  request #4 (a 30 s hang in `POST /v1/orders`; a pickup 404 after a successful accept, then an
  order 404). Not reproduced in 4 instrumented runs; 4 of 4 runs without pull request #4 passed.

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `UNMERGED_BRANCHES.md`,
`history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The cause of `TEST-04`. The hosted checks of `a017f48` were still to come.

### Marker

`fix/audit-blockers` → `a017f48`; the other lines unchanged.

---

## S-010 — 2026-11-17 — our stack renumbered on `main`; `PAY-05` fixed on #4

|                 |                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, after our own pushes                                                     |
| **Range**       | `origin/fix/next-15.5` `69cd859..c715ae2`; `origin/fix/audit-blockers` `aa0d58d..2319186` |
| **Size**        | 5 commits, all ours: 3 merges, 2 version commits, 1 fix                                   |
| **Evidence**    | BRANCH + RUN — each push verified locally first; hosted checks not read in this entry     |
| **Reviewed by** | Claude, in the session that wrote the commits                                             |

### Added

- `2319186` (0.20.9): the payment webhook checks the signature before writing its idempotency row;
  a rejected request leaves nothing (`PAY-05`). New integration test `webhook-forgery.int.spec.ts`;
  three unit tests from the owner's `6cf7c9b`. `docs/24-bloc-5-payment.md` updated to match.
- Re-stack merges: `c1abcba` (`main` into #2), `0c61784` (#2 into #3), `7452ec4` (#3 into #4).
  They resolve only `package.json` and `docs/ROADMAP.md`; `pnpm-lock.yaml` merged without conflict
  on #3 and passes `pnpm install --frozen-lockfile`.
- Version commits `d366f12` (#2, 0.20.4) and `c715ae2` (#3, 0.20.5).

### Removed

- none

### Fixed

- On `fix/audit-blockers` (pull request #4), not on `main`: `PAY-05`, verified there.

### Changed

- Our versions renumbered, same commits: #2 0.20.2 → 0.20.4; #3 0.20.3 → 0.20.5; #4's `PAY-03`
  0.20.4 → 0.20.6, `FE-03` 0.20.5 → 0.20.7, `SEC-01` 0.20.6 → 0.20.8.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `UNMERGED_BRANCHES.md`,
`history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The hosted checks of the three pushes were still to come when this entry was written.

### Marker

`fix/next-15.5` → `c715ae2`; `fix/audit-blockers` → `2319186`; the other lines unchanged.

---

## S-009 — 2026-11-17 — pull requests #5 and #6 merged into `main`; the demo is online

|                 |                                                                                       |
| --------------- | ------------------------------------------------------------------------------------- |
| **Trigger**     | A fetch at the user's prompt, three days after S-008                                  |
| **Range**       | `origin/main` `46d8cae..9058e33` (also `origin/claude/compassionate-franklin-k23vcj`) |
| **Size**        | 5 commits: `07f2539`, `c804526` and 3 merges; 16 files outside `docs_2/`              |
| **Evidence**    | CODE for the commits; LIVE for the demo's addresses (HTTP status only)                |
| **Reviewed by** | Claude, in the audit session                                                          |

### Added

- `07f2539` (0.20.2, pull request #5, by `kcerha` with Claude Sonnet 5): the SDK binds `fetch`
  to the global object; the web and restaurant login pages show the real cause of a failure;
  `babel-preset-expo` declared in both Expo apps; the worker logs an idle database client's error
  instead of crashing; the pipeline scripts quote Windows paths containing spaces; a
  troubleshooting section in `docs/TRAVAILLER-EN-LOCAL.md` (login codes, stale bundles, courier
  positions older than 120 s, mobile money needing both enablement flags, the courier web app's
  port in `API_CORS_ORIGINS`). It says nothing about the placeholder secrets (`DOC-03` stays open).
- `c804526` (0.20.3, pull request #6, commit author "Claude"): the seed asks `placehold.co` for
  PNG; migration 0038 rewrites the stored `placehold.co` addresses (only those, idempotent); the
  roadmap records the demo online since 2026-11-16.
- Merges by `aliabbasaleh`: `e82eb80` and `9058e33` add nothing of their own; `b9a6d8c` only
  renumbers the version (0.20.2 → 0.20.3) in `package.json` and `docs/ROADMAP.md`.

### Removed

- The branch `fix/browser-fetch-and-local-dev`, deleted after its merge.

### Fixed

- `FE-05` on `main` (`c804526`): fix present, unverified by us.

### Changed

- `OPS-02`: the one-server stack is deployed (five addresses answer HTTP 200); monitoring,
  alerting and a restore drill are still not reported. Partly addressed.
- `MOB-01`: `babel-preset-expo` declared in both Expo apps (fix present, unverified).
- `SEC-02`: the live demo runs the seed with its known super-admin number; the codes only reach a
  server-local inbox (CODE).
- `SDK-01`: unchanged. The commit says no browser could reach the API with the previous version;
  our browser runs on that version did (S-006, 2026-11-14).
- Our pull requests #2 to #4 now conflict with `main` on the version: 0.20.2 and 0.20.3 are taken.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `UNMERGED_BRANCHES.md`,
`history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The commits were read, not run. Of the demo, only the HTTP status of five addresses was checked.
Migration 0038's pattern was checked against the old seed's addresses only.

### Marker

`origin/main` and the collaborator's branch → `9058e33`; `HEAD` → `d366f12`, the version commit that
brings `main` into pull request #2 (0.20.4, renumbered from 0.20.2); the other lines unchanged.

---

## S-008 — 2026-11-14 — our own fixes on pull requests #3 and #4

|                 |                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, at the user's prompt, after our own pushes                               |
| **Range**       | `origin/fix/next-15.5` `5122fd6..69cd859`; `origin/fix/audit-blockers` `f0cbb09..aa0d58d` |
| **Size**        | 6 commits, all ours: 2 stacking merges, 4 version commits (0.20.3 to 0.20.6), 19 files    |
| **Evidence**    | BRANCH + RUN — each fix run locally before its push; hosted checks as listed below        |
| **Reviewed by** | Claude, in the session that wrote the commits                                             |

### Added

- `70cfd3b` (0.20.5): the customer sees the delivery code on the site and in the app (`FE-03`).
- `aa0d58d` (0.20.6): production refuses placeholder, short, reused or malformed secrets
  (`SEC-01`); development starts and lists them.
- `69cd859` (0.20.3) and `8e59bd4` (0.20.4): the version commits of the `next` upgrade
  (`5122fd6`) and of the refund fix (`f0cbb09`), both reviewed in S-007.
- `6b13d96` (`main` and #2 into #3) and `ab92c1a` (#3 into #4): stacking merges; their combined
  diff is empty, so they add nothing of their own.

### Removed

- none

### Fixed

- On `fix/audit-blockers` (pull request #4), not on `main`: `PAY-03`, `FE-03`, `SEC-01`
  (production only), each verified there. All three stay Open until the pull request is merged.

### Changed

- Corrected an S-007 mistake: the refund fix's status had been written on T-102 (`PAY-01`)
  instead of T-103 (`PAY-03`). T-102 is back to Not started.
- `DEP-01`: pull request #3's baseline drops the 38 `next` entries (115 → 77), counted in both files.

### New findings

- `DOC-03` (Medium, CODE): the local guide keeps the five placeholder secrets of `.env.example`.
  With the placeholder delivery-code key, pickup moves the delivery on its way and then fails, so
  no local delivery can be completed. Found while writing the `SEC-01` fix.

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `UNMERGED_BRANCHES.md`,
`history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

On `aa0d58d`, the hosted lint/typecheck/test/build job was still running at sync time (Windows,
Security and the integration job had passed). The mobile delivery-code screen was not run on a
device. `DOC-03` was read in the code and its key length computed; the failing pickup was not run.

### Marker

`fix/next-15.5` → `69cd859`; `fix/audit-blockers` → `aa0d58d`; `HEAD` → `aee9650`; the other
lines unchanged.

---

## S-007 — 2026-11-14 — pull request #1 merged into `main`; four commits on the owner's branch

|                 |                                                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook at the user's prompt, after the editor fetched                                                       |
| **Range**       | `origin/main` `d1439c6..46d8cae`; `origin/fix/payment-reliability-backlog` `a68934d..92e8d52`; our own pull requests |
| **Size**        | `main`: 3 commits after `4c756e0`, then the merge; the owner's branch: 4 commits, 12 files                           |
| **Evidence**    | RUN — hosted runs on `main`; BRANCH for the owner's commits                                                          |
| **Reviewed by** | Claude, in the audit session                                                                                         |

### Added

- On `main`: pull request #1, merged by the owner on 2026-11-13 as `46d8cae` ("DJAFAT 0.20.1"), with
  three commits not yet reviewed. `b2f498b` adds a Windows workflow (install, unit tests, builds,
  courier web export, customer site started; no Docker on Windows runners). `9072943` makes `main`
  the reference branch in the guides and adds a branch rule to `CLAUDE.md`: work on a branch, open a
  pull request to `main`, merge only when the Linux and Windows checks are green. `c0487a2` waits up
  to 5 s for the order to be placed after the payment webhook (a flaky test).
- On `fix/payment-reliability-backlog`: `1600bdb`, `0d60445`, `cb84077`, `92e8d52` (see
  `UNMERGED_BRANCHES.md` §2).

### Removed

- none

### Fixed

- Resolved on `main`: `SDK-01`, `FE-01` (cash), `PAY-02`, `TEST-01` (verified in S-006 on
  `4c756e0`; the merge adds only CI, documentation and test changes), and `CI-01` (CI and Security
  green on the push of `46d8cae`).
- On the owner's branch only: `FE-05` (PNG seed images).

### Changed

- Our pull requests: #2 re-based on `main` (version 0.20.2); #3 and `fix/audit-blockers` follow.

### New findings

- none

### Documents updated

`FINDINGS.md`, `PROJECT_STATUS.md`, `tasks/BACKLOG.md`, `tasks/COMPLETED_TASKS.md`,
`UNMERGED_BRANCHES.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The owner's four commits were read, not run. The Windows workflow has not yet run on one of our
pull requests.

### Marker

`origin/main` and the collaborator's branch → `46d8cae`; owner's branch → `92e8d52`;
`fix/next-15.5` → `5122fd6`; `fix/audit-blockers` → `f0cbb09`; `HEAD` → this sync's version
commit.

---

## S-006 — 2026-11-13 — one commit on pull request #1, and the branch run end to end

|                 |                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook after a fetch; the user asked to run the newest code locally                               |
| **Range**       | `origin/claude/compassionate-franklin-k23vcj` `804176f..4c756e0`: 1 new commit, 2026-11-12 11:46, "Claude" |
| **Size**        | 3 files: `apps/api/test/walking-skeleton.int.spec.ts`, `docs/ROADMAP.md`, `package.json` (0.19.3)          |
| **Evidence**    | RUN — hosted run 43212219986; the branch run locally, browser journey without workaround, SQL checks       |
| **Reviewed by** | Claude, in the audit session                                                                               |

### Added

- none in the application; the walking-skeleton integration test now follows the current delivery
  flow (courier online, offer, accept, pickup, delivery with the customer's code).

### Removed

- From that test: the removed `POST /deliveries` assignment flow.

### Fixed

- Verified on the branch, by running it (not on `main`): `SDK-01` (browser login in all four web
  apps), `FE-01` (cash payment step), `PAY-02` (a cash order is placed, delivered and settled; ledger
  balanced). `MOB-01`: the courier web export runs end to end.
- `TEST-01`, on the branch: the hosted `integration` job passes.

### Changed

- `docs/ROADMAP.md` and the root version (0.19.3), per the branch's versioning rule.

### New findings

- none. `FE-03` is confirmed still open on the branch: no screen shows the delivery code, although
  `GET /v1/deliveries/:id/code` serves it.

### Documents updated

`FINDINGS.md`, `tasks/BACKLOG.md`, `PROJECT_STATUS.md`, `UNMERGED_BRANCHES.md`,
`TESTING_AND_QUALITY_ASSURANCE.md`, `DEPLOYMENT_AND_ENVIRONMENT.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

The 93/93 local integration result the commit reports (the hosted run passed). Payment methods
other than cash, WhatsApp and e-mail login, native mobile builds, a server deployment.

### Marker

`origin/claude/compassionate-franklin-k23vcj`: `804176f` → `4c756e0`. Other lines unchanged.

---

## S-005 — 2026-11-12 — two commits on pull request #3 from another session

|                 |                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**     | The shared hook, after the editor fetched `origin/fix/next-15.5`                                                                 |
| **Range**       | `origin/fix/next-15.5` `480ec14..6cbbad4`: 2 commits, 2026-11-12 05:43–05:45, by another Claude session as the repository's user |
| **Size**        | 3 files: `apps/courier/metro.config.js`, `apps/mobile/metro.config.js`, `.github/workflows/ci.yml`; +14 / −2                     |
| **Evidence**    | RUN — hosted pipeline run 43156964436 on pull request #3; merge tests                                                            |
| **Reviewed by** | Claude, in the audit session                                                                                                     |

### Added

- CI, `integration` job: "Build workspace packages used by the API" before the migrations
  (`6cbbad4`), the same step as pull request #1's.

### Removed

- `config.resolver.disableHierarchicalLookup = true` in both Expo apps' `metro.config.js`
  (`c616695`, the same lines as pull request #1's `a972a35`).

### Fixed

- `MOB-01`, on the branch only: the hosted `check` job passes every step, Build included, so both
  Expo apps export. Not run on a device.
- `CI-01`, in part, on the branch: `integration` no longer stops at Seed; it now fails at
  Integration tests (`TEST-01`).

### Changed

- Merge with pull request #1: `.github/workflows/ci.yml` now conflicts as well. Both add the build
  step, and #1 adds a throwaway-secrets step next to it; take #1's file.

### New findings

- none

### Documents updated

`FINDINGS.md`, `tasks/BACKLOG.md`, `PROJECT_STATUS.md`, `DEPLOYMENT_AND_ENVIRONMENT.md`,
`UNMERGED_BRANCHES.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

The Expo apps on a device or simulator. The commits' own local checks (`CI=true pnpm build`, the
seed without a database) were not re-run here; the hosted run covers the build.

### Marker

`origin/fix/next-15.5`: `480ec14` → `6cbbad4`. Other lines unchanged.

---

## S-004 — 2026-11-12 — our own branch: `next` upgraded to 15.5.29 (pull request #3)

|                 |                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Trigger**     | The user asked for the upgrade and a check that nothing breaks; the shared hook then reported the new branch       |
| **Range**       | `origin/fix/next-15.5` `d1439c6..480ec14`: 2 commits (the repository's user, with Claude)                          |
| **Size**        | 10 files: four `package.json`, `pnpm-lock.yaml`, three `next-env.d.ts`, `apps/web/next.config.mjs`, `security.yml` |
| **Evidence**    | RUN — local checks, a before/after browser comparison, hosted pipeline runs on pull request #3                     |
| **Reviewed by** | Claude, in the audit session                                                                                       |

### Added

- Branch `fix/next-15.5` and pull request #3 against `main`.
- On that branch, in `security.yml`: the gitleaks token and permissions, the lines of pull
  requests #1 and #2.

### Removed

- From the lockfile: `next` 15.1.3 and its tree; `busboy`, `streamsearch` and `@swc/counter`, which
  `next` 15.5 no longer uses.

### Fixed

- `DEP-01`, the `next` part, on the branch only: the hosted audit of pull request #3 (run 43154080538) lists no `next` advisory. The status stays Open: `main` keeps 15.1.3 until the
  merge, and 3 critical and 51 high advisories remain in other packages.

### Changed

- `next` 15.5.29 in `apps/web`, `apps/admin`, `apps/restaurant` and `packages/ui`; `sharp` 0.35.5
  under it.
- `apps/web/next.config.mjs`: `typedRoutes` at the top level, as 15.5 asks.
- `next-env.d.ts` (three apps): one added reference to `.next/types/routes.d.ts`, written by
  `next build`.

### New findings

- `CI-03` (Low, RUN): the pre-commit hook cannot run ESLint on `main`. Seen when committing
  `5d36c6a`, which then went through the full hook with the workspace's ESLint on `PATH`.
- `FE-07` (Low, RUN): typed routes are configured but never checked; a deliberately wrong link
  built without error.

### Documents updated

`FINDINGS.md`, `tasks/BACKLOG.md`, `tasks/PRIORITY_TASKS.md`, `PROJECT_STATUS.md`,
`SECURITY_AUDIT.md`, `TESTING_AND_QUALITY_ASSURANCE.md`, `DEPLOYMENT_AND_ENVIRONMENT.md`,
`APPLICATION_INVENTORY.md`, `UNMERGED_BRANCHES.md`, `applications/WEB.md`,
`applications/ADMIN.md`, `applications/RESTAURANT.md`, `history/CHANGELOG.md`,
`history/LAST_REVIEWED_COMMIT`.

### Not verified

The upgraded apps on a server reachable from outside. The Expo apps: the change does not touch
them, and they cannot be bundled on `main` either (`MOB-01`). The logged-in screens were compared
with the fetch workaround (`SDK-01`).

### Marker

Added `480ec14 origin/fix/next-15.5`. Other lines unchanged.

---

## S-003 — 2026-11-11 — our own commit: the secret scan runs on pull requests

|                 |                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Trigger**     | The user pasted the failing checks of pull request #2; the fix, our own commit, was then reported by the shared hook     |
| **Range**       | `HEAD` `5e379b3..281c323`: `281c323` (the repository's user, with Claude); `7adfd6a` and `7198f30` change only `docs_2/` |
| **Size**        | 1 file outside `docs_2/`: `.github/workflows/security.yml`, +10 lines                                                    |
| **Evidence**    | RUN — hosted pipeline runs on both pull requests, local gitleaks scans, merge tests, a throwaway repository              |
| **Reviewed by** | Claude, in the audit session                                                                                             |

### Added

- `security.yml`, job `gitleaks`: `permissions` (`contents: read`, `pull-requests: read`) and the
  run's `GITHUB_TOKEN`. These are the lines of pull request #1 (`6d04e4e`, `397ca6b`), unchanged.

### Removed

- none

### Fixed

- `CI-01`, in part, on both pull requests: the secret scan now runs on a pull request instead of
  stopping, and passes (pull request #2: run 43046807317, 4 commits, no leaks). The status stays
  Open: `main` keeps the old workflow until one of the pull requests is merged, and three checks
  are still red there.

### Changed

- none in the application.

### New findings

- `CI-02` (Low, RUN): the pre-push hook's `gitleaks protect --staged` never reads the commits being
  pushed. Found while checking the secret scans; task T-313.
- Refined, not new: `DEP-01` (151 advisories on the unchanged lockfile, the eight critical listed,
  `next` ≥ 15.5.28 as the target, pull request #1's baseline accepting all eight); `CI-01` (why the
  scan failed on pull requests; the weekly scan reads every branch and flags four test values).

### Documents updated

`FINDINGS.md`, `tasks/BACKLOG.md`, `PROJECT_STATUS.md`, `SECURITY_AUDIT.md`,
`TESTING_AND_QUALITY_ASSURANCE.md`, `DEPLOYMENT_AND_ENVIRONMENT.md`, `APPLICATION_INVENTORY.md`,
`UNMERGED_BRANCHES.md`, `applications/WEB.md`, `applications/ADMIN.md`,
`applications/RESTAURANT.md`, `history/CHANGELOG.md`, `history/LAST_REVIEWED_COMMIT`.

### Not verified

Whether any of the Next.js apps is reachable from the internet. That `next` 15.5.28 clears the
advisories is read from their version ranges, not tested. The new workflow on `main` itself: it
runs there only after a merge.

### Marker

`HEAD`: `5e379b3` → `281c323`. Other lines unchanged.

---

## S-002 — 2026-11-11 — our own commit: the audit and its reminder shared

|                 |                                                                                 |
| --------------- | ------------------------------------------------------------------------------- |
| **Trigger**     | Our own commit on the branch `docs/audit-sync`, reported by the new shared hook |
| **Range**       | `HEAD` `5e379b3` — 1 commit (the repository's user, with Claude)                |
| **Size**        | 42 files; outside `docs_2/`: `.claude/settings.json` (new), `.gitignore`        |
| **Evidence**    | RUN — the hook was seen firing; the checker was run before and after            |
| **Reviewed by** | Claude, in the audit session                                                    |

### Added

- `.claude/settings.json` (versioned): runs `docs_2/tools/audit-sync-check.sh` on every prompt and
  after branch-moving `git` commands, in every Claude Code session in the repository.
- `docs_2/` as a whole, now under version control.

### Removed

- none

### Fixed

- none (no finding concerns this change)

### Changed

- `.gitignore`: `.claude/` is no longer ignored as a whole; only `settings.json`, `skills/` and
  `agents/` are versioned. Lines copied verbatim from the collaborator's branch.
- The checker now ignores commits that change only `docs_2/` — such as the commit recording this
  entry — so recording a review never asks for another one.

### New findings

- none

### Documents updated

`history/SYNC_LOG.md`, `history/LAST_REVIEWED_COMMIT`, `history/CHANGELOG.md`, `README.md` §4.

### Not verified

The hook on the collaborator's machine.

### Marker

`HEAD`: `d1439c6` → `5e379b3`. Other lines unchanged.

---

## S-001 — 2026-11-11 — four new commits on the collaborator's branch

|                 |                                                                                                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**     | A `git fetch` on 2026-11-11 at 10:01 moved `origin/claude/compassionate-franklin-k23vcj`. `main` and `origin/main` did not move.                                       |
| **Range**       | `origin/claude/compassionate-franklin-k23vcj` `2a622a1..804176f` — 4 commits, author "Claude" (agent sessions), 2026-11-10 10:31 → 18:10                               |
| **Size**        | 16 files, +473 / −52                                                                                                                                                   |
| **Evidence**    | BRANCH — read with `git log`, `git diff` and `git show`; the branch was not checked out, built or run. One RUN item: a merge test in a throwaway clone (see "Changed") |
| **Reviewed by** | Claude, in the audit session                                                                                                                                           |

The four commits, oldest first:

| Commit    | Message                                                                                              | What it touches                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `ef13704` | test(api): integration suite independent of shared limiter state and of the hour                     | `apps/api/test/*` — new `int-setup.ts`                                                       |
| `41296a8` | docs: versioned roadmap in the repo, work-from-home guide, free ARM hosting; integration tests 92/93 | `docs/ROADMAP.md`, `docs/TRAVAILLER-EN-LOCAL.md`, `CLAUDE.md`, `README.md`, `infra/deploy/*` |
| `54d50b5` | chore(infra): one-command install on Oracle Cloud (install.sh, GitHub deploy key)                    | `infra/deploy/install.sh`, `infra/deploy/README.md`                                          |
| `804176f` | fix(deps): force node-forge ^1.4.3 (5 newly published advisories)                                    | `package.json`, `pnpm-lock.yaml`, `scripts/pipeline/baselines/audit.json`                    |

### Added

- **`docs/ROADMAP.md`** (101 lines, French) — the team's versioned roadmap: what is done, what is
  left before the pilot, decisions, and a journal of versions (0.12.0 → 0.19.2). Declared "the
  reference roadmap", updated on every push.
- **`docs/TRAVAILLER-EN-LOCAL.md`** (119 lines, French) — how a teammate runs the project at home.
- **A versioning rule in `CLAUDE.md`**: every push bumps `version` in the root `package.json`
  (now `0.19.2`, was `0.0.0`) and adds a line to the journal in `docs/ROADMAP.md`.
- **`infra/deploy/install.sh`** (67 lines) — one-command server install: installs Docker through the
  `get.docker.com` script piped to `sudo sh`, opens ports 80 and 443 with `iptables`,
  `git pull --ff-only`, generates the secrets file once, then `docker compose … up -d --build`
  (with the `demo` profile when `SEED_DEMO=1`).
- **Production stack picks a community PostGIS image on ARM servers** (`imresamu/postgis:16-3.5`,
  by tag), because the official image has no ARM build — target: Oracle Cloud "Always Free".
- **`apps/api/test/int-setup.ts`** — before each integration test: clears the OTP rate-limit keys
  in Redis and opens the fixture restaurant all day, so results no longer depend on test order or
  on the hour.
- **`README.md`** — three pointers: roadmap, local guide, deployment guide.
- **pnpm override** forcing `node-forge` to `^1.4.3`.

### Removed

- **12 tolerated `node-forge` advisories** from the branch's audit baseline
  (`scripts/pipeline/baselines/audit.json`) — they no longer apply after the override. The branch's
  roadmap says the number of tolerated advisories went from 127 to 115.

### Fixed (on the branch — none of this is on `main`)

| Finding                                                          | What the commits do                                                                                                                                      | Status on `main` | Status on the branch                                                                            |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------- |
| [`TEST-01`](../FINDINGS.md#test-01) Integration suite cannot run | Removes two causes of flaky failures (shared limiter budget, time of day). The branch reports 92 of 93 passing, the walking-skeleton test still failing  | Open             | Fix present, unverified                                                                         |
| [`DEP-01`](../FINDINGS.md#dep-01) Vulnerable dependencies        | Clears the `node-forge` advisories only. `next` 15.1.3, `fastify` 4.29.0, `@nestjs/platform-fastify` 10.4.15, `zod` 3.24.1, `prisma` 6.2.1 are unchanged | Open             | Open (partly addressed)                                                                         |
| [`OPS-01`](../FINDINGS.md#ops-01) `infra:up` fails               | Only the **production** stack gains an ARM PostGIS choice; the development compose file is unchanged and the new local guide still says `pnpm infra:up`  | Open             | Open                                                                                            |
| [`OPS-02`](../FINDINGS.md#ops-02) No deployment path             | One-command install for a single server                                                                                                                  | Open             | Partly addressed, unverified; still no monitoring or alerting (their roadmap lists it as to do) |

### Changed

- **Two competing status pages.** `docs/ROADMAP.md` states that the pilot functions are "faites et
  vérifiées en vrai" and that the server install is "prête, testée en local". This audit has not
  run the branch and cannot confirm either; on `main` the same journey fails
  ([`DOC-02`](../FINDINGS.md#doc-02)). After a merge the repository would hold two documents each
  claiming to be the reference — see [`../UNMERGED_BRANCHES.md`](../UNMERGED_BRANCHES.md) §5.
- **Merging the two remote branches will need hand work** (RUN, throwaway clone): merging
  `origin/fix/payment-reliability-backlog` into `origin/claude/compassionate-franklin-k23vcj`
  conflicts in 6 files — `apps/api/package.json`,
  `apps/api/src/modules/payments/payments.service.ts`, `apps/api/test/identity.int.spec.ts`,
  `apps/api/test/vitest.int.config.ts`, `apps/api/test/walking-skeleton.int.spec.ts`,
  `pnpm-lock.yaml`.
- **The new local guide repeats steps the audit found broken on `main`**: `pnpm infra:up` (MinIO
  image withdrawn, PostGIS without ARM) and `cp .env.example .env` without saying the five secret
  placeholders must be replaced. Whether the branch now validates secrets was not checked.

### New findings

- [`OPS-05`](../FINDINGS.md#ops-05) — **High**, BRANCH. On the branch's server stack, `MODE=live`
  runs migrations only. No migration creates roles, permissions, the market, currencies, payment
  providers or the platform ledger accounts — only `seed.ts` does, and it runs in demo mode only.
  A live server would start without them. The obvious workaround, running the seed, would also
  create the eight fixture staff accounts, whose login codes would then go out by real SMS.

### Documents updated

`FINDINGS.md` (header, index, `GOV-01`, `TEST-01`, `DEP-01`, `OPS-01`, `OPS-02`, `SEC-02`,
`DOC-01`, `DOC-02`, new `OPS-05`) · `PROJECT_STATUS.md` · `UNMERGED_BRANCHES.md` ·
`SECURITY_AUDIT.md` · `DEPLOYMENT_AND_ENVIRONMENT.md` · `RISKS_AND_RECOMMENDATIONS.md` ·
`tasks/BACKLOG.md` (T-001, T-302) · `history/CHANGELOG.md` · `LAST_REVIEWED_COMMIT`.

### Not verified

Everything on the branch: the 92/93 result, `install.sh` on a server, the ARM image, the live and
demo modes, the dependency override. Verifying needs the branch checked out with its own
dependencies and a database migrated to its 37 migrations.

### Marker

`origin/claude/compassionate-franklin-k23vcj`: `2a622a1` → `804176f`. Other lines unchanged.

---

## S-000 — 2026-11-10 — baseline: the initial audit

|              |                                                                             |
| ------------ | --------------------------------------------------------------------------- |
| **Range**    | `main` up to `d1439c6` (whole history)                                      |
| **Evidence** | LIVE, RUN and CODE for `main`; BRANCH for the two remote branches           |
| **Result**   | 62 findings ([`../FINDINGS.md`](../FINDINGS.md)); documentation set created |

Branch tips read at BRANCH level that day:
`origin/claude/compassionate-franklin-k23vcj` @ `2a622a1` (37 commits ahead of `main`) and
`origin/fix/payment-reliability-backlog` @ `a68934d` (2 commits ahead).

---

## Template for the next entry

Copy above the most recent entry and fill every heading; write "none" rather than deleting one.

```markdown
## S-nnn — YYYY-MM-DD — <what arrived, in a few words>

|                 |                                                                 |
| --------------- | --------------------------------------------------------------- |
| **Trigger**     | pull / fetch / checkout / our own commit — and which refs moved |
| **Range**       | `<ref>` `<old>..<new>` — n commits, authors, dates              |
| **Size**        | n files, +x / −y                                                |
| **Evidence**    | LIVE / RUN / CODE / BRANCH — and what was actually executed     |
| **Reviewed by** | who                                                             |

### Added

### Removed

### Fixed

(table: finding · what the commits do · status before · status now, with evidence)

### Changed

(behaviour changes, possible regressions, contradictions with the documents)

### New findings

### Documents updated

### Not verified

### Marker
```

Last updated: 2026-11-11 (sync S-002)
