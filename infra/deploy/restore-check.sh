#!/bin/sh
# Proves the newest backup can be restored (audit finding OPS-02): restores it into a
# SCRATCH database next to the live one, checks it, then drops it. The live database is
# never written to, and never dropped under any circumstance. Run it on the server, from
# infra/deploy, e.g. every week from cron:
#
#   ./restore-check.sh                         # the newest backups/djafat-*.dump
#   ./restore-check.sh backups/djafat-2026-11-18T0300.dump
#
# Exit code 0 = restorable; anything else = this backup cannot be trusted. Writes the
# result to backups/.restore-check (read by healthcheck.sh) — ALWAYS, on every exit path
# including an unexpected command failure or an interruption (trap below): a stale "OK"
# from a previous run is never left standing when the current run didn't actually finish.
set -u
cd "$(dirname "$0")"

COMPOSE="docker compose --env-file .env.prod -f docker-compose.prod.yml"
LIVE_DB="${LIVE_DB:-djafat}" # only ever read, to compare migrations — never written, never dropped
# Unique per run (pid + start time): two restore-checks launched at once (e.g. a manual run
# racing the cron one) never share a scratch database, and a leftover from a killed run
# never collides with the next one either.
SCRATCH="djafat_restore_check_$$_$(date +%s)"
DUMP="${1:-$(ls -1t backups/djafat-*.dump 2>/dev/null | head -1)}"
RESULT=backups/.restore-check
# A real lock (mkdir is atomic even over NFS/POSIX — the classic portable shell lock):
# a second concurrent run exits immediately rather than doing a second restore in
# parallel against the same Postgres server.
LOCKDIR=backups/.restore-check.lock

# Guard against a future edit accidentally pointing a drop at the real database. Ends any
# lingering session on `$1` first: `docker compose exec` does not reliably forward a
# signal sent to THIS script into a `pg_restore` running inside the container, so an
# interrupted run can leave its scratch database still "in use" from Postgres's point of
# view — a plain `dropdb` would refuse it. Safe to force here specifically because every
# caller of this function already holds $LOCKDIR: by construction nothing legitimate is
# still using a `djafat_restore_check_*` database other than (at most) a dead run's
# orphaned connection.
safe_dropdb() {
  if [ "$1" = "$LIVE_DB" ]; then
    echo "REFUS : tentative de suppression de la base réelle ($LIVE_DB) — ignorée" >&2
    return 1
  fi
  $COMPOSE exec -T postgres psql -U djafat -d postgres -c \
    "select pg_terminate_backend(pid) from pg_stat_activity where datname = '$1'" >/dev/null 2>&1
  $COMPOSE exec -T postgres dropdb -U djafat --if-exists "$1" >/dev/null 2>&1
}

RESULT_WRITTEN=0
write_result() { # status(OK|FAIL) detail
  printf '%s %s %s\n' "$1" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$2" > "$RESULT"
  RESULT_WRITTEN=1
}

fail() {
  echo "RESTORE CHECK FAILED: $1" >&2
  write_result FAIL "$1"
  exit 1
}

# Runs on every exit — normal, `fail`, an unexpected command failure (none of these
# scripts use `set -e`, see below, precisely so this trap is the single place that
# decides the outcome), or a signal (Ctrl-C, a service restart, an OOM kill). Always
# drops the scratch database (safe: never LIVE_DB) and always releases the lock. If
# nothing wrote a result yet, the run ended without finishing one way or the other —
# that is itself a failure, and is recorded as one rather than leaving the previous
# run's "OK" in place.
cleanup() {
  code=$?
  safe_dropdb "$SCRATCH"
  if [ "$RESULT_WRITTEN" -ne 1 ]; then
    write_result FAIL "interrupted or crashed before completing (exit code $code)"
  fi
  rmdir "$LOCKDIR" 2>/dev/null || true
}
trap cleanup EXIT
# A signal must END the run. A trap that only ran `cleanup` would let the shell resume
# where it was interrupted once the handler returns (POSIX sh, dash included): the run
# went on with its lock released and its scratch database gone, and could still reach
# `write_result OK`. `exit` here runs the EXIT trap above, with the signal's usual code.
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

if ! mkdir "$LOCKDIR" 2>/dev/null; then
  echo "restore-check.sh est déjà en cours (verrou $LOCKDIR présent) — ce passage s'arrête, l'autre continue." >&2
  # Does not touch $RESULT: a run already in progress will write its own outcome: a
  # concurrent *attempt* is not the same event as a restore that actually failed.
  trap - EXIT INT TERM HUP # nothing to clean up — this run never created a scratch DB
  exit 2
fi

# Deliberately not `set -e`: every command that matters is checked explicitly below (so
# its exact failure reason reaches `fail`/the trap) rather than letting the shell exit
# silently mid-script on some unexpected command failure, which would skip `write_result`
# entirely if it happened between two `|| fail` guards.

# Sweep any scratch database orphaned by a past run that was killed hard enough that its
# own cleanup trap never finished (or whose in-container `pg_restore` kept a connection
# open past the signal, see `safe_dropdb`'s comment). Safe precisely because we are the
# only holder of $LOCKDIR right now.
orphans=$($COMPOSE exec -T postgres psql -U djafat -d postgres -tAc \
  "select datname from pg_database where datname like 'djafat_restore_check_%' and datname != '$SCRATCH'" 2>/dev/null | tr -d '\r')
if [ -n "$orphans" ]; then
  for orphan in $orphans; do
    echo "ménage : base scratch orpheline d'un passage précédent ($orphan)" >&2
    safe_dropdb "$orphan"
  done
fi

[ -n "$DUMP" ] && [ -f "$DUMP" ] || fail "no backup file found"
echo "restoring $DUMP into the scratch database $SCRATCH"

# Every query goes through `sql_into`: an unexpected failure (Postgres down, a column
# renamed, a query typo) must reach `fail`, never a silent empty result treated as
# zero/false. It stores the answer in the variable named by $1 instead of printing it,
# so it is never called inside `$(...)`: there `fail` would only end the subshell — the
# FAIL it wrote would be overwritten by the run's final OK. stderr is kept apart from
# the answer (a `docker compose` warning must not end up inside a count).
sql_into() { # VAR DB QUERY
  _sql_err=$(mktemp) || fail "mktemp failed"
  _sql_out=$($COMPOSE exec -T postgres psql -U djafat -d "$2" -tAc "$3" 2>"$_sql_err")
  _sql_rc=$?
  _sql_msg=$(cat "$_sql_err")
  rm -f "$_sql_err"
  [ "$_sql_rc" -eq 0 ] || fail "query failed against $2: $3 -- $_sql_msg"
  eval "$1=\$_sql_out"
}

$COMPOSE exec -T postgres createdb -U djafat "$SCRATCH" 2>&1 || fail "createdb failed for $SCRATCH"
$COMPOSE exec -T postgres pg_restore -U djafat -d "$SCRATCH" --exit-on-error < "$DUMP" 2>&1 \
  || fail "pg_restore failed on $DUMP"

sql_into migrations "$SCRATCH" "select count(*) from _prisma_migrations where finished_at is not null"
sql_into live_migrations "$LIVE_DB" "select count(*) from _prisma_migrations where finished_at is not null"
sql_into users "$SCRATCH" "select count(*) from users"
sql_into unbalanced "$SCRATCH" "select count(*) from (select 1 from ledger_entries group by entry_group, currency having sum(case when direction = 'debit' then amount_minor else -amount_minor end) <> 0) u"
sql_into postgis "$SCRATCH" "select postgis_lib_version()"

echo "migrations: $migrations (live: $live_migrations) · users: $users · unbalanced ledger groups: $unbalanced · PostGIS $postgis"
case "$migrations" in '' | *[!0-9]*) fail "migrations count unreadable: '$migrations'" ;; esac
[ "$migrations" -gt 0 ] || fail "no migration recorded in the restored database"
# A deploy after the backup may add migrations to the live database, never remove some.
[ "$migrations" -le "$live_migrations" ] || fail "the restored database has more migrations than the live one"
[ "$users" -gt 0 ] || fail "the restored database has no users"
[ "$unbalanced" -eq 0 ] || fail "$unbalanced unbalanced ledger groups in the restored database"

# FEAT-022 (SPEC-022-04 R5, SC05): every photo the restored database refers to is in the
# photos archive of the same night (backup.sh writes djafat-<stamp>.dump, uploads-<stamp>.tar.gz).
# A photo replaced in the minutes between the two can fail one night's check; the next night clears it.
STAMP="$(basename "$DUMP" .dump)"
STAMP="${STAMP#djafat-}"
FILES="backups/uploads-$STAMP.tar.gz"
KEYS=""

sql_into has_applications "$SCRATCH" "select to_regclass('public.courier_applications') is not null"
if [ "$has_applications" = "t" ]; then
  sql_into application_keys "$SCRATCH" "select k from (
      select unnest(array[face_photo_key, id_card_photo_key, driving_licence_photo_key,
        vehicle_registration_photo_key, insurance_photo_key, plate_photo_key]) as k from courier_applications
      union all
      select unnest(array[registry_photo_key, owner_id_photo_key]) from restaurant_applications
    ) refs where k is not null"
  KEYS="$KEYS
$application_keys"
fi

# FEAT-030.B (SPEC-030-02): the company's own RCCM/NIF documents, once that migration has
# landed — checked by column existence, not by assuming the migration is on every backup
# this script ever runs against (a backup taken before it merged has no such columns yet).
sql_into company_document_columns "$SCRATCH" "select count(*) from information_schema.columns where table_name = 'company_profile' and column_name in ('rccm_document_key', 'nif_document_key')"
if [ "$company_document_columns" = "2" ]; then
  sql_into company_keys "$SCRATCH" "select k from (
      select unnest(array[rccm_document_key, nif_document_key]) as k from company_profile
    ) refs where k is not null"
  KEYS="$KEYS
$company_keys"
fi

KEYS=$(printf '%s\n' "$KEYS" | sed '/^$/d')

if [ -n "$KEYS" ]; then
  [ -f "$FILES" ] || fail "the database refers to photos but $FILES does not exist"
  LISTING="$(tar -tzf "$FILES" 2>&1)" || fail "the photos archive $FILES is unreadable: $LISTING"
  missing=0
  for key in $KEYS; do
    printf '%s\n' "$LISTING" | grep -Fqx "uploads/$key" || missing=$((missing + 1))
  done
  echo "photos archive: $(basename "$FILES") · $(printf '%s\n' "$KEYS" | wc -l | tr -d ' ') photo(s) referenced, $missing missing"
  [ "$missing" -eq 0 ] || fail "$missing photo(s) referenced by the database are missing from $FILES"
elif [ -f "$FILES" ]; then
  tar -tzf "$FILES" >/dev/null 2>&1 || fail "the photos archive $FILES is unreadable"
  echo "photos archive: $(basename "$FILES") · no photo referenced yet"
fi

write_result OK "$(basename "$DUMP")"
echo "restore check OK: $DUMP is restorable"
