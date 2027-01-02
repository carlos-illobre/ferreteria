#!/usr/bin/env bash
# Loads in an installation the Google client of its sign-in (ADR-0049 §2: by SSH only), without an editor: asks the client's
# id and its secret, which is never shown, tries them with Google before keeping them, and writes them in env as the app's
# user, through its input: never an argument, a history or a log. Run again, Enter keeps what is there. OWNER_EMAIL, if
# it is empty, twice. It also says whether the client has this installation's return addresses.
#   sudo deploy/google-keys.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
source "$DEPLOY_DIR/app-user.sh"
APP=$APP_NAME
source "$DEPLOY_DIR/google.sh"
# google.sh reads app.conf's name again: this is the installation's.
APP_NAME=$APP
CADDYFILE=/etc/caddy/Caddyfile

in_env() { as_app sed -n "s/^$1=//p" "$APP_HOME/env"; }

# NAME=value lines on stdin into env, each in its place; the rest of env as it was.
put_in_env() {
  # shellcheck disable=SC2016 # expanded by that bash
  as_app bash -euo pipefail -c 'umask 077
    declare -A new=()
    while IFS="=" read -r name value; do new[$name]=$value; done
    rm -f -- "${1:?}.new"
    while IFS= read -r line || [[ -n $line ]]; do
      name=${line%%=*}
      if [[ -v new[$name] ]]; then printf "%s=%s\n" "$name" "${new[$name]}" && unset "new[$name]"; else printf "%s\n" "$line"; fi
    done <"$1" >"$1.new"
    for name in "${!new[@]}"; do printf "%s=%s\n" "$name" "${new[$name]}"; done >>"$1.new"
    mv -f -- "$1.new" "$1"' _ "$APP_HOME/env"
}

# A code nobody gave: Google looks at the keys first, and with good ones it complains of something else.
google_takes() {
  local said
  said=$(printf 'grant_type=authorization_code&code=prueba&redirect_uri=https%%3A%%2F%%2F%s%%2Fapi%%2Flogin%%2Fgoogle%%2Fcallback&client_id=%s&client_secret=%s' \
    "$DOMAIN" "$1" "$2" | curl -s --max-time 20 --data @- https://oauth2.googleapis.com/token) || true
  case $said in
    *'"invalid_client"'* | *'"unauthorized_client"'* | *'"deleted_client"'*) fail "Google no reconoce esas dos claves juntas. Copialas otra vez; si perdiste el secreto, en *Clients* → tu cliente → «Add secret». No cambió nada." ;;
    *'"error"'*) ;;
    *) fail "Google no contestó: probá de nuevo en un rato. No cambió nada." ;;
  esac
}

ask_keys() {
  local had_id had_secret
  had_id=$(in_env GOOGLE_CLIENT_ID)
  had_secret=$(in_env GOOGLE_CLIENT_SECRET)
  read -r -p "Client ID${had_id:+ (Enter deja $had_id)}: " ID
  ID=${ID:-$had_id}
  [[ $ID =~ ^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$ ]] || fail "Eso no es un Client ID: termina en .apps.googleusercontent.com. No cambió nada."
  read -rs -p "Client secret, no se ve al pegarlo${had_secret:+ (Enter deja el que está)}: " SECRET
  echo
  SECRET=${SECRET:-$had_secret}
  [[ $SECRET =~ ^[A-Za-z0-9_-]{10,200}$ ]] || fail "Eso no es un Client secret. No cambió nada."
}

ask_owner() {
  local again
  OWNER=$(in_env OWNER_EMAIL)
  [[ -z $OWNER ]] || return 0
  read -r -p "El correo de Google del dueño: " OWNER
  read -r -p "Otra vez, escrito a mano: " again
  OWNER=${OWNER,,}
  [[ $OWNER == "${again,,}" && $OWNER =~ ^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$ ]] || fail "No son iguales, o no es un correo. No cambió nada."
}

load_keys() {
  say_installation
  [[ $EUID -eq 0 ]] || fail "Correlo con sudo."
  [[ $# -eq 0 ]] || fail "Uso: sudo $0 (las claves se piden; nunca van en el comando)"
  installation_exists || fail "$APP_NAME no está instalada: primero el instalador."
  DOMAIN=$(installed_domain)
  ENVIRONMENT=$(installed_environment)
  [[ -n $DOMAIN ]] || fail "$APP_NAME no tiene anotada su dirección: volvé a correr el instalador."
  ask_keys
  ask_owner
  google_takes "$ID" "$SECRET"
  printf 'GOOGLE_CLIENT_ID=%s\nGOOGLE_CLIENT_SECRET=%s\nOWNER_EMAIL=%s\n' "$ID" "$SECRET" "$OWNER" | put_in_env
  as_app systemctl --user restart "$APP_NAME.service"
  wait_health >/dev/null
  echo "Google las reconoce: guardadas. Las direcciones de vuelta, según Google:"
  PART=ingreso
  check_callbacks "$ID" || echo "AVISO: «falta» es una dirección que no está en el cliente (o que Google todavía no tomó): sin ella no se puede entrar o conectar Drive."
  echo "Listo: entrá en https://$DOMAIN con esa cuenta."
}

[[ ${BASH_SOURCE[0]} != "$0" ]] || load_keys "$@"
