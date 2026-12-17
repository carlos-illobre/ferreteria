#!/usr/bin/env bash
# Copies Ferrebress's data to move it to another machine (ADR-0032 §9; there are no backups yet, RNF-01): a
# consistent copy of the database taken while it runs (VACUUM INTO) and the stored files, without the photos
# of documents, which never leave the server (ADR-0026 §2). The archive holds customers' data: 600, and it
# is deleted once imported.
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

export_data() {
  local excluded
  [[ ! -e $ARCHIVE ]] || fail "$ARCHIVE ya existe."
  rm -f "$DATA/copy.db"
  "$DEPLOY_DIR/sql.sh" "vacuum into '/data/copy.db'" >/dev/null
  excluded=$(mktemp)
  "$DEPLOY_DIR/sql.sh" "select hash from file where kind = 'document'" |
    sed -n 's/^{"hash":"\([0-9a-zA-Z._-]*\)"}$/files\/\1*/p' >"$excluded"
  (umask 077 && tar -czf "$ARCHIVE" -C "$DATA" --exclude-from="$excluded" \
    --transform 's#^copy\.db$#ferrebress.db#' copy.db files)
  rm -f "$DATA/copy.db" "$excluded"
  echo "Copia: $ARCHIVE (sin las fotos de documentos). Llevala por SSH y borrala después de importarla."
}

# The data in place goes aside (data.before-<date>), never deleted.
import_data() {
  local port aside
  [[ -f $ARCHIVE ]] || fail "No existe $ARCHIVE."
  port=$(app_port)
  aside=$DATA.before-$(date +%Y%m%d-%H%M%S)
  as_app systemctl --user stop ferrebress.service
  mv "$DATA" "$aside"
  install -d -m 700 -o "$APP_USER" -g "$APP_USER" "$DATA"
  tar -xzf "$ARCHIVE" -C "$DATA" --no-same-owner
  chown -R "$APP_USER:$APP_USER" "$DATA"
  find "$DATA" -type d -exec chmod 700 {} + -o -type f -exec chmod 600 {} +
  as_app systemctl --user start ferrebress.service
  wait_health "$port"
  echo "Importada. Los datos anteriores quedaron en $aside."
}

"${1}_data"
