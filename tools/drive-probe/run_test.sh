#!/usr/bin/env bash
# Tests of tools/drive-probe/run.sh (ADR-0048 §13), for this app and another one (deploy/test-kit.sh), with fake
# id, runuser and podman: only root runs it, it takes one port, and it runs the probe's files (and only those,
# read-only, from a copy removed at the end) with the image of the app's container, as the app's user, on the
# machine's network and with its env. The fake podman runs the probe with the real Node and no env, so it stops at
# the missing client. Run: bash tools/drive-probe/run_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=../../deploy/test-kit.sh
source "$here/../../deploy/test-kit.sh"

setup() {
  FAKE=$(mktemp -d)
  NODE=$(command -v node)
  export FAKE PATH=$FAKE/bin:$PATH FAKE_UID=0 NODE
  mkdir -p "$FAKE/bin" "$FAKE/root/tools"
  ln -s "$DIR" "$FAKE/root/deploy"
  cp -r "$here" "$FAKE/root/tools/drive-probe"
  cat >"$FAKE/bin/id" <<'SH'
#!/usr/bin/env bash
[[ $# -eq 1 ]] && echo "$FAKE_UID" || echo 1000
SH
  # runuser -u <user> -- env -C <home> VAR=value... <command>: records the user, runs the command.
  cat >"$FAKE/bin/runuser" <<'SH'
#!/usr/bin/env bash
echo "$2" >>"$FAKE/users"
shift 6
while [[ $1 == *=* ]]; do shift; done
exec "$@"
SH
  cat >"$FAKE/bin/podman" <<'SH'
#!/usr/bin/env bash
if [[ $1 == container ]]; then
  [[ -z ${FAKE_NO_CONTAINER:-} ]] && echo "sha256:image"
  exit $((${FAKE_NO_CONTAINER:+1} + 0))
fi
echo "$*" >"$FAKE/run-args"
while [[ $1 != -v ]]; do shift; done
copy=${2%%:*}
echo "$copy" >"$FAKE/copy-path"
(cd "$copy" && stat -c '%a %n' . ./*) >"$FAKE/copy"
exec /usr/bin/env -i "$NODE" "$copy/main.mjs" "${*: -1}"
SH
  chmod +x "$FAKE/bin/"*
}

probe_status() {
  local status=0
  bash "$FAKE/root/tools/drive-probe/run.sh" "$@" >"$FAKE/out" 2>&1 || status=$?
  echo "$status"
}

test_only_root_with_one_port() {
  setup
  FAKE_UID=1000
  check "not root: refused" "$(probe_status 5000)" 1
  check "it says to use sudo" "$(cat "$FAKE/out")" "ERROR: Correlo con sudo."
  FAKE_UID=0
  check "no port: refused" "$(probe_status)" 1
  check "two ports: refused" "$(probe_status 5000 5001)" 1
  check "without a container: refused" "$(FAKE_NO_CONTAINER=1 probe_status 5000)" 1
  check "it says the app is not there" "$(grep -c "No encuentro el contenedor $APP_NAME" "$FAKE/out")" 1
  check "nothing ran" "$([[ -e $FAKE/run-args ]] && echo ran || echo none)" none
}

test_runs_the_probe_in_the_app_image() {
  setup
  check "the probe stops at the missing client" "$(probe_status 5000)" 1
  check "it says which values" "$(grep -c "Falta GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET" "$FAKE/out")" 1
  check "as the app's user" "$(sort -u "$FAKE/users")" "$APP_NAME"
  check "with the app's image, env and the machine's network, read-only and without privileges" \
    "$(sed -E 's/-v [^ ]+/-v <copy>/' "$FAKE/run-args")" \
    "run --rm --network host --env-file /home/$APP_NAME/env --read-only --cap-drop all --security-opt no-new-privileges -v <copy> sha256:image node /probe/main.mjs 5000"
  check "the copy holds only the probe's files, readable" "$(cat "$FAKE/copy")" "$(printf '%s\n' "755 ." \
    "644 ./browser.mjs" "644 ./google.mjs" "644 ./main.mjs" "644 ./pages.mjs" "644 ./probe.mjs" "644 ./results.mjs")"
  check "the copy is removed" "$([[ -e $(cat "$FAKE/copy-path") ]] && echo kept || echo removed)" removed
}

run_tests run.sh
