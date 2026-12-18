#!/usr/bin/env bash
# Tests of deploy/switch.sh (ADR-0032 §5, ADR-0041 §2 and §4) with fake podman, systemctl, git and curl: the
# instance «runs» the commit of the digest in the Quadlet's Image= line, and fails its health if that commit is
# in broken. Run: bash deploy/switch_test.sh
set -euo pipefail
SWITCH=$(cd "$(dirname "$0")" && pwd)/switch.sh
REPO=ghcr.io/owner/ferreteria
OLD=$(printf 'a%.0s' {1..40})
MAIN=$(printf 'b%.0s' {1..40})
OTHER=$(printf 'c%.0s' {1..40})
failures=0

# The fakes read and write the state of the fake machine in $FAKE.
fakes() {
  mkdir -p "$FAKE/bin"
  cat >"$FAKE/bin/id" <<'EOF'
#!/usr/bin/env bash
if [[ $1 == -un ]]; then echo ferrebress; else echo 1001; fi
EOF
  cat >"$FAKE/bin/git" <<EOF
#!/usr/bin/env bash
printf '%s\trefs/heads/main\n' "$MAIN"
EOF
  cat >"$FAKE/bin/curl" <<'EOF'
#!/usr/bin/env bash
running=$(cat "$FAKE/running")
grep -qx "$running" "$FAKE/broken" 2>/dev/null && exit 22
printf '{"version":"%s"}' "$running"
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo "systemctl $*" >>"$FAKE/calls"
case $* in
  *restart* | *start*) sed -n 's/^Image=.*@sha256://p' "$HOME/.config/containers/systemd/ferrebress.container" >"$FAKE/running" ;;
  *stop*) : >"$FAKE/running" ;;
esac
exit 0
EOF
  cat >"$FAKE/bin/podman" <<'EOF'
#!/usr/bin/env bash
echo "podman $*" >>"$FAKE/calls"
case $1 in
  pull) grep -qx "${3##*:}" "$FAKE/published" ;;
  image) echo "sha256:${*: -1:1}" | sed 's/sha256:.*:/sha256:/' ;;
  images) cat "$FAKE/images" ;;
  *) exit 0 ;;
esac
EOF
  printf '#!/usr/bin/env bash\n' >"$FAKE/bin/sleep"
  chmod +x "$FAKE/bin/"*
}

setup() {
  FAKE=$(mktemp -d)
  export FAKE HOME=$FAKE/home PATH=$FAKE/bin:$PATH
  mkdir -p "$HOME/.config/containers/systemd"
  printf 'Image=%s@sha256:%s\nPublishPort=127.0.0.1:3100:3000\n' "$REPO" "$OLD" >"$HOME/.config/containers/systemd/ferrebress.container"
  echo "$OLD" >"$FAKE/running"
  printf '%s\n%s\n' "$OLD" "$MAIN" >"$FAKE/published"
  printf 'id1 sha256:%s\nid2 sha256:%s\nid3 sha256:%s\n' "$OTHER" "$OLD" "$MAIN" >"$FAKE/images"
  : >"$FAKE/calls"
  fakes
}

image_line() { sed -n 's/^Image=//p' "$HOME/.config/containers/systemd/ferrebress.container"; }

check() {
  if [[ $2 == "$3" ]]; then echo "ok   $1"; else
    echo "FAIL $1: expected «$3», got «$2»"
    failures=$((failures + 1))
  fi
}

test_deploys_the_last_commit_of_main_and_keeps_two_images() {
  setup
  local status=0
  bash "$SWITCH" >/dev/null 2>&1 || status=$?
  check "deploys main (ADR-0032 §5)" "$status $(image_line)" "0 $REPO@sha256:$MAIN"
  check "pulls by commit, pins by digest" "$(grep -c "pull -q $REPO:$MAIN" "$FAKE/calls")" 1
  check "removes only the image that is neither current nor previous" "$(grep -E 'rmi' "$FAKE/calls")" "podman rmi id1"
}

test_does_nothing_when_main_is_already_deployed() {
  setup
  echo "$MAIN" >"$FAKE/running"
  local out
  out=$(bash "$SWITCH" 2>&1)
  check "already deployed: no pull, no restart" "$out $(grep -c . "$FAKE/calls" || true)" "Ya está desplegado $MAIN. 0"
}

test_rolls_back_when_the_new_version_is_not_healthy() {
  setup
  echo "$MAIN" >"$FAKE/broken"
  local status=0
  bash "$SWITCH" >/dev/null 2>&1 || status=$?
  check "unhealthy: back to the previous digest and fails (ADR-0041 §2)" "$status $(image_line) $(cat "$FAKE/running")" "1 $REPO@sha256:$OLD $OLD"
  check "unhealthy: no image removed" "$(grep -c rmi "$FAKE/calls" || true)" 0
}

test_goes_back_to_a_given_commit() {
  setup
  echo "$MAIN" >"$FAKE/running"
  sed -i "s/sha256:$OLD/sha256:$MAIN/" "$HOME/.config/containers/systemd/ferrebress.container"
  local status=0
  bash "$SWITCH" "$OLD" >/dev/null 2>&1 || status=$?
  check "switch.sh <commit> goes back (ADR-0041 §4)" "$status $(image_line)" "0 $REPO@sha256:$OLD"
}

test_refuses_a_second_switch_within_a_minute() {
  setup
  bash "$SWITCH" >/dev/null 2>&1
  local status=0
  bash "$SWITCH" "$OLD" >/dev/null 2>&1 || status=$?
  check "a second switch within 60 s fails and changes nothing" "$status $(image_line)" "1 $REPO@sha256:$MAIN"
}

test_refuses_bad_targets() {
  setup
  local status=0
  bash "$SWITCH" abc >/dev/null 2>&1 || status=$?
  check "a short commit is refused" "$status $(grep -c pull "$FAKE/calls" || true)" "1 0"
  status=0
  bash "$SWITCH" "$OTHER" >/dev/null 2>&1 || status=$?
  check "a commit without an image is refused and nothing changes" "$status $(image_line)" "1 $REPO@sha256:$OLD"
  status=0
  bash "$SWITCH" "$OLD" "$MAIN" >/dev/null 2>&1 || status=$?
  check "more than one argument is refused" "$status" 1
}

for test in $(declare -F | awk '$3 ~ /^test_/ { print $3 }'); do
  (
    "$test"
    rm -rf "$FAKE"
    exit "$failures"
  ) || failures=$((failures + 1))
done
[[ $failures -eq 0 ]] || { echo "$failures prueba(s) de switch.sh fallaron." >&2; exit 1; }
