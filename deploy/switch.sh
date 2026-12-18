#!/usr/bin/env bash
# The deploy (ADR-0032 §5, ADR-0041 §2 and §4, ADR-0045 §3): copies the database, pins the image of a commit by
# its digest in the Quadlet's Image= line, restarts the service and waits until /api/health reports exactly that
# commit. If it does not (a failed migration, a crash), it puts back the previous image and the database copy,
# and fails. Keeps the current and the previous image, and the last 5 database copies.
#   No arguments: the last commit of main. ferrebress-deploy.service runs it so when the webhook arrives and
#   once when the machine starts (catching up with a merge it missed); the request never chooses the commit. If
#   GitHub cannot be reached, the current version stays and it ends without error.
#   sudo deploy/switch.sh <commit>: going back (or forward) by hand, only the admin over SSH.
# It runs as ferrebress (install-common.sh copies it to ~ferrebress/deploy/); with sudo it runs that copy as
# ferrebress. One at a time (flock), and no switch within 60 s of the last one.
# shellcheck source-path=SCRIPTDIR
set -euo pipefail

if [[ $(id -u) -eq 0 ]]; then
  source "$(dirname "$0")/app-user.sh"
  as_app "$APP_HOME/deploy/switch.sh" "$@"
  exit
fi

QUADLET=$HOME/.config/containers/systemd/ferrebress.container
STATE=$HOME/.local/state/ferrebress-deploy
DB=$HOME/data/ferrebress.db
BACKUPS=$HOME/data/backups
MIN_GAP=60
KEPT_BACKUPS=5

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

# The version /api/health reports on the loopback (ADR-0041 §6), empty if it does not answer.
running_version() {
  local body
  body=$(curl -fs --max-time 5 "http://127.0.0.1:$PORT/api/health") || return 0
  [[ $body =~ \"version\":\"([^\"]*)\" ]] && echo "${BASH_REMATCH[1]}"
  return 0
}

# Up to two minutes for exactly that version (an empty one: any): the new instance migrates before it answers.
wait_for() {
  local version
  for _ in $(seq 60); do
    version=$(running_version)
    [[ -n $version && ($1 == "" || $version == "$1") ]] && return 0
    sleep 2
  done
  return 1
}

# A consistent copy taken while the instance runs (VACUUM INTO, as data-copy.sh); it never leaves the machine.
backup_db() {
  local file copies
  [[ -f $DB ]] || return 0
  mkdir -p "$BACKUPS"
  chmod 700 "$BACKUPS"
  file=$BACKUPS/$(date -u +%Y%m%dT%H%M%SZ)-${1:-unknown}.db
  python3 -I -c 'import sqlite3, sys
db = sqlite3.connect(sys.argv[1], timeout=30)
db.execute("vacuum into ?", (sys.argv[2],))
db.close()' "$DB" "$file" || fail "No pude copiar la base: no despliego."
  chmod 600 "$file"
  shopt -s nullglob
  copies=("$BACKUPS"/*.db)
  for ((i = 0; i < ${#copies[@]} - KEPT_BACKUPS; i++)); do rm -f "${copies[i]}"; done
  echo "$file"
}

# With the service stopped: the copy replaces the database and its WAL files.
restore_db() {
  [[ -n $1 ]] || return 0
  install -m 600 "$1" "$DB.restoring"
  mv -f "$DB.restoring" "$DB"
  rm -f "$DB-wal" "$DB-shm"
}

set_image() {
  sed -i "s#^Image=.*#Image=$1#" "$QUADLET"
  systemctl --user daemon-reload
}

# Every other image of the repository goes: untagged first, so that one with several tags can be removed; one
# in use stays.
prune_images() {
  local id digest
  podman images --noheading --format '{{.ID}} {{.Digest}}' "$REPO" | sort -u | while read -r id digest; do
    [[ $digest == "$1" || $digest == "$2" ]] && continue
    podman untag "$id" >/dev/null 2>&1 || true
    podman rmi "$id" >/dev/null 2>&1 || true
  done
}

# A stolen secret can only redeploy main, and at most once a minute.
check_gap() {
  local last=$STATE/last-switch
  [[ -f $last ]] || return 0
  (($(date +%s) - $(stat -c %Y "$last") >= MIN_GAP)) || fail "Hubo un despliegue hace menos de un minuto: probá de nuevo en un rato."
}

# Without GitHub (or GHCR) and with no commit given, the current version stays: not an error.
keep_current() {
  echo "$1: sigue la versión actual." >&2
  exit 0
}

# The commit given, or the last of main; nothing (and a notice) when GitHub cannot be reached.
target_commit() {
  local commit=$1
  if [[ -z $commit ]]; then
    commit=$(git ls-remote "https://github.com/${REPO#ghcr.io/}.git" refs/heads/main) || keep_current "No llego a GitHub"
    commit=${commit%%[[:space:]]*}
  fi
  [[ $commit =~ ^[0-9a-f]{40}$ ]] || fail "El commit va completo, con sus 40 caracteres."
  echo "$commit"
}

roll_back() {
  local image=$1 backup=$2
  podman logs --tail 30 ferrebress >&2 || true
  echo "La versión nueva no informó su commit en /api/health: vuelvo a $image y a la copia de la base." >&2
  set_image "$image"
  systemctl --user stop ferrebress.service
  restore_db "$backup"
  systemctl --user start ferrebress.service
  wait_for "" || fail "Tampoco responde la versión anterior: podman logs ferrebress."
}

switch_to() {
  local commit=$1 given=$2 current digest backup
  current=$(sed -n 's/^Image=//p' "$QUADLET")
  if ! podman pull -q "$REPO:$commit" >/dev/null; then
    [[ -n $given ]] || keep_current "No pude bajar la imagen de $commit"
    fail "No hay imagen de $commit en GHCR (¿terminó el workflow «Despliegue»?)."
  fi
  digest=$(podman image inspect --format '{{.Digest}}' "$REPO:$commit")
  backup=$(backup_db "$(running_version)")
  touch "$STATE/last-switch"
  echo "Desplegando $commit ($digest)…"
  set_image "$REPO@$digest"
  systemctl --user restart ferrebress.service
  if wait_for "$commit"; then
    prune_images "$digest" "${current#*@}"
    echo "Desplegado $commit."
    return 0
  fi
  roll_back "$current" "$backup"
  fail "No se desplegó $commit; quedaron la versión y la base anteriores."
}

main() {
  [[ $(id -un) == ferrebress ]] || fail "Correlo con sudo."
  [[ $# -le 1 ]] || fail "Uso: sudo $0 [<commit>]"
  mkdir -p "$STATE"
  chmod 700 "$STATE"
  exec 9>"$STATE/lock"
  flock -w 900 9 || fail "Hay otro despliegue en curso."
  REPO=$(sed -n 's/^Image=\(.*\)@.*/\1/p' "$QUADLET")
  [[ $REPO =~ ^ghcr\.io/[a-z0-9-]+/[a-z0-9._-]+$ ]] || fail "La línea Image= de $QUADLET no es una imagen de GHCR fijada por digest."
  PORT=$(sed -n 's/^PublishPort=127\.0\.0\.1:\([0-9]*\):.*/\1/p' "$QUADLET")
  local commit
  commit=$(target_commit "${1:-}")
  [[ -n $commit ]] || return 0
  # When the machine starts, the instance may still be starting: wait for it before comparing.
  wait_for "" || true
  if [[ $(running_version) == "$commit" ]]; then
    echo "Ya está desplegado $commit."
    return 0
  fi
  check_gap
  switch_to "$commit" "${1:-}"
}

main "$@"
