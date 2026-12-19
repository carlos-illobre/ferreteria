#!/usr/bin/env bash
# Ferrebress's own install steps, the per-app part the generic scripts call (deploy/README.md, «Genérico y
# propio de la aplicación»). Optional in another project: without this file, install-common.sh takes no options
# of its own and data-copy.sh leaves nothing else out.
#   app-setup.sh check --email <owner> --email-again <owner>
#                         install-common.sh, before changing anything: the owner's email, given twice, the same
#                         both times and one the app takes (userEmailSchema in src/shared/admin/schemas.ts)
#   app-setup.sh settings --email … --email-again …
#                         install-common.sh, once env has its names and before the container starts: OWNER_EMAIL
#                         in env, written as the app's user; refused if env already has another one. At each
#                         start the server authorizes that account and gives it the fixed roles (RF-US-21,
#                         ADR-0047 §9); no page shows it (Privacidad's contact is CONTACT_EMAIL)
#   app-setup.sh start --email … --email-again …
#                         install-common.sh, once the container answers: the owner's account is active and has
#                         SuperAdministrador; shows the authorized emails
#   app-setup.sh exclusions
#                         data-copy.sh export: files under data/ that never leave the server, one tar pattern per
#                         line (photos of documents, ADR-0026 §2)
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "$0")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

# The app's rule, in ASCII (the C locale): valibot's email() after trim, toLowerCase and maxLength(254).
# src/backend/roles/ownerEmailInstall.test.ts runs both on the same addresses.
valid_email() {
  local LC_ALL=C
  [[ ${#1} -le 254 && $1 =~ ^[a-z0-9_+-]+(\.[a-z0-9_+-]+)*@[a-z0-9]+([.-][a-z0-9]+)*\.[a-z]{2,}$ ]]
}

trimmed() {
  local value=$1
  value=${value#"${value%%[![:space:]]*}"}
  echo "${value%"${value##*[![:space:]]}"}"
}

email_options() {
  [[ $# -eq 4 && $1 == --email && $3 == --email-again ]] ||
    fail "Ferrebress pide --email <correo del dueño> --email-again <el mismo correo> (y ninguna otra opción)."
  EMAIL=$(trimmed "${2,,}")
  [[ $EMAIL == "$(trimmed "${4,,}")" ]] || fail "--email y --email-again no son el mismo correo."
  valid_email "$EMAIL" || fail "--email: la aplicación no lo toma como correo (letras sin acento, números y . _ + -)."
}

# OWNER_EMAIL's value in env, read as the app's user.
env_owner() {
  as_app sed -n 's/^OWNER_EMAIL=//p' "$APP_HOME/env" | tail -1
}

settings() {
  local current
  current=$(env_owner)
  if [[ -z $current ]]; then
    as_app sed -i "s|^OWNER_EMAIL=\$|OWNER_EMAIL=$EMAIL|" "$APP_HOME/env"
    [[ $(env_owner) == "$EMAIL" ]] || fail "No pude escribir OWNER_EMAIL en $APP_HOME/env."
    echo "OWNER_EMAIL: cargado."
  elif [[ ${current,,} != "$EMAIL" ]]; then
    fail "OWNER_EMAIL ya tiene otro correo. Para cambiarlo: deploy/oracle/README.md, «Cambiar el correo del dueño»."
  fi
}

# The server gave the fixed roles at start (src/backend/roles/onStart.ts).
check_owner() {
  local count
  count=$("$DEPLOY_DIR/sql.sh" "select count(*) as n from user_role join authorized_user on id = user_id
    where email = ? and removed_at is null and role_id = 'superAdmin'" "$EMAIL")
  [[ $count == '{"n":1}' ]] ||
    fail "La cuenta del dueño no quedó con SuperAdministrador: mirá la línea «Ancla:» de los registros."
  echo "Cuenta del dueño: activa y con SuperAdministrador."
  echo "Usuarios autorizados:"
  "$DEPLOY_DIR/sql.sh" "select email from authorized_user where removed_at is null"
}

case ${1:-} in
  check) email_options "${@:2}" ;;
  settings)
    email_options "${@:2}"
    settings
    ;;
  start)
    email_options "${@:2}"
    check_owner
    ;;
  exclusions)
    "$DEPLOY_DIR/sql.sh" "select hash from file where kind = 'document'" |
      sed -n 's/^{"hash":"\([0-9a-zA-Z._-]*\)"}$/files\/\1*/p'
    ;;
  *) fail "Uso: $0 check|settings|start --email <correo> --email-again <correo> | exclusions" ;;
esac
