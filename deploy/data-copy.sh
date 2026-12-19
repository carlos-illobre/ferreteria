#!/usr/bin/env bash
# Copies the app's data to move it to another machine (ADR-0032 §9; it is not a backup, RNF-01), generic: all of
# data/ but the database's live files and the copies an older switch.sh left in data/backups, with a consistent
# copy of the database (APP_DB_FILE of app.conf) taken while it runs (VACUUM INTO, as switch.sh), and without what
# the app says never leaves the server (app-setup.sh exclusions, if the app has one). The archive holds the app's
# data: 600, and it is deleted once imported. Everything inside the app's home runs as its user (ADR-0032 §6):
# root only reads and writes the archive, passed through a pipe.
#   sudo deploy/data-copy.sh export <archive.tar.gz>     on the old machine
#   sudo deploy/data-copy.sh import <archive.tar.gz>     on the new one, after install.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "$0")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

[[ $EUID -eq 0 ]] || fail "Correlo con sudo."
[[ $# -eq 2 && $1 =~ ^(export|import)$ ]] || fail "Uso: sudo $0 export|import <archivo.tar.gz>"
ARCHIVE=$(realpath -m "$2")
DATA=$APP_HOME/data
COPY=.data-copy.db

# What stays out of the archive, as tar patterns relative to data/.
exclusions() {
  printf '%s\n' "./backups" "./$COPY-journal"
  [[ -z $APP_DB_FILE ]] || printf '%s\n' "./$APP_DB_FILE" "./$APP_DB_FILE-wal" "./$APP_DB_FILE-shm"
  [[ ! -f $DEPLOY_DIR/app-setup.sh ]] || "$DEPLOY_DIR/app-setup.sh" exclusions | sed 's#^#./#'
}

export_data() {
  local excluded
  [[ ! -e $ARCHIVE ]] || fail "$ARCHIVE ya existe."
  as_app rm -f "$DATA/$COPY"
  if [[ -n $APP_DB_FILE ]]; then
    as_app python3 -I -c 'import sqlite3, sys
db = sqlite3.connect(sys.argv[1], timeout=30)
db.execute("vacuum into ?", (sys.argv[2],))
db.close()' "$DATA/$APP_DB_FILE" "$DATA/$COPY"
  fi
  excluded=$(mktemp)
  exclusions >"$excluded"
  (umask 077 && as_app tar -czf - -C "$DATA" --anchored --exclude-from=- \
    --transform "s#^\./$COPY\$#./$APP_DB_FILE#" . <"$excluded" >"$ARCHIVE")
  as_app rm -f "$DATA/$COPY"
  rm -f "$excluded"
  echo "Copia: $ARCHIVE. Llevala por SSH y borrala después de importarla."
}

# The data in place goes aside (data.before-<date>), never deleted.
import_data() {
  local port aside
  [[ -f $ARCHIVE ]] || fail "No existe $ARCHIVE."
  port=$(app_port)
  aside=$DATA.before-$(date +%Y%m%d-%H%M%S)
  as_app systemctl --user stop "$APP_NAME.service"
  as_app mv "$DATA" "$aside"
  as_app install -d -m 700 "$DATA"
  as_app tar -xzf - -C "$DATA" --no-same-owner --no-same-permissions <"$ARCHIVE"
  as_app find -P "$DATA" -type d -exec chmod 700 {} + -o -type f -exec chmod 600 {} +
  as_app systemctl --user start "$APP_NAME.service"
  wait_health "$port"
  echo "Importada. Los datos anteriores quedaron en $aside."
}

"${1}_data"
