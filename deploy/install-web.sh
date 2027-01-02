# A machine whose web server is not Caddy, or is not ours to touch (ADR-0068 §7), generic, sourced by install-common.sh and
# uninstall.sh: --sin-caddy leaves Caddy out, and the web server in front is the admin's, who gives it HTTPS. It reaches the
# app one of two ways:
#   - --sin-caddy <user>: the one it runs as (www-data) joins the group of the app's socket, and nobody else gets in;
#   - --sin-caddy <port>: for one that cannot open a Unix socket, 127.0.0.1:<port>, passed on to that same socket by
#     systemd (web.socket, web.service). Never another address. Any program of the machine can open it.
# The app goes on listening only on its socket, so switch.sh, the health checks and the rest know nothing of this.
# --sin-caddy no goes back to Caddy. Root's folder remembers the choice and the domain (DEPLOY_HOME/web-server), so running the
# installer again keeps it.
# shellcheck shell=bash source-path=SCRIPTDIR

WEB_PROXY=/usr/lib/systemd/systemd-socket-proxyd

# «<how> <domain>», by an installation's folder of root's; nothing if it goes through Caddy.
noted_web() { [[ ! -f $1/web-server ]] || cat "$1/web-server"; }

# WITHOUT_CADDY: the option, or what was remembered; empty with Caddy.
choose_web_server() {
  local remembered _
  read -r remembered _ < <(noted_web "$DEPLOY_HOME") || true
  WITHOUT_CADDY=${WITHOUT_CADDY:-$remembered}
  [[ $WITHOUT_CADDY != no ]] || WITHOUT_CADDY=""
}

other_web_server() { [[ -n ${WITHOUT_CADDY:-} ]]; }
by_port() { [[ ${WITHOUT_CADDY:-} =~ ^[0-9]+$ ]]; }

# Before anything changes.
check_web_server() {
  if ! other_web_server; then
    check_caddy
    return 0
  fi
  [[ -z ${CADDY_SITES_DIR:-} ]] || fail "--sin-caddy y --caddy-sites-dir no van juntos. No cambió nada."
  [[ ${OLD_MODE:-} != redirige ]] ||
    fail "Con --sin-caddy, la página que dice la dirección nueva la pone tu servidor web: corré el comando con --domain-viejo ninguno. No cambió nada."
  if by_port; then
    check_port
  elif [[ ! $WITHOUT_CADDY =~ ^[a-z_][a-z0-9_-]*$ ]] || ! id "$WITHOUT_CADDY" &>/dev/null; then
    fail "--sin-caddy: el usuario con que corre tu servidor web (por ejemplo www-data) o un puerto. «$WITHOUT_CADDY» no es un usuario de esta máquina. No cambió nada."
  fi
}

check_port() {
  local noted how _
  [[ $WITHOUT_CADDY =~ ^[1-9][0-9]{3,4}$ && $WITHOUT_CADDY -ge 1024 && $WITHOUT_CADDY -le 65535 ]] ||
    fail "--sin-caddy: el puerto va de 1024 a 65535. No cambió nada."
  [[ -x $WEB_PROXY ]] || fail "Falta $WEB_PROXY (paquete systemd): usá --sin-caddy <usuario del servidor web>. No cambió nada."
  for noted in "$(dirname "$DEPLOY_HOME")"/*-deploy; do
    [[ $noted != "$DEPLOY_HOME" ]] || continue
    read -r how _ < <(noted_web "$noted") || continue
    [[ $how != "$WITHOUT_CADDY" ]] ||
      fail "El puerto $how ya es de otra instalación de esta máquina ($(basename "$noted" -deploy)): cada una tiene el suyo. No cambió nada."
  done
  if grep -qsxF "ListenStream=127.0.0.1:$WITHOUT_CADDY" "$SYSTEMD/$APP_NAME-web.socket"; then return 0; fi
  [[ -z $(ss -ltnH "( sport = :$WITHOUT_CADDY )") ]] ||
    fail "El puerto $WITHOUT_CADDY ya lo usa otro programa (sudo ss -ltnp). No cambió nada."
}

caddy_user() {
  local user
  user=$(ps -o user:32= -p "$(systemctl show -p MainPID --value caddy)" | tr -d ' ')
  [[ -n $user ]] || fail "No encuentro el proceso de Caddy (systemctl show caddy)."
  echo "$user"
}

# The user, and whose it is, into the socket's group; LET_IN is who was not there.
let_in() {
  LET_IN=""
  [[ $1 != root ]] || return 0
  ! id -nG "$1" | tr ' ' '\n' | grep -qxF "$APP_WEB_GROUP" || return 0
  usermod -aG "$APP_WEB_GROUP" "$1"
  LET_IN=$1
  echo "$1 ($2) quedó en el grupo $APP_WEB_GROUP: es lo único que le da, abrir $APP_SOCKET."
}

# Last, once the new path answers: whoever opened the socket before a change of web server no longer does.
keep_only() {
  local member members
  IFS=, read -ra members < <(getent group "$APP_WEB_GROUP" | cut -d: -f4) || true
  for member in "${members[@]}"; do [[ $member == "$1" ]] || gpasswd -d "$member" "$APP_WEB_GROUP" >/dev/null; done
}

install_web_port() {
  local unit
  for unit in web.socket web.service; do
    render "$unit" >"$SYSTEMD/$APP_NAME-$unit.new"
    chmod 644 "$SYSTEMD/$APP_NAME-$unit.new"
    mv -f -- "$SYSTEMD/$APP_NAME-$unit.new" "$SYSTEMD/$APP_NAME-$unit"
  done
  systemctl daemon-reload
  systemctl enable --quiet "$APP_NAME-web.socket"
  # A new port is only taken by a socket that starts again, and that only with its service stopped.
  systemctl stop "$APP_NAME-web.service"
  systemctl restart "$APP_NAME-web.socket"
}

remove_web_port() {
  [[ -f $SYSTEMD/$APP_NAME-web.socket ]] || return 0
  systemctl disable --quiet --now "$APP_NAME-web.socket" || true
  systemctl stop "$APP_NAME-web.service" || true
  rm -f -- "${SYSTEMD:?}/${APP_NAME:?}-web.socket" "${SYSTEMD:?}/${APP_NAME:?}-web.service"
  systemctl daemon-reload
}

# What the web server will get, asked the way it will ask.
app_headers() {
  local ask=(curl -fsS --max-time 10 -D - -o /dev/null -H "Host: $DOMAIN")
  if by_port; then
    "${ask[@]}" "http://127.0.0.1:$WITHOUT_CADDY$APP_HEALTH_PATH"
  else
    runuser -u "$WITHOUT_CADDY" -- "${ask[@]}" --unix-socket "$APP_SOCKET" "http://localhost$APP_HEALTH_PATH"
  fi
}

verify_app() {
  local headers header
  headers=$(app_headers) || fail "$APP_NAME quedó instalada, pero tu servidor web no va a llegar a ella ($(web_address)): mirá el error de arriba."
  for header in $APP_SECURITY_HEADERS; do
    grep -qi "^$header:" <<<"$headers" ||
      fail "$APP_NAME quedó instalada, pero falta la cabecera $header: esa versión es de antes de que la aplicación las pusiera sola. Poné una más nueva con switch.sh antes de abrirla a internet."
  done
  echo "Salud y cabeceras de seguridad, sin Caddy: bien."
}

web_address() {
  if by_port; then echo "http://127.0.0.1:$WITHOUT_CADDY"; else echo "http://unix:$APP_SOCKET"; fi
}

say_web_server() {
  cat <<E2
Falta tu servidor web (deploy/README.md, «Con otro servidor web»). Para $(site_addresses) tiene que:
  - dar HTTPS, y mandar de HTTP a HTTPS;
  - pasar todo a $(web_address);
  - conservar el Host que pidió el navegador;
  - poner en X-Forwarded-For la dirección de quien pide, sin creer la que mande;
  - dejar pasar hasta 20 MB y esperar 100 segundos una respuesta.
E2
  if by_port; then
    echo "AVISO: cualquier programa de esta máquina puede abrir ese puerto y decir que viene de otra dirección. Si tu servidor web puede usar un socket, es mejor --sin-caddy <su usuario>."
  else
    echo "Recargá o reiniciá tu servidor web: recién ahí $WITHOUT_CADDY puede abrir el socket."
  fi
}

# A step that a cut (Ctrl+C, TERM, the SSH session that ends) would leave with no path to the app: it goes to its end, also the
# commands it runs, and only then can the install be cut again.
uncut() {
  trap '' INT TERM HUP
  "$@"
  trap - INT TERM HUP
}

# The last steps of the install, where Caddy's site goes otherwise. The path of before goes only once the new one answers;
# if anything fails on the way, the new one goes instead (undo_web_path).
finish_without_caddy() {
  LET_IN="" PORT_BEFORE=$(sed -n 's/^ListenStream=127.0.0.1://p' "$SYSTEMD/$APP_NAME-web.socket" 2>/dev/null) || true
  trap undo_web_path EXIT
  if by_port; then install_web_port; else let_in "$WITHOUT_CADDY" "tu servidor web"; fi
  verify_app
  uncut change_to_web_path
}

change_to_web_path() {
  remove_caddy_site
  trap - EXIT
  printf '%s %s\n' "$WITHOUT_CADDY" "$DOMAIN" >"$DEPLOY_HOME/web-server"
  remember_old_address
  if by_port; then
    keep_only ""
  else
    remove_web_port
    keep_only "$WITHOUT_CADDY"
  fi
}

undo_web_path() {
  trap '' INT TERM HUP
  [[ -z $LET_IN ]] || gpasswd -d "$LET_IN" "$APP_WEB_GROUP" >/dev/null || true
  by_port || return 0
  if [[ -n $PORT_BEFORE ]]; then WITHOUT_CADDY=$PORT_BEFORE install_web_port; else remove_web_port; fi
}

# Back to Caddy, once its site answers.
forget_other_web_server() {
  local user
  [[ -f $DEPLOY_HOME/web-server ]] || return 0
  user=$(caddy_user) || exit 1
  remove_web_port
  rm -f -- "${DEPLOY_HOME:?}/web-server"
  keep_only "$user"
}
