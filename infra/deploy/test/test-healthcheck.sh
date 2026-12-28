#!/bin/sh
# Real, isolated fixture tests for healthcheck.sh (docs/pipeline §B-02). Nothing here
# touches a real Docker daemon or network: `docker`, `curl`, `df` are stubbed per test via
# a throwaway PATH directory, and `backups/` lives in a fresh temp directory each time.
# Run: sh infra/deploy/test/test-healthcheck.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$HERE/../healthcheck.sh"
PASS=0
FAIL=0

# A command named "$1" on a throwaway PATH dir, with body "$2" (a full script, incl. shebang).
stub() {
  dir="$TMP/bin"
  mkdir -p "$dir"
  printf '%s\n' "$2" > "$dir/$1"
  chmod +x "$dir/$1"
}

setup() {
  TMP=$(mktemp -d)
  mkdir -p "$TMP/work/backups" "$TMP/bin"
  : > "$TMP/work/.env.prod"
  # healthcheck.sh does its own `cd "$(dirname "$0")"` as its first line — running the
  # repo's real copy with `cd "$TMP/work"` first would still operate on the REAL
  # infra/deploy/backups/, not this fixture. Copying it into the isolated work dir and
  # invoking THAT copy (still the exact, unmodified script content) is what actually
  # isolates it.
  cp "$SCRIPT" "$TMP/work/healthcheck.sh"
  PATH="$TMP/bin:$PATH"
  export PATH
}

teardown() {
  rm -rf "$TMP"
}

# Runs healthcheck.sh with the given extra env assignments (as "NAME=value" args),
# from $TMP/work, with CHECK_URLS/ALERT_NTFY_URL off by default (the plain-site-reachability
# loop and the real alert delivery are untouched by this change and not what these fixtures
# target) and a fixed sentinel READY_URL the stub `curl` recognises.
run_check() {
  ( cd "$TMP/work" && env CHECK_URLS='' ALERT_NTFY_URL='' READY_URL='http://ready.test/v1/ready' "$@" sh ./healthcheck.sh )
}

docker_stub_with_ps_output() { # arg: canned "service state health exitcode" lines
  stub docker "#!/bin/sh
case \"\$*\" in
  *'ps --all --format'*)
cat <<'PSEOF'
$1
PSEOF
    ;;
  *) exit 0 ;;
esac
"
}

docker_stub_unavailable() {
  stub docker "#!/bin/sh
echo 'Cannot connect to the Docker daemon' >&2
exit 1
"
}

ready_stub() { # body: "ready" | "not_ready" | "down"
  case "$1" in
    ready) stub curl "#!/bin/sh
echo '{\"status\":\"ready\",\"checks\":{\"postgres\":{\"ok\":true},\"redis\":{\"ok\":true}}}'
exit 0
" ;;
    not_ready) stub curl "#!/bin/sh
echo '{\"status\":\"not_ready\",\"checks\":{\"postgres\":{\"ok\":false},\"redis\":{\"ok\":true}}}'
exit 0
" ;;
    down) stub curl "#!/bin/sh
echo 'curl: (7) Failed to connect' >&2
exit 7
" ;;
  esac
}

df_stub_ok() {
  stub df "#!/bin/sh
printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\n/dev/sda1 100 50 50 50%% /\n'
"
}
df_stub_over_limit() {
  stub df "#!/bin/sh
printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\n/dev/sda1 100 90 10 90%% /\n'
"
}
df_stub_fails() {
  stub df "#!/bin/sh
echo 'df: /: No such file or directory' >&2
exit 1
"
}
df_stub_garbage() {
  stub df "#!/bin/sh
printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\nweird output, no percent column here\n'
"
}

make_recent_dump_and_archive() {
  stamp=$(date -u +%Y-%m-%dT%H%M)
  : > "$TMP/work/backups/djafat-$stamp.dump"
  : > "$TMP/work/backups/uploads-$stamp.tar.gz"
}
make_recent_dump_no_archive() {
  stamp=$(date -u +%Y-%m-%dT%H%M)
  : > "$TMP/work/backups/djafat-$stamp.dump"
}
make_recent_dump_only_part_archive() {
  stamp=$(date -u +%Y-%m-%dT%H%M)
  : > "$TMP/work/backups/djafat-$stamp.dump"
  : > "$TMP/work/backups/uploads-$stamp.tar.gz.part"
}
make_fresh_restore_check_ok() {
  printf 'OK %s backup.dump\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$TMP/work/backups/.restore-check"
}

# Pipe-separated, matching healthcheck.sh's own `--format` (see its comment on why:
# an empty `{{.Health}}` — every service but postgres has none — must stay its own
# field, which plain-whitespace splitting would silently collapse away).
PERMANENT_ALL_UP="postgres|running|healthy|0
redis|running||0
api|running|healthy|0
worker|running||0
web|running||0
admin|running||0
restaurant|running||0
caddy|running||0
backup|running||0
migrate|exited||0"

assert_pass() { # description
  PASS=$((PASS + 1))
  echo "PASS - $1"
}
assert_fail() { # description
  FAIL=$((FAIL + 1))
  echo "FAIL - $1"
}

test_case() { # description, expected_exit, run_fn
  desc=$1
  expected=$2
  setup
  "$3"
  run_check >"$TMP/out" 2>&1
  actual=$?
  if [ "$actual" -eq "$expected" ]; then
    assert_pass "$desc"
  else
    assert_fail "$desc (attendu exit $expected, obtenu $actual) --- $(cat "$TMP/out")"
  fi
  teardown
}

# Each scenario sets up its own world then calls run_check via test_case's 3rd arg.

scenario_all_up_ready_ok() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "services permanents tous opérationnels + migrate OK -> sain" 0 scenario_all_up_ready_ok

scenario_migrate_still_running_is_a_problem() {
  docker_stub_with_ps_output "postgres|running|healthy|0
migrate|running||0"
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "migrate encore 'running' (ne devrait jamais le rester) -> problème" 1 scenario_migrate_still_running_is_a_problem

scenario_migrate_exited_nonzero() {
  docker_stub_with_ps_output "postgres|running|healthy|0
migrate|exited||1"
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "migrate terminé en échec (code 1) -> problème" 1 scenario_migrate_exited_nonzero

scenario_migrate_exited_zero_is_fine() {
  docker_stub_with_ps_output "postgres|running|healthy|0
redis|running||0
migrate|exited||0"
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "migrate terminé avec succès (code 0) -> jamais compté comme en panne" 0 scenario_migrate_exited_zero_is_fine

scenario_permanent_service_down() {
  docker_stub_with_ps_output "postgres|exited||1
redis|running||0"
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "service permanent arrêté -> problème" 1 scenario_permanent_service_down

scenario_permanent_service_unhealthy() {
  docker_stub_with_ps_output "postgres|running|unhealthy|0
redis|running||0"
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "service permanent 'unhealthy' -> problème" 1 scenario_permanent_service_unhealthy

scenario_docker_unavailable() {
  docker_stub_unavailable
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "docker indisponible -> problème signalé, jamais 'sain' par défaut" 1 scenario_docker_unavailable

scenario_df_fails() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_fails
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "df échoue -> problème, jamais traité comme 0 % utilisé" 1 scenario_df_fails

scenario_df_garbage() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_garbage
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "df renvoie une valeur non numérique -> problème" 1 scenario_df_garbage

scenario_disk_over_limit() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_over_limit
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "disque au-delà du seuil -> problème" 1 scenario_disk_over_limit

scenario_backup_and_archive_present() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_ok
  ready_stub ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "dump + archive présents et récents -> sain" 0 scenario_backup_and_archive_present

scenario_backup_without_archive() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_ok
  ready_stub ready
  make_recent_dump_no_archive
  make_fresh_restore_check_ok
}
test_case "dump présent, archive photos absente -> problème" 1 scenario_backup_without_archive

scenario_backup_with_only_part_archive() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_ok
  ready_stub ready
  make_recent_dump_only_part_archive
  make_fresh_restore_check_ok
}
test_case "seule une archive .part existe -> jamais acceptée comme preuve -> problème" 1 scenario_backup_with_only_part_archive

scenario_no_recent_backup() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_ok
  ready_stub ready
  # no dump created at all
  make_fresh_restore_check_ok
}
test_case "aucune sauvegarde récente -> problème" 1 scenario_no_recent_backup

scenario_ready_not_ready() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_ok
  ready_stub not_ready
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "/v1/ready répond 200 mais {status:not_ready} -> problème détecté malgré le code 200 (B-64)" 1 scenario_ready_not_ready

scenario_ready_unreachable() {
  docker_stub_with_ps_output "$PERMANENT_ALL_UP"
  df_stub_ok
  ready_stub down
  make_recent_dump_and_archive
  make_fresh_restore_check_ok
}
test_case "/v1/ready injoignable -> problème" 1 scenario_ready_unreachable

echo ""
echo "healthcheck.sh : $PASS/$((PASS + FAIL)) PASS"
[ "$FAIL" -eq 0 ]
