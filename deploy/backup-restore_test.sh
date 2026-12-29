#!/usr/bin/env bash
# Tests of deploy/backup-restore.sh (ADR-0048 §12, RF-CF-14), for this app and another one (test-kit.sh), in a fake
# home: every order runs the app's command (APP_RESTORE_COMMAND) inside its container; a copy the app refuses
# (another app or environment, newer than the app, spoiled) touches nothing; a restore keeps the database before
# beside it with its -wal and -shm, puts the restored one in its place, stops and starts the service under the
# deploy's lock and waits for the health; and root itself never writes a path of the app's home. Fake runuser (the
# app's user, marked AS_APP), podman (the app's command: it answers as $FAKE/answer says, ok or refuse, and for a
# preparar leaves «restored» as the destination, mapped from the container's APP_DATA_DIR to the fake data/, and a
# bajar its two files in the folder it names),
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
while [[ ${args[0]} != lista && ${args[0]} != probar* && ${args[0]} != preparar* && ${args[0]} != bajar ]]; do
  args=("${args[@]:1}")
done
if [[ ${args[0]} == bajar ]]; then
  out=$FAKE_HOME/data${args[2]#"$FAKE_DATA_DIR"}
  mkdir -p "$out"
  echo gz >"$out/${args[1]}"
  [[ -f $FAKE/no-json ]] || echo json >"$out/${args[1]%.db.gz}.json"
  [[ ! -f $FAKE/cut-bajar ]] || kill -"$(cat "$FAKE/cut-bajar")" "$PPID"
  exit 0
fi
[[ ${args[0]} != probar-archivo || -f $FAKE_HOME/data${args[1]#"$FAKE_DATA_DIR"} ]] || exit 1
[[ ${args[0]} == preparar* ]] || exit 0
[[ ${args[0]} == preparar || -f $FAKE_HOME/data${args[1]#"$FAKE_DATA_DIR"} ]] || exit 1
ready=$FAKE_HOME/data${args[2]#"$FAKE_DATA_DIR"}
mkdir -p "$(dirname "$ready")"
[[ -f $FAKE/no-ready ]] || echo restored >"$ready"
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
  # A swap whose putting the restored database in place fails, while $FAKE/fail-mv exists.
  # shellcheck disable=SC2016 # expanded by the fake
  sed -i '2i [[ ! -f $FAKE/fail-mv || $* != *ready.db* ]] || exit 1' "$FAKE/bin/mv"
  # A cut while the copy goes into root's folder, its .new already there, while $FAKE/cut-mv exists.
  # shellcheck disable=SC2016 # expanded by the fake
  sed -i '2i [[ ! -f $FAKE/cut-mv || $* != *.db.gz.new* ]] || { kill -HUP "$PPID"; exit 1; }' "$FAKE/bin/mv"
  # Each database before gets its own second.
  cat >"$FAKE/bin/date" <<'EOF'
#!/usr/bin/env bash
n=$(($(cat "$FAKE/seconds" 2>/dev/null || echo 0) + 1))
echo "$n" >"$FAKE/seconds"
printf '20261224T0000%02dZ\n' "$n"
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
  mkdir -m 700 "$FAKE/admin"
  echo live >"$DB"
  echo wal >"$DB-wal"
  echo ok >"$FAKE/answer"
  touch "$FAKE/running" "$FAKE/calls"
  fakes
}

# The script's orders as root runs them, in the fake home; prints its exit status, what it said goes to $FAKE/said.
# The admin's folders are the tester's (ADMIN_UID), unless ADMIN says another owner. With ANSWER, somebody at a terminal says it.
restore() {
  local status=0
  PATH=$FAKE/bin:$PATH DIR=$DIR ADMIN=${ADMIN:-$EUID} bash -euo pipefail -c '
    source "$DIR/backup-restore.sh"
    APP_HOME=$FAKE_HOME
    RESTORE_LOCK=$FAKE/restore.lock
    ADMIN_UID=$ADMIN
    [[ -z ${ANSWER:-} ]] || at_terminal() { true; }
    run_order "$@"' _ "$@" <<<"${ANSWER:-}" >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}

# The orders that change the database, naming this installation.
named() { restore --instalacion "$APP_NAME" "$@"; }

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
  check "RF-CF-14: it ends well" "$(named "$COPY")" 0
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
    "$(grep -c -e "La base de antes quedó en $FAKE_HOME/data/$before" -e 'cambios de roles y permisos que se listaron arriba.*supresión de sus datos' "$FAKE/said")" 2
}

test_a_copy_the_app_refuses_touches_nothing() {
  setup
  echo refuse >"$FAKE/answer"
  check "RF-CF-14: another app or environment, a newer copy or a spoiled one: it fails" "$(named "$COPY")" 1
  check "the database, its -wal and the service are as they were; nothing left in .restore" \
    "$(cat "$DB") $(cat "$DB-wal") $(grep -c systemctl "$FAKE/calls" || true) $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" \
    "live wal 0 clean"
  check "it says nothing was restored" "$(grep -c 'No se restauró nada' "$FAKE/said")" 1
}

test_a_restore_that_does_not_start_says_where_the_database_before_is() {
  setup
  touch "$FAKE/broken"
  check "the health never comes: it fails" "$(named "$COPY")" 1
  check "and says how to go back" "$(grep -c 'no arrancó con la copia restaurada. La base de antes quedó en' "$FAKE/said")" 1
}

test_desde_archivo_brings_the_copy_in_as_the_apps_user() {
  setup
  echo gz >"$FAKE/brought/$COPY"
  echo json >"$FAKE/brought/${COPY%.db.gz}.json"
  check "it ends well" "$(named desde-archivo "$FAKE/brought/$COPY")" 0
  check "the app took it from data/.restore/in/, inside the container" \
    "$(grep -cF "$(command_of preparar-archivo "$APP_DATA_DIR/.restore/in/$COPY" "$APP_DATA_DIR/.restore/ready.db") " "$FAKE/calls")" 1
  check "the restored one in place; root wrote nothing in the home" \
    "$(cat "$DB") $(cat "$FAKE/root-in-home" 2>/dev/null)" "restored "
  rm -rf "$FAKE"
  setup
  echo gz >"$FAKE/brought/$COPY"
  check "without its .json beside it, it stops before anything" \
    "$(named desde-archivo "$FAKE/brought/$COPY") $(grep -c 'Falta' "$FAKE/said") $(wc -l <"$FAKE/calls")" "1 1 0"
  check "a file that is not there, the same" "$(named desde-archivo "$FAKE/brought/otra-$COPY") $(wc -l <"$FAKE/calls")" "1 0"
}

test_a_copy_brought_to_preproduction_is_offered_to_delete() {
  local answer copy left
  for answer in s n ""; do
    setup
    copy=$(deploy_copy)
    echo preproduccion >"$copy/ambiente"
    echo gz >"$FAKE/brought/$COPY"
    echo json >"$FAKE/brought/${COPY%.db.gz}.json"
    [[ $answer == s ]] && left=0 || left=2
    check "RF-CF-23: preproduction, «$answer» to deleting the copy brought: $left files left, and it says what is inside" \
      "$(ANSWER=$answer DIR=$copy restore --instalacion "$APP_NAME-preproduccion" desde-archivo "$FAKE/brought/$COPY") $(find "$FAKE/brought" -type f | wc -l) $(grep -c 'también los sueldos' "$FAKE/said")" \
      "0 $left 1"
    rm -rf "$copy" "$FAKE"
  done
  setup
  echo gz >"$FAKE/brought/$COPY"
  echo json >"$FAKE/brought/${COPY%.db.gz}.json"
  check "ADR-0048 §12: elsewhere nothing is asked and the copy stays" \
    "$(ANSWER=s named desde-archivo "$FAKE/brought/$COPY") $(find "$FAKE/brought" -type f | wc -l) $(grep -c 'sueldos' "$FAKE/said")" "0 2 0"
}

test_desde_archivo_takes_only_regular_files() {
  local case target
  for case in "link db.gz" "link json" "fifo db.gz" "folder json"; do
    setup
    echo secret >"$FAKE/root-only"
    echo gz >"$FAKE/brought/$COPY"
    echo json >"$FAKE/brought/${COPY%.db.gz}.json"
    target=$FAKE/brought/$COPY
    [[ ${case#* } == db.gz ]] || target=$FAKE/brought/${COPY%.db.gz}.json
    rm "$target"
    case ${case% *} in
      link) ln -s "$FAKE/root-only" "$target" ;;
      fifo) mkfifo "$target" ;;
      folder) mkdir "$target" ;;
    esac
    check "ADR-0048 §12, S2 DEP-4: a $case is refused before anything, the app is not called, nothing in data/" \
      "$(named desde-archivo "$FAKE/brought/$COPY") $(wc -l <"$FAKE/calls") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(grep -c 'no es un archivo común' "$FAKE/said")" \
      "1 0 clean 1"
    rm -rf "$FAKE"
  done
  setup
  echo gz >"$FAKE/brought/$COPY"
  echo json >"$FAKE/brought/${COPY%.db.gz}.json"
  # What root opened is not the file the path names: a link swapped in between the check and the reading.
  cat >"$FAKE/bin/stat" <<'EOF'
#!/usr/bin/env bash
[[ $1 == -L ]] && echo 0:1 || echo 0:2
EOF
  chmod +x "$FAKE/bin/stat"
  check "ADR-0048 §12, S2 DEP-4: a file swapped while it is read is refused, the app is not called, nothing in data/" \
    "$(named desde-archivo "$FAKE/brought/$COPY") $(wc -l <"$FAKE/calls") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(grep -c 'cambió mientras se leía' "$FAKE/said")" \
    "1 0 clean 1"
}

test_desde_archivo_refuses_a_copy_inside_the_apps_home() {
  setup
  mkdir -p "$FAKE_HOME/brought"
  echo gz >"$FAKE_HOME/brought/$COPY"
  echo json >"$FAKE_HOME/brought/${COPY%.db.gz}.json"
  check "ADR-0048 §12, S2 DEP-4: a copy inside the app's home is refused before anything, the app is not called" \
    "$(named desde-archivo "$FAKE_HOME/brought/$COPY") $(wc -l <"$FAKE/calls") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(grep -c 'dentro de' "$FAKE/said")" \
    "1 0 clean 1"
}

test_one_restore_at_a_time() {
  setup
  mkdir -p "$FAKE_HOME/data/.restore/in"
  echo theirs >"$FAKE_HOME/data/.restore/in/$COPY"
  local lock args
  exec {lock}>>"$FAKE/restore.lock"
  flock -n "$lock"
  for args in "--instalacion $APP_NAME $COPY" "probar $COPY" "probar-archivo $FAKE/brought/$COPY" \
    "bajar $COPY $FAKE/admin" "--instalacion $APP_NAME desde-archivo $FAKE/brought/$COPY"; do
    # shellcheck disable=SC2086 # the words split on purpose
    check "S2 DEP-2: «$args» with another restore in progress: refused, the app not called, its .restore untouched" \
      "$(restore $args) $(wc -l <"$FAKE/calls") $(cat "$FAKE_HOME/data/.restore/in/$COPY") $(grep -c 'en curso' "$FAKE/said")" \
      "1 0 theirs 1"
  done
  exec {lock}<&-
  check "S2 DEP-2: once it ends, a restore runs" "$(named "$COPY")" 0
}

test_a_swap_that_fails_puts_the_database_back_and_starts_the_service() {
  local fault
  for fault in no-ready fail-mv; do
    setup
    touch "$FAKE/$fault"
    check "S2 DEP-2: $fault: it fails and says nothing was restored" \
      "$(named "$COPY") $(grep -c 'No se restauró nada' "$FAKE/said")" "1 1"
    check "S2 DEP-2: $fault: the database and its -wal in their place, the service running, nothing in .restore" \
      "$(cat "$DB") $(cat "$DB-wal") $([[ -f $FAKE/running ]] && echo running) $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" \
      "live wal running clean"
    rm -rf "$FAKE"
  done
}

test_an_order_it_does_not_know_does_nothing() {
  setup
  local args
  for args in "" "lista x" "-h" "probar" "probar ../x.db.gz" "x.db" "$COPY otra" "desde-archivo" "probar-archivo" \
    "probar-archivo a b" "bajar" "bajar $COPY" "bajar $COPY a b" "bajar ../x.db.gz $FAKE" "--instalacion" \
    "--instalacion $APP_NAME" "--instalacion $APP_NAME $COPY otra"; do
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

test_the_orders_that_change_the_database_name_the_installation() {
  local name order args
  for name in "" "otra-$APP_NAME"; do
    for order in copy file; do
      setup
      echo gz >"$FAKE/brought/$COPY"
      echo json >"$FAKE/brought/${COPY%.db.gz}.json"
      args=("$COPY")
      [[ $order == copy ]] || args=(desde-archivo "$FAKE/brought/$COPY")
      [[ -z $name ]] || args=(--instalacion "$name" "${args[@]}")
      check "RF-CF-24, ADR-0057 §2: the $order ${name:+named $name}${name:-without a name}: refused, the app not called, the database as it was" \
        "$(restore "${args[@]}") $(wc -l <"$FAKE/calls") $(cat "$DB") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(grep -c -e 'nombrá la instalación' -e "Esta instalación es $APP_NAME" "$FAKE/said")" \
        "1 0 live clean 1"
      rm -rf "$FAKE"
    done
  done
}

test_probar_archivo_drills_a_copy_brought_by_hand_and_touches_nothing() {
  setup
  echo gz >"$FAKE/brought/$COPY"
  echo json >"$FAKE/brought/${COPY%.db.gz}.json"
  check "RF-CF-24: the app drills it from data/.restore/in/; the database and the service alone; nothing left in data/" \
    "$(restore probar-archivo "$FAKE/brought/$COPY") $(cat "$FAKE/calls") $(cat "$DB") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" \
    "0 $(command_of probar-archivo "$APP_DATA_DIR/.restore/in/$COPY") as-app live clean"
  check "root wrote nothing in the app's home" "$(cat "$FAKE/root-in-home" 2>/dev/null)" ""
  echo refuse >"$FAKE/answer"
  check "a copy the app refuses: it fails, nothing left in data/" \
    "$(restore probar-archivo "$FAKE/brought/$COPY") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" "1 clean"
  rm "$FAKE/brought/${COPY%.db.gz}.json"
  : >"$FAKE/calls"
  check "without its .json, the app is not called" "$(restore probar-archivo "$FAKE/brought/$COPY") $(wc -l <"$FAKE/calls")" "1 0"
}

test_bajar_leaves_the_copy_in_roots_folder() {
  setup
  check "RF-CF-24: it ends well" "$(restore bajar "$COPY" "$FAKE/admin")" 0
  check "the app downloaded and checked it into data/.restore/out/, inside the container" \
    "$(cat "$FAKE/calls")" "$(command_of bajar "$COPY" "$APP_DATA_DIR/.restore/out") as-app"
  check "the two files in the folder, 600; nothing left in data/; root wrote nothing in the home" \
    "$(cat "$FAKE/admin/$COPY") $(cat "$FAKE/admin/${COPY%.db.gz}.json") $(stat -c %a "$FAKE/admin/$COPY" "$FAKE/admin/${COPY%.db.gz}.json" | tr '\n' ' ')$([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(cat "$FAKE/root-in-home" 2>/dev/null)" \
    "gz json 600 600 clean "
  check "the database and the service alone; it says to delete them at the end" \
    "$(cat "$DB") $(grep -c systemctl "$FAKE/calls" || true) $(grep -c 'al terminar borrá los dos archivos' "$FAKE/said")" "live 0 1"
}

test_bajar_refuses_a_folder_that_is_not_roots() {
  local case
  for case in missing link open other-owner inside-home; do
    setup
    local folder=$FAKE/admin owner
    owner=$EUID
    case $case in
      missing) folder=$FAKE/nada ;;
      link) ln -s "$FAKE/admin" "$FAKE/enlace" && folder=$FAKE/enlace ;;
      open) chmod 755 "$folder" ;;
      other-owner) owner=4242 ;;
      inside-home) mkdir -m 700 "$FAKE_HOME/admin" && folder=$FAKE_HOME/admin ;;
    esac
    check "ADR-0057 §5: a folder $case is refused before anything, the app not called, nothing in it" \
      "$(ADMIN=$owner restore bajar "$COPY" "$folder") $(wc -l <"$FAKE/calls") $(find "$FAKE/admin" -type f | wc -l)" \
      "1 0 0"
    rm -rf "$FAKE"
  done
}

test_bajar_that_fails_leaves_nothing() {
  local fault
  for fault in refuse no-json; do
    setup
    if [[ $fault == refuse ]]; then echo refuse >"$FAKE/answer"; else touch "$FAKE/no-json"; fi
    check "RF-CF-24: $fault: it fails, nothing in the folder nor in data/" \
      "$(restore bajar "$COPY" "$FAKE/admin") $(find "$FAKE/admin" -type f | wc -l) $([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(grep -c 'No se bajó la copia' "$FAKE/said")" \
      "1 0 clean 1"
    rm -rf "$FAKE"
  done
}

test_preproduction_keeps_one_database_before() {
  local copy older=$APP_DB_FILE.before-20261101T000000Z
  setup
  copy=$(deploy_copy)
  echo preproduccion >"$copy/ambiente"
  echo old >"$FAKE_HOME/data/$older"
  echo old >"$FAKE_HOME/data/$older-wal"
  check "ADR-0057 §3: a restore in preproduction, naming its installation, ends well" \
    "$(DIR=$copy restore --instalacion "$APP_NAME-preproduccion" "$COPY")" 0
  check "only the database before of this restore is left, with its -wal" \
    "$(cd "$FAKE_HOME/data/$(dirname "$APP_DB_FILE")" && find . -name '*.before-*' | wc -l) $(cat "$FAKE_HOME/data/$older" 2>/dev/null)" "2 "
  rm -rf "$copy" "$FAKE"
  setup
  echo old >"$FAKE_HOME/data/$older"
  check "ADR-0048 §12: elsewhere, a database before is never deleted" \
    "$(named "$COPY") $(cat "$FAKE_HOME/data/$older")" "0 old"
}

test_a_cut_bajar_leaves_nothing() {
  local signal
  for signal in HUP INT TERM; do
    setup
    echo "$signal" >"$FAKE/cut-bajar"
    check "S7 DEP-4: bajar cut by $signal: it ends with an error, nothing in data/.restore/ nor in the folder" \
      "$(restore bajar "$COPY" "$FAKE/admin" | grep -c '^1[0-9][0-9]$') $([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(find "$FAKE/admin" -type f | wc -l)" \
      "1 clean 0"
    rm -rf "$FAKE"
  done
  setup
  touch "$FAKE/cut-mv"
  check "S7 DEP-4: cut while the copy goes into the folder: not even the half-written .new is left" \
    "$(restore bajar "$COPY" "$FAKE/admin") $(find "$FAKE/admin" -type f | wc -l) $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" \
    "129 0 clean"
}

test_an_order_starts_with_an_empty_restore_folder() {
  setup
  echo gz >"$FAKE/brought/$COPY"
  echo json >"$FAKE/brought/${COPY%.db.gz}.json"
  echo secret >"$FAKE_HOME/env"
  mkdir -p "$FAKE_HOME/data/.restore/in" "$FAKE_HOME/data/.restore/out"
  ln -s ../../../env "$FAKE_HOME/data/.restore/in/${COPY%.db.gz}.json.new"
  echo old >"$FAKE_HOME/data/.restore/out/$COPY"
  check "S7 DEP-13: a link left in data/.restore/in/ is never followed: the file it points to is untouched" \
    "$(restore probar-archivo "$FAKE/brought/$COPY") $(cat "$FAKE_HOME/env") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" \
    "0 secret clean"
  mkdir -p "$FAKE_HOME/data/.restore/out"
  echo old >"$FAKE_HOME/data/.restore/out/$COPY"
  check "S7 DEP-4: what a cut order left in data/.restore/ goes when the next one takes the lock" \
    "$(restore probar "$COPY") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean)" "0 clean"
}

test_the_lock_is_roots_alone() {
  setup
  restore lista >/dev/null
  restore probar "$COPY" >/dev/null
  check "S7 DEP-11: the lock is 600: no other user can open it to hold it" "$(stat -c %a "$FAKE/restore.lock")" 600
  rm -f "$FAKE/restore.lock"
  (umask 022 && : >"$FAKE/restore.lock")
  restore probar "$COPY" >/dev/null
  check "S7 DEP-11: one an older run left 644 becomes 600" "$(stat -c %a "$FAKE/restore.lock")" 600
}

test_a_failed_restore_keeps_the_database_before() {
  local copy older
  setup
  copy=$(deploy_copy)
  echo preproduccion >"$copy/ambiente"
  touch "$FAKE/broken"
  check "S7 DEP-7: a restore that does not start fails" "$(DIR=$copy restore --instalacion "$APP_NAME-preproduccion" "$COPY")" 1
  older=$(cd "$FAKE_HOME/data" && find . -name "$(basename "$APP_DB_FILE").before-*" ! -name '*-wal' | sed 's#^\./##')
  check "S7 DEP-7: a second one that does not start either: the first database before (the good one) is still there" \
    "$(DIR=$copy restore --instalacion "$APP_NAME-preproduccion" "$COPY") $(cat "$FAKE_HOME/data/$older") $(cat "$FAKE_HOME/data/$older-wal")" \
    "1 live wal"
  rm -f "$FAKE/broken"
  check "S7 DEP-7: one that starts: only then the older ones go" \
    "$(DIR=$copy restore --instalacion "$APP_NAME-preproduccion" "$COPY") $([[ -e $FAKE_HOME/data/$older ]] || echo gone)" "0 gone"
  rm -rf "$copy"
}

test_bajar_refuses_a_folder_another_user_can_change() {
  setup
  mkdir -m 777 "$FAKE/open"
  mkdir -m 700 "$FAKE/open/admin"
  check "S7 DEP-12: a folder of root's inside one anyone can write: refused, the app not called" \
    "$(restore bajar "$COPY" "$FAKE/open/admin") $(wc -l <"$FAKE/calls") $(grep -c 'no es solo de root' "$FAKE/said")" "1 0 1"
  chmod 1777 "$FAKE/open"
  check "S7 DEP-12: one that only lets each user rename their own files, like /tmp: taken" \
    "$(restore bajar "$COPY" "$FAKE/open/admin")" 0
  [[ $EUID -eq 0 ]] || return 0
  mkdir -m 755 "$FAKE/theirs"
  mkdir -m 700 "$FAKE/theirs/admin"
  chown 4242 "$FAKE/theirs"
  check "S7 DEP-12: inside another user's folder (another installation's home): refused" \
    "$(restore bajar "$COPY" "$FAKE/theirs/admin") $(grep -c 'no es solo de root' "$FAKE/said")" "1 1"
}

test_desde_archivo_needs_room_for_the_copy() {
  setup
  echo gz >"$FAKE/brought/$COPY"
  echo json >"$FAKE/brought/${COPY%.db.gz}.json"
  printf '#!/usr/bin/env bash\nprintf "Avail\\n5\\n"\n' >"$FAKE/bin/df"
  chmod +x "$FAKE/bin/df"
  check "S7 DEP-5: without room for twice the copy, it is not brought in; the app not called, nothing in data/" \
    "$(named desde-archivo "$FAKE/brought/$COPY") $(wc -l <"$FAKE/calls") $([[ -e $FAKE_HOME/data/.restore ]] || echo clean) $(grep -c 'No hay lugar' "$FAKE/said")" \
    "1 0 clean 1"
}

run_tests backup-restore_test.sh
