#!/usr/bin/env bash
# One SQL statement on the app's database, run inside its container with the app's own SQLite driver (the
# image has no sqlite3), for what the app has no screen for (ADR-0032 §8). Values go as parameters, never
# pasted into the SQL. Prints the rows (or the changes) as JSON, one line each. Generic for a Node image with
# better-sqlite3 and the database in its DB_FILE variable; another stack rewrites the script below.
#   sudo deploy/sql.sh "select email from authorized_user where removed_at is null"
#   sudo deploy/sql.sh "delete from session where user_id = ?" "<id>"
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/app-user.sh"

say_installation
[[ $EUID -eq 0 ]] || fail "Correlo con sudo."
[[ $# -ge 1 ]] || fail "Uso: sudo $0 \"<sentencia SQL con ?>\" [valor...]"

as_app podman exec -i "$APP_NAME" node - "$@" <<'JS'
const Database = require("better-sqlite3");
const [sql, ...values] = process.argv.slice(2);
const db = new Database(process.env.DB_FILE);
db.pragma("busy_timeout = 5000");
db.pragma("foreign_keys = ON");
const statement = db.prepare(sql);
const rows = statement.reader ? statement.all(...values) : [statement.run(...values)];
for (const row of rows) console.log(JSON.stringify(row));
JS
