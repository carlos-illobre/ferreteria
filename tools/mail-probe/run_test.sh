#!/usr/bin/env bash
# Tests of tools/mail-probe/run.sh (ADR-0062 §7), for this app and another one (deploy/test-kit.sh), with fake id, runuser and podman: only root runs it, and it runs the
# probe's files (and only those, read-only, from a copy removed at the end) with the image of the app's container, as the app's user, without the app's env and with one folder of its own
# to write. The fake podman runs the probe with the real Node. Run: bash tools/mail-probe/run_test.sh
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
  cp -r "$here" "$here/../drive-probe" "$FAKE/root/tools/"
  cat >"$FAKE/bin/id" <<'SH'
#!/usr/bin/env bash
[[ $# -eq 1 ]] && echo "$FAKE_UID" || echo 1000
SH
  # runuser -u <user> -- env -C <home> VAR=value... <command>: records the user, runs the command, but making the folder only says so.
  cat >"$FAKE/bin/runuser" <<'SH'
#!/usr/bin/env bash
echo "$2" >>"$FAKE/users"
shift 6
while [[ $1 == *=* ]]; do shift; done
[[ $1 != mkdir ]] || { echo "$*" >"$FAKE/folder"; exit 0; }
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
(cd "$copy" && find . -type f -printf '%m %p\n' | sort) >"$FAKE/copy"
while [[ $1 != node ]]; do shift; done
exec /usr/bin/env -i "$NODE" "$copy/mail-probe/main.mjs" "${@:3}"
SH
  chmod +x "$FAKE/bin/"*
}

probe_status() {
  local status=0
  bash "$FAKE/root/tools/mail-probe/run.sh" "$@" >"$FAKE/out" 2>&1 || status=$?
  echo "$status"
}

test_only_root_with_an_order() {
  setup
  FAKE_UID=1000
  check "not root: refused" "$(probe_status revisar)" 1
  check "it says to use sudo" "$(cat "$FAKE/out")" "ERROR: Correlo con sudo."
  FAKE_UID=0
  check "no order: refused" "$(probe_status)" 1
  check "without a container: refused" "$(FAKE_NO_CONTAINER=1 probe_status revisar)" 1
  check "nothing ran" "$([[ -e $FAKE/run-args ]] && echo ran || echo none)" none
}

test_runs_the_probe_in_the_app_image() {
  setup
  check "nothing started yet: the probe says so" "$(probe_status revisar)" 1
  check "in its words" "$(grep -c "Primero hay que empezar la sonda" "$FAKE/out")" 1
  check "as the app's user" "$(sort -u "$FAKE/users")" "$APP_NAME"
  check "with a folder only for that user" "$(cat "$FAKE/folder")" "mkdir -p -m 700 /home/$APP_NAME/sonda-correo"
  check "with the app's image, no env, read-only and without privileges" \
    "$(sed -E 's/-v [^ ]+:ro/-v <copy>/' "$FAKE/run-args")" \
    "run --rm --network host --read-only --cap-drop all --security-opt no-new-privileges --userns keep-id:uid=$APP_IMAGE_UID,gid=$APP_IMAGE_UID -v <copy> -v /home/$APP_NAME/sonda-correo:/kept sha256:image node /probe/mail-probe/main.mjs revisar"
  check "the copy holds only the probe's files, readable" "$(cat "$FAKE/copy")" "$(printf '%s\n' \
    "644 ./drive-probe/browser.mjs" "644 ./mail-probe/google.mjs" "644 ./mail-probe/main.mjs" \
    "644 ./mail-probe/pages.mjs" "644 ./mail-probe/probe.mjs")"
  check "the copy is removed" "$([[ -e $(cat "$FAKE/copy-path") ]] && echo kept || echo removed)" removed
}

run_tests run.sh
