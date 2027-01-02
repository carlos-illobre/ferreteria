#!/usr/bin/env bash
# Tests of several installations on one machine (ADR-0032 §12 and §13), for this app and another one (test-kit.sh): the
# whole installer, switch.sh and uninstall.sh of two clones, test's and production's, on a fake machine whose folders are
# under $FAKE and whose system commands note their calls. What each order leaves of the other installation is compared
# file by file, and no command names it. Also the room asked before installing, production's priority and disk, Caddy
# installed when it is missing, and the change of address. Run: bash deploy/several_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"
OLD=$(printf 'a%.0s' {1..40})
NEW=$(printf 'b%.0s' {1..40})

fake() {
  {
    echo '#!/usr/bin/env bash'
    # shellcheck disable=SC2016 # expanded by the fake
    [[ ${2:-} == quiet ]] || echo 'echo "${AS_APP:+[$AS_APP] }${0##*/} $*" >>"$FAKE/calls"'
    cat
  } >"$FAKE/bin/$1"
  chmod +x "$FAKE/bin/$1"
}

# A clone of the deploy folder under test whose absolute folders are under $FAKE and which does not ask to be root.
clone() {
  local copy=$FAKE/clones/$1/deploy file
  mkdir -p "$FAKE/clones/$1"
  mv "$(deploy_copy)" "$copy"
  rm -f "$copy/app-setup.sh"
  for file in "$copy"/*.sh; do
    sed -i -e "s#=/home/#=$FAKE/home/#; s#=/usr/local/lib/#=$FAKE/lib/#; s#=/run/#=$FAKE/run/#; s#=/etc/#=$FAKE/etc/#; s#=/var/lib\$#=$FAKE/disks#; s#=/usr/share/#=$FAKE/keys/#; s#^WEB_PROXY=.*#WEB_PROXY=/bin/sh#" \
      -e "s#== /etc/caddy#== $FAKE/etc/caddy#; s#\[\[ \$EUID -eq 0 \]\]#true#; s#/run/user/#$FAKE/user/#; s#=\\\\(/run/#=\\\\($FAKE/run/#" "$file"
  done
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\n[[ $1 != approval ]] || cat "$FAKE/approved"\n' >"$copy/signature.sh"
  echo "$copy"
}

machine() {
  FAKE=$(mktemp -d)
  export FAKE PATH=$FAKE/bin:$PATH HEALTH=$APP_HEALTH_PATH FIELD=$APP_VERSION_FIELD NEW OLD
  export FAKE_HEADERS=$APP_SECURITY_HEADERS
  mkdir -p "$FAKE"/{bin,home,lib,run,disks,users,groups,user,keys/keyrings,etc/caddy,etc/systemd/system,etc/tmpfiles.d,etc/apt/sources.list.d}
  printf 'other.test {\n}\n' >"$FAKE/etc/caddy/Caddyfile"
  fake caddy quiet <<<'exit 0'
  # The user that runs the command, by name: its home and its own commands.
  fake runuser quiet <<'E'
user=$2
while [[ $1 != -- ]]; do shift; done
shift
AS_APP=$user HOME=$FAKE/home/$user exec "$@"
E
  fake id quiet <<'E'
case $1 in
  -un) echo "${AS_APP:-root}" ;;
  -u) if [[ $# -eq 1 ]]; then if [[ -n ${AS_APP:-} ]]; then echo 1001; else echo 0; fi; else cat "$FAKE/users/$2"; fi ;;
  -nG) echo caddy ;;
  *) [[ -f $FAKE/users/$1 ]] ;;
esac
E
  fake useradd <<'E'
n=$(($(ls "$FAKE/users" | wc -l) + 900))
mkdir -p "$FAKE/user/$n"
python3 -c 'import socket, sys; socket.socket(socket.AF_UNIX).bind(sys.argv[1])' "$FAKE/user/$n/bus"
echo "$n" >"$FAKE/users/${*: -1}"
mkdir -p "$FAKE/home/${*: -1}"
E
  # shellcheck disable=SC2016 # expanded by the fakes
  {
    fake userdel <<<'rm -rf "${FAKE:?}/users/${2:?}" "${FAKE:?}/home/${2:?}"'
    fake groupadd <<<'echo >"$FAKE/groups/$2"'
    fake groupdel <<<'rm "${FAKE:?}/groups/${1:?}"'
    fake getent quiet <<<'[[ -f $FAKE/groups/$2 ]] && echo "$2:x:1500:$(cat "$FAKE/members" 2>/dev/null || echo caddy)"'
    fake systemd-escape quiet <<<'echo "$(basename "${*: -1}").mount"'
    fake fallocate <<<'[[ -s $3 ]] || echo "$2" >"$3"'
    fake ss quiet <<<'cat "$FAKE/listening" 2>/dev/null || true'
  }
  fake systemctl <<'E'
case "${AS_APP:-} $*" in
  *"show -p MainPID"*) echo 4242 ;;
  *" --user "*start*"$AS_APP.service")
    sed -n 's/^Image=.*@sha256:\(.\{40\}\).*/\1/p' "$HOME/.config/containers/systemd/$AS_APP.container" >"$FAKE/run/$AS_APP"
    ! grep -qxF "$(cat "$FAKE/run/$AS_APP")" "$FAKE/broken" 2>/dev/null || : >"$FAKE/run/$AS_APP" ;;
  *" --user stop"*) : >"$FAKE/run/$AS_APP" ;;
esac
E
  fake ps quiet <<'E'
case $* in *euid=*) echo 998 ;; *supgid=*) echo "998 1500" ;; *user:32=*) echo caddy ;; esac
E
  # What the image of a commit says: its digest is the commit and 24 zeros.
  fake podman <<'E'
last=${*: -1} tag=${*: -1}
case $1 in
  version) echo 4.9.3 ;;
  pull) [[ $tag != *:estable || -f $FAKE/approved ]] ;;
  image)
    tag=${tag##*:}
    [[ $tag != main && $tag != estable ]] || tag=$NEW
    if [[ $* == *Labels* ]]; then echo "${tag:0:40}"; else echo "sha256:${tag:0:40}$(printf '0%.0s' {1..24})"; fi ;;
esac
E
  fake curl quiet <<'E'
app="" head=""
while [[ $# -gt 1 ]]; do
  [[ $1 != --unix-socket ]] || { app=$(basename "$(dirname "$2")") && app=${app%-web}; }
  [[ $1 != -D ]] || head=yes
  shift
done
[[ -n $app && -z $head ]] || { printf '%s: x\n' $FAKE_HEADERS; exit 0; }
commit=$(cat "$FAKE/run/$app" 2>/dev/null)
[[ -n $commit ]] && printf '{"%s":"%s"}' "$FIELD" "$commit"
E
  for tool in chown loginctl usermod gpasswd systemd-tmpfiles systemd-run mkfs.ext4 mountpoint apt-get apt-config newuidmap slirp4netns; do fake "$tool" </dev/null; done
  fake sleep quiet </dev/null
  fake openssl quiet <<<'printf "%064d\n" 7'
  fake git quiet <<<'echo https://github.com/owner/repo.git'
  local install
  install=$(command -v install)
  fake install quiet <<E
args=()
while ((\$#)); do case \$1 in -o | -g) shift 2 ;; *) args+=("\$1") && shift ;; esac; done
exec $install "\${args[@]}"
E
  TEST=$(clone pruebas)
  PROD=$(clone produccion)
}

# The installer of a clone with those options; what it said, in $FAKE/said, and its exit status.
installer() {
  local status=0
  (cd / && MEMORY=${MEMORY:-4000} FREE=${FREE:-100} SIZE=${SIZE:-200} bash -euo pipefail -c '
    source "$1/install-common.sh"
    available_memory_mb() { echo "$MEMORY"; }
    disk_bytes() { if [[ $1 == avail ]]; then echo "${FREE}000000000"; else echo "${SIZE}000000000"; fi; }
    main "${@:2}"' _ "$@") >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}
order() {
  local status=0
  bash "$@" >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}
said() { grep -c -- "$1" "$FAKE/said" || true; }

# Everything of an installation, file by file, and the version that runs.
state() {
  { find "$FAKE/home/$1" "$FAKE/lib/$1-deploy" "$FAKE/etc/caddy/$1.caddy" "$FAKE/users/$1" "$FAKE/groups/$1-web" \
    "$FAKE/run/$1" "$FAKE/etc/tmpfiles.d/$1-web.conf" "$FAKE/etc/systemd/system/$1-web.socket" -type f -exec sha256sum {} + 2>/dev/null || true; } | sort -k2
}
# The commands since the calls were emptied that name test's installation or run as its user, and not production's.
of_test() { sed "s/$APP_NAME-produccion//g" "$FAKE/calls" | grep -cE "(^\[$APP_NAME\]|$APP_NAME([ .]|-web|-deploy|\$))" || true; }

both() {
  machine
  check "the test environment installs as always, and follows main" \
    "$(installer "$TEST" --domain pruebas.test --ambiente pruebas) $([[ -f $TEST/ambiente ]] && echo file) $(ls "$FAKE/home") $(grep -c "enable $APP_NAME-listen.service" "$FAKE/calls")" "0  $APP_NAME 1"
  echo note >"$FAKE/home/$APP_NAME/data/photo"
  state "$APP_NAME" >"$FAKE/before"
  : >"$FAKE/calls"
  check "ADR-0032 §12: production next to it, from its own clone" \
    "$(installer "$PROD" --domain produccion.test --ambiente produccion --commit "$OLD") $(cat "$PROD/ambiente")" "0 produccion"
}
untouched() {
  check "$1: nothing of the test installation changed, and no command names it" \
    "$(state "$APP_NAME" | diff - "$FAKE/before" >/dev/null && echo same) $(of_test)" "same 0"
}

test_production_lives_next_to_the_test_environment() {
  both
  local name=$APP_NAME-produccion quadlet
  untouched "installing production"
  quadlet=$FAKE/home/$name/.config/containers/systemd/$name.container
  check "its own user, container, socket, root's folder, site and environment; its copies keep the app's name" \
    "$([[ -f $FAKE/users/$name && -d $FAKE/lib/$name-deploy ]] && echo yes) $(grep -cxF -e "ContainerName=$name" -e "Volume=$FAKE/run/$name-web:/run/web" -e "Environment=BACKUP_APP=$APP_NAME" -e "Environment=BACKUP_ENVIRONMENT=produccion" "$quadlet") $(head -20 "$FAKE/etc/caddy/$name.caddy" | grep -cxF 'produccion.test {')" "yes 4 1"
  check "RNF-18: it runs the version it was given; it listens to its own notices, and no deploy starts with the machine" \
    "$(cat "$FAKE/run/$name") $(wc -c <"$FAKE/home/$name/ntfy-topic") $(grep -c "enable $name-listen.service" "$FAKE/calls") $(grep -c "enable $name-deploy.service" "$FAKE/calls" || true)" "$OLD 65 1 0"
  : >"$FAKE/calls"
  check "the installer again, without a version: it stays" \
    "$(installer "$PROD" --domain produccion.test --ambiente produccion) $(cat "$FAKE/run/$name") $(grep -c 'podman pull' "$FAKE/calls" || true)" "0 $OLD 0"
  untouched "installing it again"
}

test_changing_the_version_of_one_leaves_the_other() {
  both
  local name=$APP_NAME-produccion
  : >"$FAKE/calls"
  check "production's version, by hand" "$(order "$PROD/switch.sh" --instalacion "$name" "$NEW") $(cat "$FAKE/run/$name")" "0 $NEW"
  untouched "another version"
  rm "$FAKE/home/$name/.local/state/$name-deploy/last-switch"
  check "going back" "$(order "$PROD/switch.sh" --instalacion "$name" "$OLD") $(cat "$FAKE/run/$name")" "0 $OLD"
  untouched "going back"
  check "RF-CF-24: production's clone does not take test's name, nor an order without one" \
    "$(order "$PROD/switch.sh" --instalacion "$APP_NAME" "$NEW") $(order "$PROD/switch.sh" "$NEW") $(cat "$FAKE/run/$name")" "1 1 $OLD"
  state "$name" >"$FAKE/production"
  rm -f "$FAKE/home/$APP_NAME/.local/state/$APP_NAME-deploy/last-switch"
  check "RNF-18: a version of main reaches production by no way: nothing approved, it stays" "$(order "$PROD/switch.sh") $(cat "$FAKE/run/$name")" "0 $OLD"
  : >"$FAKE/calls"
  check "the test environment goes on by itself" "$(order "$TEST/switch.sh") $(cat "$FAKE/run/$APP_NAME")" "0 $NEW"
  check "  and production stays" "$(state "$name" | diff - "$FAKE/production" >/dev/null && echo same) $(grep -c "$name" "$FAKE/calls" || true)" "same 0"
}

test_removing_one_leaves_the_other() {
  both
  local name=$APP_NAME-produccion
  check "uninstall.sh asks for the name and says what it deletes, before anything" \
    "$(order "$PROD/uninstall.sh") $(order "$PROD/uninstall.sh" --instalacion "$APP_NAME" --borrar-datos) $(order "$PROD/uninstall.sh" --instalacion "$name") $(said 'sus fotos') $(cat "$FAKE/run/$name")" "1 1 1 1 $OLD"
  : >"$FAKE/calls"
  check "production out: nothing of it stays" \
    "$(order "$PROD/uninstall.sh" --instalacion "$name" --borrar-datos) $(find "$FAKE"/{home,lib,users,groups,disks,etc} -name "*$name*" | wc -l) $(grep -c "$name" "$FAKE/etc/caddy/Caddyfile" || true)" "0 0 0"
  untouched "removing production"
  check "  and again, nothing to do" "$(order "$PROD/uninstall.sh" --instalacion "$name" --borrar-datos)" 0
  both
  state "$name" >"$FAKE/production"
  check "test out: production stays as it was, with the other sites" \
    "$(order "$TEST/uninstall.sh" --instalacion "$APP_NAME" --borrar-datos) $(state "$name" | diff - "$FAKE/production" >/dev/null && echo same) $(grep -cxF -e 'other.test {' -e "import $FAKE/etc/caddy/$name.caddy" "$FAKE/etc/caddy/Caddyfile") $(ls "$FAKE/home")" "0 same 2 $name"
}

test_a_removal_caddy_refuses_changes_nothing() {
  both
  state "$APP_NAME-produccion" >"$FAKE/production"
  fake caddy quiet <<<'exit 1'
  check "the site goes back and the installation stays" \
    "$(order "$PROD/uninstall.sh" --instalacion "$APP_NAME-produccion" --borrar-datos) $(state "$APP_NAME-produccion" | diff - "$FAKE/production" >/dev/null && echo same)" "1 same"
}

test_a_second_installation_needs_its_own_clone_address_and_version() {
  machine
  installer "$TEST" --domain pruebas.test --ambiente pruebas >/dev/null
  check "test's own clone: it stops" "$(installer "$TEST" --domain produccion.test --ambiente produccion --commit "$OLD") $(said 'otro clon')" "1 1"
  check "test's address: it stops" "$(installer "$PROD" --domain pruebas.test --ambiente produccion --commit "$OLD") $(said 'otra instalación de esta máquina')" "1 1"
  check "nothing was made" "$(ls "$FAKE/home") $([[ -e $PROD/ambiente ]] && echo file)" "$APP_NAME "
  check "preproduction without a version: it stops" \
    "$(installer "$PROD" --domain pre.test --ambiente preproduccion) $(said 'pide --commit') $(ls "$FAKE/home")" "1 1 $APP_NAME"
  check "production without a version and none approved: it says where to approve one" \
    "$(installer "$PROD" --domain produccion.test --ambiente produccion) $(said 'Pasar a producción')" "1 1"
  echo 5000 >"$FAKE/approved"
  check "  and once approved, the same command installs that one" \
    "$(installer "$PROD" --domain produccion.test --ambiente produccion) $(cat "$FAKE/run/$APP_NAME-produccion")" "0 $NEW"
}

test_a_production_with_the_plain_name_keeps_it() {
  machine
  installer "$TEST" --domain p.test --ambiente pruebas >/dev/null
  sed -i 's/^Environment=BACKUP_ENVIRONMENT=.*/Environment=BACKUP_ENVIRONMENT=produccion/' "$FAKE/home/$APP_NAME/.config/containers/systemd/$APP_NAME.container"
  check "one installed before production had its own name is still that one" \
    "$(installer "$TEST" --domain p.test --ambiente produccion) $(ls "$FAKE/home") $(grep -c "disable $APP_NAME-deploy.service" "$FAKE/calls")" "0 $APP_NAME 1"
}

test_there_must_be_room_for_both() {
  machine
  installer "$TEST" --domain pruebas.test --ambiente pruebas >/dev/null
  local own=(--domain produccion.test --ambiente produccion --commit "$OLD") need=$((768 * 2 + 512))
  check "memory for what both may use and the system: one MB less stops, with the numbers" \
    "$(MEMORY=$((need - 1)) installer "$PROD" "${own[@]}") $(said "hay $((need - 1)) MB libres y hacen falta $need")" "1 1"
  check "disk: production's 15 GB and a tenth of the machine's free" \
    "$(SIZE=200 FREE=34 installer "$PROD" "${own[@]}") $(said 'hay 34 GB libres y hacen falta 35')" "1 1"
  check "  never less than 5 GB free" "$(SIZE=40 FREE=19 installer "$PROD" "${own[@]}") $(said 'hacen falta 20')" "1 1"
  check "nothing was made" "$(ls "$FAKE/home") $(ls "$FAKE/disks")" "$APP_NAME "
  check "with room for both it goes on" "$(MEMORY=$need SIZE=200 FREE=35 installer "$PROD" "${own[@]}")" 0
  check "one that is there is not asked again" "$(MEMORY=1 FREE=0 installer "$PROD" --domain produccion.test --ambiente produccion)" 0
}

test_production_goes_first() {
  both
  local name=$APP_NAME-produccion uid
  uid=$(cat "$FAKE/users/$name")
  check "processor: ten times the weight of the others; memory: the last to go; it waits for its disk" \
    "$(grep -hE '^(CPUWeight|OOMScoreAdjust|RequiresMountsFor)=' "$FAKE/etc/systemd/system/user"*"$uid"*.d/*.conf | sort | tr '\n' ' ')" \
    "CPUWeight=1000 OOMScoreAdjust=-500 RequiresMountsFor=$FAKE/home/$name "
  check "a disk of its own, taken whole before its user is made, mounted as its home" \
    "$(cat "$FAKE/disks/$name-disk.img") $(grep -oE '(mkfs.ext4|useradd)' "$FAKE/calls" | tr '\n' ' ')$(grep -cxF -e "What=$FAKE/disks/$name-disk.img" -e "Where=$FAKE/home/$name" "$FAKE/etc/systemd/system/$name.mount")" "15GB mkfs.ext4 useradd 2"
  check "the test one has none of it" "$(grep -rlE 'CPUWeight|OOMScore' "$FAKE/etc/systemd/system" | grep -vc "$uid" || true)" 0
  machine
  check "production alone on its machine: the whole disk is its" \
    "$(installer "$PROD" --domain produccion.test --ambiente produccion --commit "$OLD") $(ls "$FAKE/disks")" "0 "
}

# With the real fallocate and mkfs.ext4, on a small disk: making the file system must not give its blocks back.
test_productions_disk_is_really_taken() {
  local real_path=$PATH:/usr/sbin:/sbin out status=0
  machine
  rm "$FAKE/bin/fallocate" "$FAKE/bin/mkfs.ext4"
  installer "$TEST" --domain pruebas.test --ambiente pruebas >/dev/null
  PATH=$FAKE/bin:$real_path
  # shellcheck disable=SC2016 # the script's own text
  sed -i 's/fallocate -l "${PRODUCTION_DISK_GB}GB"/fallocate -l 64MB/' "$PROD/install-room.sh"
  installer "$PROD" --domain produccion.test --ambiente produccion --commit "$OLD" >/dev/null
  out=$FAKE/disks/$APP_NAME-produccion-disk.img
  check "every block of its 64 MB is the file's, and it is a file system" \
    "$(stat -c %s "$out") $(($(stat -c '%b * 512 >= %s' "$out"))) $(od -An -tx2 -j1080 -N2 "$out" | tr -d ' ')" "64000000 1 ef53"
  fallocate --punch-hole -o 30000000 -l 20000000 "$out"
  check "  given up afterwards (fstrim -a), the installer takes them again" \
    "$(($(stat -c '%b * 512 >= %s' "$out"))) $(installer "$PROD" --domain produccion.test --ambiente produccion) $(($(stat -c '%b * 512 >= %s' "$out")))" "0 0 1"
  machine
  installer "$TEST" --domain pruebas.test --ambiente pruebas >/dev/null
  # A machine that says yes and takes nothing.
  # shellcheck disable=SC2016 # expanded by the fake
  fake fallocate <<<'truncate -s 64MB "$3"'
  installer "$PROD" --domain produccion.test --ambiente produccion --commit "$OLD" >/dev/null || status=$?
  check "a disk that is not really taken stops, and says so, before the user is made" \
    "$(said 'no quedó reservado entero') $(ls "$FAKE/home") $([[ -e $FAKE/disks/$APP_NAME-produccion-disk.img ]] && echo disk)" "1 $APP_NAME "
}

test_caddy_is_installed_when_missing() {
  machine
  rm "$FAKE/bin/caddy"
  # Only what the fakes give: the machine running the tests may have a Caddy.
  local tool
  mkdir "$FAKE/tools"
  for tool in bash awk basename cat cp cut date df dirname env find flock grep head ls mkdir mktemp mv python3 readlink realpath rm rmdir sed seq sh sha256sum sort stat tail touch tr uname wc chmod tee; do
    ln -s "$(PATH=/usr/bin:/bin command -v "$tool")" "$FAKE/tools/$tool"
  done
  local own=(--domain produccion.test --ambiente produccion --commit "$OLD") PATH=$FAKE/bin:$FAKE/tools
  rm "$FAKE/etc/caddy/Caddyfile"
  echo "LISTEN 0 511 *:80" >"$FAKE/listening"
  check "another program on 80 or 443: it stops before anything" "$(installer "$PROD" "${own[@]}") $(said 'otro programa usa') $(ls "$FAKE/home")" "1 1 "
  rm "$FAKE/listening"
  fake curl quiet <<'E'
[[ $* != *gpg.key* ]] || { while [[ $1 != -o ]]; do shift; done; echo key >"$2"; }
E
  # shellcheck disable=SC2016 # expanded by the fake
  fake gpg quiet <<<'printf "pub:x\nfpr:::::::::%s:\nsub:x\nfpr:::::::::OTHER:\n" "$(cat "$FAKE/key")"'
  echo WRONG >"$FAKE/key"
  check "a key that is not Caddy's: nothing installed" "$(installer "$PROD" "${own[@]}") $(said 'no es la esperada') $(grep -c 'install -y -qq caddy' "$FAKE/calls" || true)" "1 1 0"
  echo 65760C51EDEA2017CEA2CA15155B6D79CA56EA34 >"$FAKE/key"
  fake apt-get <<'E'
[[ $* != *"-qq caddy" ]] || { echo >"$FAKE/etc/caddy/Caddyfile"; printf '#!/usr/bin/env bash\n' >"$FAKE/bin/caddy"; chmod +x "$FAKE/bin/caddy"; }
E
  installer "$PROD" "${own[@]}" >/dev/null
  check "its own repository, signed with its key, and started" \
    "$(grep -c "^deb \[signed-by=$FAKE/keys/keyrings/" "$FAKE/etc/apt/sources.list.d/caddy-stable.list") $(grep -c 'systemctl enable --quiet --now caddy' "$FAKE/calls") $(said 'No hay Caddy: lo instalo')" "1 1 1"
}

# The addresses of production's site, in one line.
addresses() { grep -hE '^[a-z].* \{$' "$FAKE/etc/caddy/$APP_NAME-produccion.caddy" | tr '\n' ' '; }

test_changing_the_address() {
  both
  local same=(--ambiente produccion)
  check "ADR-0032 §13: another address without saying so stops, and says how" \
    "$(installer "$PROD" "${same[@]}" --domain nueva.test) $(said -- '--domain-viejo produccion.test') $(addresses)" "1 1 produccion.test { "
  check "with the one before, both open the app" \
    "$(installer "$PROD" "${same[@]}" --domain nueva.test --domain-viejo produccion.test) $(addresses)" "0 nueva.test, produccion.test { "
  check "the installer again keeps it" "$(installer "$PROD" "${same[@]}" --domain nueva.test) $(addresses)" "0 nueva.test, produccion.test { "
  check "then the old one only says where it is now" \
    "$(installer "$PROD" "${same[@]}" --domain nueva.test --viejo redirige) $(addresses) $(grep -c 'redir https://nueva.test{uri}' "$FAKE/etc/caddy/$APP_NAME-produccion.caddy") $(grep -c '@[A-Z_]*@ {\|@DOMAIN@' "$FAKE/etc/caddy/$APP_NAME-produccion.caddy" || true)" \
    "0 nueva.test { produccion.test {  1 0"
  check "the old one is still taken on this machine" "$(installer "$TEST" --ambiente pruebas --domain pruebas.test --domain-viejo produccion.test) $(said 'otra instalación')" "1 1"
  check "ninguno lets it go" "$(installer "$PROD" "${same[@]}" --domain nueva.test --domain-viejo ninguno) $(addresses) $([[ -e $FAKE/lib/$APP_NAME-produccion-deploy/old-domain ]] && echo kept)" "0 nueva.test {  "
  check "refused: the same twice, a mode without an address, a mode that is none" \
    "$(installer "$PROD" "${same[@]}" --domain nueva.test --domain-viejo nueva.test) $(installer "$PROD" "${same[@]}" --domain nueva.test --viejo redirige) $(installer "$PROD" "${same[@]}" --domain nueva.test --viejo x)" "1 1 1"
  untouched "changing the address"
}

# The installation without Caddy: test's, on a machine that has none and whose web server runs as www-data.
without_caddy() {
  machine
  rm "$FAKE/bin/caddy" "$FAKE/etc/caddy/Caddyfile"
  echo 33 >"$FAKE/users/www-data"
  # Only what the fakes and these tools give: the machine running the tests may have a Caddy.
  local tool
  mkdir "$FAKE/tools"
  for tool in bash awk basename cat cp cut date df diff dirname env find flock grep head ls mkdir mktemp mv python3 readlink realpath rm rmdir sed seq sh sha256sum sort stat tail test touch tr uname wc chmod tee; do
    ln -s "$(PATH=/usr/bin:/bin type -P "$tool")" "$FAKE/tools/$tool"
  done
  PATH=$FAKE/bin:$FAKE/tools
  # nginx is there.
  printf 'LISTEN 0 511 *:80\n' >"$FAKE/web"
  # shellcheck disable=SC2016 # expanded by the fake
  fake ss quiet <<<'case $* in *":80 "*) cat "$FAKE/web" ;; *) cat "$FAKE/listening" 2>/dev/null || true ;; esac'
}

test_without_caddy_the_web_server_opens_the_socket() {
  without_caddy
  local own=(--domain pruebas.test --ambiente pruebas) quadlet
  check "ADR-0068 §7: with another web server on 80, and Caddy not left out, it stops as always" \
    "$(installer "$TEST" "${own[@]}") $(said 'otro programa usa') $(ls "$FAKE/home")" "1 1 "
  check "left out, it installs the app and no Caddy" \
    "$(installer "$TEST" "${own[@]}" --sin-caddy www-data) $(grep -cE '(systemctl|apt-get) .*caddy' "$FAKE/calls" || true) $(cat "$FAKE/run/$APP_NAME") $(cat "$FAKE/lib/$APP_NAME-deploy/web-server")" \
    "0 0 $NEW www-data pruebas.test"
  check "  the web server's user opens the socket, and it says what is left to do" \
    "$(grep -c "usermod -aG $APP_NAME-web www-data" "$FAKE/calls") $(said "pasar todo a http://unix:$FAKE/run/$APP_NAME-web/http.sock;") $(said 'Listo: https')" "1 1 0"
  quadlet=$FAKE/home/$APP_NAME/.config/containers/systemd/$APP_NAME.container
  check "ADR-0068 §5: only its address opens the app; no port is published" \
    "$(grep -c '^Environment=SITE_HOSTS=pruebas.test$' "$quadlet") $(grep -c PublishPort "$quadlet" || true) $(find "$FAKE/etc/systemd/system" -name '*-web.*' | wc -l)" "1 0 0"
  check "the installer again keeps it, without saying it" \
    "$(installer "$TEST" "${own[@]}") $(cat "$FAKE/lib/$APP_NAME-deploy/web-server")" "0 www-data pruebas.test"
  check "another address without saying so stops here too" \
    "$(installer "$TEST" --domain otra.test --ambiente pruebas) $(said -- '--domain-viejo pruebas.test')" "1 1"
  check "  with the one before, both open the app" \
    "$(installer "$TEST" --domain otra.test --domain-viejo pruebas.test --ambiente pruebas) $(grep -c '^Environment=SITE_HOSTS=otra.test,pruebas.test$' "$quadlet")" "0 1"
  check "  the page of the old one is the web server's: it says so and stops" \
    "$(installer "$TEST" --domain otra.test --viejo redirige --ambiente pruebas) $(said 'la pone tu servidor web')" "1 1"
  check "both are taken on this machine" \
    "$(for domain in otra pruebas; do installer "$PROD" --domain "$domain.test" --ambiente produccion --commit "$OLD" --sin-caddy www-data; done | tr '\n' ' ')$(said 'otra instalación')" "1 1 1"
}

test_without_caddy_by_a_local_port() {
  without_caddy
  local name=$APP_NAME-produccion test=(--domain pruebas.test --ambiente pruebas) units=$FAKE/etc/systemd/system
  local prod=(--domain produccion.test --ambiente produccion --commit "$OLD")
  check "a port: passed on to the socket, and only on this machine" \
    "$(installer "$TEST" "${test[@]}" --sin-caddy 8081) $(grep '^Listen' "$units/$APP_NAME-web.socket") $(grep -cE "^ExecStart=.*/systemd-socket-proxyd .* $FAKE/run/$APP_NAME-web/http.sock$|^User=$APP_NAME$|^Requires=$APP_NAME-web.socket$" "$units/$APP_NAME-web.service")" \
    "0 ListenStream=127.0.0.1:8081 3"
  check "  it starts with the machine, no template is left to fill, and it warns who may open it" \
    "$(grep -c "systemctl enable --quiet $APP_NAME-web.socket" "$FAKE/calls") $(grep -c '@[A-Z]*@' "$units/$APP_NAME-web.socket" "$units/$APP_NAME-web.service" | grep -vc ':0') $(said 'cualquier programa de esta máquina')" "1 0 1"
  check "its own port again is no clash" "$(echo LISTEN >"$FAKE/listening"; installer "$TEST" "${test[@]}")" 0
  check "RNF-34: another installation does not take it, nor one some program uses" \
    "$(installer "$PROD" "${prod[@]}" --sin-caddy 8081) $(said 'ya es de otra instalación') $(installer "$PROD" "${prod[@]}" --sin-caddy 8082) $(said 'ya lo usa otro programa') $(ls "$FAKE/home")" "1 1 1 1 $APP_NAME"
  rm "$FAKE/listening"
  state "$APP_NAME" >"$FAKE/before"
  : >"$FAKE/calls"
  check "each with its own" "$(installer "$PROD" "${prod[@]}" --sin-caddy 8082) $(cat "$FAKE/run/$name")" "0 $OLD"
  check "  another version, and back" \
    "$(order "$PROD/switch.sh" --instalacion "$name" "$NEW") $(cat "$FAKE/run/$name") $(rm "$FAKE/home/$name/.local/state/$name-deploy/last-switch"; order "$PROD/switch.sh" --instalacion "$name" "$OLD") $(cat "$FAKE/run/$name")" "0 $NEW 0 $OLD"
  check "  and out, with its port" \
    "$(order "$PROD/uninstall.sh" --instalacion "$name" --borrar-datos) $(find "$FAKE"/{home,lib,users,groups,disks,etc} -name "*$name*" | wc -l) $(grep -c "disable --quiet --now $name-web.socket" "$FAKE/calls")" "0 0 1"
  untouched "all of it"
  check "from a port to the socket: the port goes" \
    "$(installer "$TEST" "${test[@]}" --sin-caddy www-data) $(find "$units" -name '*-web.*' | wc -l) $(cat "$FAKE/lib/$APP_NAME-deploy/web-server")" "0 0 www-data pruebas.test"
}

test_leaving_caddy_and_coming_back() {
  both
  echo 33 >"$FAKE/users/www-data"
  local name=$APP_NAME-produccion same=(--domain produccion.test --ambiente produccion)
  : >"$FAKE/calls"
  check "ADR-0068 §7: production leaves Caddy: its site goes, and Caddy no longer opens its socket" \
    "$(installer "$PROD" "${same[@]}" --sin-caddy www-data) $(find "$FAKE/etc/caddy" -name "$name*" | wc -l) $(grep -c "$name" "$FAKE/etc/caddy/Caddyfile" || true) $(grep -c "gpasswd -d caddy $name-web" "$FAKE/calls")" "0 0 0 1"
  check "  only once the new path answers, and Caddy reloaded without it" \
    "$(grep -nE "(reload caddy|gpasswd -d caddy $name-web)$" "$FAKE/calls" | sed -E 's/.*(reload|gpasswd).*/\1/' | tr '\n' ' ')" "reload gpasswd "
  untouched "leaving Caddy"
  echo www-data >"$FAKE/members"
  check "  coming back, a site that fails leaves the web server of before in, and noted" \
    "$(FAKE_HEADERS=x-other installer "$PROD" "${same[@]}" --sin-caddy no) $(grep -c "gpasswd -d www-data" "$FAKE/calls" || true) $(cut -d' ' -f1 "$FAKE/lib/$name-deploy/web-server")" "1 0 www-data"
  check "  and comes back" \
    "$(installer "$PROD" "${same[@]}" --sin-caddy no) $(grep -c "$name.caddy" "$FAKE/etc/caddy/Caddyfile") $([[ -e $FAKE/lib/$name-deploy/web-server ]] && echo kept) $(said 'Listo: https://produccion.test')" "0 1  1"
  check "  then the one of before no longer opens the socket" "$(grep -c "gpasswd -d www-data $name-web" "$FAKE/calls")" 1
  untouched "coming back"
}

test_a_change_of_web_server_that_fails_changes_nothing() {
  both
  echo 33 >"$FAKE/users/www-data"
  local name=$APP_NAME-produccion same=(--domain produccion.test --ambiente produccion) units=$FAKE/etc/systemd/system how
  for how in www-data 8082; do
    : >"$FAKE/calls"
    check "ADR-0068 §7: to $how, with a version from before the headers: Caddy still opens the socket and serves its site" \
      "$(FAKE_HEADERS=x-other installer "$PROD" "${same[@]}" --sin-caddy "$how") $(grep -c 'gpasswd -d caddy' "$FAKE/calls" || true) $(grep -c "$name.caddy" "$FAKE/etc/caddy/Caddyfile") $(grep -c 'caddy$' "$FAKE/calls" || true) $([[ -e $FAKE/lib/$name-deploy/web-server ]] && echo noted)" "1 0 1 0 "
    check "  and nothing of the new path stays" \
      "$(grep -c "usermod -aG $name-web www-data" "$FAKE/calls" || true) $(grep -c "gpasswd -d www-data $name-web" "$FAKE/calls" || true) $(find "$units" -name '*-web.*' | wc -l)" "$([[ $how == 8082 ]] && echo 0 0 || echo 1 1) 0"
  done
  fake caddy quiet <<<'exit 1'
  check "the same if Caddy refuses to let its site go" \
    "$(installer "$PROD" "${same[@]}" --sin-caddy www-data) $(grep -c 'gpasswd -d caddy' "$FAKE/calls" || true) $(grep -c "$name.caddy" "$FAKE/etc/caddy/Caddyfile")" "1 0 1"
  fake caddy quiet <<<'exit 0'
  installer "$PROD" "${same[@]}" --sin-caddy 8082 >/dev/null
  check "from one port to another: the one of before goes on" \
    "$(FAKE_HEADERS=x-other installer "$PROD" "${same[@]}" --sin-caddy 8083) $(grep '^Listen' "$units/$name-web.socket") $(cut -d' ' -f1 "$FAKE/lib/$name-deploy/web-server") $(tail -1 <(grep "web.socket" "$FAKE/calls"))" \
    "1 ListenStream=127.0.0.1:8082 8082 systemctl restart $name-web.socket"
  check "from a port to the socket: the port goes on" \
    "$(FAKE_HEADERS=x-other installer "$PROD" "${same[@]}" --sin-caddy www-data) $(grep '^Listen' "$units/$name-web.socket")" "1 ListenStream=127.0.0.1:8082"
}

test_what_sin_caddy_refuses() {
  without_caddy
  local own=(--domain pruebas.test --ambiente pruebas) how
  for how in nadie 80 99999 08081 "www-data;x" ../x; do
    check "--sin-caddy $how stops before anything" "$(installer "$TEST" "${own[@]}" --sin-caddy "$how") $(said 'No cambió nada') $(ls "$FAKE/home")" "1 1 "
  done
  check "a version from before the app sent its headers is not left open" \
    "$(FAKE_HEADERS=x-other installer "$TEST" "${own[@]}" --sin-caddy www-data) $(said 'Poné una más nueva') $([[ -e $FAKE/lib/$APP_NAME-deploy/web-server ]] && echo noted)" "1 1 "
}

# A cut (Ctrl+C, the SSH session that ends) right when a site goes or comes: caddy's own check sends it to the installer.
test_a_cut_while_the_site_changes_leaves_a_path() {
  local name=$APP_NAME-produccion same=(--domain produccion.test --ambiente produccion) signal
  for signal in INT TERM HUP; do
    both
    echo 33 >"$FAKE/users/www-data"
    fake caddy quiet <<<"[[ \$1 != validate ]] || kill -$signal \$PPID"
    check "ADR-0068 §7: $signal while Caddy's site goes: the step ends, and the new path stays" \
      "$(installer "$PROD" "${same[@]}" --sin-caddy 8082) $(grep -c "$name.caddy" "$FAKE/etc/caddy/Caddyfile" || true) $(find "$FAKE/etc/systemd/system" -name '*-web.*' | wc -l) $(cut -d' ' -f1 "$FAKE/lib/$name-deploy/web-server")" "0 0 2 8082"
    check "  and while it comes back, Caddy's" \
      "$(installer "$PROD" "${same[@]}" --sin-caddy no) $(grep -c "$name.caddy" "$FAKE/etc/caddy/Caddyfile") $(find "$FAKE/etc/systemd/system" -name '*-web.*' | wc -l)" "0 1 0"
    fake caddy quiet <<<'exit 0'
    fake systemctl <<<"[[ \$* != *'show -p MainPID'* ]] || echo 4242; [[ \$* != *'disable --quiet --now $name-web.socket' ]] || kill -$signal \$PPID"
    check "  and while a new path that failed is undone, nothing of it stays" \
      "$(FAKE_HEADERS=x-other installer "$PROD" "${same[@]}" --sin-caddy 8082) $(find "$FAKE/etc/systemd/system" -name '*-web.*' | wc -l) $(grep -c "$name.caddy" "$FAKE/etc/caddy/Caddyfile")" "1 0 1"
  done
}

run_tests several_test.sh
