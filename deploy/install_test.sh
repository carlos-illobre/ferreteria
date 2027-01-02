#!/usr/bin/env bash
# Tests of what the install fills in before touching the machine (ADR-0032 §3, §6), for this app and another one
# (test-kit.sh): check_app_conf accepts app.conf and refuses a bad value; render fills every placeholder of the
# Quadlet, the units and the Caddy site from app.conf; app-setup.sh check takes only its own options (the first
# email twice), and start gives the first email both fixed roles while no active account has SuperAdministrador
# (on a database file, through sql.sh's own script). And its file
# steps (install-common.sh's functions, in a fake home): what they leave, and that root itself never writes,
# changes or deletes a path inside the app's home: a fake runuser marks what runs as the app's user, and fake
# install, chown, chmod, find, mv, rm, sed, tee, cp, mkdir and ln note any other call that names such a path.
# Run: bash deploy/install_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"

# render as install-common.sh runs it, with an image, a local port and a domain.
rendered() {
  DIR=$DIR bash -euo pipefail -c '
    source "$DIR/app-user.sh"
    DEPLOY_DIR=$DIR IMAGE=ghcr.io/owner/repo@sha256:abc DOMAIN=app.test
    render "$1"' _ "$1"
}

conf_status() {
  local status=0
  bash -euo pipefail -c 'source "$1/app-user.sh"; check_app_conf' _ "$1" >/dev/null 2>&1 || status=$?
  echo "$status"
}

test_app_conf_is_valid_and_a_bad_value_is_refused() {
  check "app.conf passes its own checks" "$(conf_status "$DIR")" 0
  local copy
  for bad in APP_NAME=Tienda_1 APP_HEALTH_PATH=salud "APP_DB_FILE=../x.db" APP_MEMORY=768 "APP_IMAGE_UID=10#"; do
    copy=$(deploy_copy "$bad")
    check "refused: $bad" "$(conf_status "$copy")" 1
    rm -rf "$copy"
  done
}

test_every_placeholder_is_filled() {
  local file left
  for file in app.container listen.service deploy.service site.caddy; do
    left=$(rendered "$file" | grep -oE '@[A-Z_]+@' | sort -u | tr '\n' ' ') || true
    check "$file: no placeholder left" "$left" ""
  done
}

test_the_quadlet_takes_app_conf() {
  local quadlet
  quadlet=$(rendered app.container)
  check "Quadlet: name, image, socket, data, user, caps, and no port (ADR-0043 §3)" \
    "$(grep -cxF -e "ContainerName=$APP_NAME" -e "Image=ghcr.io/owner/repo@sha256:abc" \
      -e "Volume=/run/$APP_NAME-web:/run/web" -e "Environment=LISTEN_SOCKET=/run/web/http.sock" \
      -e "Volume=%h/data:$APP_DATA_DIR" -e "UserNS=keep-id:uid=$APP_IMAGE_UID,gid=$APP_IMAGE_UID" \
      <<<"$quadlet") $(grep -c -- "--memory=$APP_MEMORY --memory-swap=$APP_MEMORY" <<<"$quadlet") $(grep -c PublishPort <<<"$quadlet" || true)" \
    "6 1 0"
}

test_the_units_take_the_app_name() {
  check "deploy unit runs after the app's service" "$(rendered deploy.service | grep -cxF "After=$APP_NAME.service")" 1
  check "listen unit keeps systemd's own @ sets" "$(rendered listen.service | grep -cxF 'SystemCallFilter=@system-service')" 1
}

test_the_app_steps_run_before_the_deploy_listener() {
  local order
  order=$(bash -c 'source "$1/install-common.sh"; declare -f main' _ "$DIR" | grep -oE '^ +(start_container|app_setup|deploy_units);$' | tr -d ' ;' | tr '\n' ' ')
  check "DEP-13: the app's steps run before the deploy listener starts" "$order" \
    "start_container app_setup deploy_units "
}

test_app_setup_takes_only_its_options() {
  [[ -f $DIR/app-setup.sh ]] || return 0
  local status args
  for args in "--email ana@example.com --email-again ana@example.com" "--email ana@example.com --email-again ANA@example.com" \
    "--email ana@example.com --email-again otra@example.com" "--email ana@example.com" \
    "--email no-es-un-correo --email-again no-es-un-correo" "" \
    "--email ana@example.com --email-again ana@example.com --other x"; do
    status=0
    # shellcheck disable=SC2086 # the options split on purpose
    bash "$DIR/app-setup.sh" check $args >/dev/null 2>&1 || status=$?
    check "app-setup.sh check «$args»" "$status" "$([[ $args =~ ^--email\ ana@example.com\ --email-again\ (ana|ANA)@example.com$ ]] && echo 0 || echo 1)"
  done
}

# app-setup.sh start on a copy whose sql.sh runs sql.sh's own script on a database file, through the repository's
# better-sqlite3 (no container): the tables the statements use, as the server's migrations leave them.
sql_on() {
  DB_FILE=$1/app.db NODE_PATH=$KIT_DIR/../node_modules bash "$1/sql.sh" --instalacion "$APP_NAME" "${@:2}"
}

# sql.sh's own script without naming the installation: its exit status and what it said.
sql_unnamed() {
  local status=0 out
  out=$(DB_FILE=$1/app.db NODE_PATH=$KIT_DIR/../node_modules bash "$1/sql.sh" "${@:2}" 2>&1) || status=$?
  echo "$status $out"
}

setup_copy() {
  local copy
  copy=$(deploy_copy)
  {
    echo '#!/usr/bin/env bash'
    # shellcheck disable=SC2016 # written into the fake
    echo '[[ ${1:-} != --instalacion ]] || { export SQL_NAMED=yes; shift 2; }'
    echo 'node - "$@" <<'"'JS'"
    sed -n "/<<'JS'$/,/^JS$/{/<<'JS'$/d;p}" "$DIR/sql.sh"
  } >"$copy/sql.sh"
  sql_on "$copy" "create table authorized_user (id text primary key, email text not null unique,
    created_at text not null, last_seen_at text, removed_at text) strict" >/dev/null
  sql_on "$copy" "create table role (id text primary key) strict" >/dev/null
  sql_on "$copy" "insert into role (id) values ('superAdmin'), ('admin')" >/dev/null
  sql_on "$copy" "create table user_role (user_id text not null, role_id text not null references role (id),
    primary key (user_id, role_id)) strict" >/dev/null
  echo "$copy"
}

roles_of_users() {
  sql_on "$1" "select email, group_concat(role_id) as roles from (select email, role_id from authorized_user
    left join user_role on user_id = authorized_user.id order by email, role_id) group by email" | tr '\n' ' '
}

# app-setup.sh start on that copy with the first email given twice; what it printed.
setup_start() {
  DB_FILE=$1/app.db NODE_PATH=$KIT_DIR/../node_modules bash "$1/app-setup.sh" start --email "$2" --email-again "$2"
}

test_app_setup_start_gives_the_first_email_both_fixed_roles() {
  [[ -f $DIR/app-setup.sh ]] || return 0
  local copy
  copy=$(setup_copy)
  setup_start "$copy" Usuario1@Ejemplo.com >/dev/null
  check "RF-US-21: the first email, authorized with SuperAdministrador and Administrador" \
    "$(roles_of_users "$copy")" '{"email":"usuario1@ejemplo.com","roles":"admin,superAdmin"} '
  sql_on "$copy" "delete from user_role where role_id = 'admin'" >/dev/null
  check "run again, it adds no one, gives no role and says nothing" \
    "$(setup_start "$copy" usuario1@ejemplo.com | grep -c AVISO || true) $(roles_of_users "$copy")" \
    '0 {"email":"usuario1@ejemplo.com","roles":"superAdmin"} '
  check "DEP-8: with another email it adds no one, and says so" \
    "$(setup_start "$copy" usuario2@ejemplo.com | grep -c 'AVISO: --email no se agregó') $(roles_of_users "$copy")" \
    '1 {"email":"usuario1@ejemplo.com","roles":"superAdmin"} '
  sql_on "$copy" "delete from user_role" >/dev/null
  setup_start "$copy" usuario1@ejemplo.com >/dev/null
  check "an install cut before the roles gets them when run again" \
    "$(roles_of_users "$copy")" '{"email":"usuario1@ejemplo.com","roles":"admin,superAdmin"} '
  rm -rf "$copy"
}

test_app_setup_start_counts_only_active_accounts() {
  [[ -f $DIR/app-setup.sh ]] || return 0
  local copy
  copy=$(setup_copy)
  setup_start "$copy" usuario1@ejemplo.com >/dev/null
  sql_on "$copy" "update authorized_user set removed_at = 'x'" >/dev/null
  sql_on "$copy" "insert into authorized_user values ('u2', 'usuario2@ejemplo.com', 'x', null, null)" >/dev/null
  setup_start "$copy" usuario2@ejemplo.com >/dev/null
  check "DEP-4: a removed account's leftover SuperAdministrador does not stop the active first email from getting both" \
    "$(roles_of_users "$copy")" \
    '{"email":"usuario1@ejemplo.com","roles":"admin,superAdmin"} {"email":"usuario2@ejemplo.com","roles":"admin,superAdmin"} '
  rm -rf "$copy"
}

# A fake machine in $FAKE: the app's home, root's deploy folder, and fakes for what reaches the system.
machine() {
  FAKE=$(mktemp -d)
  export FAKE FAKE_HOME=$FAKE/home
  mkdir -p "$FAKE/bin" "$FAKE_HOME"
  local tool real
  for tool in install chown chmod find mv rm sed tee cp mkdir ln; do
    real=$(command -v "$tool")
    cat >"$FAKE/bin/$tool" <<EOF
#!/usr/bin/env bash
if [[ -z \${AS_APP:-} ]]; then
  for arg; do [[ \$arg != "\$FAKE_HOME"* ]] || { echo "$tool \$*" >>"\$FAKE/root-in-home"; break; }; done
fi
exec $real "\$@"
EOF
  done
  # CI runs this unprivileged: there install's owner flags (always root, for root's own files) are dropped.
  mv "$FAKE/bin/install" "$FAKE/bin/install-logged"
  cat >"$FAKE/bin/install" <<'EOF'
#!/usr/bin/env bash
args=()
while (($#)); do
  case $1 in
    -o | -g) [[ $EUID != 0 ]] || args+=("$1" "$2"); shift 2 ;;
    *) args+=("$1"); shift ;;
  esac
done
exec "$FAKE/bin/install-logged" "${args[@]}"
EOF
  cat >"$FAKE/bin/runuser" <<'EOF'
#!/usr/bin/env bash
while [[ $1 != -- ]]; do shift; done
shift
AS_APP=yes HOME=$FAKE_HOME exec "$@"
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
if [[ -n ${AS_APP:-} ]]; then echo "$*" >>"$FAKE/app-systemctl"; else echo "systemctl $*" >>"$FAKE/root-in-home"; fi
EOF
  printf '#!/usr/bin/env bash\necho 1001\n' >"$FAKE/bin/id"
  printf '#!/usr/bin/env bash\nprintf "%%064d\\n" 7\n' >"$FAKE/bin/openssl"
  printf '#!/usr/bin/env bash\necho "{}"\n' >"$FAKE/bin/curl"
  printf '#!/usr/bin/env bash\n' >"$FAKE/bin/sleep"
  cp "$FAKE/bin/sleep" "$FAKE/bin/systemd-run"
  chmod +x "$FAKE/bin/"*
}

# install-common.sh's file steps, in their order, as root runs them (set -e, its variables).
install_files() {
  PATH=$FAKE/bin:$PATH DIR=$DIR bash -euo pipefail -c '
    source "$DIR/install-common.sh"
    ENVIRONMENT=${AMBIENTE-pruebas}
    choose_environment
    APP_HOME=$FAKE_HOME DEPLOY_HOME=$FAKE/deploy-home
    prepare_files
    install_scripts
    start_container
    deploy_units' >/dev/null 2>&1
}

topic_of() { printf "$1%.0s" {1..32}; }

test_root_never_touches_the_app_home() {
  machine
  mkdir -p "$FAKE_HOME/deploy"
  local status=0
  install_files || status=$?
  check "the install's file steps end well" "$status" 0
  check "root itself only removes the folder an older install left in the home (ADR-0032 §6)" \
    "$(cat "$FAKE/root-in-home" 2>/dev/null)" "rm -rf -- $FAKE_HOME/deploy"
  check "scripts and app.conf in root's folder, outside the home" \
    "$(find "$FAKE/deploy-home" -type f -printf '%f ' | tr ' ' '\n' | sort | tr '\n' ' ')$([[ ! -e $FAKE_HOME/deploy ]] || echo old-left)" \
    "app-user.sh app.conf clone ntfy-listen.sh signature.sh switch.sh "
  check "the units run root's copies" \
    "$(grep -h '^ExecStart=' "$FAKE_HOME/.config/systemd/user/$APP_NAME-"*.service | sort | tr '\n' ' ')" \
    "ExecStart=$FAKE/deploy-home/ntfy-listen.sh ExecStart=$FAKE/deploy-home/switch.sh "
  check "Quadlet, units and drop-in are there, 600" \
    "$(find "$FAKE_HOME/.config" -type f | wc -l) $(find "$FAKE_HOME/.config" -type f -printf '%m\n' | sort -u)" "4 600"
}

# ADR-0032 §4: the topic only carries deploys; what an older install set up to send notices to it goes.
test_an_older_install_notices_go() {
  machine
  local units=$FAKE_HOME/.config/systemd/user
  mkdir -p "$units" "$FAKE_HOME/.local/state/$APP_NAME-notice" "$FAKE_HOME/data/notices" "$FAKE/deploy-home"
  touch "$units/$APP_NAME-notice.path" "$units/$APP_NAME-notice.service" "$FAKE_HOME/data/notices/a.txt" \
    "$FAKE/deploy-home/notice.sh"
  install_files
  check "its units are stopped and disabled by the app's user" \
    "$(grep -cxF -e "--user disable --now $APP_NAME-notice.path $APP_NAME-notice.service" "$FAKE/app-systemctl")" 1
  check "its units, script, state and folder are gone; in the home only the app's user removed them" \
    "$(find "$FAKE" -name '*notice*' | wc -l) $(grep -c notice "$FAKE/root-in-home" || true)" "0 0"
  install_files
  check "again, on a machine without them: the same" "$(find "$FAKE" -name '*notice*' | wc -l)" 0
}

test_the_ntfy_topic_leaves_env() {
  machine
  printf 'GOOGLE_CLIENT_ID=kept\nDEPLOY_NTFY_TOPIC=%s\n' "$(topic_of ab)" >"$FAKE_HOME/env"
  install_files
  check "an older env's topic moves to its own file, which the container does not get (ADR-0032 §4)" \
    "$(cat "$FAKE_HOME/ntfy-topic") $(grep -c DEPLOY_NTFY_TOPIC "$FAKE_HOME/env" || true)" "$(topic_of ab) 0"
  check "env keeps its values and gets the missing names; both files 600" \
    "$(grep -c '^GOOGLE_CLIENT_ID=kept$' "$FAKE_HOME/env") $(grep -c '^OWNER_EMAIL=$' "$FAKE_HOME/env") $(stat -c %a "$FAKE_HOME/env" "$FAKE_HOME/ntfy-topic" | tr '\n' ' ')" \
    "1 1 600 600 "
  rm -rf "$FAKE"
  machine
  install_files
  check "a new install: a new topic, never in env" \
    "$(cat "$FAKE_HOME/ntfy-topic") $(grep -c DEPLOY_NTFY_TOPIC "$FAKE_HOME/env" || true)" "$(printf '%064d' 7) 0"
  topic_of cd >"$FAKE_HOME/ntfy-topic"
  echo >>"$FAKE_HOME/ntfy-topic"
  install_files
  check "a topic already in its file is kept" "$(cat "$FAKE_HOME/ntfy-topic")" "$(topic_of cd)"
}

# start_container as root runs it, with --ambiente $1 (or none), on an env an older install left the copies'
# names in: its exit status, the names in the Quadlet and those left in env.
quadlet_with() {
  local status=0
  printf 'GOOGLE_CLIENT_ID=kept\nBACKUP_APP=old\nBACKUP_ENVIRONMENT=%s\n' "${1:-pruebas}" >"$FAKE_HOME/env"
  PATH=$FAKE/bin:$PATH DIR=${2:-$DIR} bash -euo pipefail -c '
    source "$DIR/install-common.sh"
    choose_environment
    APP_HOME=$FAKE_HOME ENVIRONMENT=${1:-$ENVIRONMENT}
    start_container' _ "$1" >/dev/null 2>&1 || status=$?
  echo "$status $(grep -h '^Environment=BACKUP_' "$FAKE_HOME/.config/containers/systemd/"*.container | tr '\n' ' ')| $(grep -c '^BACKUP_' "$FAKE_HOME/env" || true) $(grep -c '^GOOGLE_CLIENT_ID=kept$' "$FAKE_HOME/env")"
}

ambiente_status() {
  local status=0
  DIR=$DIR bash -euo pipefail -c 'source "$DIR/install-common.sh"; parse_args --domain app.test --ambiente "$1"' _ "$1" \
    >/dev/null 2>&1 || status=$?
  echo "$status"
}

test_ambiente_names_the_copies() {
  check "--ambiente takes produccion, pruebas and preproduccion (ADR-0057 §1), nothing else" \
    "$(ambiente_status produccion) $(ambiente_status pruebas) $(ambiente_status preproduccion) $(ambiente_status Pruebas) $(ambiente_status prod)" \
    "0 0 0 1 1"
  machine
  check "ADR-0048 §2, S7 SRV-1: without --ambiente the copies' names are empty, in the Quadlet" \
    "$(quadlet_with "")" "0 Environment=BACKUP_APP= Environment=BACKUP_ENVIRONMENT= | 0 1"
  check "S7 SRV-1: with --ambiente, the app's name and its environment in the Quadlet, which wins over env; env no longer has them and keeps the rest, written by the app's user" \
    "$(quadlet_with pruebas) $(cat "$FAKE/root-in-home" 2>/dev/null)" \
    "0 Environment=BACKUP_APP=$APP_NAME Environment=BACKUP_ENVIRONMENT=pruebas | 0 1 "
  check "S7 SRV-1: the Quadlet's environment is the installation's; env's, only for an install before it" \
    "$(installed_in) $(rm "$FAKE_HOME/.config/containers/systemd/"*.container; installed_in) $(: >"$FAKE_HOME/env"; installed_in)" \
    "pruebas  "
  printf 'BACKUP_ENVIRONMENT=produccion\n' >"$FAKE_HOME/env"
  check "  with only an older env's, that one" "$(installed_in)" produccion
}

# installed_environment as root runs it, in the fake home.
installed_in() {
  PATH=$FAKE/bin:$PATH DIR=$DIR bash -euo pipefail -c 'source "$DIR/app-user.sh"; APP_HOME=$FAKE_HOME; installed_environment'
}

test_data_and_backups_are_closed() {
  machine
  mkdir -p "$FAKE_HOME/data/photos"
  touch "$FAKE_HOME/data/photos/a.webp"
  chmod 755 "$FAKE_HOME/data/photos"
  chmod 644 "$FAKE_HOME/data/photos/a.webp"
  install_files
  check "data/ and backups/ 700, their files 600" \
    "$(stat -c %a "$FAKE_HOME/data" "$FAKE_HOME/data/photos" "$FAKE_HOME/backups" "$FAKE_HOME/data/photos/a.webp" | tr '\n' ' ')" \
    "700 700 700 600 "
}

# prepare_socket with fakes for what it changes on the machine: groupadd, usermod and systemd-tmpfiles note their
# calls; Caddy's process runs as caddy-user, which is in the group only if $FAKE/member exists.
socket_machine() {
  FAKE=$(mktemp -d)
  export FAKE
  mkdir -p "$FAKE/bin" "$FAKE/tmpfiles"
  local tool
  for tool in groupadd usermod systemd-tmpfiles; do
    cat >"$FAKE/bin/$tool" <<EOF
#!/usr/bin/env bash
echo "$tool \$*" >>"\$FAKE/calls"
EOF
  done
  cat >"$FAKE/bin/getent" <<'EOF'
#!/usr/bin/env bash
[[ -f $FAKE/group ]] && echo "$2:x:1500:"
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo 4242
EOF
  cat >"$FAKE/bin/ps" <<'EOF'
#!/usr/bin/env bash
[[ $* == *"-p 4242" ]] && cat "$FAKE/caddy-user"
EOF
  cat >"$FAKE/bin/id" <<EOF
#!/usr/bin/env bash
echo "caddy-user\$([[ ! -f \$FAKE/member ]] || echo " $APP_NAME-web")"
EOF
  echo "  caddy-user" >"$FAKE/caddy-user"
  chmod +x "$FAKE/bin/"*
}

prepare_socket_here() {
  PATH=$FAKE/bin:$PATH DIR=$DIR bash -euo pipefail -c '
    source "$DIR/install-common.sh"
    TMPFILES=$FAKE/tmpfiles
    prepare_socket' >/dev/null 2>&1
}

test_the_socket_folder_and_caddy_group() {
  socket_machine
  prepare_socket_here
  check "a new install: the group, Caddy's user in it, the folder 2710 setgid of the app and its group, created now" \
    "$(tr '\n' '|' <"$FAKE/calls")$(grep -v '^#' "$FAKE/tmpfiles/$APP_NAME-web.conf")" \
    "groupadd --system $APP_NAME-web|usermod -aG $APP_NAME-web caddy-user|systemd-tmpfiles --create $FAKE/tmpfiles/$APP_NAME-web.conf|d /run/$APP_NAME-web 2710 $APP_NAME $APP_NAME-web -"
  : >"$FAKE/calls"
  touch "$FAKE/group" "$FAKE/member"
  prepare_socket_here
  check "again: nothing more but the folder checked" "$(cat "$FAKE/calls")" \
    "systemd-tmpfiles --create $FAKE/tmpfiles/$APP_NAME-web.conf"
  : >"$FAKE/calls"
  rm "$FAKE/member"
  echo root >"$FAKE/caddy-user"
  prepare_socket_here
  check "a Caddy running as root opens any socket: it joins no group" "$(grep -c usermod "$FAKE/calls" || true)" 0
}

# A copy of the deploy folder under test as a preproduction clone: its environment file says preproduccion
# (ADR-0057 §2), as install-common.sh leaves it.
preproduction_copy() {
  local copy
  copy=$(deploy_copy)
  echo preproduccion >"$copy/ambiente"
  echo "$copy"
}

names_in() {
  DIR=$1 bash -euo pipefail -c 'source "$DIR/app-user.sh"
    echo "$APP_NAME $APP_USER $APP_HOME $DEPLOY_HOME $APP_WEB_GROUP $APP_SOCKET $BACKUP_APP"'
}

test_preproduction_derives_every_name() {
  local copy name=$APP_NAME-preproduccion quadlet
  copy=$(preproduction_copy)
  check "RF-CF-21: user, home, root's folder, socket and its group get -preproduccion; the copies keep app.conf's name" \
    "$(names_in "$copy")" \
    "$name $name /home/$name /usr/local/lib/$name-deploy $name-web /run/$name-web/http.sock $APP_NAME"
  check "RF-CF-21: without the file, production and test keep app.conf's name" "$(names_in "$DIR")" \
    "$APP_NAME $APP_NAME /home/$APP_NAME /usr/local/lib/$APP_NAME-deploy $APP_NAME-web /run/$APP_NAME-web/http.sock $APP_NAME"
  quadlet=$(DIR=$copy rendered app.container)
  check "RF-CF-21: the container and its socket's folder are preproduction's" \
    "$(grep -cxF -e "ContainerName=$name" -e "Volume=/run/$name-web:/run/web" <<<"$quadlet")" 2
  check "RNF-32: the preproduction Quadlet has app.conf's caps" \
    "$(grep -c -- "--cpus=$APP_CPUS --memory=$APP_MEMORY --memory-swap=$APP_MEMORY " <<<"$quadlet")" 1
  check "RF-CF-21: its Caddy site reaches its own socket" \
    "$(DIR=$copy rendered site.caddy | grep -oE 'unix/[^ ]+' | sort -u)" "unix//run/$name-web/http.sock"
  check "RF-CF-21: check_app_conf checks the name that results" "$(conf_status "$copy")" 0
  rm -rf "$copy"
  copy=$(deploy_copy APP_NAME=nombre-largo-de-aplicacion)
  check "a name that is valid alone passes" "$(conf_status "$copy")" 0
  echo preproduccion >"$copy/ambiente"
  check "RF-CF-21: the same name with -preproduccion is too long: refused" "$(conf_status "$copy")" 1
  rm -rf "$copy"
}

# A script of the clone run as the admin would: its exit status and the first line it says.
first_words() {
  local out status=0
  out=$(PATH=$FAKE/bin:$PATH bash "$@" 2>&1) || status=$?
  echo "$status $(head -1 <<<"$out")"
}

test_an_environment_file_that_says_anything_else_stops_every_script() {
  machine
  local copy script
  copy=$(deploy_copy)
  echo pruebas >"$copy/ambiente"
  for script in install-common.sh switch.sh backup-restore.sh data-copy.sh sql.sh; do
    check "ADR-0057 §2: $script stops before anything" "$(first_words "$copy/$script" --domain app.test)" \
      "1 ERROR: $copy/ambiente dice «pruebas»: solo puede decir produccion o preproduccion."
  done
  check "nothing ran" "$(cat "$FAKE/root-in-home" "$FAKE/app-systemctl" 2>/dev/null)" ""
  rm -rf "$copy"
}

test_each_script_says_its_installation_first() {
  machine
  local copy script name=$APP_NAME-preproduccion
  copy=$(preproduction_copy)
  for script in backup-restore.sh data-copy.sh sql.sh; do
    check "ADR-0057 §2: $script says first which installation it talks to" \
      "$(first_words "$copy/$script" | cut -d' ' -f1-4)" "1 Instalación: $name (preproduccion)"
    check "  and without the file, app.conf's name" \
      "$(first_words "$DIR/$script" | cut -d' ' -f1-3)" "1 Instalación: $APP_NAME"
  done
  check "a script run by one that already said it keeps quiet" \
    "$(INSTALLATION_SAID=yes first_words "$copy/sql.sh" | grep -c Instalación || true)" 0
  check "the installer says it with its --ambiente" \
    "$(DIR=$DIR bash -euo pipefail -c 'source "$DIR/install-common.sh"
      parse_args --domain app.test --ambiente pruebas; choose_environment; say_installation' 2>&1)" \
    "Instalación: $APP_NAME (pruebas)"
  check "the installer says it after its options and the clone's environment, before any check or change" \
    "$(bash -c 'source "$1/install-common.sh"; declare -f main' _ "$DIR" | sed -n '3,8p' | tr -d ' ;' | tr '\n' ' ')" \
    "parse_args\"\$@\" choose_environment say_installation preflight [[-z\${PROVIDER_STEP:-}]]||\"\$PROVIDER_STEP\" write_clone_environment "
  rm -rf "$copy"
}

# choose_environment and write_clone_environment as main runs them, with --ambiente $2 (or none) on the clone
# $1: their exit status, the name that results and what the environment file says (or «none»).
environment_with() {
  local status=0 out
  out=$(DIR=$1 bash -euo pipefail -c 'source "$DIR/install-common.sh"
    ENVIRONMENT=$1
    choose_environment
    write_clone_environment
    echo "$APP_NAME $ENVIRONMENT"' _ "$2" 2>/dev/null) || status=$?
  echo "$status ${out:-} $(cat "$1/ambiente" 2>/dev/null || echo none)"
}

test_the_environment_file_of_the_clone() {
  local copy name=$APP_NAME-preproduccion
  copy=$(deploy_copy)
  check "RF-CF-21: --ambiente pruebas leaves no file" "$(environment_with "$copy" pruebas)" "0 $APP_NAME pruebas none"
  check "RF-CF-21: --ambiente preproduccion writes the file and takes its names" \
    "$(environment_with "$copy" preproduccion) $(stat -c %a "$copy/ambiente")" \
    "0 $name preproduccion preproduccion 644"
  check "RF-CF-21: run again without --ambiente, still preproduction" "$(environment_with "$copy" "")" \
    "0 $name preproduccion preproduccion"
  check "RF-CF-21: a clone whose file says another environment stops and keeps its file" \
    "$(environment_with "$copy" produccion) | $(environment_with "$copy" pruebas)" \
    "1  preproduccion | 1  preproduccion"
  rm -rf "$copy"
  machine
  copy=$(preproduction_copy)
  check "RF-CF-21: the whole installer stops there, before any check or change" \
    "$(first_words "$copy/install-common.sh" --domain app.test --ambiente pruebas) $(cat "$FAKE/root-in-home" "$FAKE/app-systemctl" 2>/dev/null)" \
    "1 ERROR: Este clon es de preproduccion ($copy/ambiente): --ambiente pruebas va desde otro clon. No cambió nada. "
  rm -rf "$copy"
}

test_preproduction_env_names_production_copies() {
  machine
  local copy
  copy=$(preproduction_copy)
  check "RF-CF-21, S7 SRV-1: BACKUP_APP is app.conf's name and BACKUP_ENVIRONMENT preproduccion, in its Quadlet" \
    "$(quadlet_with "" "$copy") $(cat "$FAKE/root-in-home" 2>/dev/null)" \
    "0 Environment=BACKUP_APP=$APP_NAME Environment=BACKUP_ENVIRONMENT=preproduccion | 0 1 "
  rm -rf "$copy"
}

test_preproduction_has_no_automatic_deploy() {
  machine
  local copy name=$APP_NAME-preproduccion units=$FAKE_HOME/.config/systemd/user status=0
  copy=$(preproduction_copy)
  mkdir -p "$units/$name-listen.service.d" "$FAKE_HOME/.local/state/$name-listen"
  touch "$units/$name-listen.service" "$units/$name-deploy.service" "$FAKE_HOME/.local/state/$name-listen/last-id"
  topic_of ab >"$FAKE_HOME/ntfy-topic"
  mkdir -p "$FAKE/deploy-home"
  touch "$FAKE/deploy-home/ntfy-listen.sh"
  DIR=$copy AMBIENTE="" install_files || status=$?
  check "RF-CF-25: the install's file steps end well" "$status" 0
  check "RF-CF-25: no topic, no listener, no deploy at boot; what an earlier run left is gone" \
    "$([[ -e $FAKE_HOME/ntfy-topic ]] && echo topic) $(find "$FAKE_HOME/.config/systemd" "$FAKE_HOME/.local/state" -name "$name-*" | wc -l)" \
    " 0"
  check "RF-CF-25: both units disabled and stopped, none enabled, by its user" \
    "$(grep -cxF -e "--user disable --now $name-listen.service $name-deploy.service" "$FAKE/app-systemctl") $(grep -c enable\  "$FAKE/app-systemctl" || true)" \
    "1 0"
  check "RF-CF-21 and RF-CF-25: its Quadlet; root's folder with the environment file next to app.conf, and without the listener's script, which an earlier run left" \
    "$(find "$FAKE_HOME/.config/containers" -type f -printf '%f') $(find "$FAKE/deploy-home" -type f -printf '%f\n' | sort | tr '\n' ' ')" \
    "$name.container ambiente app-user.sh app.conf clone signature.sh switch.sh "
  rm -rf "$copy"
}

# check_first_commit with --ambiente $1 and --commit $2, in the fake home: its exit status.
first_commit_status() {
  local status=0
  PATH=$FAKE/bin:$PATH DIR=$DIR bash -euo pipefail -c 'source "$DIR/install-common.sh"
    APP_HOME=$FAKE_HOME ENVIRONMENT=$1 COMMIT=$2
    check_first_commit' _ "$1" "$2" >/dev/null 2>&1 || status=$?
  echo "$status"
}

test_the_first_preproduction_install_needs_a_commit() {
  machine
  local commit
  commit=$(printf 'a%.0s' {1..40})
  check "RF-CF-25: the first time, without --commit it stops; with one it goes on; only the test environment needs none" \
    "$(first_commit_status preproduccion "") $(first_commit_status preproduccion "$commit") $(first_commit_status pruebas "") $(first_commit_status "" "")" \
    "1 0 0 1"
  mkdir -p "$FAKE_HOME/.config/containers/systemd"
  touch "$FAKE_HOME/.config/containers/systemd/$APP_NAME.container"
  check "RF-CF-25: once installed, without --commit it goes on" "$(first_commit_status preproduccion "")" 0
}

# Reinstalling preproduction without --commit: pull_image and start_container with a fake podman (notes its calls;
# an image's label is the commit in $FAKE/label) and a fake signature.sh in root's folder (notes what it checks).
reinstall_image() {
  local status=0
  PATH=$FAKE/bin:$PATH DIR=$1 bash -euo pipefail -c 'source "$DIR/install-common.sh"
    choose_environment
    APP_HOME=$FAKE_HOME DEPLOY_HOME=$FAKE/deploy-home
    pull_image
    start_container' >/dev/null 2>&1 || status=$?
  echo "$status"
}

test_reinstalling_preproduction_keeps_its_image() {
  machine
  local copy name=$APP_NAME-preproduccion image dir=$FAKE_HOME/.config/containers/systemd
  copy=$(preproduction_copy)
  image=ghcr.io/owner/repo@sha256:$(printf '%064d' 5)
  mkdir -p "$dir" "$FAKE/deploy-home"
  printf 'Image=%s\n' "$image" >"$dir/$name.container"
  cat >"$FAKE/bin/podman" <<'EOF'
#!/usr/bin/env bash
echo "podman $*" >>"$FAKE/podman"
[[ $1 != image ]] || cat "$FAKE/label"
EOF
  cat >"$FAKE/deploy-home/signature.sh" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/verified"
EOF
  chmod +x "$FAKE/bin/podman" "$FAKE/deploy-home/signature.sh"
  printf '%040d\n' 9 >"$FAKE/label"
  check "RF-CF-25: without --commit the image that runs stays, nothing pulled, its signature checked again" \
    "$(reinstall_image "$copy") $(sed -n 's/^Image=//p' "$dir/$name.container") $(grep -c 'podman pull' "$FAKE/podman" || true) $(cat "$FAKE/verified")" \
    "0 $image 0 verify $image $(printf '%040d' 9)"
  printf 'Image=ghcr.io/owner/repo:main\n' >"$dir/$name.container"
  check "RF-CF-25: an Image= line not pinned by digest stops" "$(reinstall_image "$copy")" 1
  rm -rf "$copy"
}

test_an_image_built_here_stays() {
  machine
  local copy image commit digest dir=$FAKE_HOME/.config/containers/systemd
  copy=$(deploy_copy)
  commit=$(printf '%040d' 9)
  digest=$(printf '%064d' 5)
  image=localhost/$APP_NAME@sha256:$digest
  mkdir -p "$dir" "$FAKE/deploy-home/built"
  printf 'Image=%s\n' "$image" >"$dir/$APP_NAME.container"
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\necho "podman $*" >>"$FAKE/podman"\n[[ $1 != image ]] || cat "$FAKE/label"\n' >"$FAKE/bin/podman"
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\necho "$*" >>"$FAKE/verified"\n' >"$FAKE/deploy-home/signature.sh"
  chmod +x "$FAKE/bin/podman" "$FAKE/deploy-home/signature.sh"
  echo "$commit" >"$FAKE/label"
  # reinstall_image, with root's notes in the fake folder.
  # shellcheck disable=SC2016 # expanded by the copy
  sed -i 's#^installation_names$#installation_names; BUILT_HERE=$FAKE/deploy-home/built#' "$copy/app-user.sh"
  check "ADR-0032 §11: a local name build-here.sh did not note: the installer stops" "$(reinstall_image "$copy")" 1
  printf '%s\n%040d\n' "$commit" 8 >"$FAKE/deploy-home/built/$digest"
  check "ADR-0032 §11: noted, with its commit in the label: it stays, nothing pulled nor asked of cosign" \
    "$(reinstall_image "$copy") $(sed -n 's/^Image=//p' "$dir/$APP_NAME.container") $(grep -c 'podman pull' "$FAKE/podman" || true) $(cat "$FAKE/verified" 2>/dev/null)" \
    "0 $image 0 "
  printf '%040d\n' 7 >"$FAKE/label"
  check "ADR-0032 §11: noted, but the image is gone or says another commit: the installer stops" "$(reinstall_image "$copy")" 1
  sed -i "s#localhost/$APP_NAME@#localhost/otra@#" "$dir/$APP_NAME.container"
  echo "$commit" >"$FAKE/label"
  check "ADR-0032 §11: another local name with a noted digest: it stops" "$(reinstall_image "$copy")" 1
  rm -rf "$copy"
}

# An installation already on the fake machine: its Quadlet (with the environment $1 in it, or none), the image's
# commit in $FAKE/label and its Caddy site, which serves prod.example.test.
installed() {
  local dir=$FAKE_HOME/.config/containers/systemd
  mkdir -p "$dir" "$FAKE/deploy-home" "$FAKE/caddy"
  printf 'Image=ghcr.io/owner/repo@sha256:%064d\n%s\n' 5 "${1:+Environment=BACKUP_ENVIRONMENT=$1}" >"$dir/$APP_NAME.container"
  printf '# the site\nprod.example.test {\n\treverse_proxy unix//run/x\n}\n' >"$FAKE/caddy/$APP_NAME.caddy"
  echo "$FAKE/caddy/$APP_NAME.caddy" >"$FAKE/deploy-home/caddy-site"
  printf '%040d\n' 9 >"$FAKE/label"
  cat >"$FAKE/bin/podman" <<'EOF'
#!/usr/bin/env bash
[[ $1 == image ]] && cat "$FAKE/label"
EOF
  chmod +x "$FAKE/bin/podman"
}

# What was said, cut to that start when it starts so.
starting() {
  local said
  said=$(cat)
  if [[ $said == "$1"* ]]; then echo "$1"; else echo "$said"; fi
}

# check_existing as root runs it, from a clone of production's with those options: its exit status and its error.
existing_with() {
  local status=0 out
  out=$(PATH=$FAKE/bin:$PATH DIR=${DIR_UNDER_TEST:-$DIR} bash -euo pipefail -c 'source "$DIR/install-common.sh"
    parse_args "$@"
    APP_HOME=$FAKE_HOME
    choose_environment
    APP_HOME=$FAKE_HOME DEPLOY_HOME=$FAKE/deploy-home CADDYFILE=$FAKE/caddy/Caddyfile
    check_existing' _ "$@" 2>&1) || status=$?
  echo "$status ${out#ERROR: }"
}

test_an_existing_installation_is_changed_only_by_a_command_that_names_it() {
  machine
  check "S7 DEP-1: no installation on the machine yet: a first install goes on" \
    "$(existing_with --domain pre.example.test)" "0 "
  installed produccion
  check "S7 DEP-1: a clone without deploy/ambiente and without --ambiente: it stops and says which option is missing" \
    "$(existing_with --domain pre.example.test | starting "1 Ya hay una instalación $APP_NAME (produccion) en esta máquina y el comando no dice que es esa: falta --ambiente produccion. Si")" \
    "1 Ya hay una instalación $APP_NAME (produccion) en esta máquina y el comando no dice que es esa: falta --ambiente produccion. Si"
  check "S7 DEP-1: with its environment but another domain (the preproduction one): it stops" \
    "$(existing_with --domain pre.example.test --ambiente produccion | starting "1 $APP_NAME sirve prod.example.test, no pre.example.test: con otro")" \
    "1 $APP_NAME sirve prod.example.test, no pre.example.test: con otro"
  check "S7 DEP-1: another environment: it stops" \
    "$(existing_with --domain prod.example.test --ambiente pruebas | starting "1 $APP_NAME es de produccion, no de pruebas")" "1 $APP_NAME es de produccion, no de pruebas"
  check "S7 DEP-1: its environment and its domain: it goes on" \
    "$(existing_with --domain prod.example.test --ambiente produccion)" "0 "
  installed ""
  printf 'BACKUP_ENVIRONMENT=produccion\n' >"$FAKE_HOME/env"
  check "S7 DEP-1: an install whose env still has the environment: the same" \
    "$(existing_with --domain prod.example.test | starting "1 Ya hay una instalación $APP_NAME (produccion) en esta máquina") | $(existing_with --domain prod.example.test --ambiente pruebas | starting "1 $APP_NAME es de produccion")" \
    "1 Ya hay una instalación $APP_NAME (produccion) en esta máquina | 1 $APP_NAME es de produccion"
  rm "$FAKE_HOME/env"
  check "S7 DEP-1: an install that never had one takes the --ambiente given" \
    "$(existing_with --domain prod.example.test | starting "1 Ya hay una instalación $APP_NAME en esta máquina y el comando no ") | $(existing_with --domain prod.example.test --ambiente produccion)" \
    "1 Ya hay una instalación $APP_NAME en esta máquina y el comando no  | 0 "
}

test_a_version_that_runs_is_changed_only_by_switch() {
  machine
  installed produccion
  check "S7 DEP-8: --commit of another version on an installation that runs: it stops and names switch.sh" \
    "$(existing_with --domain prod.example.test --ambiente produccion --commit "$(printf '%040d' 8)" | grep -c "switch.sh --instalacion $APP_NAME $(printf '%040d' 8)")" 1
  check "S7 DEP-8: the commit that runs (an install cut short, run again): it goes on" \
    "$(existing_with --domain prod.example.test --ambiente produccion --commit "$(printf '%040d' 9)")" "0 "
  check "S7 DEP-8: without --commit: it goes on" "$(existing_with --domain prod.example.test --ambiente produccion)" "0 "
}

test_the_preflight_checks_the_clone_and_the_installation_first() {
  check "S7 DEP-1, DEP-6: the preflight checks the options, the clone and the installation before anything" \
    "$(bash -c 'source "$1/install-common.sh"; declare -f preflight' _ "$DIR" | grep -oE '^ +(check_[a-z_]+|choose_[a-z_]+)' | tr -d ' ' | tr '\n' ' ')" \
    "check_app_conf check_clone choose_old_address choose_web_server check_existing check_domain check_first_commit check_web_server check_room "
}

# check_clone with root's folders of the installations in $FAKE/lib: its exit status.
clone_status() {
  local status=0
  DIR=$DIR bash -euo pipefail -c 'source "$DIR/install-common.sh"
    DEPLOY_HOME=$FAKE/lib/$1-deploy
    check_clone' _ "$1" >/dev/null 2>&1 || status=$?
  echo "$status"
}

test_a_clone_installs_one_installation() {
  machine
  mkdir -p "$FAKE/lib/$APP_NAME-deploy" "$FAKE/lib/otra-deploy"
  echo /otro/clon/deploy >"$FAKE/lib/otra-deploy/clone"
  check "S7 DEP-6: no installation noted this clone: it goes on" "$(clone_status "$APP_NAME-preproduccion")" 0
  echo "$DIR" >"$FAKE/lib/$APP_NAME-deploy/clone"
  check "S7 DEP-6: production's clone, for preproduction: it stops; for production itself: it goes on" \
    "$(clone_status "$APP_NAME-preproduccion") $(clone_status "$APP_NAME")" "1 0"
  install_files
  check "S7 DEP-6: the install notes its clone in root's folder" "$(cat "$FAKE/deploy-home/clone")" "$DIR"
}

test_cosign_is_this_installations() {
  machine
  local copy
  copy=$(deploy_copy)
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\necho "$*" >"$FAKE/cosign-to"\n' >"$copy/signature.sh"
  PATH=$FAKE/bin:$PATH DIR=$copy bash -euo pipefail -c 'source "$DIR/install-common.sh"
    DEPLOY_HOME=$FAKE/deploy-home
    install_cosign' >/dev/null 2>&1
  check "S7 DEP-9: cosign goes to root's folder of this installation, not one the machine shares" \
    "$(cat "$FAKE/cosign-to") $(stat -c %a "$FAKE/deploy-home")" "install $FAKE/deploy-home 755"
  rm -rf "$copy"
}

test_the_providers_step_runs_only_after_the_checks() {
  machine
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\ntouch "$FAKE/firewall-changed"\n' >"$FAKE/step"
  chmod +x "$FAKE/step"
  local args
  for args in "--domain app.test --ambiente otra" "--domain app.test --ambiente pruebas" "--domain no_es_un_dominio"; do
    # shellcheck disable=SC2086 # the options split on purpose
    PROVIDER_STEP=$FAKE/step bash "$DIR/install-common.sh" $args >/dev/null 2>&1 || true
    check "S7 DEP-10: «$args» stops in the checks, and the firewall never changed" \
      "$([[ -e $FAKE/firewall-changed ]] && echo changed)" ""
  done
  # shellcheck disable=SC2016 # the script's own words
  check "S7 DEP-10: Oracle's installer hands its firewall to the common steps instead of running it first" \
    "$(grep -c '^PROVIDER_STEP=$here/firewall.sh exec ' "$DIR/oracle/install.sh") $(grep -c '^"$here/firewall.sh"' "$DIR/oracle/install.sh" || true)" "1 0"
}

test_a_name_its_socket_group_does_not_fit_is_refused() {
  local copy
  copy=$(deploy_copy APP_NAME=a2345678901234567890123456789)
  check "S7 DEP-14: 29 characters (its group, with -web, would not fit in 32): refused" "$(conf_status "$copy")" 1
  rm -rf "$copy"
  copy=$(deploy_copy APP_NAME=a234567890123456789012345678)
  check "S7 DEP-14: 28 characters pass" "$(conf_status "$copy")" 0
  rm -rf "$copy"
}

test_a_statement_that_writes_names_the_installation() {
  local copy
  copy=$(setup_copy)
  check "RF-CF-24, S7 DEP-3: a statement that writes, without --instalacion: refused, the database as it was" \
    "$(sql_unnamed "$copy" "insert into role (id) values ('x')" | starting "1 ERROR: Esta sentencia cambia la base: nombrá la instalación") $(sql_on "$copy" "select count(*) as n from role")" \
    '1 ERROR: Esta sentencia cambia la base: nombrá la instalación {"n":2}'
  check "S7 DEP-3: one that reads runs without it" "$(sql_unnamed "$copy" "select count(*) as n from role")" '0 {"n":2}'
  check "S7 DEP-3: with it, a statement that writes runs" \
    "$(sql_on "$copy" "insert into role (id) values ('x')") $(sql_on "$copy" "select count(*) as n from role")" \
    '{"changes":1,"lastInsertRowid":3} {"n":3}'
  rm -rf "$copy"
  machine
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\necho "podman $*" >>"$FAKE/calls"\n' >"$FAKE/bin/podman"
  chmod +x "$FAKE/bin/podman"
  check "S7 DEP-3: sql.sh with another installation's name stops before the container" \
    "$(first_words "$DIR/sql.sh" --instalacion "otra-$APP_NAME" "delete from session" | cut -d' ' -f1) $(wc -l <"$FAKE/calls" 2>/dev/null || echo 0)" "1 0"
}

test_writing_a_file_of_the_home_never_follows_a_link() {
  machine
  echo theirs >"$FAKE/target"
  ln -s "$FAKE/target" "$FAKE_HOME/file.new"
  echo ours | PATH=$FAKE/bin:$PATH DIR=$DIR bash -euo pipefail -c 'source "$DIR/app-user.sh"; APP_HOME=$FAKE_HOME; write_as_app "$FAKE_HOME/file"'
  check "S7 DEP-13: a link left as <file>.new is not followed: the file it points to is untouched, the file is written" \
    "$(cat "$FAKE/target") $(cat "$FAKE_HOME/file") $([[ -L $FAKE_HOME/file ]] && echo link)" "theirs ours "
}

run_tests install_test.sh
