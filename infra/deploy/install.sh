#!/usr/bin/env bash
# DJAFAT — installation on a fresh Ubuntu 22.04/24.04 server (Oracle Cloud
# "Always Free" Ampere, Hetzner, OVH…). Run from the cloned repository:
#
#   DOMAIN=djafat.com ACME_EMAIL=contact@djafat.com MODE=demo ./infra/deploy/install.sh
#
# Idempotent: re-running it updates the code and restarts the stack, and never
# regenerates the secrets of an existing installation.
#
# It refuses to go on when it could not fetch the code, holds a lock so two
# deployments never run at once, and checks afterwards that the API really
# serves the commit just deployed. Escape hatches, each to be used knowingly:
#
#   SKIP_PULL=1             deploy the repository as it stands, without fetching
#   SKIP_HEALTH_GATE=1      do not check which commit the API ends up serving
#   HEALTH_GATE_TIMEOUT=180 seconds to wait for that answer (default 180)
set -euo pipefail
cd "$(dirname "$0")"
DEPLOY_DIR=$(pwd)
REPO_DIR=$(cd ../.. && pwd)
MODE="${MODE:-demo}"
say() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }
die() {
  printf '\n\033[1;31m!!! %s\033[0m\n' "$*" >&2
  exit 1
}

# Un seul déploiement à la fois : deux « compose up --build » simultanés se
# disputent les mêmes conteneurs, le même réseau et la même base.
mkdir -p backups
exec 9>>backups/.deploy.lock
if command -v flock >/dev/null 2>&1; then
  flock -n 9 || die "Un autre déploiement est déjà en cours (verrou backups/.deploy.lock). Abandon : rien n'a été touché."
else
  echo "flock absent de cet hôte — pas de verrou : ne lancez pas deux déploiements à la fois."
fi

say "1/5 Paquets système et Docker"
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
fi
sudo usermod -aG docker "$USER" || true
DOCKER="docker"
docker info >/dev/null 2>&1 || DOCKER="sudo docker"

say "2/5 Pare-feu du serveur : ports 80 et 443 ouverts"
# Oracle's Ubuntu images ship an iptables REJECT rule: web ports must be
# allowed before it (the Oracle "Security List" must allow them too).
if command -v iptables >/dev/null 2>&1; then
  for port in 80 443; do
    sudo iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null \
      || sudo iptables -I INPUT -p tcp --dport "$port" -j ACCEPT
  done
  if command -v netfilter-persistent >/dev/null 2>&1; then sudo netfilter-persistent save; fi
fi

say "3/5 Code à jour"
# Pas de « || on continue » ici : un déploiement qui n'a pas pu récupérer le
# code reconstruirait et redémarrerait les services sur l'ancien code en le
# passant sous silence. Celui qui compte sur ce serveur pour être à jour
# déboguerait alors contre du code périmé.
if [ "${SKIP_PULL:-0}" = "1" ]; then
  echo "SKIP_PULL=1 — le code n'est pas récupéré : on déploie l'état actuel du dépôt."
else
  git -C "$REPO_DIR" pull --ff-only \
    || die "Échec de « git pull --ff-only ». Rien n'a été reconstruit ni redémarré. Corrigez le dépôt (conflit, branche divergente, réseau), ou relancez avec SKIP_PULL=1 pour déployer l'état actuel en connaissance de cause."
fi
GIT_SHA=$(git -C "$REPO_DIR" rev-parse HEAD)
APP_VERSION=$(grep -m1 '"version"' "$REPO_DIR/package.json" | sed 's/.*: *"\([^"]*\)".*/\1/')
export GIT_SHA APP_VERSION
echo "À déployer : version ${APP_VERSION:-?} — commit $GIT_SHA"

say "4/5 Clés secrètes (créées une seule fois, gardées sur ce serveur)"
if [ ! -f .env.prod ]; then
  : "${DOMAIN:?Indiquez DOMAIN=djafat.com}"
  : "${ACME_EMAIL:?Indiquez ACME_EMAIL=votre@email}"
  DOMAIN="$DOMAIN" ACME_EMAIL="$ACME_EMAIL" MODE="$MODE" ./gen-secrets.sh
else
  echo ".env.prod existe déjà — clés conservées."
fi

say "5/5 Construction et démarrage (10 à 20 minutes la première fois)"
PROFILE=()
grep -q '^SEED_DEMO=1' .env.prod && PROFILE=(--profile demo)
$DOCKER compose --env-file .env.prod -f docker-compose.prod.yml "${PROFILE[@]}" up -d --build

say "Vérification : l'API annonce-t-elle le commit qu'on vient de déployer ?"
# Sans ce contrôle, « le script a fini sans erreur » ne dit pas que la nouvelle
# image tourne. On interroge l'API depuis son propre conteneur, pour ne dépendre
# ni du DNS ni des certificats, qui n'existent pas encore à la première install.
if [ "${SKIP_HEALTH_GATE:-0}" = "1" ]; then
  echo "SKIP_HEALTH_GATE=1 — contrôle ignoré : le commit en service n'est pas vérifié."
else
  TIMEOUT="${HEALTH_GATE_TIMEOUT:-180}"
  DEADLINE=$((SECONDS + TIMEOUT))
  RUNNING=""
  PROBE='fetch("http://127.0.0.1:3001/v1/health").then(r=>r.json()).then(j=>process.stdout.write(String(j.commit))).catch(()=>process.exit(1))'
  while [ "$SECONDS" -lt "$DEADLINE" ]; do
    if RUNNING=$($DOCKER compose --env-file .env.prod -f docker-compose.prod.yml "${PROFILE[@]}" \
      exec -T api node -e "$PROBE" 2>/dev/null); then
      if [ -n "$RUNNING" ]; then break; fi
    fi
    RUNNING=""
    sleep 5
  done
  if [ -z "$RUNNING" ]; then
    die "L'API n'a pas répondu à /v1/health en ${TIMEOUT} s. Les conteneurs construisent peut-être encore : regardez les journaux avant de considérer ce déploiement comme fait."
  elif [ "$RUNNING" != "$GIT_SHA" ]; then
    die "L'API annonce le commit $RUNNING alors que $GIT_SHA vient d'être déployé : l'image n'a pas été reconstruite. Ne considérez pas ce déploiement comme fait."
  fi
  echo "OK — l'API sert bien la version $APP_VERSION, commit $GIT_SHA."
fi

say "État des services"
$DOCKER compose --env-file .env.prod -f docker-compose.prod.yml "${PROFILE[@]}" ps
DOMAIN_SET=$(grep '^DOMAIN=' .env.prod | cut -d= -f2)
cat <<EOF

DJAFAT démarre. Dans quelques minutes (le temps des certificats HTTPS) :
  https://$DOMAIN_SET          site client
  https://admin.$DOMAIN_SET    administration
  https://resto.$DOMAIN_SET    restaurants
  https://livreur.$DOMAIN_SET  app livreur
  https://api.$DOMAIN_SET/v1/health

Les adresses doivent déjà pointer vers ce serveur chez Namecheap.
Journaux : cd $DEPLOY_DIR && $DOCKER compose --env-file .env.prod -f docker-compose.prod.yml logs -f
EOF
