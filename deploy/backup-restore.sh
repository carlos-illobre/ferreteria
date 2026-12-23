#!/usr/bin/env bash
# Restores a copy of Google Drive, by SSH only (ADR-0048 §12, RF-CF-14): no screen restores. Generic: the app's own
# part runs inside its running container as APP_RESTORE_COMMAND (app.conf), which takes the orders `lista`, `probar
# <copia>`, `preparar <copia> <destino> <antes>` and `preparar-archivo <archivo> <destino> <antes>` (paths inside the
# container) and answers with its exit status; this script never reads a copy itself. To restore, the app downloads
# and checks the copy into data/.restore/ (the name is this app's and environment's, the copy is not newer than the
# app, the checks of the restore test) and writes its restore row; only then, as the app's user and under the
# deploy's lock, the service stops, the live database and its -wal and -shm go aside as <base>.before-<date> (never
# deleted), the restored one takes its place, the service starts and the script waits for its health. data/secrets/
# and the files are never touched. Root never writes inside the app's home itself (as_app, app-user.sh).
#   sudo deploy/backup-restore.sh lista                          the copies in Drive, newest first
#   sudo deploy/backup-restore.sh probar <copia>                 the drill: checks it apart, touches nothing
#   sudo deploy/backup-restore.sh <copia>                        restores it
#   sudo deploy/backup-restore.sh desde-archivo <archivo.db.gz>  restores one brought by hand (scp), its .json beside it
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

# Inside data/, on the same disk as the database: putting the restored one in place is a rename.
RESTORE_DIR=.restore

usage() {
  fail "Uso: sudo $0 lista | probar <copia> | <copia> | desde-archivo <archivo.db.gz>"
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

# A copy brought by hand and its .json, into data/.restore/in/ written by the app's user (root only reads them);
# prints where the container sees it.
bring_in() {
  local file=$1 manifest=${1%.db.gz}.json name
  name=$(basename "$file")
  copy_name "$name"
  [[ -f $file ]] || fail "No existe $file."
  [[ -f $manifest ]] || fail "Falta $(basename "$manifest") al lado de $name: copiá los dos archivos de la copia."
  as_app install -d -m 700 "$DATA/$RESTORE_DIR" "$DATA/$RESTORE_DIR/in"
  write_as_app "$DATA/$RESTORE_DIR/in/$name" <"$file"
  write_as_app "$DATA/$RESTORE_DIR/in/${name%.db.gz}.json" <"$manifest"
  echo "$APP_DATA_DIR/$RESTORE_DIR/in/$name"
}

# As the app's user, with the service stopped: the live database goes aside with its -wal and -shm (so it still
# opens whole), the restored one takes its place without them, and the service starts again.
swap_db() {
  local data=$1 db=$2 before=$3 ready=$4 service=$5 end
  systemctl --user stop "$service"
  for end in "" -wal -shm; do
    [[ ! -e $data/$db$end ]] || mv -f "$data/$db$end" "$data/$before$end"
  done
  mv -f "$ready" "$data/$db"
  systemctl --user start "$service"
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
  as_app flock -w 900 "$state/lock" bash -euo pipefail -c "$(declare -f swap_db); swap_db \"\$@\"" _ \
    "$DATA" "$APP_DB_FILE" "$before" "$DATA/$ready" "$APP_NAME.service"
  as_app rm -rf -- "$DATA/$RESTORE_DIR"
  (wait_health) || fail "$APP_NAME no arrancó con la copia restaurada. La base de antes quedó en $DATA/$before: para volver a ella, seguí «Restaurar una copia de Drive» de la guía."
  echo "Restaurada. La base de antes quedó en $DATA/$before."
  echo "Ahora, a mano: volvé a borrar a quienes pidieron la supresión de sus datos después de la fecha de la copia. Todos vuelven a entrar."
}

run_order() {
  [[ -n ${APP_RESTORE_COMMAND:-} ]] || fail "$APP_NAME no restaura copias: APP_RESTORE_COMMAND está vacío en deploy/app.conf."
  [[ -n $APP_DB_FILE ]] || fail "$APP_NAME no tiene base que restaurar: APP_DB_FILE está vacío en deploy/app.conf."
  DATA=$APP_HOME/data
  local file
  case ${1:-} in
    lista)
      [[ $# -eq 1 ]] || usage
      in_app lista
      ;;
    probar)
      [[ $# -eq 2 ]] || usage
      copy_name "$2"
      in_app probar "$2"
      ;;
    desde-archivo)
      [[ $# -eq 2 ]] || usage
      file=$(bring_in "$2")
      restore preparar-archivo "$file"
      ;;
    "" | -*) usage ;;
    *)
      [[ $# -eq 1 ]] || usage
      copy_name "$1"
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
