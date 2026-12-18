#!/usr/bin/env bash
# Tests of install_caddy_site (deploy/install-caddy.sh, ADR-0032 §6) in its two ways, next to the main Caddyfile
# and in a sites folder the Caddyfile imports, with a fake caddy (adapt shows the domain of each imported site;
# validate fails if $FAKE/reject exists) and systemctl. Run: bash deploy/install-caddy_test.sh
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
failed=0

setup() {
  FAKE=$(mktemp -d)
  export FAKE PATH=$FAKE/bin:$PATH
  mkdir -p "$FAKE/bin" "$FAKE/etc/sites" "$FAKE/app/deploy"
  cat >"$FAKE/bin/caddy" <<'EOF'
#!/usr/bin/env bash
case $1 in
  adapt)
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
  chmod +x "$FAKE/bin/"*
  printf '# Do not touch\nother.test {\n}\n' >"$FAKE/etc/Caddyfile"
}

# One install in its own bash, as install-common.sh runs it (set -e, the variables it sets).
install_site() {
  CADDY_SITES_DIR=${1:-} DIR=$DIR bash -euo pipefail -c '
    source "$DIR/app-user.sh"
    source "$DIR/install-caddy.sh"
    APP_HOME=$FAKE/app DEPLOY_DIR=$DIR CADDYFILE=$FAKE/etc/Caddyfile DOMAIN=ferrebress.test PORT=3100
    install_caddy_site' >/dev/null 2>&1
}

caddyfile() { md5sum <"$FAKE/etc/Caddyfile" | cut -c1-8; }
exists() { if [[ -f $1 ]]; then echo yes; else echo no; fi; }

check() {
  if [[ $2 == "$3" ]]; then echo "ok   $1"; else
    echo "FAIL $1: expected «$3», got «$2»"
    failures=$((failures + 1))
  fi
}

test_by_default_the_site_goes_next_to_the_caddyfile() {
  setup
  install_site
  check "default: site next to the Caddyfile, one import line, reload" \
    "$(exists "$FAKE/etc/ferrebress.caddy") $(grep -c "^import $FAKE/etc/ferrebress.caddy$" "$FAKE/etc/Caddyfile") $(cat "$FAKE/reloads")" \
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
    "$(exists "$FAKE/etc/sites/ferrebress.caddy") $(caddyfile) $(exists "$FAKE/etc/ferrebress.caddy") $(cat "$FAKE/reloads")" \
    "yes $before no reload caddy"
  check "the site has the domain and the port" "$(grep -c '^ferrebress.test {$\|127.0.0.1:3100' "$FAKE/etc/sites/ferrebress.caddy")" 3
  install_site
  check "a re-run without the parameter keeps the folder" \
    "$(exists "$FAKE/etc/ferrebress.caddy") $(caddyfile) $(wc -l <"$FAKE/reloads")" "no $before 2"
}

test_a_folder_the_caddyfile_does_not_import_fails_and_changes_nothing() {
  setup
  local before status=0
  before=$(caddyfile)
  install_site "$FAKE/etc/sites" || status=$?
  check "not imported: fails, no site, Caddyfile untouched, no reload" \
    "$status $(exists "$FAKE/etc/sites/ferrebress.caddy") $(caddyfile) $(exists "$FAKE/reloads")" "1 no $before no"
}

test_moving_to_a_sites_folder_removes_the_old_site_and_import() {
  setup
  install_site
  printf 'import %s/*\n' "$FAKE/etc/sites" >>"$FAKE/etc/Caddyfile"
  install_site "$FAKE/etc/sites"
  check "old file and import line gone, new site in the folder" \
    "$(exists "$FAKE/etc/ferrebress.caddy") $(grep -c 'ferrebress' "$FAKE/etc/Caddyfile") $(exists "$FAKE/etc/sites/ferrebress.caddy")" \
    "no 0 yes"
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
    "$status $(exists "$FAKE/etc/ferrebress.caddy") $(caddyfile) $(exists "$FAKE/etc/sites/ferrebress.caddy")" \
    "1 yes $before no"
}

test_the_caddyfile_folder_is_not_a_sites_folder() {
  setup
  local status=0
  install_site "$FAKE/etc" || status=$?
  check "--caddy-sites-dir with the Caddyfile's own folder fails" "$status $(exists "$FAKE/etc/ferrebress.caddy")" "1 no"
}

for test in $(declare -F | awk '$3 ~ /^test_/ { print $3 }'); do
  (
    failures=0
    "$test"
    rm -rf "$FAKE"
    exit "$failures"
  ) || failed=$((failed + 1))
done
[[ $failed -eq 0 ]] || {
  echo "$failed prueba(s) de install-caddy.sh fallaron." >&2
  exit 1
}
