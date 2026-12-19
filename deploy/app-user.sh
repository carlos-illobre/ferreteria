# The Linux user that runs the app (ADR-0032 §2), sourced by the scripts that root runs: the app's settings
# (app.conf, next to this file), its user's home, root's folder for the deploy scripts and `as_app` to run a
# command as that user with its systemd manager and rootless Podman (ADR-0045). Root never writes, changes or
# deletes anything inside that home itself (ADR-0032 §6): the user owns it and can swap any path there for a
# link to a system file, so every such step runs as the user.
# shellcheck shell=bash source-path=SCRIPTDIR
source "$(dirname "${BASH_SOURCE[0]}")/app.conf"
APP_USER=$APP_NAME
APP_HOME=/home/$APP_USER
# Root's (755, files read-only for the user), outside the user's home: switch.sh, signature.sh, ntfy-listen.sh,
# app.conf and where the Caddy site went.
DEPLOY_HOME=/usr/local/lib/$APP_NAME-deploy

fail() {
  echo "ERROR: $*" >&2
  exit 1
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

# The instance answers on the loopback with its version (ADR-0041 §6); waits up to two minutes.
wait_health() {
  local port=$1
  for _ in $(seq 60); do
    curl -fs "http://127.0.0.1:$port$APP_HEALTH_PATH" && echo && return 0
    sleep 2
  done
  as_app podman logs --tail 30 "$APP_NAME" >&2 || true
  fail "$APP_NAME no respondió en 127.0.0.1:$port$APP_HEALTH_PATH"
}

# The local port, read from the installed Quadlet.
app_port() {
  sed -n 's/^PublishPort=127\.0\.0\.1:\([0-9]*\):.*/\1/p' "$APP_HOME/.config/containers/systemd/$APP_NAME.container"
}

# A template of deploy/ (app.container, the units, site.caddy) with its placeholders filled: app.conf's values
# and the install's own (image, local port, domain). install-common.sh checked their shape: no # nor &.
render() {
  sed -e "s#@APP@#$APP_NAME#g" -e "s#@INTERNAL_PORT@#$APP_INTERNAL_PORT#g" -e "s#@DATA_DIR@#$APP_DATA_DIR#g" \
    -e "s#@IMAGE_UID@#$APP_IMAGE_UID#g" -e "s#@MEMORY@#$APP_MEMORY#g" -e "s#@CPUS@#$APP_CPUS#g" \
    -e "s#@IMAGE@#${IMAGE:-}#g" -e "s#@PORT@#${PORT:-}#g" -e "s#@DOMAIN@#${DOMAIN:-}#g" \
    -e "s#@DEPLOY_HOME@#$DEPLOY_HOME#g" "$DEPLOY_DIR/$1"
}

# app.conf goes into sed replacements, file names and unit names: each value must have its expected shape.
check_app_conf() {
  local bad=()
  [[ ${APP_NAME:-} =~ ^[a-z][a-z0-9-]{0,30}$ ]] || bad+=(APP_NAME)
  [[ ${APP_INTERNAL_PORT:-} =~ ^[0-9]{1,5}$ ]] || bad+=(APP_INTERNAL_PORT)
  [[ ${APP_HEALTH_PATH:-} =~ ^/[A-Za-z0-9/._-]*$ ]] || bad+=(APP_HEALTH_PATH)
  [[ ${APP_VERSION_FIELD:-} =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || bad+=(APP_VERSION_FIELD)
  [[ ${APP_DATA_DIR:-} =~ ^/[A-Za-z0-9/._-]+$ ]] || bad+=(APP_DATA_DIR)
  [[ ${APP_IMAGE_UID:-} =~ ^[0-9]+$ ]] || bad+=(APP_IMAGE_UID)
  [[ -v APP_DB_FILE && $APP_DB_FILE =~ ^([A-Za-z0-9_-][A-Za-z0-9._-]*(/[A-Za-z0-9_-][A-Za-z0-9._-]*)*)?$ ]] || bad+=(APP_DB_FILE)
  [[ ${APP_MEMORY:-} =~ ^[0-9]+[kmg]$ ]] || bad+=(APP_MEMORY)
  [[ ${APP_CPUS:-} =~ ^[0-9]+(\.[0-9]+)?$ ]] || bad+=(APP_CPUS)
  [[ ${APP_SECURITY_HEADERS:-} =~ ^[a-z-]+( [a-z-]+)*$ ]] || bad+=(APP_SECURITY_HEADERS)
  [[ ${#bad[@]} -eq 0 ]] || fail "deploy/app.conf: valor inválido en ${bad[*]} (ver el comentario de cada uno)."
}
