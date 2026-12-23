# Shared by the deploy tests (deploy/*_test.sh): `check`, a copy of deploy/ with other app.conf values, and the
# runner, which runs every test_ function twice: against deploy/ as it is and against a copy for another app
# (another name, image uid, health endpoint, database and restore command), so the generic scripts take every name from
# app.conf (deploy/README.md, «Usar esta carpeta en otro proyecto»). The tests read DIR and app.conf's values.
# shellcheck shell=bash source-path=SCRIPTDIR
KIT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
failed=0

check() {
  if [[ $2 == "$3" ]]; then echo "ok   $1"; else
    echo "FAIL $1: expected «$3», got «$2»"
    failures=$((failures + 1))
  fi
}

# A copy of the deploy folder under test (deploy/ itself before the runner sets DIR) in a new folder (printed),
# whose app.conf has the given NAME=value lines instead of its own.
deploy_copy() {
  local from=${DIR:-$KIT_DIR} copy line setting lines=()
  copy=$(mktemp -d)
  cp -r "$from/." "$copy/"
  while IFS= read -r line; do
    for setting; do [[ $line != "${setting%%=*}="* ]] || line=$setting; done
    lines+=("$line")
  done <"$from/app.conf"
  printf '%s\n' "${lines[@]}" >"$copy/app.conf"
  echo "$copy"
}

# Every test_ function in its own subshell, with DIR and app.conf's values of that folder.
run_in() {
  local test
  DIR=$1
  # shellcheck source=app.conf
  source "$DIR/app.conf"
  echo "— $APP_NAME"
  for test in $(declare -F | awk '$3 ~ /^test_/ { print $3 }'); do
    (
      failures=0
      "$test"
      rm -rf "${FAKE:-}"
      exit "$failures"
    ) || failed=$((failed + 1))
  done
}

# The suite for this app and for another one; fails with the count. $1 names the script under test.
run_tests() {
  local other
  run_in "$KIT_DIR"
  other=$(deploy_copy APP_NAME=tienda APP_IMAGE_UID=1001 APP_HEALTH_PATH=/salud APP_VERSION_FIELD=commit \
    APP_DB_FILE=datos/tienda.sqlite "APP_SECURITY_HEADERS=\"strict-transport-security x-frame-options\"" \
    "APP_RESTORE_COMMAND=\"python3 /srv/restaurar.py\"")
  run_in "$other"
  rm -rf "$other"
  [[ $failed -eq 0 ]] || {
    echo "$failed prueba(s) de $1 fallaron." >&2
    exit 1
  }
}
