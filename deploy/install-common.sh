#!/usr/bin/env bash
# Installs or restores Ferrebress on a shared Ubuntu machine (ADR-0032 §2–3, §6; ADR-0043 §1–3; ADR-0045):
# rootless Podman under its own user, the Quadlet, the env file, the automatic deploy, the Caddy site and the
# first authorized email (ADR-0031 §1). Idempotent: run it again to repair or restore. It only adds: it touches
# no other user, container or site, and never rewrites the main Caddyfile: by default it appends one import
# line; with --caddy-sites-dir it leaves it alone, but for removing that line if an earlier run added it
# (install-caddy.sh). A provider's install.sh calls it after its own steps. Run from a clone of the repository:
#   sudo deploy/install-common.sh --domain <name> --port <local port> --email <first email> \
#     [--commit <sha of main>] [--caddyfile /etc/caddy/Caddyfile] [--caddy-sites-dir <folder it imports>]
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "$0")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

CADDYFILE=/etc/caddy/Caddyfile
CADDY_SITES_DIR=""
COMMIT=""
usage() { fail "Uso: sudo $0 --domain <nombre> --port <puerto local> --email <correo> [--commit <sha>] [--caddyfile <ruta>] [--caddy-sites-dir <carpeta>]"; }
while [[ $# -gt 0 ]]; do
  case $1 in
    --domain) DOMAIN=${2,,} ;;
    --port) PORT=$2 ;;
    --email) EMAIL=${2,,} ;;
    --commit) COMMIT=$2 ;;
    --caddyfile) CADDYFILE=$2 ;;
    --caddy-sites-dir) CADDY_SITES_DIR=$2 ;;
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
    command -v git >/dev/null && command -v openssl >/dev/null && [[ -x /usr/bin/python3 ]] && return
  DEBIAN_FRONTEND=noninteractive apt-get update -qq
  # python3: switch.sh copies the database with its sqlite3 before each deploy.
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq podman uidmap slirp4netns git openssl curl python3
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

# The image of main (the tag :main, ADR-0041 §6) or of --commit, pinned by its digest (ADR-0032 §5). Before
# deploy.yml first moves :main, the image of the last commit of main.
pull_image() {
  local slug image tag
  slug=$(git -c safe.directory='*' -C "$DEPLOY_DIR" remote get-url origin | sed -E 's#^(https://github\.com/|git@github\.com:)##; s#\.git$##')
  [[ $slug =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ ]] || fail "El clon no viene de GitHub: no sé de dónde bajar la imagen."
  image=ghcr.io/${slug,,}
  tag=$COMMIT
  if [[ -z $tag ]]; then
    tag=main
    as_app podman pull -q "$image:main" >/dev/null 2>&1 || tag=$(git ls-remote "https://github.com/$slug.git" refs/heads/main | cut -f1)
  fi
  as_app podman pull -q "$image:$tag" >/dev/null ||
    fail "No pude bajar $image:$tag: esperá que termine el workflow «Despliegue» y verificá que el paquete sea público."
  IMAGE=$image@$(as_app podman image inspect --format '{{.Digest}}' "$image:$tag")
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

# The automatic deploy (ADR-0032 §4–5): switch.sh and ntfy-listen.sh in ~ferrebress/deploy/, root's and read-only
# for the user; the listener (one outgoing connection, no port) and the deploy service as units of the user, both
# enabled (the deploy one runs once when the machine starts). The sandboxing that needs user namespaces goes in a
# drop-in only if a test unit with it runs here (Ubuntu's AppArmor may forbid it).
install_deploy() {
  local units=$APP_HOME/.config/systemd/user
  install -d -m 755 -o root -g root "$APP_HOME/deploy"
  install -m 755 -o root -g root "$DEPLOY_DIR/switch.sh" "$DEPLOY_DIR/ntfy-listen.sh" "$APP_HOME/deploy/"
  # The listener's state folder exists before it starts: with ProtectHome=read-only it can only write there.
  install -d -m 700 -o "$APP_USER" -g "$APP_USER" "$APP_HOME/.config/systemd" "$units" "$APP_HOME/.local" \
    "$APP_HOME/.local/state" "$APP_HOME/.local/state/ferrebress-listen"
  install -m 600 -o "$APP_USER" -g "$APP_USER" "$DEPLOY_DIR/ferrebress-listen.service" \
    "$DEPLOY_DIR/ferrebress-deploy.service" "$units/"
  grep -q "^DEPLOY_NTFY_TOPIC=[0-9a-f]\{32,64\}$" "$APP_HOME/env" || fail "Falta DEPLOY_NTFY_TOPIC en $APP_HOME/env."
  sandbox_listener "$units/ferrebress-listen.service.d"
  as_app systemctl --user daemon-reload
  as_app systemctl --user enable ferrebress-deploy.service
  as_app systemctl --user enable ferrebress-listen.service
  as_app systemctl --user restart ferrebress-listen.service
  sleep 5
  if as_app systemctl --user is-active --quiet ferrebress-listen.service; then
    echo "Aviso de despliegue: escuchando (deploy/oracle/README.md, «Despliegue automático»)."
  else
    echo "AVISO: el aviso de despliegue no quedó escuchando: sudo journalctl --user-unit ferrebress-listen -n 20"
  fi
}

sandbox_listener() {
  local dropin=$1
  if as_app systemd-run --user --wait --quiet --collect -p PrivateTmp=yes -p ProtectSystem=strict \
    -p ProtectHome=read-only /bin/true 2>/dev/null; then
    install -d -m 700 -o "$APP_USER" -g "$APP_USER" "$dropin"
    printf '%s\n' "# Added by install-common.sh: this machine allows user namespaces in user units." "[Service]" \
      "PrivateTmp=true" "ProtectSystem=strict" "ProtectHome=read-only" \
      "ReadWritePaths=%h/.local/state/ferrebress-listen" >"$dropin/sandbox.conf"
    chown "$APP_USER:$APP_USER" "$dropin/sandbox.conf"
    chmod 600 "$dropin/sandbox.conf"
  else
    rm -rf "$dropin"
    echo "AVISO: esta máquina no deja aislar el aviso de despliegue con espacios de nombres; queda con el resto del aislamiento."
  fi
}

# Ubuntu's podman package also enables, through its user preset, a socket and an auto-update timer in every
# user's systemd: Ferrebress uses neither (ADR-0045 §1, §3). Only for its own user; missing units are fine.
quiet_user_podman() {
  local unit
  for unit in podman.socket podman-auto-update.timer; do
    as_app systemctl --user disable --now "$unit" >/dev/null 2>&1 || true
  done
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
quiet_user_podman
prepare_files
pull_image
start_container
install_deploy
add_first_email
install_caddy_site
verify_site
report_host
echo "Listo: https://$DOMAIN"
