#!/usr/bin/env bash
# Copies the app's data to move it to another machine (ADR-0032 §9; it is not a backup, RNF-01), generic: all of
# data/ but the database's live files and the copies an older switch.sh left in data/backups, with a consistent
# copy of the database (APP_DB_FILE of app.conf) taken while it runs (VACUUM INTO, as switch.sh), and without what
# the app says never leaves the server (app-setup.sh exclusions, if the app has one). data/secrets/ never goes in it
# nor comes in from one: the new machine keeps its own (ADR-0049 §1, §3.2: the secrets are loaded again there); nor
# does the work of a restore (backup-restore.sh's; the app names its own work folders in app-setup.sh exclusions). The archive says which app and environment (the installed one) it
# comes from, and import takes only one of its own and names the installation (--instalacion, RF-CF-24). The archive holds the app's data: 600, and it is deleted once
# imported. Everything inside the app's home runs as its user (ADR-0032 §6): root only reads and writes the
# archive, passed through a pipe, never through a link nor inside that home.
#   sudo deploy/data-copy.sh export <archive.tar.gz>              on the old machine
#   sudo deploy/data-copy.sh --instalacion <nombre> import <archive.tar.gz> [--forzar]
#                                     on the new one, after install.sh; --forzar takes an archive that does not say
#                                     where it comes from
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

COPY=.data-copy.db
# Inside the archive: the app and the environment it comes from.
ORIGIN=.data-copy-origin

# What never moves between machines, either way, for any app, as tar patterns relative to data/: the secrets and
# the work of a restore (backup-restore.sh's). The app's own work folders it names in app-setup.sh exclusions.
never_moved() {
  printf '%s\n' ./secrets ./.restore "./$ORIGIN"
}

# What stays out of the archive, as tar patterns relative to data/.
exclusions() {
  never_moved | grep -vxF "./$ORIGIN"
  printf '%s\n' "./backups" "./$COPY-journal"
  [[ -z $APP_DB_FILE ]] || printf '%s\n' "./$APP_DB_FILE" "./$APP_DB_FILE-wal" "./$APP_DB_FILE-shm"
  [[ ! -f $DEPLOY_DIR/app-setup.sh ]] || "$DEPLOY_DIR/app-setup.sh" exclusions | sed 's#^#./#'
}

# This machine's origin: the app and its installed environment (empty without --ambiente).
origin() {
  printf 'APP_NAME=%s\nBACKUP_ENVIRONMENT=%s\n' "$APP_NAME" "$(installed_environment)"
}

# The archive's path, its folder resolved; never inside the app's home, nor inside any folder another user can change
# (another installation's home), whose user could swap it for a link to a system file (S2, DEP-4; S7 DEP-12).
archive_path() {
  local dir
  dir=$(realpath -e -- "$(dirname -- "$1")") || fail "No existe la carpeta de $1."
  ARCHIVE=$dir/$(basename -- "$1")
  [[ $ARCHIVE != "$APP_HOME" && $ARCHIVE != "$APP_HOME"/* ]] ||
    fail "$1 está dentro de $APP_HOME: usá una carpeta tuya. No se tocó nada."
  root_only_path "$dir"
}

# Opens the archive on fd ARCHIVE_FD: a regular file, not a link, and what root opened is the file the path still
# names (S2, DEP-4).
open_archive() {
  [[ -f $ARCHIVE && ! -L $ARCHIVE ]] || fail "$ARCHIVE no es un archivo común (no existe, o es un enlace u otra cosa). No se tocó nada."
  exec {ARCHIVE_FD}<"$ARCHIVE"
  [[ -f $ARCHIVE && ! -L $ARCHIVE && $(stat -c %d:%i -- "$ARCHIVE") == "$(stat -L -c %d:%i "/dev/fd/$ARCHIVE_FD")" ]] ||
    fail "$ARCHIVE cambió mientras se leía: no se usa. No se tocó nada."
}

export_data() {
  local excluded
  [[ ! -e $ARCHIVE && ! -L $ARCHIVE ]] || fail "$ARCHIVE ya existe."
  as_app rm -f "$DATA/$COPY"
  if [[ -n $APP_DB_FILE ]]; then
    as_app python3 -I -c 'import sqlite3, sys
db = sqlite3.connect(sys.argv[1], timeout=30)
db.execute("vacuum into ?", (sys.argv[2],))
db.close()' "$DATA/$APP_DB_FILE" "$DATA/$COPY"
  fi
  origin | write_as_app "$DATA/$ORIGIN"
  excluded=$(mktemp)
  exclusions >"$excluded"
  # noclobber: a link put there in between is not followed.
  (umask 077 && set -C && as_app tar -czf - -C "$DATA" --anchored --exclude-from=- \
    --transform "s#^\./$COPY\$#./$APP_DB_FILE#" . <"$excluded" >"$ARCHIVE")
  as_app rm -f "$DATA/$COPY" "$DATA/$ORIGIN"
  rm -f "$excluded"
  echo "Copia: $ARCHIVE. Llevala por SSH y borrala después de importarla."
}

# Only an archive of this app and environment (S2, DEP-3); one that does not say, only with --forzar.
check_origin() {
  local theirs
  open_archive
  theirs=$(as_app tar -xzOf - "./$ORIGIN" <&"$ARCHIVE_FD" 2>/dev/null || true)
  exec {ARCHIVE_FD}<&-
  if [[ -z $theirs ]]; then
    [[ $FORCE == yes ]] || fail "$ARCHIVE no dice de qué aplicación ni de qué ambiente es: si sabés que es de este, repetí con --forzar. No se tocó nada."
  elif [[ $theirs != "$(origin)" ]]; then
    fail "$ARCHIVE es de otra aplicación o de otro ambiente ($(echo "$theirs" | tr '\n' ' ')): no se importa. No se tocó nada."
  fi
}

# The data in place goes aside (data.before-<date>), never deleted; its secrets stay in the new data/.
import_data() {
  local aside excluded brought
  check_origin
  open_archive
  aside=$DATA.before-$(date +%Y%m%d-%H%M%S)
  as_app systemctl --user stop "$APP_NAME.service"
  as_app mv "$DATA" "$aside"
  as_app install -d -m 700 "$DATA"
  # An archive made before data/secrets/ was left out may still hold it: it stays out. The patterns only match names
  # that start with ./; whatever came in under another form (tar -C data -czf … secrets …) is deleted right after,
  # before the new machine's secrets go back (S3 DEP-3).
  mapfile -t excluded < <(never_moved | sed 's/^/--exclude=/')
  as_app tar -xzf - -C "$DATA" --no-same-owner --no-same-permissions --anchored "${excluded[@]}" <&"$ARCHIVE_FD"
  exec {ARCHIVE_FD}<&-
  mapfile -t brought < <(never_moved | sed "s#^\./#$DATA/#")
  as_app rm -rf -- "${brought[@]}"
  if as_app test -d "$aside/secrets" -a ! -L "$aside/secrets"; then as_app mv "$aside/secrets" "$DATA/secrets"; fi
  as_app find -P "$DATA" -type d -exec chmod 700 {} + -o -type f -exec chmod 600 {} +
  as_app systemctl --user start "$APP_NAME.service"
  wait_health
  echo "Importada. Los datos anteriores quedaron en $aside."
}

main() {
  say_installation
  installation_option "$@"
  set -- "${ARGS[@]}"
  # Importing replaces the database and the data (RF-CF-24).
  [[ ${1:-} != import ]] || named_installation
  [[ $EUID -eq 0 ]] || fail "Correlo con sudo."
  [[ ($# -eq 2 && $1 =~ ^(export|import)$) || ($# -eq 3 && $1 == import && $3 == --forzar) ]] ||
    fail "Uso: sudo $0 export <archivo.tar.gz> | --instalacion <nombre> import <archivo.tar.gz> [--forzar]"
  FORCE=$([[ ${3:-} == --forzar ]] && echo yes || echo no)
  archive_path "$2"
  DATA=$APP_HOME/data
  "${1}_data"
}

# Sourced by its tests: only the functions.
[[ ${BASH_SOURCE[0]} != "$0" ]] || main "$@"
