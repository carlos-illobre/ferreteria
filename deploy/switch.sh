#!/usr/bin/env bash
# The deploy (ADR-0032 §5, ADR-0041 §2, §4 and §6, ADR-0045 §3): checks the image's signature (signature.sh),
# copies the database, pins the image of a commit by its digest in the Quadlet's Image= line, restarts the service
# and waits until its health endpoint reports exactly that commit. If it does not (a failed migration, a crash),
# it puts back the previous image and the database copy, and fails. Keeps the current and the previous image, and
# the last 5 database copies in ~/backups, outside the folder the container can write.
#   No arguments: the image of the tag :main, which deploy.yml moves only when an image file changed; the commit
#   is its label org.opencontainers.image.revision, which counts only if deploy.yml on main signed that image for
#   that commit. If its digest is the one running, it does nothing (no copy, no restart, no check).
#   <APP_NAME>-deploy.service runs it so on each ntfy notice and once when the machine starts (catching up with a
#   merge it missed); the request never chooses the image. Before :main exists, the last commit of main (git
#   ls-remote). If GHCR (and GitHub) cannot be reached, the current version stays and it ends without error.
#   sudo deploy/switch.sh --instalacion <nombre> <commit>: going back (or forward) by hand, only the admin over SSH,
#   naming the installation (RF-CF-24): another name, or none, stops before anything; also signed. In production
#   and preproduction, with their own deploy/ambiente, the only way (ADR-0032 §12, ADR-0057 §4): without a commit it stops.
#   --construida <digest> <image before>: build-here.sh's last step (ADR-0032 §11), the image it built on this machine,
#   without a signature but noted by root in built/ next to this file; only if the version that runs is still the one it
#   saw. While one of those runs, the deploy of main takes a newer signed image or its same commit, never an older one.
# Generic: the app's names, health endpoint and database come from app.conf and the installation's names from
# app-user.sh, next to it. It runs as the app's user (install-common.sh copies it, signature.sh, app.conf, app-user.sh
# and the environment file to root's /usr/local/lib/<APP_NAME>-deploy/); with sudo it runs that copy as that user.
# One at a time (flock), and no switch within 60 s of the last one.
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/app-user.sh"

if [[ $(id -u) -eq 0 ]]; then
  as_app "$DEPLOY_HOME/switch.sh" "$@"
  exit
fi

QUADLET=$HOME/.config/containers/systemd/$APP_NAME.container
STATE=$HOME/.local/state/$APP_NAME-deploy
# No database in app.conf: no copy before switching, and a rollback only puts back the image.
DB=${APP_DB_FILE:+$HOME/data/$APP_DB_FILE}
# Not in data/: the container could swap it for a link or delete the copies.
BACKUPS=$HOME/backups
# Root's note of the images built here, next to this copy.
BUILT_HERE=$(dirname "$0")/built
MIN_GAP=60
KEPT_BACKUPS=5

# The version the health endpoint reports on the app's socket (ADR-0041 §6, ADR-0043 §3), empty if it does not
# answer.
running_version() {
  local body
  body=$(curl -fs --max-time 5 --unix-socket "$SOCKET" "http://localhost$APP_HEALTH_PATH") || return 0
  [[ $body =~ \"$APP_VERSION_FIELD\":\"([^\"]*)\" ]] && echo "${BASH_REMATCH[1]}"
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
# Named after the running commit, which must have a commit's shape: the container says it.
backup_db() {
  local file copies version=unknown
  [[ -n $DB && -f $DB ]] || return 0
  [[ ! $1 =~ ^[0-9a-f]{40}$ ]] || version=$1
  mkdir -p "$BACKUPS"
  chmod 700 "$BACKUPS"
  room_for "$(stat -c %s "$DB")" "$BACKUPS" ||
    fail "No hay lugar en el disco para copiar la base (hace falta el doble de lo que ocupa): no despliego. Borrá copias viejas de $BACKUPS o liberá lugar."
  file=$BACKUPS/$(date -u +%Y%m%dT%H%M%SZ)-$version.db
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

# Every other image of the repository, or built here, goes: untagged first, so that one with several tags can be removed; one
# in use stays.
prune_images() {
  local id digest
  {
    podman images --noheading --format '{{.ID}} {{.Digest}}' "$REPO"
    podman images --noheading --format '{{.ID}} {{.Digest}}' "$BUILT_IMAGE"
  } | sort -u | while read -r id digest; do
    [[ $digest == "$1" || $digest == "$2" ]] && continue
    podman untag "$id" >/dev/null 2>&1 || true
    podman rmi "$id" >/dev/null 2>&1 || true
  done
}

# A stolen secret can only redeploy the image of main, and at most once a minute.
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

digest_of() {
  podman image inspect --format '{{.Digest}}' "$1"
}

# The image of a commit given by hand: it must exist.
pull_commit() {
  podman pull -q "$REPO:$1" >/dev/null || fail "No hay imagen de $1 en GHCR (¿terminó el workflow «Despliegue»?)."
  digest_of "$REPO:$1"
}

# The image of main, into TARGET_COMMIT and TARGET_DIGEST: the tag :main and the commit of its label (main checks
# its signature). Without the tag (before deploy.yml first moves it), the image of the last commit of main.
main_image() {
  local commit
  if podman pull -q "$REPO:main" >/dev/null; then
    commit=$(podman image inspect --format '{{index .Labels "org.opencontainers.image.revision"}}' "$REPO:main")
    [[ $commit =~ ^[0-9a-f]{40}$ ]] || fail "La imagen :main no dice su commit (etiqueta org.opencontainers.image.revision): no despliego."
    TARGET_COMMIT=$commit
    TARGET_DIGEST=$(digest_of "$REPO:main")
    return 0
  fi
  commit=$(git ls-remote "https://github.com/${REPO#ghcr.io/}.git" refs/heads/main) || keep_current "No llego a GHCR ni a GitHub"
  commit=${commit%%[[:space:]]*}
  [[ $commit =~ ^[0-9a-f]{40}$ ]] || keep_current "GitHub no dio el último commit de main"
  podman pull -q "$REPO:$commit" >/dev/null || keep_current "No pude bajar :main ni la imagen de $commit"
  TARGET_COMMIT=$commit
  TARGET_DIGEST=$(digest_of "$REPO:$commit")
}

roll_back() {
  local image=$1 backup=$2
  podman logs --tail 30 "$APP_NAME" >&2 || true
  echo "La versión nueva no informó su commit en $APP_HEALTH_PATH: vuelvo a $image${backup:+ y a la copia de la base}." >&2
  set_image "$image"
  systemctl --user stop "$APP_NAME.service" || true
  restore_db "$backup"
  systemctl --user start "$APP_NAME.service" || true
  wait_for "" || fail "Tampoco responde la versión anterior: podman logs $APP_NAME."
}

switch_to() {
  local commit=$1 image=$2 current backup
  current=$(sed -n 's/^Image=//p' "$QUADLET")
  backup=$(backup_db "$(running_version)")
  touch "$STATE/last-switch"
  echo "Desplegando $commit (${image#*@})…"
  set_image "$image"
  if systemctl --user restart "$APP_NAME.service" && wait_for "$commit"; then
    prune_images "${image#*@}" "${current#*@}"
    echo "Desplegado $commit."
    return 0
  fi
  roll_back "$current" "$backup"
  fail "No se desplegó $commit; quedaron la versión y la base anteriores."
}

# The signature of deploy.yml on main for that commit, strict as always; GHCR may take a few seconds to show one just
# pushed (it has no referrers API: the signature goes in the index of the tag sha256-<digest>), so up to three
# looks, 10 s apart, before giving up with nothing changed.
signed() {
  local try
  for try in 1 2 3; do
    "$(dirname "$0")/signature.sh" verify "$1" "$2" && return 0
    [[ $try -eq 3 ]] || { echo "No veo todavía la firma de $2 en GHCR: pruebo de nuevo en 10 s." >&2; sleep 10; }
  done
  return 1
}

# The repository of the images on GHCR: the Image= line's or, while an image built here runs, the one root noted.
image_repo() {
  local image=$1 repo=${1%@*}
  [[ $image != "$BUILT_IMAGE"@* ]] || repo=$(cat "$BUILT_HERE/repository" 2>/dev/null) || true
  [[ $image == *@* && $repo =~ ^ghcr\.io/[a-z0-9-]+/[a-z0-9._-]+$ ]] || return 1
  echo "$repo"
}

# While an image built here runs, whether the commit of :main is one of those before it (root's note lists its history,
# itself first): the tag stays behind when GitHub publishes nothing, and going back would leave an older version on a
# database already migrated.
older_than_built() {
  local built
  [[ $1 == "$BUILT_IMAGE"@* ]] || return 1
  built=$(built_commit "$1") ||
    fail "La imagen que corre ($1) no la construyó deploy/build-here.sh y no sé si $2 es más nueva: pedí la versión con su commit (switch.sh --instalacion $APP_NAME <commit>)."
  [[ $2 != "$built" ]] && grep -qxF -- "$2" "$BUILT_HERE/${1#*@sha256:}"
}

# The image build-here.sh built, root's note of its digest being its proof.
switch_to_built() {
  local image=$BUILT_IMAGE@$1 commit
  commit=$(built_commit "$image") || fail "La imagen $image no la construyó deploy/build-here.sh: no la uso."
  [[ $(sed -n 's/^Image=//p' "$QUADLET") == "$2" ]] ||
    fail "Mientras se construía, otro despliegue cambió la versión: sigue la que puso ese despliegue. Para construir igual, corré build-here.sh de nuevo."
  # An instance still starting: its version names the copy of the database.
  wait_for "" || true
  switch_to "$commit" "$image"
}

main() {
  local built=()
  say_installation
  [[ $(id -un) == "$APP_NAME" ]] || fail "Correlo con sudo."
  if [[ ${1:-} == --construida ]]; then
    [[ $# -eq 3 ]] || fail "--construida la usa deploy/build-here.sh: corré ese."
    [[ $CLONE_ENVIRONMENT != preproduccion ]] || fail "Preproducción solo acepta imágenes firmadas (RF-CF-25)."
    built=("$2" "$3")
    set --
  fi
  installation_option "$@"
  set -- "${ARGS[@]}"
  [[ $# -le 1 ]] || fail "Uso: sudo $0 [--instalacion <nombre> <commit>]"
  [[ $# -eq 1 || -z $CLONE_ENVIRONMENT ]] ||
    fail "$APP_NAME no sigue main sola: pedí la versión con su commit, sudo <clon>/deploy/switch.sh --instalacion $APP_NAME <commit>."
  # A version by hand changes the database (its migrations): it names the installation (RF-CF-24). The deploy of main
  # (no arguments, the deploy unit's) does not.
  [[ $# -eq 0 ]] || named_installation
  mkdir -p "$STATE"
  chmod 700 "$STATE"
  exec 9>"$STATE/lock"
  flock -w 900 9 || fail "Hay otro despliegue en curso."
  local commit digest running
  running=$(sed -n 's/^Image=//p' "$QUADLET")
  REPO=$(image_repo "$running") || fail "La línea Image= de $QUADLET no es una imagen de GHCR fijada por digest, ni una construida acá."
  # The socket's folder on the machine is the one the Quadlet mounts at /run/web (app.container).
  SOCKET=$(sed -n 's#^Volume=\(/run/[a-z0-9-]*\):/run/web$#\1#p' "$QUADLET")/http.sock
  [[ $SOCKET != /http.sock ]] || fail "$QUADLET no monta la carpeta del socket en /run/web: volvé a correr el instalador."
  if [[ ${#built[@]} -gt 0 ]]; then
    switch_to_built "${built[@]}"
    return 0
  fi
  if [[ $# -eq 1 ]]; then
    commit=$1
    [[ $commit =~ ^[0-9a-f]{40}$ ]] || fail "El commit va completo, con sus 40 caracteres."
    # When the machine starts, the instance may still be starting: wait for it before comparing.
    wait_for "" || true
    if [[ $(running_version) == "$commit" ]]; then
      echo "Ya está desplegado $commit."
      return 0
    fi
    check_gap
    digest=$(pull_commit "$commit")
  else
    main_image
    commit=$TARGET_COMMIT digest=$TARGET_DIGEST
    # The same image that runs: a merge that changed no image file, or the machine starting.
    if [[ ${running#*@} == "$digest" ]]; then
      echo "Ya está desplegado $commit."
      return 0
    fi
    if older_than_built "$running" "$commit"; then
      echo "La última imagen de GitHub ($commit) es más vieja que la versión construida acá: sigue la que corre."
      return 0
    fi
    wait_for "" || true
    check_gap
  fi
  # Anyone who can push to the repository can push to GHCR and move a tag; only deploy.yml on main signs.
  signed "$REPO@$digest" "$commit"
  switch_to "$commit" "$REPO@$digest"
}

main "$@"
