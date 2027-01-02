#!/usr/bin/env bash
# Takes one installation out of the machine (ADR-0032 §12), generic: its services, container, site of Caddy, socket, user
# and everything in its home (database, photos, copies before each version) or its own disk. Every path comes from its
# name, so another installation of the machine stays as it is; Caddy is only reloaded. The copies in Google Drive stay.
# It can be run again if it was cut. The clone's folder is the admin's to delete.
#   sudo deploy/uninstall.sh --instalacion <nombre> --borrar-datos
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
source "$DEPLOY_DIR/app-user.sh"
source "$DEPLOY_DIR/install-caddy.sh"
source "$DEPLOY_DIR/install-room.sh"
CADDYFILE=/etc/caddy/Caddyfile
TMPFILES=/etc/tmpfiles.d

# The site goes only if what is left is valid; otherwise everything goes back and nothing else is removed.
remove_site() {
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

remove_user() {
  local uid
  id "$APP_USER" &>/dev/null || return 0
  uid=$(app_uid)
  as_app systemctl --user disable --now "$APP_NAME-listen.service" "$APP_NAME-deploy.service" >/dev/null 2>&1 || true
  as_app systemctl --user stop "$APP_NAME.service" >/dev/null 2>&1 || true
  loginctl disable-linger "$APP_USER" || true
  systemctl stop "user@$uid.service" "user-$uid.slice" || true
  remove_disk
  rm -f -- "${SYSTEMD:?}/user@${uid:?}.service.d/${APP_NAME:?}.conf" "${SYSTEMD:?}/user-${uid:?}.slice.d/${APP_NAME:?}.conf"
  rmdir -- "${SYSTEMD:?}/user@${uid:?}.service.d" "${SYSTEMD:?}/user-${uid:?}.slice.d" 2>/dev/null || true
  userdel -r "$APP_USER" 2>/dev/null || ! id "$APP_USER" &>/dev/null ||
    fail "No pude borrar el usuario $APP_USER: ¿algo suyo sigue corriendo? (ps -u $APP_USER). Volvé a correr el comando."
  # Where its disk was mounted: root's and empty, which userdel leaves.
  rmdir -- "${APP_HOME:?}" 2>/dev/null || true
}

remove_disk() {
  local unit disk
  disk=$(app_disk)
  [[ -f $disk ]] || return 0
  unit=$(mount_unit)
  systemctl disable --quiet --now "$unit" || fail "No pude soltar el disco de $APP_NAME ($APP_HOME). Volvé a correr el comando."
  rm -f -- "${SYSTEMD:?}/${unit:?}" "${disk:?}" "${disk:?}.new"
}

remove_socket() {
  local members member
  rm -f -- "${TMPFILES:?}/${APP_WEB_GROUP:?}.conf"
  rm -rf -- "${APP_SOCKET_DIR:?}"
  getent group "$APP_WEB_GROUP" >/dev/null || return 0
  IFS=, read -ra members < <(getent group "$APP_WEB_GROUP" | cut -d: -f4)
  for member in "${members[@]}"; do gpasswd -d "$member" "$APP_WEB_GROUP" >/dev/null; done
  groupdel "$APP_WEB_GROUP"
}

main() {
  say_installation
  [[ $EUID -eq 0 ]] || fail "Correlo con sudo."
  check_app_conf
  installation_option "$@"
  set -- "${ARGS[@]}"
  named_installation
  [[ $# -eq 1 && $1 == --borrar-datos ]] ||
    fail "Esto borra de la máquina $APP_NAME con su base, sus fotos y sus copias locales (las de Google Drive quedan). Si es lo que querés: sudo $0 --instalacion $APP_NAME --borrar-datos. No cambió nada."
  remove_site
  remove_user
  # An install cut between its disk and its user.
  remove_disk
  remove_socket
  systemctl daemon-reload
  rm -rf -- "${DEPLOY_HOME:?}"
  echo "$APP_NAME ya no está en esta máquina. Borrá su clon ($(dirname "$DEPLOY_DIR")) cuando quieras."
}

# Sourced by its tests: only the functions.
[[ ${BASH_SOURCE[0]} != "$0" ]] || main "$@"
