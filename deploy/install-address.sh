# The address of an installation and the one it had before (ADR-0032 §13), generic, sourced by install-caddy.sh. To
# change it, the installer runs with --domain <the new one> --domain-viejo <the one before>: both open the app, so what a
# device still keeps under the old one can go out. Later, --viejo redirige: the old one only says where the app is now
# (old-address.caddy). Root's folder remembers it, so running the installer again keeps it; --domain-viejo ninguno lets it go.
# shellcheck shell=bash

valid_domain() { [[ $1 =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]]; }

# The domain the installation has: the one noted with another web server (install-web.sh), or the one its Caddy site serves (its
# first line, «<domain>[, <the one before>] {»), empty if there is none.
installed_domain() {
  local site
  if [[ -f $DEPLOY_HOME/web-server ]]; then
    cut -d' ' -f2 "$DEPLOY_HOME/web-server"
    return 0
  fi
  site=$(dirname "$CADDYFILE")/$APP_NAME.caddy
  [[ ! -f $DEPLOY_HOME/caddy-site ]] || site=$(<"$DEPLOY_HOME/caddy-site")
  [[ -f $site ]] || return 0
  sed -nE 's/^([a-z0-9.-]+)(, [a-z0-9.-]+)? \{$/\1/p' "$site" | head -1
}

# OLD_DOMAIN and OLD_MODE: the options, or what was remembered. Before anything changes.
choose_old_address() {
  local domain="" mode=""
  [[ ! -f $DEPLOY_HOME/old-domain ]] || read -r domain mode <"$DEPLOY_HOME/old-domain"
  if [[ $OLD_DOMAIN == ninguno ]]; then
    OLD_DOMAIN="" OLD_MODE=""
    return 0
  fi
  [[ -z $OLD_DOMAIN || $OLD_DOMAIN == "$domain" ]] || mode=sirve
  OLD_DOMAIN=${OLD_DOMAIN:-$domain}
  OLD_MODE=${OLD_MODE:-$mode}
  if [[ -z $OLD_DOMAIN ]]; then
    [[ -z $OLD_MODE ]] || fail "--viejo: falta --domain-viejo <la dirección de antes>. No cambió nada."
    return 0
  fi
  valid_domain "$OLD_DOMAIN" || fail "--domain-viejo: la dirección de antes, completa, o «ninguno». No cambió nada."
  # shellcheck disable=SC2153 # install-common.sh's --domain
  [[ $OLD_DOMAIN != "$DOMAIN" ]] || fail "--domain y --domain-viejo son la misma dirección. No cambió nada."
}

remember_old_address() {
  if [[ -z $OLD_DOMAIN ]]; then
    rm -f -- "${DEPLOY_HOME:?}/old-domain"
    return 0
  fi
  echo "$OLD_DOMAIN $OLD_MODE" >"$DEPLOY_HOME/old-domain"
  if [[ $OLD_MODE == sirve ]]; then
    echo "$OLD_DOMAIN también abre la aplicación, hasta que corras el instalador con --viejo redirige."
  else
    echo "$OLD_DOMAIN ya no abre la aplicación: dice que ahora está en https://$DOMAIN."
  fi
}

# The addresses another installation has, one per line: its Caddy site's, or the noted ones with another web server.
addresses_of() {
  local site
  if [[ -f $1/web-server ]]; then
    cut -d' ' -f2 "$1/web-server"
    [[ ! -f $1/old-domain ]] || cut -d' ' -f1 "$1/old-domain"
  elif [[ -f $1/caddy-site ]]; then
    site=$(<"$1/caddy-site")
    [[ ! -f $site ]] || sed -nE 's/^([a-z0-9., -]+) \{$/\1/p' "$site" | tr -d ' ' | tr ',' '\n'
  fi
}

# Two sites with one address would leave the web server with neither.
check_domain() {
  local other address
  for other in "$(dirname "$DEPLOY_HOME")"/*-deploy; do
    [[ $other != "$DEPLOY_HOME" ]] || continue
    for address in "$DOMAIN" "$OLD_DOMAIN"; do
      [[ -n $address ]] || continue
      ! addresses_of "$other" | grep -xF "$address" >/dev/null ||
        fail "$address ya es la dirección de otra instalación de esta máquina ($(basename "$other" -deploy)): cada una tiene la suya. No cambió nada."
    done
  done
}

# The addresses that open the app: site.caddy's first line and the container's SITE_HOSTS.
site_addresses() {
  echo "$DOMAIN$([[ ${OLD_MODE:-} != sirve ]] || echo ", $OLD_DOMAIN")"
}

# The whole site file: the app's and, when the old address only points to the new one, its own.
render_site() {
  render site.caddy
  [[ ${OLD_MODE:-} != redirige ]] || render old-address.caddy
}
