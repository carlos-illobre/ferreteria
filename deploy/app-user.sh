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
# deploy/ambiente: outside git, root's, written by the installer with --ambiente produccion or preproduccion and copied
# next to app.conf into root's folder. Without it the installation has app.conf's name alone: test's, or a production
# installed before production had a name of its own (ADR-0032 §12).
CLONE_ENVIRONMENT_FILE=$(dirname "${BASH_SOURCE[0]}")/ambiente
CLONE_ENVIRONMENT=""
if [[ -e $CLONE_ENVIRONMENT_FILE || -L $CLONE_ENVIRONMENT_FILE ]]; then
  CLONE_ENVIRONMENT=$(<"$CLONE_ENVIRONMENT_FILE")
  # Anything else would leave the name of another installation: stop before any script uses it.
  [[ $CLONE_ENVIRONMENT =~ ^(produccion|preproduccion)$ ]] || {
    echo "ERROR: $CLONE_ENVIRONMENT_FILE dice «$CLONE_ENVIRONMENT»: solo puede decir produccion o preproduccion." >&2
    exit 1
  }
fi

# Every name of the installation comes from APP_NAME, with deploy/ambiente <app.conf's APP_NAME>-<what it says>: its
# user (home /home/<name>), container, services, socket and its group, Caddy site and root's folder.
installation_names() {
  APP_NAME=$BACKUP_APP${CLONE_ENVIRONMENT:+-$CLONE_ENVIRONMENT}
  APP_USER=$APP_NAME
  APP_HOME=/home/$APP_USER
  # Root's (755, files read-only for the user), outside the user's home: switch.sh, signature.sh, ntfy-listen.sh,
  # app.conf, app-user.sh, the environment file and where the Caddy site went.
  DEPLOY_HOME=/usr/local/lib/$APP_NAME-deploy
  # How the web server reaches the app (deploy/README.md, «Cómo se conecta Caddy con cada aplicación: socket»;
  # ADR-0043 §3): a Unix socket in a folder of /run that is the app user's, of the group <APP_NAME>-web (2710 and
  # setgid: the socket the container creates inside belongs to that group, 660), whose only member is the web server's user.
  # No port: no other local process can connect, so the app trusts X-Forwarded-For only there.
  # shellcheck disable=SC2034 # used by the scripts that source this file
  APP_WEB_GROUP=$APP_NAME-web
  APP_SOCKET_DIR=/run/$APP_NAME-web
  APP_SOCKET=$APP_SOCKET_DIR/http.sock
  # The images build-here.sh builds on this machine (ADR-0032 §11): a name no registry serves. BUILT_HERE is root's note of
  # them (record_build): the only proof that one of that name is ours.
  BUILT_IMAGE=localhost/$APP_NAME
  BUILT_HERE=$DEPLOY_HOME/built
}
installation_names

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

# Each script says first which installation it talks to (ADR-0057 §2), on stderr and once: a script it runs keeps
# quiet. The environment: the installer's --ambiente (ENVIRONMENT), the clone's, or the installed one.
say_installation() {
  local environment=${ENVIRONMENT:-$CLONE_ENVIRONMENT}
  [[ -z ${INSTALLATION_SAID:-} ]] || return 0
  export INSTALLATION_SAID=yes
  [[ -n $environment ]] || environment=$(installed_environment)
  echo "Instalación: $APP_NAME (${environment:-ambiente sin definir})" >&2
  say_built_here
}

# A version built on this machine has no signature of GitHub: every script says so (ADR-0032 §11).
say_built_here() {
  local image commit
  image=$(installed_image)
  [[ $image == localhost/* ]] || return 0
  if commit=$(built_commit "$image"); then
    echo "Corre una versión construida en este servidor (deploy/build-here.sh), sin firma de GitHub: $commit" >&2
  else
    # The app's user can write that name: nothing in it reaches the terminal but a name's own characters.
    echo "AVISO: la imagen instalada (${image//[^a-zA-Z0-9@:\/._-]/}) tiene nombre local, pero no la construyó deploy/build-here.sh." >&2
  fi
}

# The commit of an image build-here.sh built here, from root's note of its digest; fails for any other image, whatever
# its name or its label say.
built_commit() {
  local digest=${1#"$BUILT_IMAGE@sha256:"} commit
  [[ $1 == "$BUILT_IMAGE@sha256:$digest" && $digest =~ ^[0-9a-f]{64}$ && -f $BUILT_HERE/$digest ]] || return 1
  read -r commit <"$BUILT_HERE/$digest" || return 1
  [[ $commit =~ ^[0-9a-f]{40}$ ]] && echo "$commit"
}

# The app's Quadlet, in its user's home.
quadlet() {
  echo "$APP_HOME/.config/containers/systemd/$APP_NAME.container"
}

# A sed order on a file of the app's home, as root or as the app's user; nothing if it cannot be read.
read_home() {
  if [[ $(id -un) == "$APP_USER" ]]; then
    sed -n "$1" "$HOME/$2" 2>/dev/null || true
  elif id "$APP_USER" &>/dev/null; then
    as_app sed -n "$1" "$APP_HOME/$2" 2>/dev/null || true
  fi
}

# The Quadlet's Image= line: the image the installation runs.
installed_image() {
  read_home 's/^Image=//p' ".config/containers/systemd/$APP_NAME.container"
}

# The environment the installation runs with: BACKUP_ENVIRONMENT of its Quadlet, where the installer writes it
# (S7 SRV-1), or of its env, where an install before that left it. Empty if there is none or it cannot be read; as
# root or as the app's user.
installed_environment() {
  local value
  value=$(read_home 's/^Environment=BACKUP_ENVIRONMENT=//p' ".config/containers/systemd/$APP_NAME.container")
  [[ -n $value ]] || value=$(read_home 's/^BACKUP_ENVIRONMENT=//p' env)
  echo "$value"
}

# Whether this installation exists on the machine: its user and its Quadlet.
installation_exists() {
  id "$APP_USER" &>/dev/null && as_app test -f "$(quadlet)"
}

# --instalacion <nombre> before an order (RF-CF-24, ADR-0057 §2): it must be this installation's name. Leaves it in
# INSTALLATION and the rest of the arguments in ARGS.
installation_option() {
  INSTALLATION=""
  # shellcheck disable=SC2034 # used by the scripts that source this file
  ARGS=("$@")
  [[ ${1:-} == --instalacion ]] || return 0
  [[ $# -ge 2 ]] || fail "--instalacion: falta el nombre de la instalación. No se tocó nada."
  [[ $2 == "$APP_NAME" ]] || fail "Esta instalación es $APP_NAME, no «$2»: corré la orden desde el clon de esa instalación. No se tocó nada."
  INSTALLATION=$2
  # shellcheck disable=SC2034 # used by the scripts that source this file
  ARGS=("${@:3}")
}

# An order that changes the database or the version names the installation (RF-CF-24): run from the wrong clone, it
# stops.
named_installation() {
  [[ -n ${INSTALLATION:-} ]] || fail "Esta orden cambia la base o la versión: nombrá la instalación con --instalacion <nombre> (la que dice «Instalación:» arriba). No se tocó nada."
}

# A folder root writes in (S7 DEP-12): it and every folder above it belong to root or to the admin running the order
# (sudo's SUDO_UID, or ADMIN_UID), and no one else can write them (a folder that only lets each one rename its own
# files, like /tmp, counts). So no app user can swap a path there for a link while root writes.
root_only_path() {
  local path owner mode
  path=$(realpath -e -- "$1") || fail "No existe $1. No se tocó nada."
  while :; do
    read -r owner mode < <(find "$path" -maxdepth 0 -printf '%U %m\n')
    if ! [[ $owner == 0 || $owner == "${SUDO_UID:-0}" || $owner == "${ADMIN_UID:-0}" ]] ||
      { (((8#$mode & 8#022) != 0)) && (((8#$mode & 8#1000) == 0)); }; then
      fail "$path no es solo de root (o tuya): usá una carpeta que nadie más pueda cambiar, por ejemplo una de tu carpeta personal. No se tocó nada."
    fi
    [[ $path != / ]] || return 0
    path=$(dirname -- "$path")
  done
}

# Whether there is room for that many bytes in the folder and as many more after them (S7 DEP-5): a copy never leaves
# the disk the machine shares without room for the database to grow.
room_for() {
  local bytes=$1 free
  free=$(df -B1 --output=avail -- "$2" | tail -1 | tr -d ' ')
  [[ $free =~ ^[0-9]+$ ]] && ((free >= 2 * bytes))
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
  # noclobber: a link left as <file>.new is never followed (S7 DEP-13).
  # shellcheck disable=SC2016 # expanded by that sh
  as_app sh -c 'umask 077 && rm -f -- "$1.new" && set -C && cat >"$1.new" && mv -f -- "$1.new" "$1"' _ "$1"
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
    -e "s#@ADDRESSES@#${ADDRESSES:-${DOMAIN:-}}#g" -e "s#@OLD_DOMAIN@#${OLD_DOMAIN:-}#g" \
    -e "s#@DEPLOY_HOME@#$DEPLOY_HOME#g" -e "s#@ENVIRONMENT@#${ENVIRONMENT:-}#g" \
    -e "s#@HOSTS@#${HOSTS:-}#g" -e "s#@PORT@#${WITHOUT_CADDY:-}#g" \
    -e "s#@BACKUP_APP@#${ENVIRONMENT:+$BACKUP_APP}#g" "$DEPLOY_DIR/$1"
}

# app.conf, and the name the environment file leaves, go into sed replacements, file names and unit names: each
# value must have its expected shape.
check_app_conf() {
  local bad=()
  # 28 at most: the socket's group adds -web, and Linux takes 32 (S7 DEP-14).
  [[ ${APP_NAME:-} =~ ^[a-z][a-z0-9-]{0,27}$ ]] || bad+=(APP_NAME)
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
