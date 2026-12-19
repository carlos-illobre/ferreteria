#!/usr/bin/env bash
# Ferrebress's own install steps, the per-app part the generic scripts call (deploy/README.md, «Genérico y
# propio de la aplicación»). Optional in another project: without this file, install-common.sh takes no options
# of its own and data-copy.sh leaves nothing else out.
#   app-setup.sh check --email <first email>   install-common.sh, before changing anything: the options are valid
#   app-setup.sh start --email <first email>   install-common.sh, once the container answers: the first
#                                              authorized email, only while there is none (ADR-0031 §1), with
#                                              both fixed roles while no one has SuperAdministrador (RF-US-21,
#                                              ADR-0047 §6); the server's migration already made the roles
#   app-setup.sh exclusions                    data-copy.sh export: files under data/ that never leave the
#                                              server, one tar pattern per line (photos of documents, ADR-0026 §2)
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "$0")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

email_option() {
  [[ $# -eq 2 && $1 == --email ]] || fail "Ferrebress pide --email <primer correo autorizado> (y ninguna otra opción)."
  [[ ${2,,} =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]] || fail "--email: un correo válido"
  EMAIL=${2,,}
}

# Ids are UUID v7 (src/backend/app/newId.ts).
first_email() {
  local hex rnd id
  hex=$(printf '%012x' "$(date +%s%3N)")
  rnd=$(openssl rand -hex 10)
  id=${hex:0:8}-${hex:8:4}-7${rnd:0:3}-$(printf '%x' $(((0x${rnd:3:1} & 3) | 8)))${rnd:4:3}-${rnd:7:12}
  "$DEPLOY_DIR/sql.sh" "insert into authorized_user (id, email, created_at, last_seen_at, removed_at)
    select ?, ?, ?, null, null where not exists (select 1 from authorized_user)" \
    "$id" "$EMAIL" "$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)" >/dev/null
  "$DEPLOY_DIR/sql.sh" "insert into user_role (user_id, role_id)
    select authorized_user.id, role.id from authorized_user, role
    where authorized_user.email = ? and authorized_user.removed_at is null and role.id in ('superAdmin', 'admin')
    and not exists (select 1 from user_role where role_id = 'superAdmin')
    on conflict do nothing" "$EMAIL" >/dev/null
  echo "Usuarios autorizados:"
  "$DEPLOY_DIR/sql.sh" "select email from authorized_user where removed_at is null"
}

case ${1:-} in
  check) email_option "${@:2}" ;;
  start)
    email_option "${@:2}"
    first_email
    ;;
  exclusions)
    "$DEPLOY_DIR/sql.sh" "select hash from file where kind = 'document'" |
      sed -n 's/^{"hash":"\([0-9a-zA-Z._-]*\)"}$/files\/\1*/p'
    ;;
  *) fail "Uso: $0 check|start --email <correo> | exclusions" ;;
esac
