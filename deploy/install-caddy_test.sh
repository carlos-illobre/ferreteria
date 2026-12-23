#!/usr/bin/env bash
# Tests of deploy/install-caddy.sh (ADR-0032 §6), for this app and another one (test-kit.sh): install_caddy_site
# in its two ways, next to the main Caddyfile and in a sites folder the Caddyfile imports, and verify_site
# wherever Caddy listens. Fake caddy (adapt shows $FAKE/adapted if it exists, else the domain of each imported
# site; validate fails if $FAKE/reject exists), systemctl (a restart fails once if $FAKE/restart-fails exists),
# ps and getent (the running Caddy has the app's group unless $FAKE/no-group exists; runs as root if
# $FAKE/as-root exists) and curl (answers only app.conf's health endpoint at the address in $FAKE/answers, empty
# for the public one, with the headers in $FAKE/headers: app.conf's APP_SECURITY_HEADERS).
# Run: bash deploy/install-caddy_test.sh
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
[[ $1 != show ]] || exec echo 4242
echo "$*" >>"$FAKE/reloads"
[[ $1 != restart || ! -f $FAKE/restart-fails ]] || { rm "$FAKE/restart-fails"; exit 1; }
EOF
  cat >"$FAKE/bin/getent" <<'EOF'
#!/usr/bin/env bash
echo "$2:x:1500:"
EOF
  cat >"$FAKE/bin/ps" <<'EOF'
#!/usr/bin/env bash
[[ $* == *"-p 4242" ]] || exit 1
case $2 in
  euid=) if [[ -f $FAKE/as-root ]]; then echo "    0"; else echo "  998"; fi ;;
  egid=,supgid=) if [[ -f $FAKE/no-group ]]; then echo "  998 998"; else echo "  998 998,1500"; fi ;;
esac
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
  CADDY_SITES_DIR=${1:-} DIR=$DIR DOMAIN=$DOMAIN DEPLOY_HOME=${DEPLOY_HOME:-$FAKE/deploy-home} bash -euo pipefail -c '
    deploy_home=$DEPLOY_HOME
    source "$DIR/app-user.sh"
    source "$DIR/install-caddy.sh"
    DEPLOY_HOME=$deploy_home DEPLOY_DIR=$DIR CADDYFILE=$FAKE/etc/Caddyfile
    install_caddy_site' >"$FAKE/out" 2>&1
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
  check "the site has the domain and the app's socket" \
    "$(grep -c "^$DOMAIN {\$\|reverse_proxy unix//run/$APP_NAME-web/http.sock" "$FAKE/etc/sites/$APP_NAME.caddy")" 3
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
    "$status $(grep -c "unix//run/$APP_NAME-web/http.sock" "$FAKE/etc/sites/$APP_NAME.caddy") $(caddyfile) $(exists "$FAKE/etc/$APP_NAME.caddy")" \
    "0 2 $before no"
  check "and remembered" "$(cat "$FAKE/deploy-home/caddy-site")" "$FAKE/etc/sites/$APP_NAME.caddy"
}

test_a_rejected_configuration_puts_everything_back() {
  setup
  install_site
  printf 'import %s/*\n' "$FAKE/etc/sites" >>"$FAKE/etc/Caddyfile"
  local before status=0
  before=$(caddyfile)
  touch "$FAKE/reject" "$FAKE/no-group"
  install_site "$FAKE/etc/sites" || status=$?
  check "rejected: fails; old site, import line and Caddyfile as they were; no restart even without the group" \
    "$status $(exists "$FAKE/etc/$APP_NAME.caddy") $(caddyfile) $(exists "$FAKE/etc/sites/$APP_NAME.caddy") $(tail -1 "$FAKE/reloads")" \
    "1 yes $before no reload caddy"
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

test_caddy_restarts_once_only_to_take_the_new_group() {
  setup
  touch "$FAKE/no-group"
  install_site
  check "the running Caddy lacks the group: one restart instead of the reload, and it says so" \
    "$(cat "$FAKE/reloads") $(grep -c "reiniciado una sola vez.*$APP_NAME-web" "$FAKE/out")" "restart caddy 1"
  rm "$FAKE/no-group"
  install_site
  check "once it has it, only reloads" "$(tail -1 "$FAKE/reloads")" "reload caddy"
  touch "$FAKE/no-group" "$FAKE/as-root"
  install_site
  check "a Caddy running as root opens any socket: reload" "$(tail -1 "$FAKE/reloads")" "reload caddy"
}

test_a_failed_restart_puts_everything_back_and_starts_caddy_again() {
  setup
  local before status=0
  before=$(caddyfile)
  touch "$FAKE/no-group" "$FAKE/restart-fails"
  install_site || status=$?
  check "restart fails: fails; Caddyfile and site as they were; Caddy started again with them" \
    "$status $(caddyfile) $(exists "$FAKE/etc/$APP_NAME.caddy") $(tr '\n' ' ' <"$FAKE/reloads")" \
    "1 $before no restart caddy restart caddy "
}

# ADR-0057 §2: a preproduction clone (its deploy/ambiente) has its own site file and import line, beside production's,
# which stays as it was.
test_a_preproduction_clone_has_its_own_site() {
  setup
  install_site
  local name=$APP_NAME-preproduccion copy production
  production=$(cat "$FAKE/etc/$APP_NAME.caddy")
  copy=$(deploy_copy)
  echo preproduccion >"$copy/ambiente"
  mkdir "$FAKE/preproduction-deploy-home"
  DIR=$copy DOMAIN=preproduccion.$DOMAIN DEPLOY_HOME=$FAKE/preproduction-deploy-home install_site
  check "RF-CF-21: its site, its domain, its socket" \
    "$(grep -c "^preproduccion.$APP_NAME.test {" "$FAKE/etc/$name.caddy") $(grep -oE 'unix/[^ ]+' "$FAKE/etc/$name.caddy" | sort -u)" \
    "1 unix//run/$name-web/http.sock"
  check "RF-CF-21: production's site and import line stay" \
    "$([[ $(cat "$FAKE/etc/$APP_NAME.caddy") == "$production" ]] && echo same) $(grep -cxF -e "import $FAKE/etc/$APP_NAME.caddy" -e "import $FAKE/etc/$name.caddy" "$FAKE/etc/Caddyfile")" \
    "same 2"
  rm -rf "$copy"
}

run_tests install-caddy.sh
