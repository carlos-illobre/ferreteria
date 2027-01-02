#!/usr/bin/env bash
# Tests of deploy/data-copy.sh (ADR-0032 §9), for this app and another one (test-kit.sh), in a fake home, with the
# findings of the backups audit (S2): the archive that leaves the server carries the data and a consistent copy of
# the database, never data/secrets/ (ADR-0049 §1 and §3.2, DEP-1), the work of a restore, the live database's files
# nor what the app keeps on the server: its own list (app-setup.sh exclusions: this app's work folders of a copy and
# of the restore test and drill, and the photos of documents, through a fake sql.sh); importing it never brings
# data/secrets/ in and keeps the new machine's (DEP-1); it takes only an archive of this app and environment (DEP-3);
# and root never follows a link to the archive nor puts it inside the app's home (DEP-4). Fake runuser (the app's
# user), id, systemctl, curl (the health) and sleep; the real tar and the host's python3 (VACUUM INTO). Runs as any
# user. Run: bash deploy/data-copy_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"

fakes() {
  cat >"$FAKE/bin/runuser" <<'EOF'
#!/usr/bin/env bash
while [[ $1 != -- ]]; do shift; done
shift
HOME=$FAKE_HOME exec "$@"
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo "systemctl $*" >>"$FAKE/calls"
EOF
  printf '#!/usr/bin/env bash\necho {}\n' >"$FAKE/bin/curl"
  printf '#!/usr/bin/env bash\necho 1001\n' >"$FAKE/bin/id"
  printf '#!/usr/bin/env bash\n' >"$FAKE/bin/sleep"
  chmod +x "$FAKE/bin/"*
}

# A fake home of the test environment: data/ with the live database, the Drive and GitHub tokens in secrets/, the
# work folders of a copy and a restore, an old switch.sh copy, a photo the app keeps on the server and a file that
# moves; a copy of the deploy folder whose sql.sh answers that photo's hash to app-setup.sh.
setup() {
  FAKE=$(mktemp -d)
  export FAKE FAKE_HOME=$FAKE/home
  DATA=$FAKE_HOME/data
  mkdir -p "$FAKE/bin" "$(dirname "$DATA/$APP_DB_FILE")" "$DATA/secrets" "$DATA/.restore/in" "$DATA/backups" \
    "$DATA/files" "$DATA/backup-tmp" "$DATA/backup-base" "$DATA/backup-whole" \
    "$DATA/backup-whole-terminal" "$DATA/restore-test" "$DATA/restore-drill"
  python3 -I -c 'import sqlite3, sys
db = sqlite3.connect(sys.argv[1])
db.execute("create table t (v text)")
db.execute("insert into t values (?)", ("live",))
db.commit()
db.close()' "$DATA/$APP_DB_FILE"
  echo old-token >"$DATA/secrets/drive-token"
  echo old-token >"$DATA/secrets/github-issues-token"
  echo copy >"$DATA/.restore/in/copy.db.gz"
  local work
  for work in backup-tmp backup-base backup-whole backup-whole-terminal restore-test restore-drill; do
    echo customers >"$DATA/$work/copy.db"
  done
  echo old >"$DATA/backups/old.db"
  echo photo >"$DATA/files/document1"
  echo receipt >"$DATA/files/receipt1"
  printf 'OWNER_EMAIL=usuario1@ejemplo.com\nBACKUP_ENVIRONMENT=pruebas\n' >"$FAKE_HOME/env"
  touch "$FAKE/calls"
  fakes
  DEPLOY=$(deploy_copy)
  printf '#!/usr/bin/env bash\necho %s\n' "'{\"hash\":\"document1\"}'" >"$DEPLOY/sql.sh"
}

# One of the script's orders as root runs it, in the fake home: <archive> export|import [--forzar]; prints its exit
# status, what it said goes to $FAKE/said.
order() {
  local status=0
  PATH=$FAKE/bin:$PATH DIR=$DEPLOY bash -euo pipefail -c '
    source "$DIR/data-copy.sh"
    APP_HOME=$FAKE_HOME
    ADMIN_UID=$EUID
    DATA=$APP_HOME/data
    FORCE=$([[ ${3:-} == --forzar ]] && echo yes || echo no)
    archive_path "$1"
    "$2_data"' _ "$@" >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}

entries() { tar -tzf "$1" | sort | tr '\n' ' '; }

# The new machine, after install.sh: its own data/ and env, the Drive connected there.
new_machine() {
  rm -rf "$DATA"
  mkdir -p "$DATA/secrets"
  echo new-token >"$DATA/secrets/drive-token"
  printf 'BACKUP_ENVIRONMENT=%s\n' "${1:-pruebas}" >"$FAKE_HOME/env"
  : >"$FAKE/calls"
}

test_the_archive_never_carries_the_secrets_nor_the_work_folders() {
  setup
  check "export ends well" "$(order "$FAKE/out.tar.gz" export)" 0
  check "ADR-0049 §1, §3.2, S2 DEP-1: no entry of data/secrets/ in the archive that leaves the server" \
    "$(tar -tzf "$FAKE/out.tar.gz" | grep -c -e '^\./secrets' -e 'token' || true)" 0
  check "S2 DEP-1: nor the work of a copy or a restore, the old copies, the live database's files or the photo" \
    "$(entries "$FAKE/out.tar.gz")" \
    "$(printf '%s\n' ./ ./.data-copy-origin "./$APP_DB_FILE" ./files/ ./files/receipt1 \
      "$([[ $APP_DB_FILE != */* ]] || echo "./$(dirname "$APP_DB_FILE")/")" | sed '/^$/d' | sort | tr '\n' ' ')"
  check "S2 DEP-3: it says which app and environment it comes from" \
    "$(tar -xzOf "$FAKE/out.tar.gz" ./.data-copy-origin | tr '\n' ' ')" "APP_NAME=$APP_NAME BACKUP_ENVIRONMENT=pruebas "
  check "the database in it is a consistent copy of the live one" \
    "$(mkdir "$FAKE/out" && tar -xzf "$FAKE/out.tar.gz" -C "$FAKE/out" && python3 -I -c 'import sqlite3, sys
print(sqlite3.connect(sys.argv[1]).execute("select v from t").fetchone()[0])' "$FAKE/out/$APP_DB_FILE")" live
  check "the secrets stay in place on the old machine; nothing of the export left in data/" \
    "$(cat "$DATA/secrets/drive-token") $(find "$DATA" -maxdepth 1 -name '.data-copy*' | wc -l)" "old-token 0"
  rm -rf "$DEPLOY"
}

test_another_apps_own_exclusions_are_honoured() {
  setup
  # Another app's hook: its own work folder; this app's names mean nothing to the generic script.
  mkdir "$DATA/own-work"
  echo customers >"$DATA/own-work/copy.db"
  printf '#!/usr/bin/env bash\necho own-work\n' >"$DEPLOY/app-setup.sh"
  check "export ends well" "$(order "$FAKE/out.tar.gz" export)" 0
  check "S2 DEP-1: the folder the app's app-setup.sh exclusions names stays out; secrets/ and .restore/ too" \
    "$(tar -tzf "$FAKE/out.tar.gz" | grep -c -e '^\./own-work' -e '^\./secrets' -e '^\./\.restore' || true)" 0
  check "what that app does not name goes, even with this app's names" \
    "$(tar -tzf "$FAKE/out.tar.gz" | grep -c -e '^\./backup-tmp/copy.db$' -e '^\./files/document1$')" 2
  rm "$DEPLOY/app-setup.sh"
  rm "$FAKE/out.tar.gz"
  check "S2 DEP-1: an app without app-setup.sh: secrets/ still stays out" \
    "$(order "$FAKE/out.tar.gz" export) $(tar -tzf "$FAKE/out.tar.gz" | grep -c -e '^\./secrets' || true)" "0 0"
  rm -rf "$DEPLOY"
}

test_importing_keeps_the_new_machines_secrets() {
  setup
  check "export ends well" "$(order "$FAKE/out.tar.gz" export)" 0
  new_machine
  check "import ends well" "$(order "$FAKE/out.tar.gz" import)" 0
  check "S2 DEP-1: the new machine's data/secrets/ stays; no work folder of the old one comes in" \
    "$(cat "$DATA/secrets/drive-token") $(stat -c %a "$DATA/secrets") $(find "$DATA" -maxdepth 1 \( -name '.restore' -o -name '*-tmp' -o -name 'restore-*' -o -name '.data-copy*' \) | wc -l)" \
    "new-token 700 0"
  check "the rest of the data comes in, 600 in 700" \
    "$(cat "$DATA/files/receipt1") $(stat -c %a "$DATA/files/receipt1" "$DATA/files" | tr '\n' ' ')" "receipt 600 700 "
  check "the service stopped and started again" "$(tr '\n' '|' <"$FAKE/calls")" \
    "systemctl --user stop $APP_NAME.service|systemctl --user start $APP_NAME.service|"
  rm -rf "$DEPLOY"
}

test_importing_an_old_archive_never_brings_secrets_in() {
  setup
  # An archive made before the secrets were left out: it holds them and does not say where it comes from.
  tar -czf "$FAKE/old.tar.gz" -C "$DATA" .
  new_machine
  rm -r "$DATA/secrets"
  check "S2 DEP-3: an archive that does not say where it comes from is refused; data/ and the service as they were" \
    "$(order "$FAKE/old.tar.gz" import) $(grep -c -- '--forzar' "$FAKE/said") $(wc -l <"$FAKE/calls") $(find "$DATA" | wc -l)" \
    "1 1 0 1"
  check "with --forzar it is imported" "$(order "$FAKE/old.tar.gz" import --forzar)" 0
  check "ADR-0049 §1, §3.2, S2 DEP-1: data/secrets/ and data/.restore/ are not created from the archive" \
    "$([[ -e $DATA/secrets ]] || echo no-secrets) $([[ -e $DATA/.restore ]] || echo no-restore)" "no-secrets no-restore"
  rm -rf "$DEPLOY"
}

test_importing_an_archive_without_the_dot_prefix_never_brings_secrets_in() {
  setup
  # Made by hand from inside data/: its names do not start with ./, so the exclusion patterns do not match them.
  tar -C "$DATA" -czf "$FAKE/hand.tar.gz" secrets .restore files
  new_machine
  check "with --forzar it is imported" "$(order "$FAKE/hand.tar.gz" import --forzar)" 0
  check "ADR-0049 §1, §3.2, S3 DEP-3: the new machine's data/secrets/ stays, not nested; no .restore/ comes in" \
    "$(cat "$DATA/secrets/drive-token") $(find "$DATA/secrets" -mindepth 1 | wc -l) $([[ -e $DATA/.restore ]] || echo no-restore)" \
    "new-token 1 no-restore"
  check "the rest of the data comes in" "$(cat "$DATA/files/receipt1")" receipt
  rm -rf "$DEPLOY"
}

test_an_archive_of_another_environment_or_app_is_refused() {
  setup
  check "export ends well" "$(order "$FAKE/out.tar.gz" export)" 0
  new_machine produccion
  check "S2 DEP-3: another environment: refused before stopping anything; data/ as it was" \
    "$(order "$FAKE/out.tar.gz" import) $(grep -c 'otro ambiente' "$FAKE/said") $(wc -l <"$FAKE/calls") $(cat "$DATA/secrets/drive-token")" \
    "1 1 0 new-token"
  check "not even with --forzar" "$(order "$FAKE/out.tar.gz" import --forzar) $(wc -l <"$FAKE/calls")" "1 0"
  new_machine
  DEPLOY_OTHER=$DEPLOY
  DEPLOY=$(DIR=$DEPLOY_OTHER deploy_copy APP_NAME=otra)
  check "S2 DEP-3: another app: refused" "$(order "$FAKE/out.tar.gz" import) $(wc -l <"$FAKE/calls")" "1 0"
  rm -rf "$DEPLOY" "$DEPLOY_OTHER"
}

test_root_never_follows_a_link_to_the_archive_nor_puts_it_in_the_apps_home() {
  setup
  echo system >"$FAKE/system-file"
  ln -s "$FAKE/system-file" "$FAKE/link.tar.gz"
  check "S2 DEP-4: export to a link is refused; the file it points to is untouched" \
    "$(order "$FAKE/link.tar.gz" export) $(cat "$FAKE/system-file")" "1 system"
  ln -s "$FAKE/missing" "$FAKE/dangling.tar.gz"
  check "S2 DEP-4: export to a link to nowhere, the same; nothing created where it points" \
    "$(order "$FAKE/dangling.tar.gz" export) $([[ -e $FAKE/missing ]] || echo none)" "1 none"
  check "S2 DEP-4: export inside the app's home is refused" \
    "$(order "$FAKE_HOME/out.tar.gz" export) $(grep -c 'dentro de' "$FAKE/said") $([[ -e $FAKE_HOME/out.tar.gz ]] || echo none)" \
    "1 1 none"
  check "S2 DEP-4: import from a link is refused before stopping anything" \
    "$(order "$FAKE/link.tar.gz" import --forzar) $(grep -c 'no es un archivo común' "$FAKE/said") $(wc -l <"$FAKE/calls")" \
    "1 1 0"
  check "export ends well" "$(order "$FAKE/out.tar.gz" export)" 0
  mkdir "$FAKE_HOME/brought"
  cp "$FAKE/out.tar.gz" "$FAKE_HOME/brought/"
  check "S2 DEP-4: import from inside the app's home is refused" \
    "$(order "$FAKE_HOME/brought/out.tar.gz" import) $(wc -l <"$FAKE/calls")" "1 0"
  # What root opened is not the file the path names: a link swapped in between the check and the reading.
  cat >"$FAKE/bin/stat" <<'EOF'
#!/usr/bin/env bash
[[ $1 == -L ]] && echo 0:1 || echo 0:2
EOF
  chmod +x "$FAKE/bin/stat"
  check "S2 DEP-4: an archive swapped while it is read is refused before stopping anything" \
    "$(order "$FAKE/out.tar.gz" import) $(grep -c 'cambió mientras se leía' "$FAKE/said") $(wc -l <"$FAKE/calls")" \
    "1 1 0"
  rm -rf "$DEPLOY"
}

test_import_names_the_installation() {
  setup
  local name
  for name in "" "otra-$APP_NAME"; do
    check "RF-CF-24, S7 DEP-3: import ${name:+named $name}${name:-without a name}: refused before anything" \
      "$(PATH=$FAKE/bin:$PATH bash "$DEPLOY/data-copy.sh" ${name:+--instalacion "$name"} import "$FAKE/out.tar.gz" 2>&1 | grep -c -e 'nombrá la instalación' -e "Esta instalación es $APP_NAME") $(wc -l <"$FAKE/calls")" \
      "1 0"
  done
}

test_the_archive_is_never_in_a_folder_another_user_can_change() {
  setup
  mkdir -m 777 "$FAKE/open"
  check "S7 DEP-12: export to a folder anyone can write: refused, nothing written" \
    "$(order "$FAKE/open/out.tar.gz" export) $(grep -c 'no es solo de root' "$FAKE/said") $(find "$FAKE/open" -type f | wc -l)" "1 1 0"
  check "S7 DEP-12: import from there: refused before stopping anything" \
    "$(order "$FAKE/open/out.tar.gz" import --forzar) $(wc -l <"$FAKE/calls")" "1 0"
  rm -rf "$DEPLOY"
}

test_the_origin_is_the_installed_environment() {
  setup
  mkdir -p "$FAKE_HOME/.config/containers/systemd"
  printf 'Environment=BACKUP_ENVIRONMENT=produccion\n' >"$FAKE_HOME/.config/containers/systemd/$APP_NAME.container"
  check "S7 SRV-1: the archive says the environment of the Quadlet, over an older env's" \
    "$(order "$FAKE/out.tar.gz" export) $(tar -xzOf "$FAKE/out.tar.gz" ./.data-copy-origin | tr '\n' ' ')" \
    "0 APP_NAME=$APP_NAME BACKUP_ENVIRONMENT=produccion "
  rm -rf "$DEPLOY"
}

run_tests data-copy_test.sh
