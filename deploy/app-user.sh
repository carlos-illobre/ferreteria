# The Linux user that runs Ferrebress (ADR-0032 §2), sourced by the scripts that root runs: its name and home,
# and `as_app` to run a command as that user with its systemd manager and rootless Podman (ADR-0045).
# shellcheck shell=bash
APP_USER=ferrebress
APP_HOME=/home/$APP_USER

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

# The instance answers on the loopback with its version (ADR-0041 §6); waits up to two minutes.
wait_health() {
  local port=$1
  for _ in $(seq 60); do
    curl -fs "http://127.0.0.1:$port/api/health" && echo && return 0
    sleep 2
  done
  as_app podman logs --tail 30 ferrebress >&2 || true
  fail "Ferrebress no respondió en 127.0.0.1:$port/api/health"
}

# The local port, read from the installed Quadlet.
app_port() {
  sed -n 's/^PublishPort=127\.0\.0\.1:\([0-9]*\):.*/\1/p' "$APP_HOME/.config/containers/systemd/ferrebress.container"
}
