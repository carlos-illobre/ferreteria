# The Ferrebress site on the shared Caddy (ADR-0032 §6, ADR-0043 §3), sourced by install-common.sh. Two ways:
#   - by default, ferrebress.caddy next to the main Caddyfile plus one import line appended to it;
#   - with CADDY_SITES_DIR (--caddy-sites-dir), <dir>/ferrebress.caddy, for a machine whose main Caddyfile
#     already imports that folder and must not be touched: `caddy adapt` must then show the domain. A file and
#     import line left by the default way are removed in the same step.
# The choice is remembered in ~ferrebress/deploy/caddy-site. It validates the whole configuration and reloads
# Caddy (no cut for the other sites); if anything fails, every file it touched goes back to how it was. Then
# checks HTTPS, health and the security headers.
# shellcheck shell=bash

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
  local remembered=$APP_HOME/deploy/caddy-site
  if [[ -n ${CADDY_SITES_DIR:-} ]]; then
    [[ $CADDY_SITES_DIR == /* && -d $CADDY_SITES_DIR ]] || fail "--caddy-sites-dir: una carpeta que exista, con su ruta completa."
    [[ ${CADDY_SITES_DIR%/} != "$(dirname "$CADDYFILE")" ]] || fail "--caddy-sites-dir: otra carpeta que la del Caddyfile principal (sin el parámetro, el sitio va ahí)."
    echo "${CADDY_SITES_DIR%/}"
  elif [[ -f $remembered && $(<"$remembered") != "$(dirname "$CADDYFILE")/ferrebress.caddy" ]]; then
    dirname "$(<"$remembered")"
  fi
}

# Writes the site and, by default, the import line; with a sites folder, drops what the default way left.
place_site() {
  local site=$1 sites_dir=$2 default_site line rendered
  default_site=$(dirname "$CADDYFILE")/ferrebress.caddy
  line="import $default_site"
  rendered=$(mktemp)
  sed -e "s#@DOMAIN@#$DOMAIN#g" -e "s#@PORT@#$PORT#g" "$DEPLOY_DIR/ferrebress.caddy" >"$rendered"
  install -m 644 "$rendered" "$site"
  if [[ -z $sites_dir ]]; then
    grep -qxF "$line" "$CADDYFILE" || printf '\n# Ferrebress (deploy/ferrebress.caddy)\n%s\n' "$line" >>"$CADDYFILE"
  elif grep -qxF "$line" "$CADDYFILE" || [[ -f $default_site ]]; then
    grep -vxF -e "$line" -e "# Ferrebress (deploy/ferrebress.caddy)" "$CADDYFILE" >"$rendered" || true
    cat "$rendered" >"$CADDYFILE"
    rm -f "$default_site"
  fi
  rm -f "$rendered"
}

install_caddy_site() {
  local sites_dir site log adapted
  sites_dir=$(caddy_sites_dir) || exit 1
  site=${sites_dir:-$(dirname "$CADDYFILE")}/ferrebress.caddy
  log=$(mktemp)
  save_files "$CADDYFILE" "$site" "$(dirname "$CADDYFILE")/ferrebress.caddy"
  place_site "$site" "$sites_dir"
  adapted=$([[ -z $sites_dir ]] || caddy adapt --config "$CADDYFILE" --adapter caddyfile 2>"$log") || true
  if [[ -n $sites_dir && $adapted != *"\"$DOMAIN\""* ]]; then
    restore_files
    rm -f "$log"
    fail "Caddy no ve $site: el Caddyfile principal ($CADDYFILE) tiene que importar $sites_dir (por ejemplo, import $sites_dir/*). Nada quedó cambiado."
  fi
  if caddy validate --config "$CADDYFILE" --adapter caddyfile >"$log" 2>&1 && systemctl reload caddy; then
    rm -rf "$SAVED" "$log"
    printf '%s\n' "$site" >"$APP_HOME/deploy/caddy-site"
    return
  fi
  restore_files
  tail -5 "$log" >&2
  rm -f "$log"
  fail "Caddy rechazó la configuración; $CADDYFILE y $site quedaron como estaban."
}

# The addresses Caddy listens on for HTTPS, from `caddy adapt`: a `default_bind` or a site's `bind` show up in
# the servers' listen entries ("10.0.0.5:443"); ":443" (every address) adds none.
listen_addresses() {
  caddy adapt --config "$CADDYFILE" --adapter caddyfile 2>/dev/null | grep -oE '"listen":\[("[^"]*",?)*\]' |
    grep -oE '"[^"]*:443"' | tr -d '"' | sed -E 's#^[a-z0-9]+/##; s#:443$##' | grep -v '^$' | sort -u || true
}

# One request to the health check through Caddy, at that address (empty: the public one). Prints the headers.
site_headers() {
  local url="https://$DOMAIN/api/health"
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
  installed="Ferrebress y su sitio de Caddy quedaron instalados; falló solo esta verificación"
  mapfile -t addresses < <(listen_addresses)
  addresses+=(127.0.0.1 "")
  echo "Esperando el certificado de $DOMAIN…"
  for _ in $(seq 45); do
    for address in "${addresses[@]}"; do
      headers=$(site_headers "$address") && break 2
    done
    sleep 4
  done
  [[ -n $headers ]] || fail "$installed: Caddy no sirve https://$DOMAIN/api/health (probé ${addresses[*]:0:${#addresses[@]}-1} y la dirección pública). ¿El subdominio apunta a esta máquina y los puertos 80 y 443 están abiertos? (journalctl -u caddy)"
  for header in strict-transport-security content-security-policy x-content-type-options referrer-policy permissions-policy; do
    grep -qi "^$header:" <<<"$headers" || fail "$installed: falta la cabecera $header en https://$DOMAIN/api/health."
  done
  echo "HTTPS, salud y cabeceras de seguridad: bien (${address:-por la dirección pública})."
  [[ -z $address ]] || site_headers "" >/dev/null ||
    echo "AVISO: desde esta máquina no llego a https://$DOMAIN por su IP pública; probalo desde afuera (deploy/oracle/README.md)."
}
