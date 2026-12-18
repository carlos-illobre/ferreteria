#!/usr/bin/env bash
# Tests of what the install fills in before touching the machine (ADR-0032 §3, §6), for this app and another one
# (test-kit.sh): check_app_conf accepts app.conf and refuses a bad value; render fills every placeholder of the
# Quadlet, the units and the Caddy site from app.conf; app-setup.sh check takes only its own options.
# Run: bash deploy/install_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"

# render as install-common.sh runs it, with an image, a local port and a domain.
rendered() {
  DIR=$DIR bash -euo pipefail -c '
    source "$DIR/app-user.sh"
    DEPLOY_DIR=$DIR IMAGE=ghcr.io/owner/repo@sha256:abc PORT=3100 DOMAIN=app.test
    render "$1"' _ "$1"
}

conf_status() {
  local status=0
  bash -euo pipefail -c 'source "$1/app-user.sh"; check_app_conf' _ "$1" >/dev/null 2>&1 || status=$?
  echo "$status"
}

test_app_conf_is_valid_and_a_bad_value_is_refused() {
  check "app.conf passes its own checks" "$(conf_status "$DIR")" 0
  local copy
  for bad in APP_NAME=Tienda_1 APP_HEALTH_PATH=salud "APP_DB_FILE=../x.db" APP_MEMORY=768 "APP_INTERNAL_PORT=80#"; do
    copy=$(deploy_copy "$bad")
    check "refused: $bad" "$(conf_status "$copy")" 1
    rm -rf "$copy"
  done
}

test_every_placeholder_is_filled() {
  local file left
  for file in app.container listen.service deploy.service site.caddy; do
    left=$(rendered "$file" | grep -oE '@[A-Z_]+@' | sort -u | tr '\n' ' ') || true
    check "$file: no placeholder left" "$left" ""
  done
}

test_the_quadlet_takes_app_conf() {
  local quadlet
  quadlet=$(rendered app.container)
  check "Quadlet: name, image, ports, data, user, caps" \
    "$(grep -cxF -e "ContainerName=$APP_NAME" -e "Image=ghcr.io/owner/repo@sha256:abc" \
      -e "PublishPort=127.0.0.1:3100:$APP_INTERNAL_PORT" -e "Volume=%h/data:$APP_DATA_DIR" \
      -e "UserNS=keep-id:uid=$APP_IMAGE_UID,gid=$APP_IMAGE_UID" <<<"$quadlet") $(grep -c -- "--memory=$APP_MEMORY --memory-swap=$APP_MEMORY" <<<"$quadlet")" \
    "5 1"
}

test_the_units_take_the_app_name() {
  check "deploy unit runs after the app's service" "$(rendered deploy.service | grep -cxF "After=$APP_NAME.service")" 1
  check "listen unit keeps systemd's own @ sets" "$(rendered listen.service | grep -cxF 'SystemCallFilter=@system-service')" 1
}

test_app_setup_takes_only_its_options() {
  [[ -f $DIR/app-setup.sh ]] || return 0
  local status
  for args in "--email ana@example.com" "--email no-es-un-correo" "" "--email ana@example.com --other x"; do
    status=0
    # shellcheck disable=SC2086 # the options split on purpose
    bash "$DIR/app-setup.sh" check $args >/dev/null 2>&1 || status=$?
    check "app-setup.sh check «$args»" "$status" "$([[ $args == "--email ana@example.com" ]] && echo 0 || echo 1)"
  done
}

run_tests install_test.sh
