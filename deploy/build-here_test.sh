#!/usr/bin/env bash
# Tests of deploy/build-here.sh (ADR-0032 §11) with the real switch.sh, git and SQLite and fakes for the rest, for this
# app and another one (test-kit.sh). GitHub is a repository in $FAKE/github whose main has a first version, a branch with
# a commit of its own and its merge; the clone has other files than main. The fake podman «builds» by noting its
# arguments and what the source folder has; the digest of a commit's image is the commit and 24 zeros, and the instance
# «runs» the commit of the Quadlet's Image= line, unless that commit is in broken. Run: bash deploy/build-here_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"
ZEROS=$(printf '0%.0s' {1..24})
SIGNED=ghcr.io/owner/tienda-web

github() {
  local repo=$FAKE/github git=(git -C "$FAKE/github" -c user.name=x -c user.email=x@example.test)
  export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
  # Only for the app's user (runuser): root reads the clone's origin as it is.
  git config --file "$FAKE/gitconfig" "url.file://$repo.insteadOf" https://github.com/Owner/Tienda-Web.git
  git init -q -b main "$repo"
  "${git[@]}" config uploadpack.allowFilter true
  "${git[@]}" config uploadpack.allowAnySHA1InWant true
  mkdir "$repo/deploy"
  echo "FROM scratch" >"$repo/deploy/Dockerfile"
  "${git[@]}" add .
  "${git[@]}" commit -q -m first
  FIRST=$("${git[@]}" rev-parse HEAD)
  "${git[@]}" checkout -q -b side
  echo from-main >"$repo/app.txt"
  "${git[@]}" add .
  "${git[@]}" commit -q -m side
  SIDE=$("${git[@]}" rev-parse HEAD)
  "${git[@]}" checkout -q main
  "${git[@]}" merge -q --no-ff -m "$(printf 'Título \033[31mrojo')" side
  LAST=$("${git[@]}" rev-parse HEAD)
}

fakes() {
  mkdir -p "$FAKE/bin"
  cat >"$FAKE/bin/id" <<'E'
#!/usr/bin/env bash
if [[ $1 != -un ]]; then echo 1001; elif [[ -n ${AS_APP:-} ]]; then echo "$FAKE_APP"; else echo root; fi
E
  cat >"$FAKE/bin/runuser" <<'E'
#!/usr/bin/env bash
while [[ $1 != -- ]]; do shift; done
shift
AS_APP=yes HOME=$FAKE_HOME GIT_CONFIG_GLOBAL=$FAKE/gitconfig exec "$@"
E
  cat >"$FAKE/bin/systemctl" <<'E'
#!/usr/bin/env bash
echo "systemctl $*" >>"$FAKE/calls"
case $* in
  *"stop $FAKE_APP-build.service") [[ ! -f $FAKE/unit ]] || kill "$(cat "$FAKE/unit")" ;;
  *restart* | *" start "*) sed -n 's/^Image=.*@sha256:\(.\{40\}\).*/\1/p' "$FAKE_QUADLET" >"$FAKE/running" ;;
  *" stop "*) : >"$FAKE/running" ;;
esac
exit 0
E
  cat >"$FAKE/bin/systemd-run" <<'E'
#!/usr/bin/env bash
echo "systemd-run $*" >>"$FAKE/calls"
while [[ $1 != podman ]]; do shift; done
exec "$@"
E
  cat >"$FAKE/bin/podman" <<'E'
#!/usr/bin/env bash
echo "podman $*" >>"$FAKE/calls"
[[ $1 != --root ]] || { store=$2 && shift 4; }
last=${*: -1:1}
case $1 in
  build)
    echo "[1/2] STEP 1/3: FROM x"
    mkdir -p "$store" && cat "$last/app.txt" >"$FAKE/built-from" 2>&1
    [[ ! -f $FAKE/slow ]] || { echo $$ >"$FAKE/unit"; exec sleep 60; }
    [[ ! -f $FAKE/meanwhile ]] || sed -i "s#^Image=.*#Image=$(cat "$FAKE/meanwhile")#" "$FAKE_QUADLET"
    [[ ! -f $FAKE/build-fails ]] || { echo "pnpm: broken"; exit 1; }
    ;;
  save) echo "$last" ;;
  load) sed 's/.*://' >>"$FAKE/loaded" ;;
  unshare) shift && exec "$@" ;;
  rmi)
    [[ ! -f $FAKE/loaded ]] || sed -i "/^${last#*:}$/d" "$FAKE/loaded" ;;
  images) [[ $last != localhost/* || ! -f $FAKE/loaded ]] || sed "s/.*/sha256:&$ZEROS/" "$FAKE/loaded" ;;
  image) if [[ $* == *Labels* ]]; then echo "${last##*:}"; else echo "sha256:${last##*:}$ZEROS"; fi ;;
esac
E
  cat >"$FAKE/bin/curl" <<'E'
#!/usr/bin/env bash
[[ $* == *"--unix-socket /run/$FAKE_APP-web/http.sock http://localhost$FAKE_HEALTH" ]] || exit 22
running=$(cat "$FAKE/running")
[[ -n $running ]] && ! grep -qx "$running" "$FAKE/broken" 2>/dev/null || exit 22
printf '{"%s":"%s"}' "$FAKE_FIELD" "$running"
E
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\nprintf "Avail\\n%%s\\n" "$(cat "$FAKE/free" 2>/dev/null || echo 99000000000)"\n' >"$FAKE/bin/df"
  printf '#!/usr/bin/env bash\n' >"$FAKE/bin/sleep"
  # CI runs this unprivileged: there install's owner flags (always root) are dropped.
  cat >"$FAKE/bin/install" <<E
#!/usr/bin/env bash
args=()
while ((\$#)); do
  case \$1 in
    -o | -g) shift 2 ;;
    *) args+=("\$1"); shift ;;
  esac
done
exec $(command -v install) "\${args[@]}"
E
  chmod +x "$FAKE/bin/"*
  # A build that takes long sleeps for real.
  sed -i "s#exec sleep#exec $(command -v sleep)#" "$FAKE/bin/podman"
}

# The app installed on the signed image of the first version, from a clone with files main does not have; $1 its
# environment.
setup() {
  local dir
  FAKE=$(mktemp -d)
  export FAKE ZEROS FAKE_HOME=$FAKE/home FAKE_APP=$APP_NAME${1:+-$1} FAKE_HEALTH=$APP_HEALTH_PATH FAKE_FIELD=$APP_VERSION_FIELD
  github
  fakes
  dir=$FAKE_HOME/.config/containers/systemd
  export FAKE_QUADLET=$dir/$FAKE_APP.container
  mkdir -p "$dir" "$FAKE/root" "$(dirname "$FAKE_HOME/data/$APP_DB_FILE")" "$FAKE/clone"
  BEFORE=$SIGNED@sha256:$FIRST$ZEROS
  printf 'Image=%s\nVolume=/run/%s-web:/run/web\n' "$BEFORE" "$FAKE_APP" >"$FAKE_QUADLET"
  echo "$FIRST" >"$FAKE/running"
  python3 -I -c 'import sqlite3, sys; sqlite3.connect(sys.argv[1]).execute("create table sale (x integer)")' "$FAKE_HOME/data/$APP_DB_FILE"
  printf '#!/usr/bin/env bash\necho an older switch.sh\nexit 1\n' >"$FAKE/root/switch.sh"
  chmod +x "$FAKE/root/switch.sh"
  cp -r "$DIR/." "$FAKE/clone/deploy"
  [[ -z ${1:-} ]] || echo "$1" >"$FAKE/clone/deploy/ambiente"
  echo dirty >"$FAKE/clone/app.txt"
  git init -q "$FAKE/clone"
  git -C "$FAKE/clone" remote add origin https://github.com/Owner/Tienda-Web.git
  : >"$FAKE/calls"
}

# build-here.sh as root runs it, with those options, on the fake machine; what it says goes to $FAKE/said.
build() {
  local status=0
  PATH=$FAKE/bin:$PATH bash -c 'source "$FAKE/clone/deploy/build-here.sh"
    APP_HOME=$FAKE_HOME DEPLOY_HOME=$FAKE/root BUILT_HERE=$FAKE/root/built BUILD_LOCK=$FAKE/lock
    install_cosign() { echo cosign >>"$FAKE/calls"; }
    parse_options "$@"
    say_installation
    build_here' _ "$@" >"$FAKE/said" 2>&1 </dev/null || status=$?
  echo "$status"
}

image_line() { sed -n 's/^Image=//p' "$FAKE_QUADLET"; }
called() { grep -c -- "$1" "$FAKE/calls" || true; }
said() { grep -c -- "$1" "$FAKE/said" || true; }
notes() { find "$FAKE/root/built" -type f -printf '%f\n' 2>/dev/null | sort | tr '\n' ' '; }
built_image() { echo "localhost/$APP_NAME@sha256:$1$ZEROS"; }

test_builds_the_last_version_of_main_and_switches() {
  setup
  check "the last commit of main, built here, runs" "$(build --yes) $(image_line) $(cat "$FAKE/running")" "0 $(built_image "$LAST") $LAST"
  check "from main's files, never the clone's" "$(cat "$FAKE/built-from")" from-main
  local arg
  for arg in "--build-arg VERSION=$LAST" "--build-arg BUILD_NUMBER=2" "source/deploy/Dockerfile" \
    "--build-arg PUBLIC_DEMO_URL=https://Owner.github.io/Tienda-Web/" "--format docker" "--memory=3g" "--cpu-quota=100000" \
    "-p Nice=19" "-p MemoryMax=3G" "-p CPUQuota=100%"; do
    check "the workflow's arguments, with its caps: $arg" "$(grep '^systemd-run' "$FAKE/calls" | grep -c -- "$arg")" 1
  done
  check "it says the version, its number and its title without control characters" \
    "$(said "Versión 2 ") $(said "Commit  $LAST") $(said 'Título  Título \[31mrojo') $(said "Listo: corre la versión número 2 ($LAST)")" "1 1 1 1"
  check "root's notes: the image with its history, and where GitHub's images are" \
    "$(notes)$(tr '\n' ' ' <"$FAKE/root/built/$LAST$ZEROS")$(cat "$FAKE/root/built/repository")" \
    "$LAST$ZEROS repository $LAST $SIDE $FIRST $SIGNED"
  check "root's copy of switch.sh is this clone's, without the installer; cosign up to date" \
    "$(cmp "$DIR/switch.sh" "$FAKE/root/switch.sh" && echo same) $(called '^cosign')" "same 1"
  check "the database was copied before (ADR-0032 §5)" "$(find "$FAKE_HOME/backups" -name "*-$FIRST.db" | wc -l)" 1
  check "nothing of the build is left" "$([[ -e $FAKE_HOME/build ]] && echo left)" ""
  : >"$FAKE/calls"
  check "run again: it already runs, nothing built nor restarted" \
    "$(build --yes) $(said 'ya corre') $(called ' build ') $(called restart) $(said OJO)" "0 1 0 0 0"
  check "an older one by hand: it warns, and does it" \
    "$(build --yes --commit "$FIRST") $(said OJO) $(image_line)" "0 1 $(built_image "$FIRST")"
}

test_takes_only_a_version_of_main() {
  setup
  check "a commit from inside a merged branch: refused, nothing built" \
    "$(build --yes --commit "$SIDE") $(said 'no es una versión de main') $(called ' build ') $(image_line)" "1 1 0 $BEFORE"
  check "one GitHub does not have: refused" "$(build --yes --commit "$(printf 'a%.0s' {1..40})") $(called ' build ')" "1 0"
  check "a short commit, a missing one and an unknown option: 2" "$(build --commit abc) $(build --commit) $(build --rama x)" "2 2 2"
}

test_asks_before_building() {
  setup
  check "without an answer nor --yes: nothing built" "$(build) $(said 'No cambió nada') $(called ' build ') $(image_line)" "1 1 0 $BEFORE"
}

test_a_failed_build_changes_nothing() {
  setup
  touch "$FAKE/build-fails"
  check "a build that fails: 1, its last lines, the same version, root's scripts untouched" \
    "$(build --yes) $(said 'pnpm: broken') $(image_line) $(called restart) $(notes)$(grep -c older "$FAKE/root/switch.sh")" "1 1 $BEFORE 0 1"
  check "and nothing left" "$([[ -e $FAKE_HOME/build ]] && echo left)" ""
}

test_a_version_that_does_not_answer_goes_back() {
  setup
  echo "$LAST" >"$FAKE/broken"
  check "unhealthy: back to the image before, and it says which one runs" \
    "$(build --yes) $(image_line) $(cat "$FAKE/running") $(said "Corre: $FIRST")" "1 $BEFORE $FIRST 1"
  check "its image and its note go" "$(cat "$FAKE/loaded") $(notes)" " repository "
}

test_an_automatic_deploy_meanwhile_wins() {
  setup
  echo "$SIGNED@sha256:$SIDE$ZEROS" >"$FAKE/meanwhile"
  check "a deploy changed the version while it built: it stays" \
    "$(build --yes) $(image_line) $(said 'otro despliegue cambió la versión') $(called restart)" "1 $SIGNED@sha256:$SIDE$ZEROS 1 0"
}

test_preproduction_builds_nothing() {
  setup preproduccion
  check "RF-CF-25: preproduction only takes signed images: it stops before anything" \
    "$(build --yes) $(said 'Preproducción solo acepta') $(wc -l <"$FAKE/calls") $(image_line)" "1 1 0 $BEFORE"
}

test_without_room_it_does_not_build() {
  setup
  echo 3999999999 >"$FAKE/free"
  check "less than 4 GB free: nothing built" "$(build --yes) $(said 'No hay lugar') $(called ' build ')" "1 1 0"
}

test_a_cut_build_leaves_nothing() {
  setup
  touch "$FAKE/slow"
  PATH=$FAKE/bin:$PATH bash -c 'source "$FAKE/clone/deploy/build-here.sh"
    APP_HOME=$FAKE_HOME DEPLOY_HOME=$FAKE/root BUILT_HERE=$FAKE/root/built BUILD_LOCK=$FAKE/lock
    ASK=no; build_here' >"$FAKE/cut-said" 2>&1 </dev/null &
  local pid=$! status=0
  for _ in $(seq 100); do [[ ! -s $FAKE/unit ]] || break; sleep 0.1; done
  check "another one at the same time: refused" "$(build --yes) $(said 'Ya hay una construcción en curso')" "1 1"
  kill -TERM "$pid"
  wait "$pid" || status=$?
  check "cut: 143, the unit stopped, nothing left, the same version" \
    "$status $(grep -c Cortado "$FAKE/cut-said") $(kill -0 "$(cat "$FAKE/unit")" 2>/dev/null && echo alive)$([[ -e $FAKE_HOME/build ]] && echo left) $(image_line)" \
    "143 1  $BEFORE"
  rm "$FAKE/slow" "$FAKE/unit"
  check "and again, whole: it runs" "$(build --yes) $(image_line)" "0 $(built_image "$LAST")"
}

run_tests build-here.sh
