#!/bin/sh
# Real, isolated fixture tests for the deployment guards of install.sh
# (PLAN-DE-SUIVI A-02 / B-90). Nothing here touches a real Docker daemon, a real
# repository or a real server: `git`, `docker`, `sudo`, `usermod`, `iptables` and
# `sleep` are stubbed per test on a throwaway PATH, and the whole fake repository
# lives in a fresh temp directory. Never run install.sh itself against a server
# to test these — that is what this file is for.
# Run: sh infra/deploy/test/test-install-guards.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$HERE/../install.sh"
PASS=0
FAIL=0
SKIP=0

SHA_HEAD=1111111111111111111111111111111111111111
export SHA_HEAD

ok() {
  PASS=$((PASS + 1))
  printf '  ok    %s\n' "$1"
}
no() {
  FAIL=$((FAIL + 1))
  printf '  FAIL  %s\n' "$1"
  [ $# -gt 1 ] && printf '        %s\n' "$2"
}
# A guard that cannot run is NOT a guard that passed. On a host missing a tool
# (Git Bash has no `flock`) saying so is honest; in CI it would be a lie by
# omission, so `DEPLOY_TESTS_STRICT=1` turns every skip into a failure. Without
# it a runner silently losing `flock` would leave the lock guard unproven while
# the job still reported success.
skip() {
  if [ "${DEPLOY_TESTS_STRICT:-0}" = 1 ]; then
    no "$1" "$2 — et DEPLOY_TESTS_STRICT=1 interdit de laisser un garde-fou non vérifié"
    return
  fi
  SKIP=$((SKIP + 1))
  printf '  skip  %s — %s\n' "$1" "$2"
}

# A command named "$1" on a throwaway PATH dir, body read from stdin.
stub() {
  cat > "$TMP/bin/$1"
  chmod +x "$TMP/bin/$1"
}

setup() {
  TMP=$(mktemp -d)
  WORK="$TMP/repo/infra/deploy"
  mkdir -p "$WORK" "$TMP/bin"
  # install.sh runs `cd "$(dirname "$0")"` then REPO_DIR=$(cd ../.. && pwd), so
  # the copy under test must sit two levels below a fake repository root — the
  # repo's own copy would otherwise operate on the real infra/deploy/backups/.
  cp "$SCRIPT" "$WORK/install.sh"
  printf '{\n  "name": "djafat",\n  "version": "9.9.9"\n}\n' > "$TMP/repo/package.json"
  printf 'DOMAIN=djafat.test\n' > "$WORK/.env.prod"
  CALLS_LOG="$TMP/calls.log"
  : > "$CALLS_LOG"
  export CALLS_LOG

  stub sudo <<'EOF'
#!/bin/sh
exec "$@"
EOF
  stub usermod <<'EOF'
#!/bin/sh
exit 0
EOF
  stub iptables <<'EOF'
#!/bin/sh
exit 0
EOF
  stub sleep <<'EOF'
#!/bin/sh
exit 0
EOF
  stub git <<'EOF'
#!/bin/sh
echo "git $*" >> "$CALLS_LOG"
case "$*" in
  *pull*)
    if [ "${FAKE_PULL_FAILS:-0}" = 1 ]; then exit 1; fi
    exit 0
    ;;
  *rev-parse*)
    printf '%s\n' "$SHA_HEAD"
    exit 0
    ;;
esac
exit 0
EOF
  stub docker <<'EOF'
#!/bin/sh
echo "docker $*" >> "$CALLS_LOG"
for a in "$@"; do
  if [ "$a" = "info" ]; then exit 0; fi
done
# Unset FAKE_RUNNING_SHA means the nominal case (the API serves HEAD); set to a
# value means it serves that one; set to empty means it answers nothing at all.
case "$*" in
  *exec*api*)
    printf '%s' "${FAKE_RUNNING_SHA-$SHA_HEAD}"
    exit 0
    ;;
esac
exit 0
EOF
  PATH="$TMP/bin:$PATH"
  export PATH
}

teardown() {
  rm -rf "$TMP"
}

# Runs the copy under test from its own directory, with the environment the
# caller asks for. Output is captured so the assertions can read it.
run_install() {
  (cd "$WORK" && env USER=tester DOMAIN=djafat.test ACME_EMAIL=a@b.test MODE=demo "$@" \
    bash ./install.sh) > "$TMP/out.log" 2> "$TMP/err.log"
}

deployed() { grep -q 'up -d' "$CALLS_LOG"; }
pulled() { grep -q 'git pull' "$CALLS_LOG"; }

printf 'install.sh — garde-fous de déploiement\n'

# ---------------------------------------------------------------------------
T='un git pull en échec arrête tout, sans rien reconstruire ni redémarrer'
setup
run_install FAKE_PULL_FAILS=1
rc=$?
if [ "$rc" -eq 0 ]; then
  no "$T" "le script a réussi alors que la récupération du code a échoué"
elif deployed; then
  no "$T" "« up -d » a été lancé malgré l'échec de la récupération"
elif ! grep -q "git pull" "$TMP/err.log"; then
  no "$T" "le message d'erreur ne dit pas que git pull a échoué"
else
  ok "$T"
fi
teardown

# ---------------------------------------------------------------------------
T='SKIP_PULL=1 déploie l’état actuel sans récupérer le code'
setup
run_install SKIP_PULL=1 FAKE_PULL_FAILS=1
rc=$?
if [ "$rc" -ne 0 ]; then
  no "$T" "le script a échoué (code $rc) : $(tail -1 "$TMP/err.log")"
elif pulled; then
  no "$T" "git pull a été lancé alors que SKIP_PULL=1"
elif ! deployed; then
  no "$T" "« up -d » n'a pas été lancé"
else
  ok "$T"
fi
teardown

# ---------------------------------------------------------------------------
T='le déploiement nominal annonce la version et le commit déployés'
setup
run_install
rc=$?
if [ "$rc" -ne 0 ]; then
  no "$T" "le script a échoué (code $rc) : $(tail -1 "$TMP/err.log")"
elif ! grep -q "$SHA_HEAD" "$TMP/out.log"; then
  no "$T" "le commit déployé n'apparaît pas dans la sortie"
elif ! grep -q '9\.9\.9' "$TMP/out.log"; then
  no "$T" "la version lue dans package.json n'apparaît pas dans la sortie"
else
  ok "$T"
fi
teardown

# ---------------------------------------------------------------------------
T='un commit servi différent de celui déployé arrête le script'
setup
run_install FAKE_RUNNING_SHA=2222222222222222222222222222222222222222
rc=$?
if [ "$rc" -eq 0 ]; then
  no "$T" "le script a réussi alors que l'API sert un autre commit"
elif ! grep -q '2222222222222222222222222222222222222222' "$TMP/err.log"; then
  no "$T" "le message d'erreur ne nomme pas le commit réellement servi"
else
  ok "$T"
fi
teardown

# ---------------------------------------------------------------------------
T='une API qui ne répond pas arrête le script au bout du délai'
setup
rm -f "$TMP/bin/sleep" # le vrai sleep, sinon la boucle tourne à vide
run_install FAKE_RUNNING_SHA= HEALTH_GATE_TIMEOUT=1
rc=$?
if [ "$rc" -eq 0 ]; then
  no "$T" "le script a réussi alors que l'API n'a jamais répondu"
elif ! grep -q '/v1/health' "$TMP/err.log"; then
  no "$T" "le message d'erreur ne dit pas que /v1/health n'a pas répondu"
else
  ok "$T"
fi
teardown

# ---------------------------------------------------------------------------
T='SKIP_HEALTH_GATE=1 saute le contrôle et le dit'
setup
run_install SKIP_HEALTH_GATE=1 FAKE_RUNNING_SHA=2222222222222222222222222222222222222222
rc=$?
if [ "$rc" -ne 0 ]; then
  no "$T" "le script a échoué (code $rc) : $(tail -1 "$TMP/err.log")"
elif ! grep -q 'SKIP_HEALTH_GATE' "$TMP/out.log"; then
  no "$T" "la sortie ne signale pas que le contrôle a été ignoré"
else
  ok "$T"
fi
teardown

# ---------------------------------------------------------------------------
T='deux déploiements simultanés : le second refuse de démarrer'
setup
if ! command -v flock > /dev/null 2>&1; then
  skip "$T" "flock absent de cet hôte"
else
  mkdir -p "$WORK/backups"
  : >> "$WORK/backups/.deploy.lock"
  # Holds the VERY lock install.sh takes, the same way install.sh takes it:
  # `exec 9>>` on the same path, then `flock -n 9` on that descriptor. Three
  # things this has to get right, the first two of which a first version got
  # wrong while Windows hid them by skipping the whole test:
  #   - `flock -n 9 -c …` does NOT mean "file descriptor 9": with `-c`, flock
  #     reads its first argument as a FILE NAME, so it would have locked a file
  #     literally called `9` and left `.deploy.lock` free. Hence the fd form,
  #     which is also exactly what install.sh does;
  #   - `sleep` resolves through the stub PATH set up above, where it returns at
  #     once — the holder would have released the lock before install.sh ran.
  #     Hence the absolute `/bin/sleep`;
  #   - the final `exec` makes the subshell BECOME `sleep` instead of spawning
  #     it as a child. Without it the lock was held by the subshell while
  #     `/bin/sleep` ran as its grandchild, so `kill "$holder"` below reaped the
  #     parent and left the sleep orphaned — GitHub's runner had to clean it up
  #     ("Terminate orphan process: pid (…) (sleep)" in the 0.58.15 run).
  #     `exec` preserves open descriptors, so fd 9 — and the lock with it — is
  #     still held by that same process, and killing it releases the lock.
  (cd "$WORK" && exec 9>> backups/.deploy.lock && flock -n 9 && exec /bin/sleep 20) &
  holder=$!
  /bin/sleep 1
  # Assert the precondition instead of assuming it: if the holder never took the
  # lock, install.sh succeeding would prove nothing at all.
  if flock -n "$WORK/backups/.deploy.lock" -c true 2> /dev/null; then
    no "$T" "le verrou n'était pas tenu : le test ne prouverait rien"
  else
    run_install
    rc=$?
    if [ "$rc" -eq 0 ]; then
      no "$T" "le second déploiement a réussi malgré le verrou"
    elif deployed; then
      no "$T" "« up -d » a été lancé malgré le verrou"
    else
      ok "$T"
    fi
  fi
  kill "$holder" 2> /dev/null
  wait "$holder" 2> /dev/null
fi
teardown

# ---------------------------------------------------------------------------
printf '\n%s réussi(s), %s échec(s), %s ignoré(s)\n' "$PASS" "$FAIL" "$SKIP"
[ "$FAIL" -eq 0 ]
