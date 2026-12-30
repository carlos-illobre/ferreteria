#!/usr/bin/env bash
# What must hold when something fails halfway: the version that ran comes back, or never left (over the fakes of
# build-here_test.sh).
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source <(sed '/^run_tests/d' "$(dirname "$0")/build-here_test.sh")

# The container of the version $1 cannot be created: systemd's restart itself fails, not only the health.
restart_fails_for() {
  sed -i "2a [[ \"\$*\" != *restart* ]] || ! grep -q '@sha256:$1' \"\$FAKE_QUADLET\" || { echo \"systemctl \$*\" >>\"\$FAKE/calls\"; : >\"\$FAKE/running\"; exit 1; }" "$FAKE/bin/systemctl"
}

test_a_container_that_cannot_start_goes_back() {
  setup
  restart_fails_for "$LAST"
  check "systemd cannot start the new container: back to the image before" \
    "$(build --yes) $(image_line) $(cat "$FAKE/running")" "1 $BEFORE $FIRST"
}

test_the_installed_image_survives_a_cut_rebuild() {
  setup
  build --yes >/dev/null
  # The version built here is down; the same command again, and the build's image cannot be loaded.
  : >"$FAKE/running"
  : >"$FAKE/calls"
  sed -i 's/^  load) .*/  load) exit 1 ;;/' "$FAKE/bin/podman"
  check "rebuilding the installed commit without finishing: 1, the installed image keeps a name" \
    "$(build --yes) $(image_line) $(called "^podman tag $(built_image "$LAST") ")" "1 $(built_image "$LAST") 1"
}

test_root_copies_that_cannot_be_written_stop_the_switch() {
  setup
  # No room for app-user.sh: install leaves the switch.sh of one version with the app-user.sh of another.
  sed -i "2a [[ \"\$*\" != *app-user.sh* ]] || { echo 'No space left on device' >&2; exit 1; }" "$FAKE/bin/install"
  check "root's copies not written: it says so and does not run switch.sh, half old, half new" \
    "$(build --yes) $(image_line) $(called '^systemctl.*restart') $(grep -c 'BUILT_IMAGE: unbound\|older switch\|No such file' "$FAKE/said")" "1 $BEFORE 0 0"
}

run_tests review504
