#!/bin/sh
# Real, isolated tests for restore-check.sh (docs/pipeline §B-02) — a REAL throwaway
# Postgres container (docker-compose.prod.yml's own `postgres` service, isolated compose
# project), a REAL LIVE_DB restored from an actual djafat dump, and REAL dump files for
# each scenario. Never touches the real infra/deploy/.env.prod or a production server.
#
# Requires: COMPOSE_PROJECT_NAME pointing at an already-running isolated `postgres`
# service (see the session's manual setup) and a `.env.prod` in this directory with
# throwaway secrets. Run from infra/deploy:
#   COMPOSE_PROJECT_NAME=<project> sh test/test-restore-check.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
DEPLOY="$(cd "$HERE/.." && pwd)"
SCRIPT="$DEPLOY/restore-check.sh"
COMPOSE="docker compose --env-file $DEPLOY/.env.prod -f $DEPLOY/docker-compose.prod.yml"
PASS=0
FAIL=0

SKIP=0
assert_pass() {
  PASS=$((PASS + 1))
  echo "PASS - $1"
}
assert_fail() {
  FAIL=$((FAIL + 1))
  echo "FAIL - $1"
}
assert_skip() {
  SKIP=$((SKIP + 1))
  echo "NON TESTÉ - $1"
}

# A dedicated backups/ per test, symlinked... no symlink: restore-check.sh resolves
# `backups/*` relative to its OWN directory (`cd "$(dirname "$0")"`), so each scenario
# runs a COPY of the real script from a throwaway work dir with its own backups/.
run_restore_check() { # args passed straight to restore-check.sh (e.g. a dump path)
  ( cd "$WORK" && "$@" sh ./restore-check.sh )
}

setup() {
  WORK=$(mktemp -d)
  mkdir -p "$WORK/backups"
  cp "$SCRIPT" "$WORK/restore-check.sh"
  chmod +x "$WORK/restore-check.sh"
  # restore-check.sh builds $COMPOSE from `.env.prod`/`docker-compose.prod.yml` relative
  # to its OWN directory (same `cd "$(dirname "$0")"` as healthcheck.sh) — the copy needs
  # them right there too, not just the script file itself.
  cp "$DEPLOY/.env.prod" "$WORK/.env.prod"
  cp "$DEPLOY/docker-compose.prod.yml" "$WORK/docker-compose.prod.yml"
}
teardown() {
  rm -rf "$WORK"
}

sql() { # db query
  $COMPOSE exec -T postgres psql -U djafat -d "$1" -tAc "$2"
}

live_db_snapshot() { # one line fingerprint of LIVE_DB, to prove it never changed
  sql djafat "select count(*) from users" | tr -d ' \r\n'
  echo "/"
  sql djafat "select count(*) from _prisma_migrations" | tr -d ' \r\n'
}

make_good_dump() { # writes $WORK/backups/djafat-<stamp>.dump from the REAL LIVE_DB (read-only)
  stamp=$(date -u +%Y-%m-%dT%H%M%S)
  dump_path="$WORK/backups/djafat-$stamp.dump"
  $COMPOSE exec -T postgres pg_dump -U djafat -d djafat -Fc > "$dump_path"
  echo "$stamp"
}

# A previous, interrupted run of THIS test file (not of restore-check.sh — its own
# cleanup is exactly what scenario 6 below verifies) can leave stray scratch databases
# behind. Clear them first so each scenario's own "no scratch db left" assertion reflects
# only what that scenario itself created, never noise from an earlier test run.
$COMPOSE exec -T postgres psql -U djafat -d postgres -tAc "select datname from pg_database where datname like 'djafat_restore_check_%'" 2>/dev/null \
  | tr -d '\r' | while IFS= read -r stray; do
      [ -n "$stray" ] && $COMPOSE exec -T postgres dropdb -U djafat --if-exists "$stray" >/dev/null 2>&1
    done

echo "=== LIVE_DB fingerprint before any test: $(live_db_snapshot) ==="

# ── 1. successful restore ───────────────────────────────────────────────────
setup
stamp=$(make_good_dump)
before=$(live_db_snapshot)
out=$(run_restore_check 2>&1)
code=$?
after=$(live_db_snapshot)
if [ "$code" -eq 0 ] && grep -q '^OK ' "$WORK/backups/.restore-check" && [ "$before" = "$after" ]; then
  assert_pass "restauration réussie -> exit 0, résultat OK, LIVE_DB inchangée"
else
  assert_fail "restauration réussie (code=$code live=$before/$after) --- $out"
fi
teardown

# ── 2. no dump file at all ──────────────────────────────────────────────────
setup
out=$(run_restore_check 2>&1)
code=$?
if [ "$code" -ne 0 ] && grep -q '^FAIL ' "$WORK/backups/.restore-check"; then
  assert_pass "absence de dump -> FAIL enregistré, échec"
else
  assert_fail "absence de dump (code=$code) --- $out"
fi
teardown

# ── 3. corrupt dump (pg_restore error) ──────────────────────────────────────
setup
printf 'this is not a real pg_dump archive' > "$WORK/backups/djafat-corrupt.dump"
before=$(live_db_snapshot)
out=$(run_restore_check 2>&1)
code=$?
after=$(live_db_snapshot)
scratch_left=$(docker compose --env-file "$DEPLOY/.env.prod" -f "$DEPLOY/docker-compose.prod.yml" exec -T postgres psql -U djafat -d postgres -tAc "select count(*) from pg_database where datname like 'djafat_restore_check_%'" 2>/dev/null | tr -d ' \r\n')
if [ "$code" -ne 0 ] && grep -q '^FAIL ' "$WORK/backups/.restore-check" && [ "$before" = "$after" ] && [ "${scratch_left:-0}" = "0" ]; then
  assert_pass "dump corrompu -> pg_restore échoue, FAIL enregistré, LIVE_DB intacte, aucune base scratch oubliée"
else
  assert_fail "dump corrompu (code=$code live=$before/$after scratch_left=$scratch_left) --- $out"
fi
teardown

# ── 4. "invalid restore" — restores fine, every table queried exists, but fails
#       the data-invariant check (zero migrations recorded) — distinct from
#       scenario 5 below (a table genuinely missing causes an unexpected SQL error) ──
setup
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database if exists djafat_zeromig_for_test;" >/dev/null 2>&1
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "create database djafat_zeromig_for_test template djafat;" >/dev/null 2>&1
$COMPOSE exec -T postgres psql -U djafat -d djafat_zeromig_for_test -c "update _prisma_migrations set finished_at = null;" >/dev/null 2>&1
stamp=$(date -u +%Y-%m-%dT%H%M%S)
$COMPOSE exec -T postgres pg_dump -U djafat -d djafat_zeromig_for_test -Fc > "$WORK/backups/djafat-$stamp.dump"
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database djafat_zeromig_for_test;" >/dev/null 2>&1
before=$(live_db_snapshot)
out=$(run_restore_check 2>&1)
code=$?
after=$(live_db_snapshot)
if [ "$code" -ne 0 ] && grep -q '^FAIL ' "$WORK/backups/.restore-check" && printf '%s' "$out" | grep -q "no migration recorded" && [ "$before" = "$after" ]; then
  assert_pass "restauration invalide (0 migration) -> FAIL avec la vraie raison, LIVE_DB intacte"
else
  assert_fail "restauration invalide (code=$code live=$before/$after) --- $out"
fi
teardown

# ── 5. unexpected SQL failure after the scratch DB exists (a column the script
#       queries does not exist in this particular dump — a table-less dump) ──
setup
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database if exists djafat_notables_for_test;" >/dev/null 2>&1
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "create database djafat_notables_for_test;" >/dev/null 2>&1
stamp=$(date -u +%Y-%m-%dT%H%M%S)
$COMPOSE exec -T postgres pg_dump -U djafat -d djafat_notables_for_test -Fc > "$WORK/backups/djafat-$stamp.dump"
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database djafat_notables_for_test;" >/dev/null 2>&1
before=$(live_db_snapshot)
out=$(run_restore_check 2>&1)
code=$?
after=$(live_db_snapshot)
scratch_left=$($COMPOSE exec -T postgres psql -U djafat -d postgres -tAc "select count(*) from pg_database where datname like 'djafat_restore_check_%'" 2>/dev/null | tr -d ' \r\n')
if [ "$code" -ne 0 ] && grep -q '^FAIL ' "$WORK/backups/.restore-check" && [ "$before" = "$after" ] && [ "${scratch_left:-0}" = "0" ]; then
  assert_pass "échec SQL inattendu après création de la base scratch (table absente) -> FAIL enregistré, scratch nettoyée, LIVE_DB intacte"
else
  assert_fail "échec SQL inattendu (code=$code live=$before/$after scratch_left=$scratch_left) --- $out"
fi
teardown

# ── 6. interruption mid-run: SIGTERM must still leave a FAIL result, never a
#       stale previous OK, and never leave the scratch DB or the lock behind ──
# NON TESTABLE de façon fiable sous Windows/MSYS (l'hôte de cette suite) : MSYS émule
# fork() en créant, pour un seul `sh script &` logique, une chaîne de PID intermédiaires
# éphémères (observé : 2 à 3 niveaux de PPID, dont certains disparaissent entre leur
# énumération par `ps -ef` et le `kill` qui les cible) — ni `$!`, ni un filtrage texte de
# `ps -ef`, ni un parcours de PPID ne retombent de façon fiable sur LE process réel.
#
# Vérifié pour de vrai depuis (14 déc. 2026, mandat CTO « validation finale B-02/B-10 »,
# priorité 2) dans un conteneur Linux authentique (`docker:27-cli` sur noyau WSL2,
# `uname -a` : `Linux ... 6.18.58.1-microsoft-standard-WSL2`, aucune émulation MSYS) avec
# accès au socket Docker de l'hôte : un vrai dump (13 Mo, une table de 3 000 000 lignes,
# pour que `pg_restore` prenne plusieurs secondes réelles) restauré dans une base scratch
# isolée (`djafat-b02-sigterm-test`), `./restore-check.sh &` en arrière-plan, confirmation
# par `ps -ef` que `pg_restore` tournait TOUJOURS (PID réel, un seul niveau — $! exact, pas
# d'artefact MSYS) au moment du signal, puis `kill -TERM "$!"` :
#   - verrou (`backups/.restore-check.lock`) supprimé ;
#   - base scratch (`djafat_restore_check_<pid>_<ts>`) supprimée (confirmée absente de
#     `pg_database` après coup) ;
#   - `backups/.restore-check` contient `FAIL ...` (jamais l'ancien `OK` laissé par le test) ;
#   - `LIVE_DB` inchangée (3 000 000 lignes avant/après, à l'identique).
# Observation annexe, corrigée le 27 déc. 2026 : le trap ne forçait pas `exit` après avoir
# nettoyé, et le script reprenait là où le signal l'avait interrompu. Pendant `pg_restore`
# il finissait par échouer (sa base scratch avait disparu) ; plus tard, il pouvait écrire
# `OK` et sortir en 0 (scénario 10). Les signaux sortent maintenant du script (129/130/143).
#
# Sous Linux, ce scénario est un vrai test : PASS ou FAIL. Il reste NON TESTÉ sous
# Windows/MSYS seulement, pour la raison ci-dessus.
setup
stamp=$(make_good_dump)
printf 'OK %s a-stale-previous-pass.dump\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$WORK/backups/.restore-check"
# `exec`: `$!` must be restore-check.sh itself, not a subshell waiting for it — a
# signal sent to that subshell never reached the script. Then wait for the script to
# really end: the stale OK above is already in the file, so polling for a non-empty
# result proved nothing (27 déc. 2026, both found by running this under dash).
( cd "$WORK" && exec sh ./restore-check.sh >/tmp/int-out.$$ 2>&1 ) &
job_pid=$!
sleep 1
kill -TERM "$job_pid" 2>/dev/null
wait "$job_pid"
scratch_left=$($COMPOSE exec -T postgres psql -U djafat -d postgres -tAc "select count(*) from pg_database where datname like 'djafat_restore_check_%'" 2>/dev/null | tr -d ' \r\n')
lock_left=$([ -d "$WORK/backups/.restore-check.lock" ] && echo 1 || echo 0)
if grep -q '^FAIL ' "$WORK/backups/.restore-check" && ! grep -q 'a-stale-previous-pass' "$WORK/backups/.restore-check" && [ "${scratch_left:-0}" = "0" ] && [ "$lock_left" = "0" ]; then
  assert_pass "interruption (SIGTERM) -> FAIL enregistré (jamais l'ancien OK), scratch et verrou nettoyés"
elif ! case "$(uname -s)" in MINGW* | MSYS* | CYGWIN*) true ;; *) false ;; esac; then
  assert_fail "interruption (SIGTERM) sous Linux : scratch_left=$scratch_left lock_left=$lock_left, résultat=$(cat "$WORK/backups/.restore-check" 2>/dev/null || echo '(aucun)') --- $(cat /tmp/int-out.$$ 2>/dev/null)"
else
  assert_skip "interruption (SIGTERM) -> non vérifiable sous Windows/MSYS (limitation de la plateforme de test, voir commentaire ci-dessus) ; à revérifier sur le serveur Ubuntu réel. État observé : scratch_left=$scratch_left lock_left=$lock_left, résultat=$(cat "$WORK/backups/.restore-check" 2>/dev/null || echo '(aucun)')"
fi
# best-effort: make sure nothing from this scenario lingers for the next one, even
# though the process we cannot reliably signal from here may still be finishing on its own
sleep 20
$COMPOSE exec -T postgres psql -U djafat -d postgres -tAc "select datname from pg_database where datname like 'djafat_restore_check_%'" 2>/dev/null \
  | tr -d '\r' | while IFS= read -r s; do [ -n "$s" ] && $COMPOSE exec -T postgres dropdb -U djafat --if-exists "$s" >/dev/null 2>&1; done
rm -f /tmp/int-out.$$
teardown

# ── 7. two concurrent runs: the second must refuse (lock), never run a second
#       restore in parallel, and never disturb the first run's own outcome ──
setup
stamp=$(make_good_dump)
( cd "$WORK" && sh ./restore-check.sh >/tmp/race-a.$$ 2>&1 ) &
first_pid=$!
sleep 0.3
second_out=$( cd "$WORK" && sh ./restore-check.sh 2>&1 )
second_code=$?
wait "$first_pid"
first_code=$?
if [ "$second_code" -eq 2 ] && printf '%s' "$second_out" | grep -qi "déjà en cours" && [ "$first_code" -eq 0 ]; then
  assert_pass "deux exécutions simultanées -> la seconde refuse (verrou), la première aboutit normalement"
else
  assert_fail "exécutions simultanées (first=$first_code second=$second_code) --- $second_out --- $(cat /tmp/race-a.$$ 2>/dev/null)"
fi
rm -f /tmp/race-a.$$
teardown

# ── 8. RCCM/NIF keys present (simulated post-FEAT-030.B schema) but the
#       referenced document is missing from the photos archive ──
setup
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database if exists djafat_rccm_for_test;" >/dev/null 2>&1
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "create database djafat_rccm_for_test template djafat;" >/dev/null 2>&1
$COMPOSE exec -T postgres psql -U djafat -d djafat_rccm_for_test -c "alter table company_profile add column rccm_document_key text, add column nif_document_key text;" >/dev/null 2>&1
# upsert, not update: this LIVE_DB clone's company_profile may have no 'global' row yet
# (the row is created lazily on the admin's first PUT) — the fixture must not silently
# no-op if one happens to be missing.
$COMPOSE exec -T postgres psql -U djafat -d djafat_rccm_for_test -c "insert into company_profile (id, legal_name, rccm_document_key) values ('global', 'Test SARL', 'private-test-rccm.pdf') on conflict (id) do update set rccm_document_key = excluded.rccm_document_key;" >/dev/null 2>&1
stamp=$(date -u +%Y-%m-%dT%H%M%S)
$COMPOSE exec -T postgres pg_dump -U djafat -d djafat_rccm_for_test -Fc > "$WORK/backups/djafat-$stamp.dump"
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database djafat_rccm_for_test;" >/dev/null 2>&1
# No uploads-<stamp>.tar.gz written at all: the referenced key cannot possibly be in it.
out=$(run_restore_check 2>&1)
code=$?
if [ "$code" -ne 0 ] && printf '%s' "$out" | grep -q "the database refers to photos but"; then
  assert_pass "clé RCCM référencée, archive absente -> FAIL détecté (colonnes vérifiées dynamiquement)"
else
  assert_fail "clé RCCM référencée (code=$code) --- $out"
fi
teardown

# ── 9. a check query fails AFTER the counts passed (here: the photo keys, because
#       `restaurant_applications` is missing from this dump) — the run must end FAIL.
#       Before the fix, `fail` ran inside `$(...)`: it wrote FAIL, ended only the
#       subshell, the photo check was skipped as "no photo referenced", and the run
#       finished with OK and exit 0 (reproduced with dash, 27 déc. 2026). ──
setup
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database if exists djafat_nophotos_for_test;" >/dev/null 2>&1
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "create database djafat_nophotos_for_test template djafat;" >/dev/null 2>&1
$COMPOSE exec -T postgres psql -U djafat -d djafat_nophotos_for_test -c "drop table restaurant_applications cascade;" >/dev/null 2>&1
stamp=$(date -u +%Y-%m-%dT%H%M%S)
$COMPOSE exec -T postgres pg_dump -U djafat -d djafat_nophotos_for_test -Fc > "$WORK/backups/djafat-$stamp.dump"
$COMPOSE exec -T postgres psql -U djafat -d postgres -c "drop database djafat_nophotos_for_test;" >/dev/null 2>&1
out=$(run_restore_check 2>&1)
code=$?
if [ "$code" -ne 0 ] && grep -q '^FAIL .*query failed' "$WORK/backups/.restore-check" && ! printf '%s' "$out" | grep -q "restore check OK"; then
  assert_pass "requête de contrôle des photos en échec -> FAIL enregistré, jamais « OK »"
else
  assert_fail "requête de contrôle en échec (code=$code résultat=$(cat "$WORK/backups/.restore-check" 2>/dev/null)) --- $out"
fi
teardown

# ── 10. SIGTERM AFTER the restore, while the photos archive is read — the run must
#        stop there with FAIL. Before the fix the trap only cleaned up: the shell
#        then resumed, the archive check passed and the run wrote OK, exit 0. `tar`
#        is slowed down by a wrapper first in PATH so the signal lands inside that
#        step. Needs a real Linux shell for `$!` (see scenario 6). ──
setup
stamp=$(make_good_dump)
mkdir -p "$WORK/emptydir" "$WORK/bin"
real_tar=$(command -v tar)
( cd "$WORK/emptydir" && "$real_tar" -czf "$WORK/backups/uploads-$stamp.tar.gz" . )
cat > "$WORK/bin/tar" <<EOF
#!/bin/sh
: > "$WORK/tar-started"
sleep 4
exec "$real_tar" "\$@"
EOF
chmod +x "$WORK/bin/tar"
( cd "$WORK" && PATH="$WORK/bin:$PATH" exec sh ./restore-check.sh >"$WORK/out.txt" 2>&1 ) &
job_pid=$!
i=0
# up to 5 min: each `docker compose exec` is a full round trip, a run takes ~90 s here
while [ $i -lt 600 ] && [ ! -f "$WORK/tar-started" ]; do sleep 0.5; i=$((i + 1)); done
if [ ! -f "$WORK/tar-started" ]; then
  wait "$job_pid"
  assert_fail "SIGTERM pendant la lecture de l'archive : l'étape n'a jamais été atteinte --- $(cat "$WORK/out.txt")"
else
  kill -TERM "$job_pid"
  wait "$job_pid"
  code=$?
  lock_left=$([ -d "$WORK/backups/.restore-check.lock" ] && echo 1 || echo 0)
  if [ "$code" -eq 143 ] && grep -q '^FAIL ' "$WORK/backups/.restore-check" && ! grep -q "restore check OK" "$WORK/out.txt" && [ "$lock_left" = "0" ]; then
    assert_pass "SIGTERM après la restauration -> arrêt immédiat (143), FAIL enregistré, verrou libéré"
  else
    assert_fail "SIGTERM après la restauration (code=$code lock_left=$lock_left résultat=$(cat "$WORK/backups/.restore-check" 2>/dev/null)) --- $(cat "$WORK/out.txt")"
  fi
fi
teardown

echo ""
echo "restore-check.sh : $PASS/$((PASS + FAIL + SKIP)) PASS, $SKIP NON TESTÉ, $FAIL FAIL"
echo "LIVE_DB fingerprint after all tests: $(live_db_snapshot) (doit être identique à l'initial)"
[ "$FAIL" -eq 0 ]
