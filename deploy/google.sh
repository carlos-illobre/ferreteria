#!/usr/bin/env bash
# Google's part of an installation (ADR-0031 §1, ADR-0048 §3, ADR-0062 §2), for the person who owns the Google account, in
# Cloud Shell (shell.cloud.google.com: their browser, already signed in, nothing to install). It does with gcloud what
# Google lets be done, the project and its API, and for the rest, which only the console does (there is no API for the
# consent screen nor for a web client: the one of IAP was shut down on 2026-03-19), it gives one page at a time with each
# value ready to paste. It asks before making a project, never deletes one, and finds the one it made by its labels, so it
# can be run again. It never asks for the client's secret: that goes straight to the server (google-keys.sh).
#   bash deploy/google.sh --parte ingreso --domain <address> [--ambiente produccion|pruebas|preproduccion]
#                                       with the owner's account: signing in and the copies in Drive
#   bash deploy/google.sh --parte correo --domain <address> […]
#                                       with the business Gmail: the mail
#   … --domain-viejo <the one before>   only what changes with the address
#   … --ensayo                          says what it would do, and does nothing
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/app.conf"
source "$(dirname "${BASH_SOURCE[0]}")/install-address.sh"

CONSOLE=https://console.cloud.google.com
PART=""
DOMAIN=""
OLD_DOMAIN=""
ENVIRONMENT=produccion
DRY=no
STEP=0

fail() {
  echo "ERROR: $*" >&2
  exit 1
}
usage() { fail "Uso: bash $0 --parte ingreso|correo --domain <dirección> [--ambiente produccion|pruebas|preproduccion] [--domain-viejo <la de antes>] [--ensayo]"; }

parse_args() {
  while [[ $# -gt 0 ]]; do
    [[ $1 == --ensayo ]] && { DRY=yes && shift && continue; }
    [[ $# -ge 2 ]] || usage
    case $1 in
      --parte) PART=$2 ;;
      --domain) DOMAIN=${2,,} ;;
      --domain-viejo) OLD_DOMAIN=${2,,} ;;
      --ambiente) ENVIRONMENT=$2 ;;
      *) usage ;;
    esac
    shift 2
  done
  [[ $PART =~ ^(ingreso|correo)$ && $ENVIRONMENT =~ ^(produccion|pruebas|preproduccion)$ ]] || usage
  valid_domain "$DOMAIN" || fail "--domain: la dirección completa, sin https:// ni barras (por ejemplo, mi-negocio.duckdns.org)."
  [[ -z $OLD_DOMAIN ]] || valid_domain "$OLD_DOMAIN" || fail "--domain-viejo: la dirección completa, sin https:// ni barras."
  [[ $ENVIRONMENT != preproduccion || $PART == ingreso ]] || fail "Preproducción no manda correos: no necesita esta parte."
}

yes() {
  local answer=""
  read -r -p "$1 (s/n) " answer || true
  [[ $answer == [sS]* ]]
}
wait_enter() {
  [[ $DRY == no ]] || return 0
  read -r -p "  Enter cuando esté hecho… " _ || true
}

# What gcloud changes; in a dry run, only said.
change() {
  if [[ $DRY == yes ]]; then echo "  Haría: $*"; else "$@"; fi
}

# A page of the console with the project already chosen, and below, each field with its value alone in its line.
page() {
  STEP=$((STEP + 1))
  echo
  echo "── $STEP. $1"
  echo "  Abrí:  $CONSOLE$2?project=$PROJECT"
}
field() { printf '  %s\n      %s\n' "$1" "$2"; }

check_account() {
  local account
  [[ $DRY == no ]] || { echo "ENSAYO: no crea ni cambia nada." && return 0; }
  command -v gcloud >/dev/null || fail "Falta gcloud: abrí https://shell.cloud.google.com con esa cuenta y corré esto ahí."
  account=$(gcloud config get-value account 2>/dev/null) || true
  [[ -n $account ]] || fail "gcloud no tiene ninguna cuenta: en Cloud Shell, tocá «Authorize» y volvé a correr el comando."
  if [[ $PART == ingreso ]]; then
    yes "Estás con $account. ¿Es la cuenta del dueño, la de las copias en Google Drive?" || fail "Entrá a Google con esa cuenta y empezá de nuevo. No cambió nada."
  else
    yes "Estás con $account. ¿Es el Gmail del negocio, el que va a mandar los correos?" || fail "Entrá a Google con ese Gmail y empezá de nuevo. No cambió nada."
  fi
}

# The project this script made for this part and environment, by its labels.
find_project() {
  gcloud projects list --format='value(projectId)' \
    --filter="labels.app=$APP_NAME AND labels.parte=$PART AND labels.ambiente=$ENVIRONMENT AND lifecycleState=ACTIVE"
}

choose_project() {
  local found=() projects name="$APP_NAME $PART $ENVIRONMENT"
  PROJECT=$APP_NAME-$PART-xxxxxx
  if [[ $DRY == no ]]; then
    projects=$(find_project) ||
      fail "Google no dijo qué proyectos hay (arriba dice por qué). Sin saberlo no creo otro: volvé a correr el comando. No cambió nada."
    [[ -z $projects ]] || mapfile -t found <<<"$projects"
    [[ ${#found[@]} -le 1 ]] || fail "Hay más de un proyecto de Google para esto (${found[*]}): dejale las etiquetas solo al que se usa, en $CONSOLE/iam-admin/labels. No cambió nada."
  fi
  if [[ ${#found[@]} -eq 1 ]]; then
    PROJECT=${found[0]}
    echo "Ya está el proyecto $PROJECT: sigo con ese."
    return 0
  fi
  [[ -z $OLD_DOMAIN || $DRY == yes ]] || read -r -p "No encuentro el proyecto por sus etiquetas (¿se hizo a mano?). Su ID, como lo muestra la consola: " PROJECT
  if [[ -n $OLD_DOMAIN ]]; then
    [[ $PROJECT =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || fail "Eso no es el ID de un proyecto. No cambió nada."
    return 0
  fi
  echo
  echo "Hace falta un proyecto de Google solo para esto: «$name». No cuesta nada y no pide tarjeta."
  if [[ $DRY == no ]]; then
    yes "¿Lo creo?" || fail "Sin el proyecto no se puede seguir. No cambió nada."
    # An id has 30 characters at most.
    PROJECT=${APP_NAME:0:15}-$PART-$(od -An -N3 -tx1 /dev/urandom | tr -d ' \n')
  fi
  change gcloud projects create "$PROJECT" --name="$name" --labels="app=$APP_NAME,parte=$PART,ambiente=$ENVIRONMENT" ||
    fail "Google no creó el proyecto (arriba dice por qué). Si pide aceptar los términos, abrí $CONSOLE con esta cuenta, aceptalos y volvé a correr el comando."
}

enable_api() {
  local api=$1 name=$2
  echo "Prendo $name en el proyecto: gratis."
  change gcloud services enable "$api" --project="$PROJECT" ||
    fail "No pude prender $name. Volvé a correr el comando; si sigue, prendela en $CONSOLE/apis/library/$api?project=$PROJECT (botón «Enable»)."
}

callbacks() {
  local path
  if [[ $PART == correo ]]; then set -- /api/mail/callback; else set -- /api/login/google/callback /api/backup/drive/callback; fi
  # Preproduction makes no copies (ADR-0057 §6).
  [[ $ENVIRONMENT != preproduccion ]] || set -- /api/login/google/callback
  for path; do echo "https://$DOMAIN$path"; done
}
callback_fields() {
  local uri n=1
  while IFS= read -r uri; do
    field "Authorized redirect URIs → «Add URI», la $n" "$uri"
    n=$((n + 1))
  done < <(callbacks)
}

# Everything the console asks, in its order, with the names it shows in English.
new_pages() {
  page "La pantalla que ve quien entra" /auth/branding
  echo "  Si dice «Google Auth platform not configured yet», tocá «Get started»."
  field "App name" "${APP_NAME^}"
  field "User support email" "(elegí tu correo de la lista)"
  if [[ $PART == ingreso ]]; then
    field "Audience" "External"
  else
    field "Audience" "Personal use, si aparece. Si no, External"
  fi
  field "Contact information → Email addresses" "(tu correo)"
  echo "  Aceptá la política y tocá «Create»."
  wait_enter
  page "Las direcciones del sitio" /auth/branding
  field "Application home page" "https://$DOMAIN"
  field "Application privacy policy link" "https://$DOMAIN/privacidad"
  field "Authorized domains → «Add domain»" "$DOMAIN"
  echo "  Sin logo: con logo, Google pide una verificación que no hace falta. «Save»."
  wait_enter
  if [[ $ENVIRONMENT != preproduccion ]]; then
    page "El permiso" /auth/scopes
    echo "  «Add or remove scopes», abajo, en «Manually add scopes»:"
    if [[ $PART == ingreso ]]; then
      field "Solo los archivos que crea la aplicación en Drive" "https://www.googleapis.com/auth/drive.file"
    else
      field "Solo mandar correos: no lee la casilla" "https://www.googleapis.com/auth/gmail.send"
    fi
    echo "  «Add to table», «Update» y «Save»."
    wait_enter
  fi
  page "Publicarla" /auth/audience
  echo "  «Publish app» → «Confirm». Tiene que decir «In production»: en «Testing», el permiso se corta a los 7 días."
  [[ $PART == ingreso ]] || echo "  Con «Personal use» no hay nada que publicar."
  wait_enter
  page "La llave de la aplicación" /auth/clients/create
  field "Application type" "Web application"
  field "Name" "${APP_NAME^}"
  callback_fields
  echo "  «Create». Se abre un cuadro con «Client ID» y «Client secret»: NO LO CIERRES, Google muestra el secreto una sola vez."
}

changed_pages() {
  echo
  echo "Solo lo que cambia con la dirección. Lo de $OLD_DOMAIN no se borra todavía."
  if [[ $PART == ingreso ]]; then
    page "Las direcciones del sitio" /auth/branding
    field "Authorized domains → «Add domain»" "$DOMAIN"
    field "Application home page (cambiar)" "https://$DOMAIN"
    field "Application privacy policy link (cambiar)" "https://$DOMAIN/privacidad"
    echo "  «Save»."
    wait_enter
  fi
  page "A dónde vuelve Google" /auth/clients
  echo "  Abrí el cliente de la lista y sumá, sin sacar las que hay:"
  callback_fields
  echo "  «Save». Google dice que puede tardar de 5 minutos a unas horas."
  wait_enter
}

# Where the two keys go: never here.
keys_step() {
  echo
  echo "── Lo último: las dos claves"
  if [[ $PART == ingreso ]]; then
    echo "  No las pegues acá. En la terminal del servidor, desde el clon de esta instalación:"
    echo "      sudo <clon>/deploy/google-keys.sh"
    echo "  Las pide de a una, el secreto sin mostrarlo, las prueba con Google y las guarda."
  else
    echo "  No las pegues acá. En la aplicación: Administración → «Claves de servicios» → «Gmail del negocio» → «Cargar las claves»."
    echo "  Ahí se prueban antes de guardarse. Después, «Conectar» y «Probar»."
  fi
}

# Google says at once, without signing in, if a return address is not in the client; what it says is not documented, so
# only its clear «no» counts (google_answer, also google-keys.sh's).
google_answer() {
  local url reason
  url=$(curl -s -o /dev/null --max-time 20 -w '%{redirect_url}' -G https://accounts.google.com/o/oauth2/v2/auth \
    --data-urlencode "client_id=$1" --data-urlencode "redirect_uri=$2" -d response_type=code --data-urlencode "scope=openid email") || true
  [[ $url == *authError=* ]] || { [[ -n $url ]] && echo bien || echo "sin respuesta" && return 0; }
  reason=${url#*authError=}
  reason=$(printf '%b' "${reason%%&*}" | sed 's/%3D/=/g; s/%2B/+/g; s#%2F#/#g' | tr '_-' '/+' | base64 -di 2>/dev/null | tr -cd 'a-z_ ') || true
  case $reason in *redirect_uri_mismatch*) echo "falta" ;; *invalid_client* | *deleted_client*) echo "no existe" ;; *) echo "otra cosa" ;; esac
}

check_callbacks() {
  local client=$1 uri answer bad=0
  while IFS= read -r uri; do
    answer=$(google_answer "$client" "$uri")
    echo "  $uri: $answer"
    [[ $answer != falta && $answer != "no existe" ]] || bad=1
  done < <(callbacks)
  return "$bad"
}

check_client() {
  local client=""
  [[ $DRY == no ]] || { echo "  Después comprobaría con Google, con el Client ID (que no es secreto), que estén las direcciones." && return 0; }
  echo
  read -r -p "Pegá el Client ID (no es secreto) para comprobar las direcciones, o Enter para saltearlo: " client || true
  [[ -n $client ]] || return 0
  [[ $client =~ ^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$ ]] || fail "Eso no es un Client ID: termina en .apps.googleusercontent.com. Si pegaste el secreto, borrá la pantalla (clear)."
  check_callbacks "$client" ||
    echo "AVISO: «falta» quiere decir que esa dirección no está en el cliente, o que Google todavía no la tomó (puede tardar). Revisala letra por letra en $CONSOLE/auth/clients?project=$PROJECT."
}

main() {
  parse_args "$@"
  check_account
  choose_project
  if [[ -n $OLD_DOMAIN ]]; then
    changed_pages
  else
    if [[ $PART == correo ]]; then
      enable_api gmail.googleapis.com "Gmail API"
    elif [[ $ENVIRONMENT != preproduccion ]]; then
      enable_api drive.googleapis.com "Google Drive API"
    fi
    new_pages
  fi
  check_client
  [[ -n $OLD_DOMAIN ]] || keys_step
}

# Sourced by google-keys.sh and the tests: only the functions.
[[ ${BASH_SOURCE[0]} != "$0" ]] || main "$@"
