# The Linux user that runs the app (ADR-0032 §2), sourced by the scripts that root runs and by root's copy of
# switch.sh: the app's settings (app.conf, next to this file), the installation this clone is (its environment
# file, ADR-0057 §2), its user's home, root's folder for the deploy scripts and `as_app` to run a command as that
# user with its systemd manager and rootless Podman (ADR-0045). Root never writes, changes or deletes anything
# inside that home itself (ADR-0032 §6): the user owns it and can swap any path there for a link to a system file,
# so every such step runs as the user.
# shellcheck shell=bash source-path=SCRIPTDIR
source "$(dirname "${BASH_SOURCE[0]}")/app.conf"
# The name of the copies in Google Drive (ADR-0048 §2 capa 2): app.conf's, also in preproduction, which restores
# production's copies.
BACKUP_APP=$APP_NAME
# deploy/ambiente: outside git, root's, written by the installer with --ambiente preproduccion and copied next to
# app.conf into root's folder. Only a preproduction clone has it; without it the clone is production's or test's.
CLONE_ENVIRONMENT_FILE=$(dirname "${BASH_SOURCE[0]}")/ambiente
CLONE_ENVIRONMENT=""
if [[ -e $CLONE_ENVIRONMENT_FILE || -L $CLONE_ENVIRONMENT_FILE ]]; then
  CLONE_ENVIRONMENT=$(<"$CLONE_ENVIRONMENT_FILE")
  # Anything else would leave the name of production: stop before any script uses it.
  [[ $CLONE_ENVIRONMENT == preproduccion ]] || {
    echo "ERROR: $CLONE_ENVIRONMENT_FILE dice «$CLONE_ENVIRONMENT»: solo puede decir preproduccion." >&2
    exit 1
  }
fi

# Every name of the installation comes from APP_NAME, in preproduction <app.conf's APP_NAME>-preproduccion: its
# user (home /home/<name>), container, services, socket and its group, Caddy site and root's folder.
installation_names() {
  APP_NAME=$BACKUP_APP${CLONE_ENVIRONMENT:+-$CLONE_ENVIRONMENT}
  APP_USER=$APP_NAME
  APP_HOME=/home/$APP_USER
  # Root's (755, files read-only for the user), outside the user's home: switch.sh, signature.sh, ntfy-listen.sh,
  # app.conf, app-user.sh, the environment file and where the Caddy site went.
  DEPLOY_HOME=/usr/local/lib/$APP_NAME-deploy
  # How the shared Caddy reaches the app (deploy/README.md, «Cómo se conecta Caddy con cada aplicación: socket»;
  # ADR-0043 §3): a Unix socket in a folder of /run that is the app user's, of the group <APP_NAME>-web (2710 and
  # setgid: the socket the container creates inside belongs to that group, 660), whose only member is Caddy's user.
  # No port: no other local process can connect, so the app trusts X-Forwarded-For only there.
  # shellcheck disable=SC2034 # used by the scripts that source this file
  APP_WEB_GROUP=$APP_NAME-web
  APP_SOCKET_DIR=/run/$APP_NAME-web
  APP_SOCKET=$APP_SOCKET_DIR/http.sock
}
installation_names

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

# Each script says first which installation it talks to (ADR-0057 §2), on stderr and once: a script it runs keeps
# quiet. The environment: the installer's --ambiente (ENVIRONMENT), the clone's, or BACKUP_ENVIRONMENT of the
# installation's env when it can be read.
say_installation() {
  local environment=${ENVIRONMENT:-$CLONE_ENVIRONMENT}
  [[ -z ${INSTALLATION_SAID:-} ]] || return 0
  export INSTALLATION_SAID=yes
  if [[ -z $environment && $(id -un) == "$APP_USER" ]]; then
    environment=$(sed -n 's/^BACKUP_ENVIRONMENT=//p' "$HOME/env" 2>/dev/null) || true
  elif [[ -z $environment && $EUID -eq 0 ]] && id "$APP_USER" &>/dev/null; then
    environment=$(as_app sed -n 's/^BACKUP_ENVIRONMENT=//p' "$APP_HOME/env" 2>/dev/null) || true
  fi
  echo "Instalación: $APP_NAME (${environment:-ambiente sin definir})" >&2
}

app_uid() {
  id -u "$APP_USER"
}

# From its home: the admin's working folder may be closed to it.
as_app() {
  local uid
  uid=$(app_uid)
  runuser -u "$APP_USER" -- env -C "$APP_HOME" XDG_RUNTIME_DIR="/run/user/$uid" \
    DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$uid/bus" "$@"
}

# Stdin into that file of the app's home (600), written by the app's user.
write_as_app() {
  # shellcheck disable=SC2016 # expanded by that sh
  as_app sh -c 'umask 077 && cat >"$1.new" && mv -f "$1.new" "$1"' _ "$1"
}

# The instance answers on its socket with its version (ADR-0041 §6); waits up to two minutes.
wait_health() {
  for _ in $(seq 60); do
    curl -fs --unix-socket "$APP_SOCKET" "http://localhost$APP_HEALTH_PATH" && echo && return 0
    sleep 2
  done
  as_app podman logs --tail 30 "$APP_NAME" >&2 || true
  fail "$APP_NAME no respondió en $APP_SOCKET ($APP_HEALTH_PATH)"
}

# A template of deploy/ (app.container, the units, site.caddy) with its placeholders filled: app.conf's values,
# the socket's and the install's own (image, domain). install-common.sh checked their shape: no # nor &.
render() {
  sed -e "s#@APP@#$APP_NAME#g" -e "s#@DATA_DIR@#$APP_DATA_DIR#g" -e "s#@SOCKET_DIR@#$APP_SOCKET_DIR#g" \
    -e "s#@SOCKET@#$APP_SOCKET#g" -e "s#@IMAGE_UID@#$APP_IMAGE_UID#g" -e "s#@MEMORY@#$APP_MEMORY#g" \
    -e "s#@CPUS@#$APP_CPUS#g" -e "s#@IMAGE@#${IMAGE:-}#g" -e "s#@DOMAIN@#${DOMAIN:-}#g" \
    -e "s#@DEPLOY_HOME@#$DEPLOY_HOME#g" "$DEPLOY_DIR/$1"
}

# app.conf, and the name the environment file leaves, go into sed replacements, file names and unit names: each
# value must have its expected shape.
check_app_conf() {
  local bad=()
  [[ ${APP_NAME:-} =~ ^[a-z][a-z0-9-]{0,30}$ ]] || bad+=(APP_NAME)
  [[ ${APP_HEALTH_PATH:-} =~ ^/[A-Za-z0-9/._-]*$ ]] || bad+=(APP_HEALTH_PATH)
  [[ ${APP_VERSION_FIELD:-} =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || bad+=(APP_VERSION_FIELD)
  [[ ${APP_DATA_DIR:-} =~ ^/[A-Za-z0-9/._-]+$ ]] || bad+=(APP_DATA_DIR)
  [[ ${APP_IMAGE_UID:-} =~ ^[0-9]+$ ]] || bad+=(APP_IMAGE_UID)
  [[ -v APP_DB_FILE && $APP_DB_FILE =~ ^([A-Za-z0-9_-][A-Za-z0-9._-]*(/[A-Za-z0-9_-][A-Za-z0-9._-]*)*)?$ ]] || bad+=(APP_DB_FILE)
  [[ ${APP_MEMORY:-} =~ ^[0-9]+[kmg]$ ]] || bad+=(APP_MEMORY)
  [[ ${APP_CPUS:-} =~ ^[0-9]+(\.[0-9]+)?$ ]] || bad+=(APP_CPUS)
  [[ ${APP_SECURITY_HEADERS:-} =~ ^[a-z-]+( [a-z-]+)*$ ]] || bad+=(APP_SECURITY_HEADERS)
  [[ -v APP_RESTORE_COMMAND && $APP_RESTORE_COMMAND =~ ^([A-Za-z0-9/._-]+( [A-Za-z0-9/._-]+)*)?$ ]] || bad+=(APP_RESTORE_COMMAND)
  [[ ${#bad[@]} -eq 0 ]] ||
    fail "deploy/app.conf: valor inválido en ${bad[*]} (ver el comentario de cada uno${CLONE_ENVIRONMENT:+; con deploy/ambiente el nombre es $APP_NAME})."
}
