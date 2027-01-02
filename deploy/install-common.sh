#!/usr/bin/env bash
# Installs or restores the app of app.conf on a shared Ubuntu machine (ADR-0032 §2–3, §6; ADR-0043 §1–3;
# ADR-0045), generic: rootless Podman under its own user, the Quadlet, the env file, the automatic deploy, the
# socket Caddy reaches the app on (no port), the Caddy site and, if deploy/app-setup.sh exists, the app's own steps. Idempotent: run it again to repair,
# restore or bring the server's scripts and units up to date. It only adds: it touches no other user, container
# or site, and never rewrites the main Caddyfile: by default it appends one import line; with --caddy-sites-dir
# it leaves it alone, but for removing that line if an earlier run added it (install-caddy.sh). A provider's
# install.sh calls it after its own steps. Root never writes inside the app user's home itself (as_app,
# app-user.sh). --ambiente turns the copies in Google Drive on: BACKUP_APP (app.conf's APP_NAME) and
# BACKUP_ENVIRONMENT in the Quadlet (ADR-0048 §2 capa 2). On a machine where the installation already exists, the
# command names it: --ambiente (by itself in a preproduction clone) and its --domain; otherwise it stops. --ambiente produccion or
# preproduccion gives the clone an installation of its own (ADR-0032 §12, ADR-0057 §2): it writes deploy/ambiente and
# every name gets -<ambiente>, so several live on one machine. Only --ambiente pruebas follows main by itself;
# produccion takes the version the owner approves (RNF-18, switch.sh); any other needs --commit the first time and
# changes version by hand. Without Caddy on the machine, it installs it.
# --domain-viejo and --viejo: changing the address (install-address.sh). --sin-caddy: another web server (install-web.sh). Run from a clone of the repository:
#   sudo deploy/install-common.sh --domain <name> [--ambiente produccion|pruebas|preproduccion] [--commit <sha of main>] \
#     [--domain-viejo <name>|ninguno] [--viejo sirve|redirige] \
#     [--caddyfile /etc/caddy/Caddyfile] [--caddy-sites-dir <folder it imports>] \
#     [--sin-caddy <user of the web server>|<port>|no] [<options of app-setup.sh>]
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
source "$DEPLOY_DIR/app-user.sh"

CADDYFILE=/etc/caddy/Caddyfile
TMPFILES=/etc/tmpfiles.d
CADDY_SITES_DIR=""
WITHOUT_CADDY=""
COMMIT=""
ENVIRONMENT=""
OLD_DOMAIN=""
OLD_MODE=""
APP_SETUP=$DEPLOY_DIR/app-setup.sh
# Any other --option value pair belongs to app-setup.sh, the app's own install steps (if it has any).
APP_ARGS=()
usage() { fail "Uso: sudo $0 --domain <nombre> [--ambiente produccion|pruebas|preproduccion] [--commit <sha>] [--domain-viejo <nombre>|ninguno] [--viejo sirve|redirige] [--caddyfile <ruta>] [--caddy-sites-dir <carpeta>] [--sin-caddy <usuario del servidor web>|<puerto>|no] [opciones de deploy/app-setup.sh]"; }
parse_args() {
  while [[ $# -gt 0 ]]; do
    [[ $# -ge 2 ]] || usage
    case $1 in
      --domain) DOMAIN=${2,,} ;;
      --domain-viejo) OLD_DOMAIN=${2,,} ;;
      --viejo)
        [[ $2 =~ ^(sirve|redirige)$ ]] || fail "--viejo: sirve o redirige"
        OLD_MODE=$2
        ;;
      # Caddy reaches the app on its socket since ADR-0043 §3: no port to choose, and none kept as a fallback.
      --port) fail "--port ya no existe: Caddy llega a la aplicación por su socket (deploy/README.md, «Cómo se conecta Caddy con cada aplicación: socket»). Sacalo del comando, o usá --sin-caddy si el servidor web es otro." ;;
      --commit) COMMIT=$2 ;;
      # The copies' folder in Drive is named after it (ADR-0048 §2 capa 2); preproduction has none (ADR-0057 §5).
      --ambiente)
        [[ $2 =~ ^(produccion|pruebas|preproduccion)$ ]] || fail "--ambiente: produccion, pruebas o preproduccion"
        ENVIRONMENT=$2
        ;;
      --caddyfile) CADDYFILE=$2 ;;
      --caddy-sites-dir) CADDY_SITES_DIR=$2 ;;
      --sin-caddy) WITHOUT_CADDY=$2 ;;
      --[a-z]*) APP_ARGS+=("$1" "$2") ;;
      *) usage ;;
    esac
    shift 2
  done
}

# The clone's environment file decides the installation (ADR-0057 §2), before anything changes: a clone that has it
# keeps its environment (without --ambiente too) and another --ambiente stops; --ambiente produccion or preproduccion on a
# clone without the file gives it, with its names, and write_clone_environment writes the file once the checks pass. A
# production installed with app.conf's name alone, before this, keeps it.
choose_environment() {
  if [[ -n $CLONE_ENVIRONMENT && -n $ENVIRONMENT && $ENVIRONMENT != "$CLONE_ENVIRONMENT" ]]; then
    fail "Este clon es de $CLONE_ENVIRONMENT ($CLONE_ENVIRONMENT_FILE): --ambiente $ENVIRONMENT va desde otro clon. No cambió nada."
  fi
  ENVIRONMENT=${ENVIRONMENT:-$CLONE_ENVIRONMENT}
  [[ -z $CLONE_ENVIRONMENT && $ENVIRONMENT =~ ^(produccion|preproduccion)$ ]] || return 0
  [[ $ENVIRONMENT != produccion || $(installed_environment) != produccion ]] || return 0
  CLONE_ENVIRONMENT=$ENVIRONMENT
  installation_names
}

# Only the test environment takes each version of main by itself. Production takes the one the owner approved (the tag
# :estable, RNF-18), when its notice arrives. Preproduction (ADR-0057 §4) and an installation that does not say what it is
# wait for a command.
follows_main() { [[ $ENVIRONMENT == pruebas ]]; }
listens() { follows_main || [[ $ENVIRONMENT == produccion ]]; }

write_clone_environment() {
  local new=$CLONE_ENVIRONMENT_FILE.new
  [[ -n $CLONE_ENVIRONMENT && ! -f $CLONE_ENVIRONMENT_FILE ]] || return 0
  rm -f -- "$new"
  printf '%s\n' "$CLONE_ENVIRONMENT" >"$new"
  chmod 644 "$new"
  mv -f -- "$new" "$CLONE_ENVIRONMENT_FILE"
}

# One that listens to nothing names the commit to run in its first install; later ones without --commit keep the one that
# runs (pull_image).
check_first_commit() {
  if listens || [[ -n $COMMIT ]]; then return 0; fi
  if ! id "$APP_USER" &>/dev/null || ! as_app test -f "$(quadlet)"; then
    fail "La primera instalación de $APP_NAME pide --commit <commit de main>, la versión que va a correr. No cambió nada."
  fi
}

# An installation that exists is changed only by a command that names it (S7 DEP-1): its environment, with
# --ambiente (a preproduction clone says it by itself), and the domain of its Caddy site. A version that runs is
# changed only by switch.sh, which copies the database and goes back if the new one does not start (S7 DEP-8).
# Before anything changes.
check_existing() {
  local installed domain running
  installation_exists || return 0
  installed=$(installed_environment)
  [[ -n $ENVIRONMENT ]] ||
    fail "Ya hay una instalación $APP_NAME${installed:+ ($installed)} en esta máquina y el comando no dice que es esa: falta --ambiente ${installed:-<su ambiente>}. Si querías la de preproducción, este clon no tiene deploy/ambiente: no es el de preproducción. No cambió nada."
  [[ -z $installed || $installed == "$ENVIRONMENT" ]] ||
    fail "$APP_NAME es de $installed, no de $ENVIRONMENT: un servidor no cambia de ambiente, y las copias de cada uno nunca se mezclan. No cambió nada."
  domain=$(installed_domain)
  [[ -z $domain || $domain == "$DOMAIN" || $domain == "$OLD_DOMAIN" ]] ||
    fail "$APP_NAME sirve $domain, no $DOMAIN: con otro --domain, este comando es para otra instalación (¿es otro clon?). Si es un cambio de dirección, agregá --domain-viejo $domain. No cambió nada."
  [[ -n $COMMIT ]] || return 0
  running=$(as_app podman image inspect --format '{{index .Labels "org.opencontainers.image.revision"}}' \
    "$(as_app sed -n 's/^Image=//p' "$(quadlet)")" 2>/dev/null) || true
  [[ $running == "$COMMIT" ]] ||
    fail "$APP_NAME ya tiene una versión${running:+ ($running)}: para cambiarla, sudo $DEPLOY_DIR/switch.sh --instalacion $APP_NAME $COMMIT, que copia la base y vuelve atrás si no arranca. No cambió nada."
}

# A clone installs one installation (S7 DEP-6): root's folder of each one notes the clone that installed it, and a
# clone that installed another one stops (production's clone never becomes a preproduction one).
check_clone() {
  local noted other
  for noted in "$(dirname "$DEPLOY_HOME")"/*-deploy/clone; do
    [[ -f $noted && $(<"$noted") == "$DEPLOY_DIR" ]] || continue
    other=$(dirname "$noted")
    [[ $other != "$DEPLOY_HOME" ]] || continue
    fail "Este clon ($DEPLOY_DIR) instaló ${other##*/}: no puede instalar también $APP_NAME. Para otra instalación, otro clon (deploy/oracle/README.md, «Preproducción»). No cambió nada."
  done
}

preflight() {
  [[ $EUID -eq 0 ]] || fail "Correlo con sudo."
  check_app_conf
  valid_domain "${DOMAIN:-}" || usage
  [[ -z $COMMIT || $COMMIT =~ ^[0-9a-f]{40}$ ]] || fail "--commit: el SHA completo de 40 caracteres"
  check_clone
  choose_old_address
  choose_web_server
  check_existing
  check_domain
  check_first_commit
  if [[ -f $APP_SETUP ]]; then
    "$APP_SETUP" check "${APP_ARGS[@]}"
  elif [[ ${#APP_ARGS[@]} -gt 0 ]]; then
    usage
  fi
  check_web_server
  # The socket's folder, if it exists, is this installation's: never a link, never another user's.
  if [[ -L $APP_SOCKET_DIR ]] || [[ -e $APP_SOCKET_DIR && $(stat -c %U "$APP_SOCKET_DIR") != "$APP_USER" ]]; then
    fail "$APP_SOCKET_DIR ya existe y no es de $APP_USER: otra aplicación con el mismo nombre?"
  fi
  check_room
}

# Ubuntu's podman package turns on root's API socket and service and a daily auto-update timer: the app uses
# none (no daemon nor socket, no timers: ADR-0045 §1, §3). Only turned off when this script installed it.
install_packages() {
  local had_podman=yes
  command -v podman >/dev/null || had_podman=no
  command -v podman >/dev/null && command -v newuidmap >/dev/null && command -v slirp4netns >/dev/null &&
    command -v git >/dev/null && command -v openssl >/dev/null && [[ -x /usr/bin/python3 ]] && return
  DEBIAN_FRONTEND=noninteractive apt-get update -qq
  # python3: switch.sh and data-copy.sh copy the database with its sqlite3.
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq podman uidmap slirp4netns git openssl curl python3
  [[ $had_podman == yes ]] || systemctl disable --now podman.socket podman.service podman-auto-update.timer
}

# cosign, to check each image's signature (signature.sh): one pinned binary, checked by its SHA-256, in root's
# folder of this installation, next to its signature.sh (S7 DEP-9): another installation's installer never changes
# the one this one uses.
install_cosign() {
  install -d -m 755 -o root -g root "$DEPLOY_HOME"
  "$DEPLOY_DIR/signature.sh" install "$DEPLOY_HOME"
}

check_podman() {
  local version
  version=$(podman version --format '{{.Client.Version}}')
  [[ $(printf '%s\n4.4\n' "$version" | sort -V | head -1) == 4.4 ]] || fail "Quadlet necesita Podman 4.4 o más (hay $version)."
}

# A system user without password, SSH or shell; subordinate ids for rootless Podman; linger so its service
# starts with the machine; CPU and memory delegated to its manager, so the container's limits apply.
create_user() {
  id "$APP_USER" &>/dev/null ||
    useradd --system --create-home --home-dir "$APP_HOME" --shell /usr/sbin/nologin --user-group "$APP_USER"
  # A folder that was there before the user (its own disk, own_disk; one left empty) is still root's.
  [[ $(stat -c %u "$APP_HOME") != 0 ]] || chown "$APP_USER:$APP_USER" "$APP_HOME"
  chmod 700 "$APP_HOME"
  processor_priority
  local start
  start=$(cat /etc/subuid /etc/subgid 2>/dev/null | awk -F: '{ if ($2 + $3 > max) max = $2 + $3 } END { print (max > 100000 ? max : 100000) }')
  grep -q "^$APP_USER:" /etc/subuid 2>/dev/null || usermod --add-subuids "$start-$((start + 65535))" "$APP_USER"
  grep -q "^$APP_USER:" /etc/subgid 2>/dev/null || usermod --add-subgids "$start-$((start + 65535))" "$APP_USER"
  local dropin
  dropin=$SYSTEMD/user@$(app_uid).service.d
  if [[ ! -f $dropin/$APP_NAME.conf ]]; then
    install -d -m 755 "$dropin"
    {
      printf '# %s (ADR-0032 §3): its container limits need these controllers.\n[Service]\nDelegate=cpu memory pids\n' "$APP_NAME"
      production_unit_lines
    } >"$dropin/$APP_NAME.conf"
    systemctl daemon-reload
    systemctl try-restart "user@$(app_uid).service"
  fi
  loginctl enable-linger "$APP_USER"
  systemctl start "user@$(app_uid).service"
  for _ in $(seq 30); do [[ -S /run/user/$(app_uid)/bus ]] && return; sleep 1; done
  fail "No arrancó el systemd del usuario $APP_USER."
}

# data/ and backups/ 700 with their files 600; env 600 with the names of env.example (read on stdin): empty
# values are filled (a <random> one with a new secret, never shown), existing values are never touched; the ntfy
# topic in its own file (600), which the container does not get, taken from env if an older install left it there;
# with $1 no-topic (an installation that listens to nothing) no topic, and one an earlier run left goes. Run as the app's user:
# its home is its own (ADR-0032 §6).
fill_files() {
  local env=$HOME/env topic=$HOME/ntfy-topic name value
  umask 077
  install -d -m 700 "$HOME/data" "$HOME/backups"
  find -P "$HOME/data" "$HOME/backups" -type d -exec chmod 700 {} + -o -type f -exec chmod 600 {} +
  [[ -f $env ]] || : >"$env"
  while IFS='=' read -r name value; do
    [[ $name =~ ^[A-Z][A-Z0-9_]*$ ]] || continue
    grep -q "^$name=." "$env" && continue
    if [[ $value == "<random>" ]]; then
      sed -i "/^$name=\$/d" "$env"
      printf '%s=%s\n' "$name" "$(openssl rand -hex 32)" >>"$env"
    else
      grep -q "^$name=" "$env" || printf '%s=\n' "$name" >>"$env"
    fi
  done
  if [[ ${1:-} == no-topic ]]; then
    rm -f -- "$topic"
  elif ! grep -qx '[0-9a-f]\{32,64\}' "$topic" 2>/dev/null; then
    value=$(sed -n 's/^DEPLOY_NTFY_TOPIC=\([0-9a-f]\{32,64\}\)$/\1/p' "$env")
    printf '%s\n' "${value:-$(openssl rand -hex 32)}" >"$topic.new"
    mv -f "$topic.new" "$topic"
  fi
  sed -i '/^DEPLOY_NTFY_TOPIC=/d' "$env"
  chmod 600 "$env"
  [[ ! -f $topic ]] || chmod 600 "$topic"
}

# The socket's folder (ADR-0043 §3): /run/<app>-web, the app user's, group <app>-web, 2710 and setgid, so the socket
# the container creates there belongs to that group and the web server, its only member, can open it; nobody else can,
# and the group reaches nothing else of the app (its home stays 700). systemd-tmpfiles makes it again on each boot,
# before any user service. Caddy's user, the one its running process has, or the web server's of --sin-caddy, joins the group; the running Caddy only
# gets it once it starts again (install_caddy_site).
prepare_socket() {
  local user conf=$TMPFILES/$APP_WEB_GROUP.conf
  getent group "$APP_WEB_GROUP" >/dev/null || groupadd --system "$APP_WEB_GROUP"
  user=$(web_user) || exit 1
  drop_other_members "$user"
  if [[ -n $user && $user != root ]] && ! id -nG "$user" | tr ' ' '\n' | grep -qxF "$APP_WEB_GROUP"; then
    usermod -aG "$APP_WEB_GROUP" "$user"
    echo "$user ($(if other_web_server; then echo tu servidor web; else echo Caddy; fi)) quedó en el grupo $APP_WEB_GROUP: es lo único que le da, abrir $APP_SOCKET."
  fi
  printf '# %s (deploy/install-common.sh): the folder of its socket, which only the web server opens (ADR-0043 §3).\nd %s 2710 %s %s -\n' \
    "$APP_NAME" "$APP_SOCKET_DIR" "$APP_USER" "$APP_WEB_GROUP" >"$conf"
  systemd-tmpfiles --create "$conf"
}

prepare_files() {
  local topic=topic
  listens || topic=no-topic
  # shellcheck disable=SC2016 # expanded by that bash
  as_app bash -euo pipefail -c "$(declare -f fill_files); fill_files \"\$1\"" _ "$topic" <"$DEPLOY_DIR/env.example"
}

# <owner>/<repository> on GitHub, where the clone comes from.
repository_slug() {
  local slug
  slug=$(git -c safe.directory='*' -C "$DEPLOY_DIR" remote get-url origin | sed -E 's#^(https://github\.com/|git@github\.com:)##; s#\.git$##')
  [[ $slug =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ ]] || fail "El clon no viene de GitHub: no sé de dónde bajar la versión."
  echo "$slug"
}

# An image built on this machine has no signature to check again: root's note of its digest and the commit of its label
# say it is build-here.sh's (ADR-0032 §11). It stays: :main may be older, and the installer copies no database.
keep_built_image() {
  local commit label
  commit=$(built_commit "$1") ||
    fail "La imagen instalada ($1) tiene nombre local, pero no la construyó deploy/build-here.sh: no la uso. Poné una versión con sudo $DEPLOY_DIR/build-here.sh, o una firmada con switch.sh."
  label=$(as_app podman image inspect --format '{{index .Labels "org.opencontainers.image.revision"}}' "$1" 2>/dev/null) || true
  [[ $label == "$commit" ]] ||
    fail "Falta en la máquina la imagen de $commit, construida acá: volvé a construirla con sudo $DEPLOY_DIR/build-here.sh y corré de nuevo el instalador."
  IMAGE=$1
  echo "Sigue la versión que corre, construida en este servidor: $commit. La reemplaza sola la próxima versión más nueva que firme GitHub."
}

# The image of main (the tag :main, ADR-0041 §6) or of --commit, pinned by its digest (ADR-0032 §5). Before
# deploy.yml first moves :main, the image of the last commit of main. Without --commit, in one that does not follow
# main, the image that runs, its signature checked again. One built here stays (keep_built_image).
pull_image() {
  local slug image tag commit installed
  installed=$(installed_image)
  if [[ $installed == localhost/* ]]; then
    keep_built_image "$installed"
    return 0
  fi
  if ! follows_main && [[ -z $COMMIT && -n $installed ]]; then
    IMAGE=$installed
    [[ $IMAGE =~ ^ghcr\.io/[a-z0-9-]+/[a-z0-9._-]+@sha256:[0-9a-f]{64}$ ]] ||
      fail "La línea Image= de $(quadlet) no es una imagen fijada por digest: pasá --commit <commit>."
    commit=$(as_app podman image inspect --format '{{index .Labels "org.opencontainers.image.revision"}}' "$IMAGE")
    as_app "$DEPLOY_HOME/signature.sh" verify "$IMAGE" "$commit"
    echo "Sigue la versión que corre: $commit."
    return 0
  fi
  slug=$(repository_slug)
  image=ghcr.io/${slug,,}
  tag=$COMMIT
  if [[ -z $tag && $ENVIRONMENT == produccion ]]; then
    approved_image "$image"
    return 0
  fi
  if [[ -z $tag ]]; then
    tag=main
    as_app podman pull -q "$image:main" >/dev/null 2>&1 || tag=$(git ls-remote "https://github.com/$slug.git" refs/heads/main | cut -f1)
  fi
  as_app podman pull -q "$image:$tag" >/dev/null ||
    fail "No pude bajar $image:$tag: esperá que termine el workflow «Despliegue» y verificá que el paquete sea público (deploy/oracle/README.md, «Esperar la imagen»). No cambió nada de Caddy."
  IMAGE=$image@$(as_app podman image inspect --format '{{.Digest}}' "$image:$tag")
  commit=$tag
  [[ $tag != main ]] || commit=$(as_app podman image inspect --format '{{index .Labels "org.opencontainers.image.revision"}}' "$image:main")
  as_app "$DEPLOY_HOME/signature.sh" verify "$IMAGE" "$commit"
}

# Production's first version: the last one the owner approved.
approved_image() {
  local image=$1 commit
  as_app podman pull -q "$image:estable" >/dev/null 2>&1 ||
    fail "Todavía no hay una versión aprobada para producción: aprobala en GitHub (Actions → «Pasar a producción») y volvé a correr este comando, o pasá --commit <commit de main>."
  IMAGE=$image@$(as_app podman image inspect --format '{{.Digest}}' "$image:estable")
  commit=$(as_app podman image inspect --format '{{index .Labels "org.opencontainers.image.revision"}}' "$image:estable")
  as_app "$DEPLOY_HOME/signature.sh" verify "$IMAGE" "$commit"
  as_app "$DEPLOY_HOME/signature.sh" approval "$IMAGE" "$commit" >/dev/null
  echo "La versión aprobada para producción: $commit."
}

# The Quadlet carries the copies' names (ADR-0048 §2 capa 2), from --ambiente: BACKUP_APP, app.conf's APP_NAME (also
# in preproduction, whose copies are production's: ADR-0057 §2), and BACKUP_ENVIRONMENT; they win over env's, and the
# ones an earlier install left in env go once the Quadlet has them, so editing env never changes the environment
# (S7 SRV-1).
start_container() {
  local dir=$APP_HOME/.config/containers/systemd
  as_app install -d -m 700 "$APP_HOME/.config" "$APP_HOME/.config/containers" "$dir"
  HOSTS=$(site_addresses | tr -d " ") render app.container | write_as_app "$(quadlet)"
  # shellcheck disable=SC2016 # expanded by that sh
  as_app sh -c '[ ! -f "$1" ] || sed -i "/^BACKUP_APP=/d; /^BACKUP_ENVIRONMENT=/d" "$1"' _ "$APP_HOME/env"
  as_app systemctl --user daemon-reload
  as_app systemctl --user reset-failed "$APP_NAME.service" 2>/dev/null || true
  as_app systemctl --user restart "$APP_NAME.service"
  wait_health
}

# What a switch runs, in root's folder; also build-here.sh's step, so that an automatic deploy after it knows the images
# built here without running the installer again.
install_switch() {
  install -d -m 755 -o root -g root "$DEPLOY_HOME"
  install -m 755 -o root -g root "$DEPLOY_DIR/switch.sh" "$DEPLOY_DIR/signature.sh" "$DEPLOY_HOME/"
  install -m 644 -o root -g root "$DEPLOY_DIR/app.conf" "$DEPLOY_DIR/app-user.sh" "$DEPLOY_HOME/"
}

# The server's copies of switch.sh, signature.sh, ntfy-listen.sh (only if it listens; one an
# earlier run left goes), app.conf, app-user.sh and the environment file, if the clone has one
# (switch.sh takes the same names from them), root's and read-only for the user, in DEPLOY_HOME, outside the user's
# home; the folder an older install used inside it goes, and so does the script of
# the phone notices an older install sent (old_notices).
install_scripts() {
  install_switch
  # The clone that installed it (check_clone).
  printf '%s\n' "$DEPLOY_DIR" >"$DEPLOY_HOME/clone.new"
  chmod 644 "$DEPLOY_HOME/clone.new"
  mv -f -- "$DEPLOY_HOME/clone.new" "$DEPLOY_HOME/clone"
  if [[ -n $CLONE_ENVIRONMENT ]]; then
    install -m 644 -o root -g root "$CLONE_ENVIRONMENT_FILE" "$DEPLOY_HOME/ambiente"
  else
    rm -f -- "$DEPLOY_HOME/ambiente"
  fi
  if listens; then
    install -m 755 -o root -g root "$DEPLOY_DIR/ntfy-listen.sh" "$DEPLOY_HOME/"
  else
    rm -f -- "$DEPLOY_HOME/ntfy-listen.sh"
  fi
  rm -f -- "$DEPLOY_HOME/notice.sh"
  # Root's own files there, so root removes them; rm never follows a link, neither the folder nor inside it.
  rm -rf -- "$APP_HOME/deploy"
}

# The automatic deploy (ADR-0032 §4–5): the listener (one outgoing connection, no port) and the deploy service as
# units of the user, both enabled where main is followed (the deploy one runs once when the machine starts). In
# production only a notice starts it, and only an approval given after this moment changes the version (switch.sh). The sandboxing that needs
# user namespaces goes in a drop-in only if a test unit with it runs here (Ubuntu's AppArmor may forbid it).
install_deploy() {
  local units=$APP_HOME/.config/systemd/user unit
  # The listener's state folder exists before it starts: with ProtectHome=read-only it can only write there.
  as_app install -d -m 700 "$APP_HOME/.config/systemd" "$units" "$APP_HOME/.local" \
    "$APP_HOME/.local/state" "$APP_HOME/.local/state/$APP_NAME-listen"
  old_notices "$units"
  for unit in listen.service deploy.service; do
    render "$unit" | write_as_app "$units/$APP_NAME-$unit"
  done
  as_app grep -qx '[0-9a-f]\{32,64\}' "$APP_HOME/ntfy-topic" || fail "Falta el tema de ntfy en $APP_HOME/ntfy-topic."
  sandbox_listener "$units/$APP_NAME-listen.service.d"
  as_app systemctl --user daemon-reload
  if follows_main; then
    as_app systemctl --user enable "$APP_NAME-deploy.service"
  else
    as_app systemctl --user disable "$APP_NAME-deploy.service" >/dev/null 2>&1 || true
    as_app install -d -m 700 "$APP_HOME/.local/state/$APP_NAME-deploy"
    as_app test -f "$APP_HOME/.local/state/$APP_NAME-deploy/approved" ||
      date +%s | write_as_app "$APP_HOME/.local/state/$APP_NAME-deploy/approved"
  fi
  as_app systemctl --user enable "$APP_NAME-listen.service"
  as_app systemctl --user restart "$APP_NAME-listen.service"
  sleep 5
  if as_app systemctl --user is-active --quiet "$APP_NAME-listen.service"; then
    echo "Aviso de despliegue: escuchando ($APP_NAME-listen.service)."
  else
    echo "AVISO: el aviso de despliegue no quedó escuchando: sudo journalctl --user-unit $APP_NAME-listen -n 20"
  fi
}

# The units, the state and the folder of the phone notices an older install sent to the topic: gone, so the topic
# only carries deploys. Nothing to do on a machine that never had them.
old_notices() {
  local units=$1
  as_app systemctl --user disable --now "$APP_NAME-notice.path" "$APP_NAME-notice.service" >/dev/null 2>&1 || true
  as_app rm -rf -- "$units/$APP_NAME-notice.path" "$units/$APP_NAME-notice.service" \
    "$APP_HOME/.local/state/$APP_NAME-notice" "$APP_HOME/data/notices"
}

# No automatic deploy for one that listens to nothing: no listener and no deploy when the machine starts; what an
# earlier run left goes, by the app's user.
remove_deploy() {
  local units=$APP_HOME/.config/systemd/user
  as_app systemctl --user disable --now "$APP_NAME-listen.service" "$APP_NAME-deploy.service" >/dev/null 2>&1 || true
  as_app rm -rf -- "$units/$APP_NAME-listen.service" "$units/$APP_NAME-listen.service.d" \
    "$units/$APP_NAME-deploy.service" "$APP_HOME/.local/state/$APP_NAME-listen"
  as_app systemctl --user daemon-reload
  echo "Sin despliegue automático: cada versión se pone con sudo $DEPLOY_DIR/switch.sh --instalacion $APP_NAME <commit>."
}

deploy_units() {
  if listens; then install_deploy; else remove_deploy; fi
}

sandbox_listener() {
  local dropin=$1
  if as_app systemd-run --user --wait --quiet --collect -p PrivateTmp=yes -p ProtectSystem=strict \
    -p ProtectHome=read-only /bin/true 2>/dev/null; then
    as_app install -d -m 700 "$dropin"
    printf '%s\n' "# Added by install-common.sh: this machine allows user namespaces in user units." "[Service]" \
      "PrivateTmp=true" "ProtectSystem=strict" "ProtectHome=read-only" \
      "ReadWritePaths=%h/.local/state/$APP_NAME-listen" | write_as_app "$dropin/sandbox.conf"
  else
    as_app rm -rf "$dropin"
    echo "AVISO: esta máquina no deja aislar el aviso de despliegue con espacios de nombres; queda con el resto del aislamiento."
  fi
}

# Ubuntu's podman package also enables, through its user preset, a socket and an auto-update timer in every
# user's systemd: the app uses neither (ADR-0045 §1, §3). Only for its own user; missing units are fine.
quiet_user_podman() {
  local unit
  for unit in podman.socket podman-auto-update.timer; do
    as_app systemctl --user disable --now "$unit" >/dev/null 2>&1 || true
  done
}

# The app's own steps once it answers (app-setup.sh, if it exists), with its own options.
app_setup() {
  [[ ! -f $APP_SETUP ]] || "$APP_SETUP" start "${APP_ARGS[@]}"
}

# Security patches without automatic reboot (ADR-0043 §2): only checked, it is the machine's setting. And the
# memory the engine adds, to note as host.engineOverhead (ADR-0045 §1).
report_host() {
  local AUTO="" REBOOT="" overhead
  eval "$(apt-config shell AUTO APT::Periodic::Unattended-Upgrade REBOOT Unattended-Upgrade::Automatic-Reboot)"
  [[ $AUTO == 1 ]] || echo "AVISO: unattended-upgrades no está activo (ADR-0043 §2): sudo dpkg-reconfigure -plow unattended-upgrades"
  [[ ${REBOOT,,} != true ]] || echo "AVISO: unattended-upgrades reinicia la máquina solo; ADR-0043 §2 pide reiniciar a mano."
  if apt-config dump | grep '^Unattended-Upgrade::Allowed-Origins' | grep -q -- '-updates'; then
    echo "AVISO: unattended-upgrades instala más que los parches de seguridad (ADR-0043 §2)."
  fi
  overhead=$(ps -u "$APP_USER" -o rss=,comm= | awk '$2 ~ /^(conmon|slirp4netns|pasta|rootlessport|catatonit)/ { kb += $1 } END { printf "%d", kb / 1024 }')
  echo "host.engineOverhead = $overhead MB (conmon y red de Podman; anotalo, ADR-0045)"
}

source "$DEPLOY_DIR/install-caddy.sh"
source "$DEPLOY_DIR/install-room.sh"
source "$DEPLOY_DIR/install-web.sh"

main() {
  parse_args "$@"
  choose_environment
  say_installation
  preflight
  # A provider's own step (its firewall), once the options and the machine passed every check (S7 DEP-10).
  [[ -z ${PROVIDER_STEP:-} ]] || "$PROVIDER_STEP"
  write_clone_environment
  install_packages
  other_web_server || install_caddy
  install_cosign
  check_podman
  own_disk
  create_user
  quiet_user_podman
  prepare_socket
  prepare_files
  install_scripts
  pull_image
  start_container
  # Before the deploy listener: a notice it gets would restart the container under app_setup (DEP-13).
  app_setup
  deploy_units
  if other_web_server; then
    finish_without_caddy
    report_host
    say_web_server
    return 0
  fi
  install_caddy_site
  forget_other_web_server
  remember_old_address
  verify_site
  report_host
  echo "Listo: https://$DOMAIN"
}

# Sourced by its tests: only the functions.
[[ ${BASH_SOURCE[0]} != "$0" ]] || main "$@"
