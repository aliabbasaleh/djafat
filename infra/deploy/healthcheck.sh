#!/bin/sh
# Health check with alerts for the server (audit finding OPS-02: deployed, but nothing
# noticed when it broke). Run it from cron every 5 minutes, from infra/deploy:
#
#   */5 * * * * cd /home/ubuntu/djafat/infra/deploy && ./healthcheck.sh >> backups/.healthcheck.log 2>&1
#
# It checks the public sites and the API, the containers, the disk, the age of the last
# backup (dump AND its matching photos archive) and the result of the last restore check.
# Alerts ALERT_NTFY_URL (in .env.prod: an ntfy.sh topic, e.g.
# https://ntfy.sh/djafat-ops-<long random suffix>, read with the free ntfy phone app) only
# when the state changes (a problem appears, or everything is back), plus a reminder every
# 6 hours while a problem lasts. Without ALERT_NTFY_URL it only logs.
#
# A dead server cannot report itself: also watch https://api.<DOMAIN>/v1/health from
# outside (e.g. a free UptimeRobot monitor), see README.md "Surveillance". Do NOT rely on
# this script's own /v1/ready check as a readiness signal from outside the server: B-64
# (open, documented separately) — `GET /v1/ready` always answers HTTP 200, even
# `{"status":"not_ready",...}`, so `curl -fsS` can never see it fail on HTTP status alone.
# This script works around B-64 itself (§1 below, `check_ready`) by reading the JSON body;
# an external monitor hitting the bare URL cannot do that and would need the real fix.
set -u
cd "$(dirname "$0")"

COMPOSE="docker compose --env-file .env.prod -f docker-compose.prod.yml"
STATE=backups/.health-state
REMIND_MINUTES=360
DISK_LIMIT_PERCENT=85
BACKUP_MAX_AGE_MINUTES=1560 # 26 h: the backup runs every 24 h
RESTORE_CHECK_MAX_AGE_DAYS=8
# `migrate`: one-shot (docker-compose.prod.yml `restart: 'no'`) — must have
# EXITED with code 0, never "running" like the permanent services below.
ONE_SHOT_SERVICES=" migrate "

# Only the two settings this script needs, read without sourcing the whole file (it holds
# secrets and values a shell would misread).
env_value() { grep -m1 "^$1=" .env.prod 2>/dev/null | cut -d= -f2-; }
DOMAIN="${DOMAIN:-$(env_value DOMAIN)}"
ALERT_NTFY_URL="${ALERT_NTFY_URL:-$(env_value ALERT_NTFY_URL)}"
CHECK_URLS="${CHECK_URLS:-https://$DOMAIN https://api.$DOMAIN/v1/health https://admin.$DOMAIN https://resto.$DOMAIN https://livreur.$DOMAIN}"
READY_URL="${READY_URL:-https://api.$DOMAIN/v1/ready}"

problems=""
problem() { problems="${problems}- $1
"; }

# 1. The sites answer (plain reachability: HTTP status only, curl -fsS is enough here).
for url in $CHECK_URLS; do
  curl -fsS -o /dev/null --max-time 15 "$url" 2>/dev/null || problem "$url ne répond pas"
done

# `/v1/ready` (B-64): the body, not just the HTTP status, is the real signal (see the
# header comment) — always 200, `{"status":"ready"|"not_ready",...}`. A curl failure
# (connection refused, timeout, non-200) is reported distinctly from a 200 "not_ready".
ready_body=$(curl -fsS --max-time 15 "$READY_URL" 2>&1)
ready_curl_status=$?
if [ "$ready_curl_status" -ne 0 ]; then
  problem "$READY_URL injoignable (curl: $ready_body)"
else
  case "$ready_body" in
    *'"status":"ready"'*) : ;;
    *'"status":"not_ready"'*) problem "$READY_URL répond « not_ready » (Postgres ou Redis injoignable — voir le corps de la réponse) : $ready_body" ;;
    *) problem "$READY_URL : réponse inattendue, ni « ready » ni « not_ready » : $ready_body" ;;
  esac
fi

# 2. Containers: permanent services must be "running" (and not Docker-unhealthy);
#    one-shot services (migrate) must have exited with code 0 — "running" or a
#    nonzero exit code is a real problem for them too, just a different one.
if ! ps_out=$($COMPOSE ps --all --format '{{.Service}}|{{.State}}|{{.Health}}|{{.ExitCode}}' 2>&1); then
  problem "docker compose ps a échoué : $(printf '%s' "$ps_out" | tail -1)"
elif [ -z "$ps_out" ]; then
  problem "docker compose ps n'a rien renvoyé"
else
  # `|`-separated and split with awk -F'|': a container with no Docker-level healthcheck
  # (true for every service here except `postgres`) renders an EMPTY `{{.Health}}` — with
  # plain whitespace splitting, awk collapses that empty field away and ExitCode silently
  # shifts into its place. `-F'|'` keeps the empty field exactly where it belongs.
  bad=$(printf '%s\n' "$ps_out" | awk -F'|' -v oneshot="$ONE_SHOT_SERVICES" '
    {
      svc = $1; state = $2; health = $3; exitcode = $4
      if (index(oneshot, " " svc " ") > 0) {
        if (state == "exited") {
          if (exitcode != "0") print svc " (tâche ponctuelle terminée en échec, code " exitcode ")"
        } else {
          print svc " (tâche ponctuelle dans un état inattendu : " state ")"
        }
      } else {
        if (state != "running" || health == "unhealthy") {
          print svc " en panne (" state (health != "" ? ", " health : "") ")"
        }
      }
    }
  ')
  [ -z "$bad" ] || problem "conteneurs : $(printf '%s' "$bad" | tr '\n' '; ')"
fi

# 3. The disk is not full — a failed or non-numeric reading is itself an error,
#    never silently treated as "0 % used" (which would hide a real problem).
disk_line=$(df -P / 2>&1)
disk_status=$?
if [ "$disk_status" -ne 0 ]; then
  problem "df -P / a échoué (code $disk_status) : $disk_line"
else
  used=$(printf '%s\n' "$disk_line" | awk 'NR == 2 { gsub("%", "", $5); print $5 }')
  case "$used" in
    '' | *[!0-9]*) problem "df -P / a renvoyé une valeur de disque invalide : '$used'" ;;
    *) [ "$used" -lt "$DISK_LIMIT_PERCENT" ] || problem "disque plein à ${used} %" ;;
  esac
fi

# 4. A backup was made in the last 26 hours, AND its matching photos archive exists and
#    is itself recent — a `.tar.gz.part` (an archive still being written) never counts:
#    only the exact completed `uploads-<stamp>.tar.gz` name is ever looked for.
recent_dump=$(find backups -name 'djafat-*.dump' -mmin -$BACKUP_MAX_AGE_MINUTES 2>/dev/null | sort | tail -1)
if [ -z "$recent_dump" ]; then
  problem "aucune sauvegarde de moins de 26 h dans backups/"
else
  stamp=$(basename "$recent_dump" .dump)
  stamp=${stamp#djafat-}
  archive="backups/uploads-$stamp.tar.gz"
  if [ ! -f "$archive" ]; then
    problem "sauvegarde $recent_dump sans archive de photos correspondante ($archive — un .part ne compte jamais)"
  elif [ -z "$(find "$archive" -mmin -$BACKUP_MAX_AGE_MINUTES 2>/dev/null)" ]; then
    problem "archive de photos $archive présente mais plus assez récente"
  fi
fi

# 5. The last restore check (restore-check.sh) passed, and is recent.
if [ ! -f backups/.restore-check ]; then
  problem "jamais de test de restauration (lancer ./restore-check.sh)"
elif [ -n "$(find backups/.restore-check -mtime +$RESTORE_CHECK_MAX_AGE_DAYS 2>/dev/null)" ]; then
  problem "dernier test de restauration de plus de $RESTORE_CHECK_MAX_AGE_DAYS jours"
elif ! grep -q '^OK ' backups/.restore-check; then
  problem "le dernier test de restauration a échoué : $(cut -d' ' -f3- backups/.restore-check)"
fi

alert() { # title (ASCII: it travels as an HTTP header), message
  if [ -z "$ALERT_NTFY_URL" ]; then
    echo "(no ALERT_NTFY_URL) $1: $2"
    return 0
  fi
  curl -fsS --max-time 15 -H "Title: $1" -H "Tags: rotating_light" -d "$2" "$ALERT_NTFY_URL" >/dev/null \
    || echo "alert could not be sent to ALERT_NTFY_URL"
}

now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
previous=$(cat "$STATE" 2>/dev/null || echo OK)
if [ -z "$problems" ]; then
  echo "$now OK"
  if [ "$previous" != "OK" ]; then
    alert "DJAFAT: retabli" "Tout fonctionne de nouveau ($DOMAIN, $now)."
  fi
  echo OK > "$STATE"
  exit 0
fi

# Compared without the trailing newline, the way $(cat "$STATE") reads it back.
summary=$(printf '%s' "$problems")
echo "$now PROBLEM"
echo "$summary"
if [ "$previous" != "$summary" ] || [ -n "$(find "$STATE" -mmin +$REMIND_MINUTES 2>/dev/null)" ]; then
  alert "DJAFAT: probleme" "$(printf 'Serveur %s, %s :\n%s' "$DOMAIN" "$now" "$summary")"
  echo "$summary" > "$STATE" # rewritten: the 6-hour reminder counts from now
fi
exit 1
