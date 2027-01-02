#!/usr/bin/env bash
# Builds a version of main on this machine and switches to it: the way out while GitHub Actions does not run (ADR-0032
# §11). Only the admin over SSH; nothing starts it from outside. Generic: what is the app's own comes from app.conf.
#   sudo deploy/build-here.sh                          the last commit of main
#   sudo deploy/build-here.sh --commit <full sha>      another commit main had
#   --yes                                              without the question
# It takes the source from GitHub over HTTPS into a folder of its own (never this clone's files), builds the image with
# the workflow's Dockerfile and arguments (imagen.yml) as the app's user, with low priority and its own caps, notes its
# digest as root and hands it to the same switch.sh an automatic deploy runs. Nothing changes until that last step: cut
# before it, what it left goes; from there it cannot be cut. It leaves root's copies of the deploy scripts up to date, so
# the installer is not needed first. Preproduction only takes signed images (RF-CF-25): there it stops.
# Exit status: 0 the version asked for runs (also if it already did); 1 it does not, and the one before stays; 2 wrong
# options; 129, 130 or 143 cut (HUP, INT, TERM).
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/install-common.sh"

# The build's caps: one processor, so the app that runs keeps the other, and memory for Vite.
BUILD_CPUS=1
BUILD_MEMORY_GB=3
# Free disk to start: what a build takes at its peak (1.3 GB), rounded up, and as much again for the app (room_for).
BUILD_DISK_BYTES=2000000000
BUILD_UNIT=$APP_NAME-build
BUILD_LOCK=/run/$APP_NAME-build.lock
WANTED=""
ASK=yes

wrong_options() {
  echo "ERROR: $*" >&2
  echo "Uso: sudo $0 [--commit <commit completo de main>] [--yes]" >&2
  exit 2
}

parse_options() {
  while [[ $# -gt 0 ]]; do
    case $1 in
      --commit)
        [[ ${2:-} =~ ^[0-9a-f]{40}$ ]] || wrong_options "--commit: el commit va completo, con sus 40 caracteres."
        WANTED=$2
        shift 2
        ;;
      --yes) ASK=no && shift ;;
      *) wrong_options "No conozco la opción «$1»." ;;
    esac
  done
}

step() { echo "==> $*"; }

# Before anything changes.
check_machine() {
  check_app_conf
  [[ $CLONE_ENVIRONMENT != preproduccion ]] ||
    fail "Preproducción solo acepta versiones firmadas por GitHub (RF-CF-25): no construye acá. No cambió nada."
  check_clone
  if ! installation_exists || [[ ! -x $DEPLOY_HOME/switch.sh ]]; then
    fail "$APP_NAME no está instalada en esta máquina: primero el instalador (deploy/README.md)."
  fi
  read_home 's/^Volume=//p' ".config/containers/systemd/$APP_NAME.container" | grep -qxF "$APP_SOCKET_DIR:/run/web" ||
    fail "La instalación es de antes del socket: volvé a correr el instalador. No cambió nada."
}

# One build at a time; root's and 600, like backup-restore.sh's.
take_lock() {
  (umask 077 && : >>"$BUILD_LOCK")
  exec {BUILD_LOCK_FD}>>"$BUILD_LOCK"
  flock -n "$BUILD_LOCK_FD" || fail "Ya hay una construcción en curso: esperá que termine. No cambió nada."
  clean_up
  trap clean_up EXIT
  trap 'interrupted 129' HUP
  trap 'interrupted 130' INT
  trap 'interrupted 143' TERM
}

interrupted() {
  echo "Cortado: no cambió nada, sigue la versión que corre." >&2 || true
  exit "$1"
}

# What a build left, this one's or one that was cut: its unit, its folder (with its own image store, apart from the
# app's; its files belong to subordinate ids, so the user's namespace deletes them), its image if it is not the installed
# one, and root's notes of images that are gone.
clean_up() {
  local image digest kept note
  trap '' HUP INT TERM
  as_app systemctl --user stop "$BUILD_UNIT.service" >/dev/null 2>&1 || true
  as_app systemctl --user reset-failed "$BUILD_UNIT.service" >/dev/null 2>&1 || true
  if as_app test -e "$BUILD_DIR"; then remove_build_dir || echo "AVISO: quedaron restos en $BUILD_DIR: los borra la próxima vez." >&2; fi
  image=$(installed_image)
  if [[ -n ${NEW_IMAGE:-} && $image != "$NEW_IMAGE" ]]; then
    as_app podman rmi "$BUILT_IMAGE:$COMMIT" >/dev/null 2>&1 || true
  fi
  # Without the list, no note goes.
  kept=$(as_app podman images --noheading --format '{{.Digest}}' "$BUILT_IMAGE" 2>/dev/null) || return 0
  for note in "$BUILT_HERE"/*; do
    digest=$(basename "$note")
    [[ ! $digest =~ ^[0-9a-f]{64}$ || $image == *"@sha256:$digest" ]] || grep -qxF "sha256:$digest" <<<"$kept" ||
      rm -f -- "$note"
  done
}

# In the user's namespace, where its files' ids and the mounts a cut build left are.
remove_build_dir() {
  # shellcheck disable=SC2016 # expanded by that sh
  as_app podman unshare sh -c 'awk -v dir="$1/" "index(\$5, dir) == 1 { print \$5 }" /proc/self/mountinfo | sort -r |
    while IFS= read -r mount; do umount -l -- "$mount"; done
    rm -rf -- "$1"' _ "$BUILD_DIR"
}

# git as the app's user, never asking for a password: the repository is public.
app_git() {
  as_app env GIT_TERMINAL_PROMPT=0 nice -n 19 git "$@"
}

history_git() { app_git -C "$BUILD_DIR/history.git" "$@"; }

# The commits of main alone, without files (about 1 MB): what there is, its number and what comes before what.
fetch_history() {
  step "Leo las versiones de main en GitHub…"
  as_app install -d -m 700 "$BUILD_DIR"
  app_git clone -q --bare --filter=tree:0 --single-branch --branch main "$SOURCE_URL" "$BUILD_DIR/history.git" ||
    fail "No pude leer main de $SOURCE_URL. No cambió nada: sigue la versión que corre."
}

# Only a commit main itself had (first parent), as the workflow builds: not one from inside a merged branch.
choose_commit() {
  COMMIT=${WANTED:-$(history_git rev-parse refs/heads/main)}
  [[ $COMMIT =~ ^[0-9a-f]{40}$ ]] || fail "GitHub no dio el último commit de main. No cambió nada."
  history_git rev-list --first-parent refs/heads/main | grep -xF -- "$COMMIT" >/dev/null ||
    fail "$COMMIT no es una versión de main. No cambió nada."
  NUMBER=$(history_git rev-list --count --first-parent "$COMMIT")
  [[ $NUMBER =~ ^[1-9][0-9]*$ ]] || fail "No pude contar las versiones de main. No cambió nada."
}

# The version that answers now, empty if none does.
running_commit() {
  local body
  body=$(curl -fs --max-time 5 --unix-socket "$APP_SOCKET" "http://localhost$APP_HEALTH_PATH") || return 0
  [[ ! $body =~ \"$APP_VERSION_FIELD\":\"([0-9a-f]{40})\" ]] || echo "${BASH_REMATCH[1]}"
}

show_version() {
  local date title
  # --no-mailmap: with it, git would fetch the files' list this history does not have.
  date=$(history_git log -1 --no-mailmap --format=%cd --date=format:'%d/%m/%Y %H:%M' "$COMMIT")
  # Text from a commit: nothing that could move the terminal's cursor or colour it.
  title=$(history_git log -1 --no-mailmap --format=%s "$COMMIT" | tr -d '\000-\037\177' | LC_ALL=C sed 's/\xc2[\x80-\x9f]//g')
  echo
  echo "  Versión $NUMBER (el número que muestran las pantallas)"
  echo "  Commit  $COMMIT"
  echo "  Fecha   $date"
  echo "  Título  $title"
  echo "  Corre   ${RUNNING:-ninguna versión responde}"
  if [[ -n $RUNNING && $RUNNING != "$COMMIT" ]] && history_git merge-base --is-ancestor "$COMMIT" "$RUNNING" 2>/dev/null; then
    echo "  OJO: es más vieja que la que corre; la base ya migrada puede no servirle (si no arranca, vuelve sola)."
  fi
  echo
}

confirm() {
  local answer=""
  [[ $ASK == yes ]] || return 0
  read -r -p "¿La construyo acá y la pongo en $APP_NAME? (s/n) " answer || true
  [[ $answer == [sS]* ]] || fail "Sin un «s» no sigo. No cambió nada."
}

check_disk() {
  room_for "$BUILD_DISK_BYTES" "$APP_HOME" ||
    fail "No hay lugar en el disco para construir: hacen falta $((2 * BUILD_DISK_BYTES / 1000000000)) GB libres. No cambió nada."
}

fetch_source() {
  step "Bajo el código de esa versión…"
  app_git init -q "$BUILD_DIR/source"
  # The commit's own hash proves what came.
  if ! app_git -C "$BUILD_DIR/source" fetch -q --depth=1 "$SOURCE_URL" "$COMMIT" ||
    ! app_git -C "$BUILD_DIR/source" checkout -q --detach "$COMMIT"; then
    fail "No pude bajar el código de $COMMIT. No cambió nada: sigue la versión que corre."
  fi
}

# podman build in a unit of the app's user, so its caps count and stopping the unit ends all of it: the last to get
# processor and disk, and the first to go if the machine runs out of memory. Each RUN has a cgroup of its own outside the
# unit, so it takes the same caps by itself (--memory, --cpu-quota). Its own image store (--root): the app's never has a
# half-built image nor a stage of it. --format docker keeps the Dockerfile's HEALTHCHECK, as GitHub's. What it says is cut
# to a line per step; if it fails, its last lines.
build_image() {
  local slug=$1 owner=${1%%/*} name=${1#*/} status=0 line last=()
  step "Construyo la imagen en este servidor, con poca prioridad: tarda varios minutos y la aplicación sigue andando…"
  as_app install -d -m 700 "$BUILD_DIR/tmp"
  as_app systemd-run --user --quiet --collect --wait --pipe --unit="$BUILD_UNIT" -p Nice=19 -p CPUWeight=1 \
    -p IOSchedulingClass=idle -p CPUQuota="$((BUILD_CPUS * 100))%" -p MemoryMax="${BUILD_MEMORY_GB}G" \
    -p MemorySwapMax=0 -p OOMScoreAdjust=1000 -p RuntimeMaxSec=2h -E TMPDIR="$BUILD_DIR/tmp" \
    podman --root "$BUILD_DIR/store" --runroot "$BUILD_DIR/run" build --format docker --layers=false --force-rm \
    --memory="${BUILD_MEMORY_GB}g" --memory-swap="${BUILD_MEMORY_GB}g" --cpu-period=100000 \
    --cpu-quota="$((BUILD_CPUS * 100000))" -f "$BUILD_DIR/source/deploy/Dockerfile" \
    --build-arg VERSION="$COMMIT" --build-arg BUILD_NUMBER="$NUMBER" \
    --build-arg PUBLIC_DEMO_URL="https://$owner.github.io/$name/" \
    --label "org.opencontainers.image.source=https://github.com/$slug" \
    -t "$BUILT_IMAGE:$COMMIT" "$BUILD_DIR/source" </dev/null 2>&1 | {
    while IFS= read -r line; do
      line=${line//[$'\001'-$'\037\177']/}
      last+=("$line")
      [[ ${#last[@]} -le 40 ]] || last=("${last[@]:1}")
      [[ ! $line =~ ^(\[([0-9]+)/([0-9]+)\]\ )?STEP\ ([0-9]+)/([0-9]+): ]] ||
        echo "    parte ${BASH_REMATCH[2]:-1} de ${BASH_REMATCH[3]:-1}, paso ${BASH_REMATCH[4]} de ${BASH_REMATCH[5]}"
    done
    printf '%s\n' "${last[@]}" | write_as_app "$BUILD_DIR/last-lines"
  } &
  # Waited for, not run in front: bash attends a signal at once, and clean_up stops the unit.
  wait $! || status=$?
  [[ $status -eq 0 ]] || {
    as_app cat "$BUILD_DIR/last-lines" >&2 || true
    fail "No se pudo construir la imagen (arriba, lo último que dijo). No cambió nada: sigue la versión que corre."
  }
}

# From the build's store to the app's, and its digest there. A previous image of the same commit loses its name first.
load_image() {
  local label digest installed
  step "Guardo la imagen…"
  # The installed image keeps a name of its own: the same commit built again takes the one it had.
  installed=$(installed_image)
  [[ $installed != "$BUILT_IMAGE"@* ]] || as_app podman tag "$installed" "$BUILT_IMAGE:installed" 2>/dev/null || true
  as_app podman rmi "$BUILT_IMAGE:$COMMIT" >/dev/null 2>&1 || true
  # shellcheck disable=SC2016 # expanded by that bash
  as_app env TMPDIR="$BUILD_DIR/tmp" nice -n 19 bash -euo pipefail -c \
    'podman --root "$1/store" --runroot "$1/run" save --format docker-archive "$2" | podman load -q' _ \
    "$BUILD_DIR" "$BUILT_IMAGE:$COMMIT" >/dev/null || fail "No pude guardar la imagen. No cambió nada: sigue la versión que corre."
  digest=$(as_app podman image inspect --format '{{.Digest}}' "$BUILT_IMAGE:$COMMIT")
  label=$(as_app podman image inspect --format '{{index .Labels "org.opencontainers.image.revision"}}' "$BUILT_IMAGE:$COMMIT")
  [[ $digest =~ ^sha256:[0-9a-f]{64}$ && $label == "$COMMIT" ]] || fail "La imagen construida no dice su commit. No cambió nada."
  NEW_IMAGE=$BUILT_IMAGE@$digest
}

# Root's note, the image's proof while it runs (built_commit): a file named after its digest with the commit and, below,
# every commit before it, so that an automatic deploy never goes back to one of them. And where GitHub's images are, which
# the Image= line stops saying.
record_build() {
  local note=$BUILT_HERE/${NEW_IMAGE#*@sha256:} slug=$1
  install -d -m 755 -o root -g root "$BUILT_HERE"
  history_git rev-list --topo-order "$COMMIT" >"$note.new"
  [[ $(head -1 "$note.new") == "$COMMIT" ]] || fail "No pude anotar la imagen construida. No cambió nada."
  chmod 644 "$note.new"
  mv -f -- "$note.new" "$note"
  echo "ghcr.io/${slug,,}" >"$BUILT_HERE/repository.new"
  chmod 644 "$BUILT_HERE/repository.new"
  mv -f -- "$BUILT_HERE/repository.new" "$BUILT_HERE/repository"
}

# The switch of an automatic deploy, by root's copy of switch.sh, brought up to date first so that the next automatic one
# knows this image. Never halfway: no signal cuts it, nor a closed terminal (its lines are lost, not its work).
switch_version() {
  local before=$1 line status=0
  step "Cambio de versión: copia la base, reinicia y espera que responda. Desde acá no se corta con Ctrl+C."
  (install_cosign) || echo "AVISO: no pude dejar cosign al día: hasta volver a correr el instalador, un despliegue de GitHub puede no entrar."
  as_app "$DEPLOY_HOME/switch.sh" --construida "${NEW_IMAGE#*@}" "$before" 2>&1 </dev/null | {
    while IFS= read -r line; do echo "    $line" 2>/dev/null || true; done
  } || status=$?
  return "$status"
}

build_here() {
  local slug before
  check_machine
  BUILD_DIR=$APP_HOME/build
  take_lock
  slug=$(repository_slug)
  SOURCE_URL=https://github.com/$slug.git
  fetch_history
  choose_commit
  RUNNING=$(running_commit)
  before=$(installed_image)
  show_version
  if [[ $RUNNING == "$COMMIT" ]]; then
    echo "Esa versión ya corre: no hay nada que hacer."
    return 0
  fi
  check_disk
  confirm
  fetch_source
  build_image "$slug"
  load_image
  record_build "$slug"
  # Here, not in switch_version: called from an «if», a failure there would not stop it.
  trap '' HUP INT TERM
  install_switch
  if ! switch_version "$before"; then
    RUNNING=$(running_commit)
    fail "La versión $NUMBER no quedó puesta. Corre: ${RUNNING:-ninguna versión responde (sudo journalctl --user-unit $APP_NAME -n 50)}."
  fi
  echo "Listo: corre la versión número $NUMBER ($(running_commit)), construida en este servidor. Cuando GitHub vuelva, la próxima versión que firme la reemplaza sola."
}

main() {
  parse_options "$@"
  say_installation
  [[ $EUID -eq 0 ]] || fail "Correlo con sudo."
  build_here
}

# Sourced by its tests: only the functions.
[[ ${BASH_SOURCE[0]} != "$0" ]] || main "$@"
