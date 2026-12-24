#!/usr/bin/env bash
# Restores a copy of Google Drive, by SSH only (ADR-0048 §12, RF-CF-14), and brings one from production to
# preproduction (ADR-0057 §5, RF-CF-24): no screen restores. Generic: the app's own part runs inside its running
# container as APP_RESTORE_COMMAND (app.conf), which takes the orders `lista`, `probar <copia>`, `probar-archivo
# <archivo>`, `bajar <copia> <carpeta>`, `preparar <copia> <destino> <antes>` and `preparar-archivo <archivo> <destino>
# <antes>` (paths inside the container) and answers with its exit status; it says which copies this installation takes
# (preproduction: production's, and none from Drive). This script never reads a copy itself. To restore, the app
# downloads and checks the copy into data/.restore/ (the name is this app's and environment's, the copy is not newer
# than the app, the checks of the restore test, the free space) and writes its restore row; only then, as the app's
# user and under the deploy's lock, the service stops, the live database and its -wal and -shm go aside as
# <base>.before-<date>, the restored one takes its place, the service starts and the script waits for its health; if
# the swap fails, the live database goes back and the service starts with it. A database before is never deleted, but
# in preproduction, which keeps only the last one (ADR-0057 §3 «Disco»). The orders that change the database name the
# installation (--instalacion, ADR-0057 §2): another name, or none, stops before anything. `bajar` leaves a copy the app
# downloaded and checked in a folder of root's, outside the app's home. One restore, drill or download at a time (a
# lock of root's in /run). data/secrets/ and the files are never touched. Root never writes inside the app's home
# itself (as_app, app-user.sh).
#   sudo deploy/backup-restore.sh lista                         the copies in Drive, newest first
#   sudo deploy/backup-restore.sh probar <copia>                the drill: checks it apart, touches nothing
#   sudo deploy/backup-restore.sh probar-archivo <archivo.db.gz>
#                                                               the drill of one brought by hand, its .json beside it
#   sudo deploy/backup-restore.sh bajar <copia> <carpeta>       leaves the copy and its .json, checked, in <carpeta>:
#                                                               root's, 700, never a link; the files 600
#   sudo deploy/backup-restore.sh --instalacion <nombre> <copia>
#                                                               restores it
#   sudo deploy/backup-restore.sh --instalacion <nombre> desde-archivo <archivo.db.gz>
#                                                               restores one brought by hand (scp or `bajar`), its .json
#                                                               beside it; both regular files, never links
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

# Inside data/, on the same disk as the database: putting the restored one in place is a rename.
RESTORE_DIR=.restore
# Root's, outside the app's home: one restore, drill or download at a time, from its start to its end (S2 DEP-2).
RESTORE_LOCK=/run/$APP_NAME-restore.lock
# Who owns the folder `bajar` leaves a copy in: root.
ADMIN_UID=0
# The installation the order names (--instalacion).
INSTALLATION=""

usage() {
  fail "Uso: sudo $0 lista | probar <copia> | probar-archivo <archivo.db.gz> | bajar <copia> <carpeta> | --instalacion <nombre> <copia> | --instalacion <nombre> desde-archivo <archivo.db.gz>"
}

# The app's own command, inside its running container.
in_app() {
  local command
  read -ra command <<<"$APP_RESTORE_COMMAND"
  as_app podman exec "$APP_NAME" "${command[@]}" "$@"
}

# <app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>.db.gz in shape; whether it is this app's, the app says.
copy_name() {
  [[ $1 =~ ^[A-Za-z0-9][A-Za-z0-9.-]*\.db\.gz$ ]] || fail "«$1» no es el nombre de una copia (<app>-<ambiente>-<fecha>-<tipo>.db.gz)."
}

# Only a regular file, never a link nor anything else, and never inside the app's home (ADR-0048 §12, S2 DEP-4):
# root reads it, and a folder the app's user can write could swap it for a link to a file only root reads.
regular_file() {
  [[ -f $1 && ! -L $1 ]] || fail "$1 no es un archivo común (es un enlace u otra cosa): pasá los archivos de la copia mismos. No se tocó nada."
  [[ $(realpath -m -- "$1") != "$APP_HOME"/* ]] || fail "$1 está dentro de $APP_HOME: pasalo a una carpeta tuya. No se tocó nada."
}

# One restore, drill or download at a time (S2 DEP-2): another one in progress is refused before anything.
take_lock() {
  exec {RESTORE_LOCK_FD}>>"$RESTORE_LOCK"
  flock -n "$RESTORE_LOCK_FD" || fail "Ya hay una restauración, un simulacro o una copia bajando en curso: esperá que termine. No se tocó nada."
}

# An order that changes the database names the installation (ADR-0057 §2): run from the wrong clone, it stops.
named_installation() {
  [[ -n $INSTALLATION ]] || fail "Esta orden cambia la base: nombrá la instalación con --instalacion <nombre> (la que dice «Instalación:» arriba). No se tocó nada."
}

# The admin's folder for a copy brought down (ADR-0057 §5): it exists, is not a link, is root's and 700, and is not
# inside the app's home (whose user could swap a path there).
admin_folder() {
  [[ -d $1 && ! -L $1 ]] || fail "$1 no es una carpeta (o es un enlace): creala con «sudo install -d -m 700 <carpeta>». No se tocó nada."
  [[ $(stat -c %u:%a -- "$1") == "$ADMIN_UID:700" ]] || fail "$1 tiene que ser de root y 700 (solo root la abre). No se tocó nada."
  [[ $(realpath -- "$1") != "$APP_HOME"/* ]] || fail "$1 está dentro de $APP_HOME: usá una carpeta tuya. No se tocó nada."
}

# A file of the app's home into root's folder, 600: read by the app's user, so a link it swapped in reads only what that
# user can read.
copy_out() {
  (umask 077 && as_app cat -- "$1" >"$2.new") && mv -f -- "$2.new" "$2"
}

# bajar: the app downloads the copy and checks it into data/.restore/out/; root takes the two files to the folder and
# deletes them from data/.
download() {
  local name=$1 folder=$2 out=$RESTORE_DIR/out manifest
  manifest=${name%.db.gz}.json
  if ! in_app bajar "$name" "$APP_DATA_DIR/$out" ||
    ! copy_out "$DATA/$out/$name" "$folder/$name" || ! copy_out "$DATA/$out/$manifest" "$folder/$manifest"; then
    as_app rm -rf -- "$DATA/$RESTORE_DIR"
    rm -f -- "$folder/$name" "$folder/$manifest" "$folder/$name.new" "$folder/$manifest.new"
    fail "No se bajó la copia."
  fi
  as_app rm -rf -- "$DATA/$RESTORE_DIR"
  echo "La copia quedó en $folder/$name, con $manifest al lado (solo root los lee). Llevala a preproducción con «probar-archivo» o «desde-archivo», y al terminar borrá los dos archivos."
}

# Stdin of that file of the app's home, from $1 as root opened it: what it opened is the regular file the path still
# names, not a link swapped in between.
copy_in() {
  local fd
  exec {fd}<"$1"
  [[ -f $1 && ! -L $1 && $(stat -c %d:%i -- "$1") == "$(stat -L -c %d:%i "/dev/fd/$fd")" ]] ||
    fail "$1 cambió mientras se leía: no se usa. No se tocó nada."
  write_as_app "$2" <&"$fd"
  exec {fd}<&-
}

# A copy brought by hand and its .json, into data/.restore/in/ written by the app's user (root only reads them);
# prints where the container sees it.
bring_in() {
  local file=$1 manifest=${1%.db.gz}.json name
  name=$(basename "$file")
  copy_name "$name"
  [[ -e $file || -L $file ]] || fail "No existe $file."
  [[ -e $manifest || -L $manifest ]] || fail "Falta $(basename "$manifest") al lado de $name: copiá los dos archivos de la copia."
  regular_file "$file"
  regular_file "$manifest"
  as_app install -d -m 700 "$DATA/$RESTORE_DIR" "$DATA/$RESTORE_DIR/in"
  copy_in "$file" "$DATA/$RESTORE_DIR/in/$name"
  copy_in "$manifest" "$DATA/$RESTORE_DIR/in/${name%.db.gz}.json"
  echo "$APP_DATA_DIR/$RESTORE_DIR/in/$name"
}

# As the app's user, with the service stopped: the live database goes aside with its -wal and -shm (so it still
# opens whole), the restored one takes its place without them, and the service starts again. If any of that fails,
# the live database goes back to its place before the service starts, and it ends with an error (S2 DEP-2).
swap_db() {
  local data=$1 db=$2 before=$3 ready=$4 service=$5 end ok=yes
  [[ -f $ready ]] || exit 1
  systemctl --user stop "$service"
  for end in "" -wal -shm; do
    [[ ! -e $data/$db$end ]] || mv -f "$data/$db$end" "$data/$before$end" || ok=no
  done
  [[ $ok == no ]] || mv -f "$ready" "$data/$db" || ok=no
  if [[ $ok == no ]]; then
    for end in "" -wal -shm; do
      [[ ! -e $data/$before$end ]] || mv -f "$data/$before$end" "$data/$db$end" || true
    done
  fi
  systemctl --user start "$service"
  [[ $ok == yes ]]
}

# Preproduction keeps one database before (ADR-0057 §3 «Disco»): once a restore put the new one in place, the earlier
# ones go, with their -wal and -shm.
drop_older_befores() {
  local base
  [[ $CLONE_ENVIRONMENT == preproduccion ]] || return 0
  base=$(basename "$1")
  as_app find "$DATA/$(dirname "$APP_DB_FILE")" -maxdepth 1 -name "$(basename "$APP_DB_FILE").before-*" \
    ! -name "$base" ! -name "$base-wal" ! -name "$base-shm" -delete
}

# $1: preparar or preparar-archivo; $2: the copy, as the app takes it.
restore() {
  local before ready=$RESTORE_DIR/ready.db state=$APP_HOME/.local/state/$APP_NAME-deploy
  before=$APP_DB_FILE.before-$(date -u +%Y%m%dT%H%M%SZ)
  if ! in_app "$1" "$2" "$APP_DATA_DIR/$ready" "$before"; then
    as_app rm -rf -- "$DATA/$RESTORE_DIR"
    fail "No se restauró nada: la base en uso sigue como estaba."
  fi
  # switch.sh's lock: a deploy never restarts the service in the middle of the swap.
  as_app install -d -m 700 "$APP_HOME/.local" "$APP_HOME/.local/state" "$state"
  # shellcheck disable=SC2016 # expanded by that bash
  if ! as_app flock -w 900 "$state/lock" bash -euo pipefail -c "$(declare -f swap_db); swap_db \"\$@\"" _ \
    "$DATA" "$APP_DB_FILE" "$before" "$DATA/$ready" "$APP_NAME.service"; then
    as_app rm -rf -- "$DATA/$RESTORE_DIR"
    (wait_health) >/dev/null || fail "No se restauró nada, y $APP_NAME no responde: revisá su estado con «systemctl --user status $APP_NAME»."
    fail "No se restauró nada: no se pudo poner la copia en lugar de la base. La base en uso sigue como estaba."
  fi
  as_app rm -rf -- "$DATA/$RESTORE_DIR"
  drop_older_befores "$before"
  (wait_health) || fail "$APP_NAME no arrancó con la copia restaurada. La base de antes quedó en $DATA/$before: para volver a ella, seguí «Restaurar una copia de Drive» de la guía."
  echo "Restaurada. La base de antes quedó en $DATA/$before."
  echo "Ahora, a mano: revisá en Administración los cambios de roles y permisos que se listaron arriba, y volvé a borrar a quienes pidieron la supresión de sus datos después de la fecha de la copia. Todos vuelven a entrar."
}

# A copy brought by hand into data/.restore/in/, then the app's order on it; nothing left in data/.restore/ if it
# cannot be brought.
brought() {
  local file
  file=$(bring_in "$2") || {
    as_app rm -rf -- "$DATA/$RESTORE_DIR"
    exit 1
  }
  "$1" "$file"
}

# probar-archivo: the drill of a copy brought by hand; it leaves nothing in data/.
drill_file() {
  local status=0
  in_app probar-archivo "$1" || status=$?
  as_app rm -rf -- "$DATA/$RESTORE_DIR"
  return "$status"
}

restore_file() { restore preparar-archivo "$1"; }

# --instalacion <nombre> first: it must be this installation's name.
run_order() {
  if [[ ${1:-} == --instalacion ]]; then
    [[ $# -ge 2 ]] || usage
    [[ $2 == "$APP_NAME" ]] || fail "Esta instalación es $APP_NAME, no «$2»: corré la orden desde el clon de esa instalación. No se tocó nada."
    INSTALLATION=$2
    shift 2
  fi
  [[ -n ${APP_RESTORE_COMMAND:-} ]] || fail "$APP_NAME no restaura copias: APP_RESTORE_COMMAND está vacío en deploy/app.conf."
  [[ -n $APP_DB_FILE ]] || fail "$APP_NAME no tiene base que restaurar: APP_DB_FILE está vacío en deploy/app.conf."
  DATA=$APP_HOME/data
  case ${1:-} in
    lista)
      [[ $# -eq 1 ]] || usage
      in_app lista
      ;;
    probar)
      [[ $# -eq 2 ]] || usage
      copy_name "$2"
      take_lock
      in_app probar "$2"
      ;;
    probar-archivo)
      [[ $# -eq 2 ]] || usage
      take_lock
      brought drill_file "$2"
      ;;
    bajar)
      [[ $# -eq 3 ]] || usage
      copy_name "$2"
      admin_folder "$3"
      take_lock
      download "$2" "$(realpath -- "$3")"
      ;;
    desde-archivo)
      [[ $# -eq 2 ]] || usage
      named_installation
      take_lock
      brought restore_file "$2"
      ;;
    "" | -*) usage ;;
    *)
      [[ $# -eq 1 ]] || usage
      copy_name "$1"
      named_installation
      take_lock
      restore preparar "$1"
      ;;
  esac
}

main() {
  say_installation
  [[ $EUID -eq 0 ]] || fail "Correlo con sudo."
  check_app_conf
  run_order "$@"
}

# Sourced by its tests: only the functions.
[[ ${BASH_SOURCE[0]} != "$0" ]] || main "$@"
