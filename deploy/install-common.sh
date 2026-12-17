#!/usr/bin/env bash
# Installs or restores Ferrebress on a shared Ubuntu machine (ADR-0032 §2–3, §6; ADR-0043 §1–3; ADR-0045):
# rootless Podman under its own user, the Quadlet, the env file, the Caddy site and the first authorized
# email (ADR-0031 §1). Idempotent: run it again to repair or restore. It only adds: it touches no other user,
# container or site, and never rewrites the main Caddyfile (it appends one import line). A provider's
# install.sh calls it after its own steps. Run from a clone of the repository:
#   sudo deploy/install-common.sh --domain <name> --port <local port> --email <first email> \
#     [--commit <sha of main>] [--caddyfile /etc/caddy/Caddyfile]
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "$0")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

CADDYFILE=/etc/caddy/Caddyfile
COMMIT=""
usage() { fail "Uso: sudo $0 --domain <nombre> --port <puerto local> --email <correo> [--commit <sha>] [--caddyfile <ruta>]"; }
while [[ $# -gt 0 ]]; do
  case $1 in
    --domain) DOMAIN=${2,,} ;;
    --port) PORT=$2 ;;
    --email) EMAIL=${2,,} ;;
    --commit) COMMIT=$2 ;;
    --caddyfile) CADDYFILE=$2 ;;
    *) usage ;;
  esac
  shift 2 || usage
done

preflight() {
  [[ $EUID -eq 0 ]] || fail "Correlo con sudo."
  [[ ${DOMAIN:-} =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || usage
  if [[ ! ${PORT:-} =~ ^[0-9]+$ ]] || ((PORT < 1024 || PORT > 65535)); then
    fail "--port: un puerto libre entre 1024 y 65535"
  fi
  [[ ${EMAIL:-} =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]] || usage
  [[ -z $COMMIT || $COMMIT =~ ^[0-9a-f]{40}$ ]] || fail "--commit: el SHA completo de 40 caracteres"
  if ! command -v caddy >/dev/null || ! systemctl is-active --quiet caddy; then
    fail "Hace falta el Caddy compartido como servicio de systemd «caddy»."
  fi
  [[ -f $CADDYFILE ]] || fail "No existe $CADDYFILE (pasá --caddyfile)."
  # Taken by someone else unless it is this same installation's port.
  if [[ -n $(ss -Hltn "sport = :$PORT") && $(app_port 2>/dev/null) != "$PORT" ]]; then
    fail "El puerto $PORT ya lo usa otro programa: elegí otro."
  fi
}

# Ubuntu's podman package turns on root's API socket and service and a daily auto-update timer: Ferrebress
# uses none (no daemon nor socket, no timers: ADR-0045 §1, §3). Only turned off when this script installed it.
install_packages() {
  local had_podman=yes
  command -v podman >/dev/null || had_podman=no
  command -v podman >/dev/null && command -v newuidmap >/dev/null && command -v slirp4netns >/dev/null &&
    command -v git >/dev/null && command -v openssl >/dev/null && return
  DEBIAN_FRONTEND=noninteractive apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq podman uidmap slirp4netns git openssl curl
  [[ $had_podman == yes ]] || systemctl disable --now podman.socket podman.service podman-auto-update.timer
}

check_podman() {
  local version
  version=$(podman version --format '{{.Client.Version}}')
  [[ $(printf '%s\n4.4\n' "$version" | sort -V | head -1) == 4.4 ]] || fail "Quadlet necesita Podman 4.4 o más (hay $version)."
}

# A system user without password, SSH or shell; subordinate ids for rootless Podman; linger so its service
# starts with the machine; CPU and memory delegated to its manager, so the container's limits apply.
create_user() {
  id "$APP_USER" &>/dev/null ||
    useradd --system --create-home --home-dir "$APP_HOME" --shell /usr/sbin/nologin --user-group "$APP_USER"
  chmod 700 "$APP_HOME"
  local start
  start=$(cat /etc/subuid /etc/subgid 2>/dev/null | awk -F: '{ if ($2 + $3 > max) max = $2 + $3 } END { print (max > 100000 ? max : 100000) }')
  grep -q "^$APP_USER:" /etc/subuid 2>/dev/null || usermod --add-subuids "$start-$((start + 65535))" "$APP_USER"
  grep -q "^$APP_USER:" /etc/subgid 2>/dev/null || usermod --add-subgids "$start-$((start + 65535))" "$APP_USER"
  local dropin
  dropin=/etc/systemd/system/user@$(app_uid).service.d
  if [[ ! -f $dropin/ferrebress.conf ]]; then
    install -d -m 755 "$dropin"
    printf '# Ferrebress (ADR-0032 §3): its container limits need these controllers.\n[Service]\nDelegate=cpu memory pids\n' >"$dropin/ferrebress.conf"
    systemctl daemon-reload
    systemctl try-restart "user@$(app_uid).service"
  fi
  loginctl enable-linger "$APP_USER"
  systemctl start "user@$(app_uid).service"
  for _ in $(seq 30); do [[ -S /run/user/$(app_uid)/bus ]] && return; sleep 1; done
  fail "No arrancó el systemd del usuario $APP_USER."
}

# data/ 700 with the database and files 600; env 600 with the names of env.example: empty values are filled
# (a <random> one with a new secret, never shown), existing values are never touched.
prepare_files() {
  install -d -m 700 -o "$APP_USER" -g "$APP_USER" "$APP_HOME/data"
  find "$APP_HOME/data" -type d -exec chmod 700 {} + -o -type f -exec chmod 600 {} +
  local env=$APP_HOME/env name value
  [[ -f $env ]] || install -m 600 -o "$APP_USER" -g "$APP_USER" /dev/null "$env"
  while IFS='=' read -r name value; do
    [[ $name =~ ^[A-Z][A-Z0-9_]*$ ]] || continue
    grep -q "^$name=." "$env" && continue
    if [[ $value == "<random>" ]]; then
      sed -i "/^$name=\$/d" "$env"
      printf '%s=%s\n' "$name" "$(openssl rand -hex 32)" >>"$env"
    else
      grep -q "^$name=" "$env" || printf '%s=\n' "$name" >>"$env"
    fi
  done <"$DEPLOY_DIR/env.example"
  chown "$APP_USER:$APP_USER" "$env"
  chmod 600 "$env"
}

# The image of the last commit of main (or --commit), pinned by its digest (ADR-0032 §5).
pull_image() {
  local slug image
  slug=$(git -c safe.directory='*' -C "$DEPLOY_DIR" remote get-url origin | sed -E 's#^(https://github\.com/|git@github\.com:)##; s#\.git$##')
  [[ $slug =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ ]] || fail "El clon no viene de GitHub: no sé de dónde bajar la imagen."
  [[ -n $COMMIT ]] || COMMIT=$(git ls-remote "https://github.com/$slug.git" refs/heads/main | cut -f1)
  image=ghcr.io/${slug,,}
  as_app podman pull -q "$image:$COMMIT" >/dev/null ||
    fail "No pude bajar $image:$COMMIT: esperá que termine el workflow «Despliegue» y verificá que el paquete sea público."
  IMAGE=$image@$(as_app podman image inspect --format '{{.Digest}}' "$image:$COMMIT")
}

start_container() {
  local dir=$APP_HOME/.config/containers/systemd quadlet
  install -d -m 700 -o "$APP_USER" -g "$APP_USER" "$APP_HOME/.config" "$APP_HOME/.config/containers" "$dir"
  quadlet=$(mktemp)
  sed -e "s#^Image=.*#Image=$IMAGE#" -e "s#^PublishPort=127\.0\.0\.1:[^:]*:#PublishPort=127.0.0.1:$PORT:#" \
    "$DEPLOY_DIR/ferrebress.container" >"$quadlet"
  install -m 600 -o "$APP_USER" -g "$APP_USER" "$quadlet" "$dir/ferrebress.container"
  rm -f "$quadlet"
  as_app systemctl --user daemon-reload
  as_app systemctl --user reset-failed ferrebress.service 2>/dev/null || true
  as_app systemctl --user restart ferrebress.service
  wait_health "$PORT"
}

# The first authorized email (ADR-0031 §1), only while there is none. Ids are UUID v7 (src/backend/app/newId.ts).
add_first_email() {
  local hex rnd id
  hex=$(printf '%012x' "$(date +%s%3N)")
  rnd=$(openssl rand -hex 10)
  id=${hex:0:8}-${hex:8:4}-7${rnd:0:3}-$(printf '%x' $(((0x${rnd:3:1} & 3) | 8)))${rnd:4:3}-${rnd:7:12}
  "$DEPLOY_DIR/sql.sh" "insert into authorized_user (id, email, created_at, last_seen_at, removed_at)
    select ?, ?, ?, null, null where not exists (select 1 from authorized_user)" \
    "$id" "$EMAIL" "$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)" >/dev/null
  echo "Usuarios autorizados:"
  "$DEPLOY_DIR/sql.sh" "select email from authorized_user where removed_at is null"
}

# Security patches without automatic reboot (ADR-0043 §2): only checked, it is the machine's setting. And the
# memory the engine adds, to note as host.engineOverhead (ADR-0045 §1).
report_host() {
  local AUTO="" REBOOT="" overhead
  eval "$(apt-config shell AUTO APT::Periodic::Unattended-Upgrade REBOOT Unattended-Upgrade::Automatic-Reboot)"
  [[ $AUTO == 1 ]] || echo "AVISO: unattended-upgrades no está activo (ADR-0043 §2): sudo dpkg-reconfigure -plow unattended-upgrades"
  [[ ${REBOOT,,} != true ]] || echo "AVISO: unattended-upgrades reinicia la máquina solo; ADR-0043 §2 pide reiniciar a mano."
  if apt-config dump | grep '^Unattended-Upgrade::Allowed-Origins' | grep -q -- '-updates'; then
    echo "AVISO: unattended-upgrades instala más que los parches de seguridad (ADR-0043 §2)."
  fi
  overhead=$(ps -u "$APP_USER" -o rss=,comm= | awk '$2 ~ /^(conmon|slirp4netns|pasta|rootlessport|catatonit)/ { kb += $1 } END { printf "%d", kb / 1024 }')
  echo "host.engineOverhead = $overhead MB (conmon, red y puerto de Podman; anotalo, ADR-0045)"
}

source "$DEPLOY_DIR/install-caddy.sh"

preflight
install_packages
check_podman
create_user
prepare_files
pull_image
start_container
add_first_email
install_caddy_site
verify_site
report_host
echo "Listo: https://$DOMAIN"
