#!/usr/bin/env bash
# Tests of deploy/install-caddy.sh (ADR-0032 §6), for this app and another one (test-kit.sh): install_caddy_site
# in its two ways, next to the main Caddyfile and in a sites folder the Caddyfile imports, and verify_site
# wherever Caddy listens. Fake caddy (adapt shows $FAKE/adapted if it exists, else the domain of each imported
# site; validate fails if $FAKE/reject exists), systemctl and curl (answers only app.conf's health endpoint at the
# address in $FAKE/answers, empty for the public one, with the headers in $FAKE/headers: app.conf's
# APP_SECURITY_HEADERS). Run: bash deploy/install-caddy_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"

setup() {
  FAKE=$(mktemp -d)
  DOMAIN=$APP_NAME.test
  export FAKE PATH=$FAKE/bin:$PATH FAKE_URL=https://$DOMAIN$APP_HEALTH_PATH
  mkdir -p "$FAKE/bin" "$FAKE/etc/sites" "$FAKE/deploy-home"
  cat >"$FAKE/bin/caddy" <<'EOF'
#!/usr/bin/env bash
case $1 in
  adapt)
    [[ ! -f $FAKE/adapted ]] || exec cat "$FAKE/adapted"
    while read -r word path; do
      [[ $word == import ]] || continue
      for file in $path; do [[ -f $file ]] && sed -n 's/^\([a-z0-9.-]*\) {$/"\1"/p' "$file"; done
    done <"$3"
    ;;
  validate) [[ ! -f $FAKE/reject ]] ;;
esac
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/reloads"
EOF
  cat >"$FAKE/bin/curl" <<'EOF'
#!/usr/bin/env bash
address=""
[[ ${*: -1} == "$FAKE_URL" ]] || exit 22
while [[ $# -gt 0 ]]; do
  [[ $1 == --resolve ]] && address=${2##*:443:}
  shift
done
[[ -f $FAKE/answers && $address == "$(cat "$FAKE/answers")" ]] || exit 7
cat "$FAKE/headers"
EOF
  printf '#!/usr/bin/env bash\n' >"$FAKE/bin/sleep"
  local headers
  read -ra headers <<<"$APP_SECURITY_HEADERS"
  printf 'HTTP/2 200\n' >"$FAKE/headers"
  printf '%s: x\n' "${headers[@]}" >>"$FAKE/headers"
  chmod +x "$FAKE/bin/"*
  printf '# Do not touch\nother.test {\n}\n' >"$FAKE/etc/Caddyfile"
}

# One install in its own bash, as install-common.sh runs it (set -e, the variables it sets).
install_site() {
  CADDY_SITES_DIR=${1:-} DIR=$DIR DOMAIN=$DOMAIN bash -euo pipefail -c '
    source "$DIR/app-user.sh"
    source "$DIR/install-caddy.sh"
    DEPLOY_HOME=$FAKE/deploy-home DEPLOY_DIR=$DIR CADDYFILE=$FAKE/etc/Caddyfile PORT=3100
    install_caddy_site' >/dev/null 2>&1
}

# verify_site as install-common.sh runs it; prints its exit status and its messages.
verify() {
  local status=0 out
  out=$(DIR=$DIR DOMAIN=$DOMAIN bash -euo pipefail -c '
    source "$DIR/app-user.sh"
    source "$DIR/install-caddy.sh"
    CADDYFILE=$FAKE/etc/Caddyfile
    verify_site' 2>&1) || status=$?
  echo "$status $out"
}

caddyfile() { md5sum <"$FAKE/etc/Caddyfile" | cut -c1-8; }
exists() { if [[ -f $1 ]]; then echo yes; else echo no; fi; }

test_by_default_the_site_goes_next_to_the_caddyfile() {
  setup
  install_site
  check "default: site next to the Caddyfile, one import line, reload" \
    "$(exists "$FAKE/etc/$APP_NAME.caddy") $(grep -c "^import $FAKE/etc/$APP_NAME.caddy$" "$FAKE/etc/Caddyfile") $(cat "$FAKE/reloads")" \
    "yes 1 reload caddy"
  install_site
  check "default, again: still one import line" "$(grep -c "^import " "$FAKE/etc/Caddyfile")" 1
}

test_a_sites_folder_leaves_the_caddyfile_alone() {
  setup
  printf 'import %s/*\n' "$FAKE/etc/sites" >>"$FAKE/etc/Caddyfile"
  local before
  before=$(caddyfile)
  install_site "$FAKE/etc/sites"
  check "sites folder: site there, Caddyfile untouched, reload" \
    "$(exists "$FAKE/etc/sites/$APP_NAME.caddy") $(caddyfile) $(exists "$FAKE/etc/$APP_NAME.caddy") $(cat "$FAKE/reloads")" \
    "yes $before no reload caddy"
  check "the site has the domain and the port" "$(grep -c "^$DOMAIN {\$\|127.0.0.1:3100" "$FAKE/etc/sites/$APP_NAME.caddy")" 3
  install_site
  check "a re-run without the parameter keeps the folder" \
    "$(exists "$FAKE/etc/$APP_NAME.caddy") $(caddyfile) $(wc -l <"$FAKE/reloads")" "no $before 2"
}

test_a_folder_the_caddyfile_does_not_import_fails_and_changes_nothing() {
  setup
  local before status=0
  before=$(caddyfile)
  install_site "$FAKE/etc/sites" || status=$?
  check "not imported: fails, no site, Caddyfile untouched, no reload" \
    "$status $(exists "$FAKE/etc/sites/$APP_NAME.caddy") $(caddyfile) $(exists "$FAKE/reloads")" "1 no $before no"
}

test_moving_to_a_sites_folder_removes_the_old_site_and_import() {
  setup
  install_site
  printf 'import %s/*\n' "$FAKE/etc/sites" >>"$FAKE/etc/Caddyfile"
  install_site "$FAKE/etc/sites"
  check "old file and import line gone, new site in the folder" \
    "$(exists "$FAKE/etc/$APP_NAME.caddy") $(grep -c "$APP_NAME" "$FAKE/etc/Caddyfile") $(exists "$FAKE/etc/sites/$APP_NAME.caddy")" \
    "no 0 yes"
}

test_a_site_moved_by_hand_into_the_folder_is_rewritten_in_place() {
  setup
  printf 'import %s/*.caddy\n' "$FAKE/etc/sites" >>"$FAKE/etc/Caddyfile"
  printf '%s {\n}\n' "$DOMAIN" >"$FAKE/etc/sites/$APP_NAME.caddy"
  local before status=0
  before=$(caddyfile)
  install_site "$FAKE/etc/sites" || status=$?
  check "moved by hand: rewritten there, Caddyfile untouched, nothing next to it" \
    "$status $(grep -c '127.0.0.1:3100' "$FAKE/etc/sites/$APP_NAME.caddy") $(caddyfile) $(exists "$FAKE/etc/$APP_NAME.caddy")" \
    "0 2 $before no"
  check "and remembered" "$(cat "$FAKE/deploy-home/caddy-site")" "$FAKE/etc/sites/$APP_NAME.caddy"
}

test_a_rejected_configuration_puts_everything_back() {
  setup
  install_site
  printf 'import %s/*\n' "$FAKE/etc/sites" >>"$FAKE/etc/Caddyfile"
  local before status=0
  before=$(caddyfile)
  touch "$FAKE/reject"
  install_site "$FAKE/etc/sites" || status=$?
  check "rejected: fails; old site, import line and Caddyfile as they were" \
    "$status $(exists "$FAKE/etc/$APP_NAME.caddy") $(caddyfile) $(exists "$FAKE/etc/sites/$APP_NAME.caddy")" \
    "1 yes $before no"
}

test_the_caddyfile_folder_is_not_a_sites_folder() {
  setup
  local status=0
  install_site "$FAKE/etc" || status=$?
  check "--caddy-sites-dir with the Caddyfile's own folder fails" "$status $(exists "$FAKE/etc/$APP_NAME.caddy")" "1 no"
}

test_verify_uses_the_address_caddy_listens_on() {
  setup
  echo '{"apps":{"http":{"servers":{"srv0":{"listen":["10.0.0.5:443","[2001:db8::1]:443"]},"srv1":{"listen":["10.0.0.5:80"]}}}}}' >"$FAKE/adapted"
  echo "10.0.0.5" >"$FAKE/answers"
  local out
  out=$(verify)
  check "default_bind: verified at that address" "${out%% *} $(grep -c 'bien (10.0.0.5)' <<<"$out")" "0 1"
  echo "[2001:db8::1]" >"$FAKE/answers"
  check "an IPv6 bind address works too" "$(verify | head -c1)" 0
}

test_verify_falls_back_to_the_loopback_and_then_the_public_address() {
  setup
  echo '{"apps":{"http":{"servers":{"srv0":{"listen":[":443"]}}}}}' >"$FAKE/adapted"
  echo "127.0.0.1" >"$FAKE/answers"
  check "every address: the loopback" "$(verify | head -c1)" 0
  : >"$FAKE/answers"
  local out
  out=$(verify)
  check "only the public address" "${out%% *} $(grep -c 'bien (por la dirección pública)' <<<"$out")" "0 1"
}

test_a_failed_verification_says_what_is_installed() {
  setup
  rm -f "$FAKE/answers"
  local out
  out=$(verify)
  check "no answer: fails, saying the site and the container are installed" \
    "${out%% *} $(grep -c 'quedaron instalados; falló solo esta verificación' <<<"$out")" "1 1"
  echo "127.0.0.1" >"$FAKE/answers"
  sed -i "/^${APP_SECURITY_HEADERS##* }:/d" "$FAKE/headers"
  out=$(verify)
  check "a missing header: fails, saying the same" \
    "${out%% *} $(grep -c "quedaron instalados.*${APP_SECURITY_HEADERS##* }" <<<"$out")" "1 1"
}

test_moving_to_a_sites_folder_drops_the_comment_of_an_older_template_name() {
  setup
  printf '\n# %s (deploy/%s.caddy)\nimport %s\nimport %s/*\n' "${APP_NAME^}" "$APP_NAME" "$FAKE/etc/$APP_NAME.caddy" \
    "$FAKE/etc/sites" >>"$FAKE/etc/Caddyfile"
  install_site "$FAKE/etc/sites"
  check "the old comment and import go, the rest of the Caddyfile stays" \
    "$(grep -c "$APP_NAME" "$FAKE/etc/Caddyfile") $(grep -c 'Do not touch\|other.test' "$FAKE/etc/Caddyfile")" "0 2"
}

run_tests install-caddy.sh
