# The app's site on the shared Caddy (ADR-0032 §6, ADR-0043 §3), generic, sourced by install-common.sh: the
# template site.caddy, filled in and installed as <APP_NAME>.caddy, one of two ways:
#   - by default, next to the main Caddyfile plus one import line appended to it;
#   - with CADDY_SITES_DIR (--caddy-sites-dir), in that folder, for a machine whose main Caddyfile already
#     imports it and must not be touched: `caddy adapt` must then show the domain. A file and import line left
#     by the default way are removed in the same step.
# The choice is remembered in DEPLOY_HOME/caddy-site (root's, outside the app user's home; app-user.sh). It
# validates the whole configuration and reloads Caddy (no cut for the other sites); only if the running Caddy
# lacks the app's group <APP_NAME>-web, the one that opens its socket (a process gets a new group only when it
# starts), it restarts Caddy instead, once: every site on the machine is cut for a moment. If anything fails,
# every file it touched goes back to how it was. Then checks HTTPS, the health endpoint and the security headers of app.conf.
# shellcheck shell=bash source-path=SCRIPTDIR
source "$(dirname "${BASH_SOURCE[0]}")/install-address.sh"

# Caddy's own package repository (caddyserver.com/docs/install): Ubuntu's gets its fixes late. Its key
# counts only with this fingerprint.
CADDY_REPOSITORY=https://dl.cloudsmith.io/public/caddy/stable
CADDY_KEY=65760C51EDEA2017CEA2CA15155B6D79CA56EA34
CADDY_KEYRING=/usr/share/keyrings/caddy-stable-archive-keyring.asc
CADDY_SOURCES=/etc/apt/sources.list.d/caddy-stable.list

# Before anything changes: the machine's Caddy works, or there is none and nobody else serves the web.
check_caddy() {
  local taken
  if command -v caddy >/dev/null; then
    systemctl is-active --quiet caddy ||
      fail "Hay un Caddy, pero no anda como servicio de systemd «caddy»: arrancalo (sudo systemctl start caddy) o mirá por qué no arranca (sudo journalctl -u caddy -n 30). No cambió nada."
    [[ -f $CADDYFILE ]] || fail "No existe $CADDYFILE (pasá --caddyfile). No cambió nada."
    return 0
  fi
  [[ $CADDYFILE == /etc/caddy/Caddyfile && -z ${CADDY_SITES_DIR:-} ]] ||
    fail "No hay Caddy en esta máquina, y el que se instala usa /etc/caddy/Caddyfile: corré el comando sin --caddyfile ni --caddy-sites-dir. No cambió nada."
  taken=$(ss -ltnH '( sport = :80 or sport = :443 )')
  [[ -z $taken ]] ||
    fail "No hay Caddy y otro programa usa el puerto 80 o el 443 (sudo ss -ltnp): no instalo nada encima. No cambió nada."
}

install_caddy() {
  local key
  ! command -v caddy >/dev/null || return 0
  echo "No hay Caddy: lo instalo desde su repositorio."
  DEBIAN_FRONTEND=noninteractive apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ca-certificates curl gnupg
  key=$(mktemp)
  curl -fsSL --proto =https -o "$key" "$CADDY_REPOSITORY/gpg.key" ||
    fail "No pude bajar la clave de Caddy de $CADDY_REPOSITORY. Volvé a correr el comando."
  # One key, and that one.
  [[ $(gpg --show-keys --with-colons "$key" 2>/dev/null | awk -F: '$1 == "pub" { pub = 1 } $1 == "fpr" && pub { print $10; pub = 0 }') == "$CADDY_KEY" ]] ||
    fail "La clave del repositorio de Caddy no es la esperada: no lo instalo."
  install -m 644 "$key" "$CADDY_KEYRING"
  rm -f "$key"
  echo "deb [signed-by=$CADDY_KEYRING] $CADDY_REPOSITORY/deb/debian any-version main" >"$CADDY_SOURCES"
  DEBIAN_FRONTEND=noninteractive apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq caddy
  systemctl enable --quiet --now caddy
  [[ -f $CADDYFILE ]] || fail "Caddy quedó instalado, pero no existe $CADDYFILE."
}

# Saves the files about to change (or that they did not exist), so that restore_files puts them back.
save_files() {
  local file n=0
  SAVED=$(mktemp -d)
  for file; do
    n=$((n + 1))
    printf '%s' "$file" >"$SAVED/$n.path"
    if [[ -f $file ]]; then cp -p "$file" "$SAVED/$n.copy"; fi
  done
}

restore_files() {
  local path file
  for path in "$SAVED"/*.path; do
    file=$(<"$path")
    if [[ -f ${path%.path}.copy ]]; then cp -p "${path%.path}.copy" "$file"; else rm -f "$file"; fi
  done
  rm -rf "$SAVED"
}

# The folder given, or the one remembered from an earlier run; empty for the default way.
caddy_sites_dir() {
  local remembered=$DEPLOY_HOME/caddy-site
  if [[ -n ${CADDY_SITES_DIR:-} ]]; then
    [[ $CADDY_SITES_DIR == /* && -d $CADDY_SITES_DIR ]] || fail "--caddy-sites-dir: una carpeta que exista, con su ruta completa."
    [[ ${CADDY_SITES_DIR%/} != "$(dirname "$CADDYFILE")" ]] || fail "--caddy-sites-dir: otra carpeta que la del Caddyfile principal (sin el parámetro, el sitio va ahí)."
    echo "${CADDY_SITES_DIR%/}"
  elif [[ -f $remembered && $(<"$remembered") != "$(dirname "$CADDYFILE")/$APP_NAME.caddy" ]]; then
    dirname "$(<"$remembered")"
  fi
}

# Writes the site and, by default, the import line; with a sites folder, drops what the default way left (its
# comment line too, whichever template name it cited).
place_site() {
  local site=$1 sites_dir=$2 default_site line rendered
  default_site=$(dirname "$CADDYFILE")/$APP_NAME.caddy
  line="import $default_site"
  rendered=$(mktemp)
  ADDRESSES=$(site_addresses) render_site >"$rendered"
  install -m 644 "$rendered" "$site"
  if [[ -z $sites_dir ]]; then
    grep -qxF "$line" "$CADDYFILE" || printf '\n# %s (deploy/site.caddy)\n%s\n' "$APP_NAME" "$line" >>"$CADDYFILE"
  elif grep -qxF "$line" "$CADDYFILE" || [[ -f $default_site ]]; then
    grep -vxF -e "$line" "$CADDYFILE" | grep -vixE "# $APP_NAME \(deploy/[a-z0-9.-]+\.caddy\)" >"$rendered" || true
    cat "$rendered" >"$CADDYFILE"
    rm -f "$default_site"
  fi
  rm -f "$rendered"
}

# For uninstall.sh and for a change of web server (install-web.sh): the site goes only if what is left is valid; otherwise everything goes back and nothing else is removed.
remove_caddy_site() {
  local site line kept
  [[ -f $DEPLOY_HOME/caddy-site ]] || return 0
  site=$(<"$DEPLOY_HOME/caddy-site")
  [[ $(basename "$site") == "$APP_NAME.caddy" ]] || fail "$DEPLOY_HOME/caddy-site nombra $site, que no es de $APP_NAME. No cambió nada."
  [[ -f $CADDYFILE ]] || fail "No existe $CADDYFILE. No cambió nada."
  line="import $site"
  save_files "$CADDYFILE" "$site"
  rm -f -- "${site:?}"
  # Next to the main Caddyfile (place_site), its import line too.
  if grep -qxF "$line" "$CADDYFILE"; then
    kept=$(mktemp)
    grep -vxF -e "$line" -e "# $APP_NAME (deploy/site.caddy)" "$CADDYFILE" >"$kept" || true
    cat "$kept" >"$CADDYFILE"
    rm -f -- "${kept:?}"
  fi
  if ! caddy validate --config "$CADDYFILE" --adapter caddyfile >/dev/null 2>&1 || ! systemctl reload caddy; then
    restore_files
    fail "Caddy no aceptó la configuración sin $site: la dejé como estaba. No cambió nada más."
  fi
  rm -rf -- "${SAVED:?}"
  rm -f -- "${DEPLOY_HOME:?}/caddy-site"
}

# Whether the running Caddy can open the app's socket: as root, or with the group among its own.
caddy_has_group() {
  local pid gid
  pid=$(systemctl show -p MainPID --value caddy)
  gid=$(getent group "$APP_WEB_GROUP" | cut -d: -f3)
  [[ $(ps -o euid= -p "$pid" | tr -d ' ') == 0 ]] || ps -o egid=,supgid= -p "$pid" | tr -s ' ,' '\n' | grep -qxF "$gid"
}

install_caddy_site() {
  local sites_dir site log adapted action=reload
  sites_dir=$(caddy_sites_dir) || exit 1
  site=${sites_dir:-$(dirname "$CADDYFILE")}/$APP_NAME.caddy
  log=$(mktemp)
  save_files "$CADDYFILE" "$site" "$(dirname "$CADDYFILE")/$APP_NAME.caddy"
  place_site "$site" "$sites_dir"
  adapted=$([[ -z $sites_dir ]] || caddy adapt --config "$CADDYFILE" --adapter caddyfile 2>"$log") || true
  if [[ -n $sites_dir && $adapted != *"\"$DOMAIN\""* ]]; then
    restore_files
    rm -f "$log"
    fail "Caddy no ve $site: el Caddyfile principal ($CADDYFILE) tiene que importar $sites_dir (por ejemplo, import $sites_dir/*). Nada quedó cambiado."
  fi
  caddy_has_group || action=restart
  if ! caddy validate --config "$CADDYFILE" --adapter caddyfile >"$log" 2>&1; then
    restore_files
    tail -5 "$log" >&2
    rm -f "$log"
    fail "Caddy rechazó la configuración; $CADDYFILE y $site quedaron como estaban."
  fi
  rm -f "$log"
  if systemctl "$action" caddy; then
    rm -rf "$SAVED"
    printf '%s\n' "$site" >"$DEPLOY_HOME/caddy-site"
    [[ $action == reload ]] ||
      echo "Caddy: reiniciado una sola vez (no recargado) para que tome el grupo $APP_WEB_GROUP; los otros sitios se cortaron un momento."
    return
  fi
  restore_files
  # A failed restart leaves Caddy stopped: it starts again with the files as they were.
  [[ $action == reload ]] || systemctl restart caddy || true
  fail "Caddy no pudo hacer $action (journalctl -u caddy); $CADDYFILE y $site quedaron como estaban."
}

# The addresses Caddy listens on for HTTPS, from `caddy adapt`: a `default_bind` or a site's `bind` show up in
# the servers' listen entries ("10.0.0.5:443"); ":443" (every address) adds none.
listen_addresses() {
  caddy adapt --config "$CADDYFILE" --adapter caddyfile 2>/dev/null | grep -oE '"listen":\[("[^"]*",?)*\]' |
    grep -oE '"[^"]*:443"' | tr -d '"' | sed -E 's#^[a-z0-9]+/##; s#:443$##' | grep -v '^$' | sort -u || true
}

# One request to the health check through Caddy, at that address (empty: the public one). Prints the headers.
site_headers() {
  local url="https://$DOMAIN$APP_HEALTH_PATH"
  if [[ -n $1 ]]; then
    curl -fsS --max-time 10 -D - -o /dev/null --resolve "$DOMAIN:443:$1" "$url" 2>/dev/null
  else
    curl -fsS --max-time 10 -D - -o /dev/null "$url" 2>/dev/null
  fi
}

# Through Caddy: at the addresses it listens on, then the loopback, then the public address; the certificate
# can take a minute. Everything is installed by then: a failure here says so.
verify_site() {
  local headers="" header address addresses installed
  installed="$APP_NAME y su sitio de Caddy quedaron instalados; falló solo esta verificación"
  mapfile -t addresses < <(listen_addresses)
  addresses+=(127.0.0.1 "")
  echo "Esperando el certificado de $DOMAIN…"
  for _ in $(seq 45); do
    for address in "${addresses[@]}"; do
      headers=$(site_headers "$address") && break 2
    done
    sleep 4
  done
  [[ -n $headers ]] || fail "$installed: Caddy no sirve https://$DOMAIN$APP_HEALTH_PATH (probé ${addresses[*]:0:${#addresses[@]}-1} y la dirección pública). ¿El subdominio apunta a esta máquina y los puertos 80 y 443 están abiertos? (journalctl -u caddy)"
  for header in $APP_SECURITY_HEADERS; do
    grep -qi "^$header:" <<<"$headers" || fail "$installed: falta la cabecera $header en https://$DOMAIN$APP_HEALTH_PATH."
  done
  echo "HTTPS, salud y cabeceras de seguridad: bien (${address:-por la dirección pública})."
  [[ -z $address ]] || site_headers "" >/dev/null ||
    echo "AVISO: desde esta máquina no llego a https://$DOMAIN por su IP pública; probalo desde afuera (curl -sI https://$DOMAIN$APP_HEALTH_PATH)."
}
