#!/usr/bin/env bash
# Tests of deploy/backup-restore.sh (ADR-0048 §12, RF-CF-14), for this app and another one (test-kit.sh), in a fake
# home: every order runs the app's command (APP_RESTORE_COMMAND) inside its container; a copy the app refuses
# (another app or environment, newer than the app, spoiled) touches nothing; a restore keeps the database before
# beside it with its -wal and -shm, puts the restored one in its place, stops and starts the service under the
# deploy's lock and waits for the health; and root itself never writes a path of the app's home. Fake runuser (the
# app's user, marked AS_APP), podman (the app's command: it answers as $FAKE/answer says, ok or refuse, and for a
# preparar leaves «restored» as the destination, mapped from the container's APP_DATA_DIR to the fake data/),
# systemctl (the service runs while $FAKE/running exists), curl (the health, while it runs and $FAKE/broken does not
# exist) and sleep; install, mv, rm, cp, tee and mkdir note any call by root that names a path of the home.
# Run: bash deploy/backup-restore_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"

fakes() {
  local tool real
  for tool in install mv rm cp tee mkdir; do
    real=$(command -v "$tool")
    cat >"$FAKE/bin/$tool" <<EOF
#!/usr/bin/env bash
if [[ -z \${AS_APP:-} ]]; then
  for arg; do [[ \$arg != "\$FAKE_HOME"* ]] || { echo "$tool \$*" >>"\$FAKE/root-in-home"; break; }; done
fi
exec $real "\$@"
EOF
  done
  cat >"$FAKE/bin/runuser" <<'EOF'
#!/usr/bin/env bash
while [[ $1 != -- ]]; do shift; done
shift
AS_APP=yes HOME=$FAKE_HOME exec "$@"
EOF
  # The order is the first word after the app's command; a preparar's destination is its third.
  cat >"$FAKE/bin/podman" <<'EOF'
#!/usr/bin/env bash
echo "podman $*$([[ -z ${AS_APP:-} ]] || echo ' as-app')" >>"$FAKE/calls"
[[ $1 == exec && $(cat "$FAKE/answer") == ok ]] || exit 1
args=("${@:3}")
while [[ ${args[0]} != lista && ${args[0]} != probar && ${args[0]} != preparar* ]]; do args=("${args[@]:1}"); done
[[ ${args[0]} == preparar* ]] || exit 0
[[ ${args[0]} == preparar || -f $FAKE_HOME/data${args[1]#"$FAKE_DATA_DIR"} ]] || exit 1
ready=$FAKE_HOME/data${args[2]#"$FAKE_DATA_DIR"}
mkdir -p "$(dirname "$ready")"
echo restored >"$ready"
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo "systemctl $*$([[ -z ${AS_APP:-} ]] || echo ' as-app')" >>"$FAKE/calls"
case $* in
  *stop*) rm -f "$FAKE/running" ;;
  *start*) touch "$FAKE/running" ;;
esac
EOF
  cat >"$FAKE/bin/curl" <<'EOF'
#!/usr/bin/env bash
[[ -f $FAKE/running && ! -f $FAKE/broken ]] && echo '{}'
EOF
  printf '#!/usr/bin/env bash\necho 1001\n' >"$FAKE/bin/id"
  printf '#!/usr/bin/env bash\n' >"$FAKE/bin/sleep"
  chmod +x "$FAKE/bin/"*
}

setup() {
  FAKE=$(mktemp -d)
  COPY=$APP_NAME-pruebas-2026-12-20T0600Z-diaria.db.gz
  export FAKE FAKE_HOME=$FAKE/home FAKE_DATA_DIR=$APP_DATA_DIR
  DB=$FAKE_HOME/data/$APP_DB_FILE
  mkdir -p "$FAKE/bin" "$(dirname "$DB")" "$FAKE/brought"
  echo live >"$DB"
  echo wal >"$DB-wal"
  echo ok >"$FAKE/answer"
  touch "$FAKE/running" "$FAKE/calls"
  fakes
}

# The script's orders as root runs them, in the fake home; prints its exit status, what it said goes to $FAKE/said.
restore() {
  local status=0
  PATH=$FAKE/bin:$PATH DIR=$DIR bash -euo pipefail -c '
    source "$DIR/backup-restore.sh"
    APP_HOME=$FAKE_HOME
    run_order "$@"' _ "$@" >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}

command_of() { echo "podman exec $APP_NAME $APP_RESTORE_COMMAND $*"; }

test_lista_and_probar_run_the_apps_command_and_stop_nothing() {
  setup
  check "lista: the app's command, as the app's user" "$(restore lista) $(cat "$FAKE/calls")" \
    "0 $(command_of lista) as-app"
  : >"$FAKE/calls"
  check "probar: the same, with the copy; the database and the service are left alone" \
    "$(restore probar "$COPY") $(cat "$FAKE/calls") $(cat "$DB")" "0 $(command_of probar "$COPY") as-app live"
}

test_a_restore_keeps_the_database_before_beside_it() {
  setup
  check "RF-CF-14: it ends well" "$(restore "$COPY")" 0
  local before
  before=$(cd "$FAKE_HOME/data" && find . -name "$(basename "$APP_DB_FILE").before-*" ! -name '*-wal' | sed 's#^\./##')
  check "the app prepared the copy beside the live database, naming the one before" \
    "$(head -1 "$FAKE/calls")" "$(command_of preparar "$COPY" "$APP_DATA_DIR/.restore/ready.db" "$before") as-app"
  check "the restored database in place, without -wal; the one before beside it with its -wal" \
    "$(cat "$DB") $([[ -e $DB-wal ]] || echo no-wal) $(cat "$FAKE_HOME/data/$before") $(cat "$FAKE_HOME/data/$before-wal")" \
    "restored no-wal live wal"
  check "the service stopped and started by the app's user, under the deploy's lock; nothing left in .restore" \
    "$(grep systemctl "$FAKE/calls" | tr '\n' '|')$([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(find "$FAKE_HOME/.local/state" -name lock | wc -l)" \
    "systemctl --user stop $APP_NAME.service as-app|systemctl --user start $APP_NAME.service as-app|clean 1"
  check "root itself wrote nothing in the app's home (ADR-0032 §6)" "$(cat "$FAKE/root-in-home" 2>/dev/null)" ""
  check "it says where the database before is, and what to do by hand" \
    "$(grep -c -e "La base de antes quedó en $FAKE_HOME/data/$before" -e 'supresión de sus datos' "$FAKE/said")" 2
}

test_a_copy_the_app_refuses_touches_nothing() {
  setup
  echo refuse >"$FAKE/answer"
  check "RF-CF-14: another app or environment, a newer copy or a spoiled one: it fails" "$(restore "$COPY")" 1
  check "the database, its -wal and the service are as they were; nothing left in .restore" \
    "$(cat "$DB") $(cat "$DB-wal") $(grep -c systemctl "$FAKE/calls" || true) $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" \
    "live wal 0 clean"
  check "it says nothing was restored" "$(grep -c 'No se restauró nada' "$FAKE/said")" 1
}

test_a_restore_that_does_not_start_says_where_the_database_before_is() {
  setup
  touch "$FAKE/broken"
  check "the health never comes: it fails" "$(restore "$COPY")" 1
  check "and says how to go back" "$(grep -c 'no arrancó con la copia restaurada. La base de antes quedó en' "$FAKE/said")" 1
}

test_desde_archivo_brings_the_copy_in_as_the_apps_user() {
  setup
  echo gz >"$FAKE/brought/$COPY"
  echo json >"$FAKE/brought/${COPY%.db.gz}.json"
  check "it ends well" "$(restore desde-archivo "$FAKE/brought/$COPY")" 0
  check "the app took it from data/.restore/in/, inside the container" \
    "$(grep -cF "$(command_of preparar-archivo "$APP_DATA_DIR/.restore/in/$COPY" "$APP_DATA_DIR/.restore/ready.db") " "$FAKE/calls")" 1
  check "the restored one in place; root wrote nothing in the home" \
    "$(cat "$DB") $(cat "$FAKE/root-in-home" 2>/dev/null)" "restored "
  rm -rf "$FAKE"
  setup
  echo gz >"$FAKE/brought/$COPY"
  check "without its .json beside it, it stops before anything" \
    "$(restore desde-archivo "$FAKE/brought/$COPY") $(grep -c 'Falta' "$FAKE/said") $(wc -l <"$FAKE/calls")" "1 1 0"
  check "a file that is not there, the same" "$(restore desde-archivo "$FAKE/brought/otra-$COPY") $(wc -l <"$FAKE/calls")" "1 0"
}

test_an_order_it_does_not_know_does_nothing() {
  setup
  local args
  for args in "" "lista x" "-h" "probar" "probar ../x.db.gz" "x.db" "$COPY otra" "desde-archivo"; do
    # shellcheck disable=SC2086 # the words split on purpose
    check "«$args»: refused, nothing run" "$(restore $args) $(wc -l <"$FAKE/calls")" "1 0"
  done
}

test_an_app_without_copies_says_so() {
  setup
  local copy
  copy=$(deploy_copy APP_RESTORE_COMMAND=)
  DIR=$copy
  check "APP_RESTORE_COMMAND empty: it does nothing" \
    "$(restore lista) $(wc -l <"$FAKE/calls") $(grep -c 'no restaura copias' "$FAKE/said")" "1 0 1"
  rm -rf "$copy"
}

run_tests backup-restore_test.sh
