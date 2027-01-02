#!/usr/bin/env bash
# Ferrebress's own install steps, the per-app part the generic scripts call (deploy/README.md, «Genérico y
# propio de la aplicación»). Optional in another project: without this file, install-common.sh takes no options
# of its own and data-copy.sh leaves nothing else out.
#   app-setup.sh check --email <first email> --email-again <first email>
#                         install-common.sh, before changing anything: the first email, given twice, the same both
#                         times and one the app takes (userEmailSchema in src/shared/admin/schemas.ts; DEP-8)
#   app-setup.sh start --email … --email-again …
#                         install-common.sh, once the container answers: the first authorized email, only while
#                         there is none (ADR-0031 §1), with both fixed roles while no active account has
#                         SuperAdministrador (RF-US-21, ADR-0047 §6); says so when there were accounts and it was
#                         not added. The server's migration already made the roles; OWNER_EMAIL, the owner's account
#                         that keeps them at each start (§9), the owner fills in env
#   app-setup.sh exclusions
#                         data-copy.sh export: what under data/ never leaves the server, one tar pattern per line:
#                         the work folders of a copy and of the restore test and drill (customers' data; S2 DEP-1)
#                         and the photos of documents (ADR-0026 §2)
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
    fail "Ferrebress pide --email <primer correo autorizado> --email-again <el mismo correo> (y ninguna otra opción)."
  EMAIL=$(trimmed "${2,,}")
  [[ $EMAIL == "$(trimmed "${4,,}")" ]] || fail "--email y --email-again no son el mismo correo."
  valid_email "$EMAIL" || fail "--email: la aplicación no lo toma como correo (letras sin acento, números y . _ + -)."
}

# Ids are UUID v7 (src/backend/app/newId.ts).
first_email() {
  local hex rnd id
  hex=$(printf '%012x' "$(date +%s%3N)")
  rnd=$(openssl rand -hex 10)
  id=${hex:0:8}-${hex:8:4}-7${rnd:0:3}-$(printf '%x' $(((0x${rnd:3:1} & 3) | 8)))${rnd:4:3}-${rnd:7:12}
  "$DEPLOY_DIR/sql.sh" --instalacion "$APP_NAME" "insert into authorized_user (id, email, created_at, last_seen_at, removed_at)
    select ?, ?, ?, null, null where not exists (select 1 from authorized_user)" \
    "$id" "$EMAIL" "$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)" >/dev/null
  # DEP-4: a removed account's leftover rows hold nothing, as in src/backend/roles/onStart.ts.
  "$DEPLOY_DIR/sql.sh" --instalacion "$APP_NAME" "insert into user_role (user_id, role_id)
    select authorized_user.id, role.id from authorized_user, role
    where authorized_user.email = ? and authorized_user.removed_at is null and role.id in ('superAdmin', 'admin')
    and not exists (select 1 from user_role join authorized_user as holder on holder.id = user_role.user_id
      where user_role.role_id = 'superAdmin' and holder.removed_at is null)
    on conflict do nothing" "$EMAIL" >/dev/null
  if [[ $("$DEPLOY_DIR/sql.sh" "select count(*) as n from authorized_user where email = ? and removed_at is null" \
    "$EMAIL") != '{"n":1}' ]]; then
    echo "AVISO: --email no se agregó: ya había usuarios autorizados. Agregalo desde Administración."
  fi
  echo "Usuarios autorizados:"
  "$DEPLOY_DIR/sql.sh" "select email from authorized_user where removed_at is null"
}

case ${1:-} in
  check) email_options "${@:2}" ;;
  start)
    email_options "${@:2}"
    first_email
    ;;
  exclusions)
    printf '%s\n' backup-tmp backup-base backup-whole backup-whole-terminal restore-test restore-drill
    "$DEPLOY_DIR/sql.sh" "select hash from file where kind = 'document'" |
      sed -n 's/^{"hash":"\([0-9a-zA-Z._-]*\)"}$/files\/\1*/p'
    ;;
  *) fail "Uso: $0 check|start --email <correo> --email-again <correo> | exclusions" ;;
esac
