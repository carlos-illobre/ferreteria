#!/usr/bin/env bash
# Tests of what the install fills in before touching the machine (ADR-0032 §3, §6), for this app and another one
# (test-kit.sh): check_app_conf accepts app.conf and refuses a bad value; render fills every placeholder of the
# Quadlet, the units and the Caddy site from app.conf; app-setup.sh check takes only its own options (the owner's
# email twice), settings writes OWNER_EMAIL as the app's user and never replaces another one, and start finds the
# owner with SuperAdministrador (on a database file, through sql.sh's own script). And its file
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
  for file in app.container listen.service deploy.service notice.service notice.path site.caddy; do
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
      -e "Environment=OWNER_NOTICES=$APP_DATA_DIR/notices" <<<"$quadlet") $(grep -c -- "--memory=$APP_MEMORY --memory-swap=$APP_MEMORY" <<<"$quadlet") $(grep -c PublishPort <<<"$quadlet" || true)" \
    "7 1 0"
}

test_the_units_take_the_app_name() {
  check "deploy unit runs after the app's service" "$(rendered deploy.service | grep -cxF "After=$APP_NAME.service")" 1
  check "listen unit keeps systemd's own @ sets" "$(rendered listen.service | grep -cxF 'SystemCallFilter=@system-service')" 1
  check "S1f: the notice path unit watches data/notices/ and starts the app's notice service" \
    "$(rendered notice.path | grep -cxF -e 'PathExistsGlob=%h/data/notices/*.txt' -e "Unit=$APP_NAME-notice.service")" 2
}

test_the_app_steps_run_before_the_deploy_listener() {
  local order
  order=$(bash -c 'source "$1/install-common.sh"; declare -f main' _ "$DIR" | grep -oE '^ +(prepare_files|app_settings|start_container|app_setup|install_deploy);$' | tr -d ' ;' | tr '\n' ' ')
  check "DEP-13: settings before the container, the app's steps before the listener" "$order" \
    "prepare_files app_settings start_container app_setup install_deploy "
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

# app-setup.sh settings on the fake machine, with the app's home there.
settings_here() {
  local copy status=0
  copy=$(deploy_copy)
  sed -i "s#^APP_HOME=.*#APP_HOME=$FAKE_HOME#" "$copy/app-user.sh"
  PATH=$FAKE/bin:$PATH bash "$copy/app-setup.sh" settings --email "$1" --email-again "$1" >/dev/null 2>&1 || status=$?
  rm -rf "$copy"
  echo "$status"
}

test_app_setup_settings_writes_the_owner_email_as_the_app_user() {
  [[ -f $DIR/app-setup.sh ]] || return 0
  machine
  printf 'CONTACT_EMAIL=consultas@ejemplo.com\nOWNER_EMAIL=\n' >"$FAKE_HOME/env"
  chmod 600 "$FAKE_HOME/env"
  check "S1f: the owner's email goes in OWNER_EMAIL, lowercase, not in CONTACT_EMAIL" \
    "$(settings_here Usuario1@Ejemplo.com) $(tr '\n' ' ' <"$FAKE_HOME/env")$(stat -c %a "$FAKE_HOME/env")" \
    "0 CONTACT_EMAIL=consultas@ejemplo.com OWNER_EMAIL=usuario1@ejemplo.com 600"
  check "DEP-5: written by the app's user, never by root" "$(cat "$FAKE/root-in-home" 2>/dev/null)" ""
  check "run again with the same email, nothing changes" \
    "$(settings_here usuario1@ejemplo.com) $(grep -c '^OWNER_EMAIL=usuario1@ejemplo.com$' "$FAKE_HOME/env")" "0 1"
  check "DEP-8: another email is refused, never ignored nor replaced" \
    "$(settings_here usuario2@ejemplo.com) $(grep -c '^OWNER_EMAIL=usuario1@ejemplo.com$' "$FAKE_HOME/env")" "1 1"
}

# app-setup.sh start on a copy whose sql.sh runs sql.sh's own script on a database file, through the repository's
# better-sqlite3 (no container): the tables the statements use, as the server's migrations leave them.
setup_start() {
  local copy=$1
  shift
  DB_FILE=$copy/app.db NODE_PATH=$KIT_DIR/../node_modules bash "$copy/app-setup.sh" start "$@" >/dev/null
}

sql_on() {
  DB_FILE=$1/app.db NODE_PATH=$KIT_DIR/../node_modules bash "$1/sql.sh" "${@:2}"
}

setup_copy() {
  local copy
  copy=$(deploy_copy)
  {
    echo '#!/usr/bin/env bash'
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

start_status() {
  local status=0
  setup_start "$1" --email usuario1@ejemplo.com --email-again usuario1@ejemplo.com 2>/dev/null || status=$?
  echo "$status"
}

test_app_setup_start_finds_the_owner_with_superadmin() {
  [[ -f $DIR/app-setup.sh ]] || return 0
  local copy
  copy=$(setup_copy)
  sql_on "$copy" "insert into authorized_user values ('u1', 'usuario1@ejemplo.com', 'x', null, null)" >/dev/null
  check "RF-US-21: the server did not give the owner SuperAdministrador: the install says so" "$(start_status "$copy")" 1
  sql_on "$copy" "insert into user_role values ('u1', 'superAdmin')" >/dev/null
  check "with it, the install ends well and adds no role itself" "$(start_status "$copy") $(roles_of_users "$copy")" \
    '0 {"email":"usuario1@ejemplo.com","roles":"superAdmin"} '
  sql_on "$copy" "update authorized_user set removed_at = 'x'" >/dev/null
  check "DEP-4: a removed account's leftover row does not count" "$(start_status "$copy")" 1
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
[[ -n ${AS_APP:-} ]] || echo "systemctl $*" >>"$FAKE/root-in-home"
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
    APP_HOME=$FAKE_HOME DEPLOY_HOME=$FAKE/deploy-home
    prepare_files
    install_scripts
    start_container
    install_deploy' >/dev/null 2>&1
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
    "app.conf notice.sh ntfy-listen.sh signature.sh switch.sh "
  check "the units run root's copies" \
    "$(grep -h '^ExecStart=' "$FAKE_HOME/.config/systemd/user/$APP_NAME-"*.service | sort | tr '\n' ' ')" \
    "ExecStart=$FAKE/deploy-home/notice.sh ExecStart=$FAKE/deploy-home/ntfy-listen.sh ExecStart=$FAKE/deploy-home/switch.sh "
  check "Quadlet, units and drop-in are there, 600" \
    "$(find "$FAKE_HOME/.config" -type f | wc -l) $(find "$FAKE_HOME/.config" -type f -printf '%m\n' | sort -u)" "6 600"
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

run_tests install_test.sh
