#!/usr/bin/env bash
# Tests of deploy/signature.sh install (ADR-0041 §6), with fake curl (writes $FAKE/download, fails if it does not
# exist) and uname: cosign is installed only with its pinned SHA-256 and only for a known architecture. Its
# verify is tested through switch.sh (switch_test.sh). Run: bash deploy/signature_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"

setup() {
  FAKE=$(mktemp -d)
  export FAKE PATH=$FAKE/bin:$PATH FAKE_ARCH=aarch64
  mkdir -p "$FAKE/bin"
  cat >"$FAKE/bin/curl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/curl-args"
while [[ $1 != -o ]]; do shift; done
cp "$FAKE/download" "$2"
EOF
  cat >"$FAKE/bin/uname" <<'EOF'
#!/usr/bin/env bash
echo "$FAKE_ARCH"
EOF
  chmod +x "$FAKE/bin/"*
  echo "not cosign" >"$FAKE/download"
}

install_status() {
  local status=0
  bash "$DIR/signature.sh" install "$FAKE/target" >/dev/null 2>&1 || status=$?
  echo "$status $([[ -e $FAKE/target/cosign ]] && echo installed || echo absent)"
}

test_cosign_is_installed_only_with_its_pinned_hash() {
  setup
  check "a download with another SHA-256 is refused and not installed" "$(install_status)" "1 absent"
  check "it is the arm64 build of the pinned release, over HTTPS" \
    "$(grep -c -- '--proto =https .*/releases/download/v[0-9.]*/cosign-linux-arm64$' "$FAKE/curl-args")" 1
  rm "$FAKE/download"
  check "no download: refused" "$(install_status)" "1 absent"
  FAKE_ARCH=riscv64
  check "an architecture without a pinned build: refused" "$(install_status)" "1 absent"
}

test_bad_arguments_are_refused() {
  setup
  local args status
  for args in "" "install" "verify ghcr.io/owner/repo:main" "verify ghcr.io/owner/repo:main abc" "other x"; do
    status=0
    # shellcheck disable=SC2086 # the arguments split on purpose
    bash "$DIR/signature.sh" $args >/dev/null 2>&1 || status=$?
    check "refused: «$args»" "$status $(wc -l 2>/dev/null <"$FAKE/curl-args" || echo 0)" "1 0"
  done
}

test_verify_uses_the_cosign_next_to_it() {
  setup
  local copy
  copy=$(deploy_copy)
  # shellcheck disable=SC2016 # expanded by the fakes
  printf '#!/usr/bin/env bash\necho path >"$FAKE/used"\n' >"$FAKE/bin/cosign"
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\necho own >"$FAKE/used"\n' >"$copy/cosign"
  chmod +x "$FAKE/bin/cosign" "$copy/cosign"
  bash "$copy/signature.sh" verify "ghcr.io/owner/repo@sha256:$(printf '%064d' 1)" "$(printf '%040d' 1)" >/dev/null 2>&1
  check "S7 DEP-9: the installation's own cosign, next to its signature.sh" "$(cat "$FAKE/used")" own
  rm "$copy/cosign"
  bash "$copy/signature.sh" verify "ghcr.io/owner/repo@sha256:$(printf '%064d' 1)" "$(printf '%040d' 1)" >/dev/null 2>&1
  check "S7 DEP-9: without one (CI), the one on the PATH" "$(cat "$FAKE/used")" path
  rm -rf "$copy"
}

run_tests signature.sh
