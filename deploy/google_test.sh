#!/usr/bin/env bash
# Tests of deploy/google.sh and deploy/google-keys.sh, for this app and another one (test-kit.sh), with a fake gcloud (the
# projects it has, in $FAKE/projects, and its calls) and a fake Google (curl: the client $FAKE/client knows and its return
# addresses): a dry run changes nothing, nothing is made without a yes nor twice, each address comes from the domain, and
# the secret reaches env without being shown nor going through a command line. What the real Google does is not proved here.
# Run: bash deploy/google_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"
ID=123-abc.apps.googleusercontent.com
SECRET=secreto-de-prueba_1

setup() {
  FAKE=$(mktemp -d)
  export FAKE PATH=$FAKE/bin:$PATH FAKE_HOME=$FAKE/home
  mkdir -p "$FAKE/bin" "$FAKE_HOME/.config/containers/systemd" "$FAKE/etc"
  : >"$FAKE/projects"
  : >"$FAKE/calls"
  cat >"$FAKE/bin/gcloud" <<'E'
#!/usr/bin/env bash
echo "gcloud $*" >>"$FAKE/calls"
case "$1 $2" in
  "config get-value") echo dueno@example.com ;;
  "projects list") [[ ! -f $FAKE/list-fails ]] || exit 1; cat "$FAKE/projects" ;;
  "projects create") echo "$3" >>"$FAKE/projects" ;;
esac
E
  cat >"$FAKE/bin/curl" <<'E'
#!/usr/bin/env bash
echo "curl $*" >>"$FAKE/calls"
case $* in
  *oauth2.googleapis.com/token*)
    sent=$(cat)
    [[ ! -f $FAKE/silent ]] || exit 7
    if [[ $sent == *"client_id=$(sed -n 1p "$FAKE/client")&client_secret=$(sed -n 2p "$FAKE/client")" ]]; then echo '{"error": "invalid_grant"}'; else echo '{"error": "invalid_client"}'; fi ;;
  *accounts.google.com*)
    for arg; do case $arg in redirect_uri=*) uri=${arg#*=} ;; esac; done
    if grep -qxF "$uri" "$FAKE/uris" 2>/dev/null; then printf 'https://accounts.google.com/v3/signin/identifier'; else
      printf 'https://accounts.google.com/signin/oauth/error?authError=%s&x=1' "$(printf '\n\025redirect_uri_mismatch \220\003' | base64 | sed 's/=/%3D/g')"
    fi ;;
  *) echo '{}' ;;
esac
E
  cat >"$FAKE/bin/runuser" <<'E'
#!/usr/bin/env bash
while [[ $1 != -- ]]; do shift; done
shift
HOME=$FAKE_HOME exec "$@"
E
  # shellcheck disable=SC2016 # expanded by the fakes
  printf '#!/usr/bin/env bash\necho "systemctl $*" >>"$FAKE/calls"\n' >"$FAKE/bin/systemctl"
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\n[[ $1 != -u* ]] || echo 1001\n' >"$FAKE/bin/id"
  chmod +x "$FAKE/bin/"*
}

# google.sh with those options and those answers; what it said, in $FAKE/said.
google() {
  local status=0
  printf '%b' "$1" | bash "$DIR/google.sh" "${@:2}" >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}
said() { grep -cF -- "$1" "$FAKE/said" || true; }
made() { grep -c 'gcloud projects create' "$FAKE/calls" || true; }

test_a_dry_run_only_says() {
  setup
  check "--ensayo: nothing asked to Google nor to the person, and what it would do" \
    "$(google "" --parte ingreso --domain shop.test --ensayo) $(wc -l <"$FAKE/calls") $(said 'Haría: gcloud projects create') $(said 'Haría: gcloud services enable drive.googleapis.com')" "0 0 1 1"
}

test_the_project_is_made_once_and_only_with_a_yes() {
  setup
  check "without a yes, nothing is made" "$(google 's\nn\n' --parte ingreso --domain shop.test) $(made)" "1 0"
  check "the wrong account: it stops" "$(google 'n\n' --parte ingreso --domain shop.test) $(made)" "1 0"
  check "with it, one project with its labels and Drive on" \
    "$(google 's\ns\n\n\n\n\n\n' --parte ingreso --domain shop.test) $(made) $(grep -cE "projects create ${APP_NAME:0:15}-ingreso-[0-9a-f]{6} .*--labels=app=$APP_NAME,parte=ingreso,ambiente=produccion" "$FAKE/calls") $(grep -c "services enable drive.googleapis.com --project=$(cat "$FAKE/projects")" "$FAKE/calls")" "0 1 1 1"
  check "again: the same one" "$(google 's\n\n\n\n\n\n' --parte ingreso --domain shop.test) $(made) $(said 'sigo con ese')" "0 1 1"
  echo another >>"$FAKE/projects"
  check "two with the same labels: it stops" "$(google 's\n' --parte ingreso --domain shop.test) $(said 'Hay más de un proyecto')" "1 1"
  : >"$FAKE/projects"
  : >"$FAKE/calls"
  touch "$FAKE/list-fails"
  check "Google does not say which there are: it stops, without taking it as none" \
    "$(google 's\ns\n\n\n\n\n\n' --parte ingreso --domain shop.test) $(made) $(said 'no dijo qué proyectos hay')" "1 0 1"
  check "no project is ever deleted" "$(grep -c delete "$FAKE/calls" || true)" 0
}

test_each_page_has_its_address_and_its_values() {
  setup
  echo mi-proyecto >"$FAKE/projects"
  google 's\n\n\n\n\n\n' --parte ingreso --domain shop.test >/dev/null
  check "every page opens in the project" "$(grep -c 'Abrí:' "$FAKE/said") $(grep -c 'https://console.cloud.google.com/auth/[a-z/]*?project=mi-proyecto$' "$FAKE/said")" "5 5"
  check "signing in and Drive: External, published, its scope and both return addresses" \
    "$(said External) $(said 'Publish app') $(said auth/drive.file) $(grep -cxE ' +https://shop.test/api/(login/google|backup/drive)/callback' "$FAKE/said") $(said 'google-keys.sh')" "1 1 1 2 1"
  google 's\n\n\n\n\n\n' --parte correo --domain shop.test >/dev/null
  check "the mail: its own API, scope and address, and its keys in the app" \
    "$(grep -c 'enable gmail.googleapis.com' "$FAKE/calls") $(said auth/gmail.send) $(said https://shop.test/api/mail/callback) $(said 'Claves de servicios')" "1 1 1 1"
  google 's\n\n\n\n\n' --parte ingreso --domain pre.test --ambiente preproduccion >/dev/null
  check "ADR-0057 §6: preproduction without Drive" "$(said drive) $(said /api/login/google/callback)" "0 1"
  google 's\n\n\n\n' --parte ingreso --domain nueva.test --domain-viejo shop.test >/dev/null
  check "another address: only what changes, without deleting the one before" \
    "$(grep -c 'Abrí:' "$FAKE/said") $(grep -cxE ' +https://nueva.test/api/.*' "$FAKE/said") $(said 'sin sacar las que hay') $(said 'Publish app')" "2 2 1 0"
}

test_the_return_addresses_are_checked() {
  setup
  echo p >"$FAKE/projects"
  echo https://shop.test/api/login/google/callback >"$FAKE/uris"
  google "s\n\n\n\n\n$ID\n" --parte ingreso --domain shop.test >/dev/null
  check "the one that is there, the one that is missing, and a notice" \
    "$(said 'login/google/callback: bien') $(said 'backup/drive/callback: falta') $(said AVISO)" "1 1 1"
  check "something that is not an id: it stops, without repeating it" \
    "$(google "s\n\n\n\n\n$SECRET\n" --parte ingreso --domain shop.test) $(said "$SECRET")" "1 0"
}

test_bad_options_are_refused() {
  setup
  check "a part, an environment or an address that is none" \
    "$(google "" --parte x --domain a.test) $(google "" --parte ingreso) $(google "" --parte ingreso --domain https://a.test) $(google "" --parte ingreso --domain a.test --ambiente x) $(google "" --parte correo --domain a.test --ambiente preproduccion) $(wc -l <"$FAKE/calls")" "1 1 1 1 1 0"
}

# google-keys.sh with those answers, on an installation of this app that serves shop.test.
keys() {
  local status=0
  printf '%b' "$1" | DIR=$DIR bash -euo pipefail -c 'source <(sed "s/\[\[ \$EUID -eq 0 \]\]/true/; s#\${BASH_SOURCE\[0\]}#$DIR/google-keys.sh#" "$DIR/google-keys.sh" | sed "\$d")
    APP_HOME=$FAKE_HOME DEPLOY_HOME=$FAKE/lib CADDYFILE=$FAKE/etc/Caddyfile
    wait_health() { :; }
    load_keys' >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}
env_has() { grep -cxF -- "$1" "$FAKE_HOME/env" || true; }

test_the_keys_reach_env_and_nothing_else() {
  setup
  echo 'Environment=BACKUP_ENVIRONMENT=produccion' >"$FAKE_HOME/.config/containers/systemd/$APP_NAME.container"
  printf 'shop.test {\n}\n' >"$FAKE/etc/$APP_NAME.caddy"
  printf 'GOOGLE_CLIENT_ID=\nGOOGLE_CLIENT_SECRET=\nCONTACT_EMAIL=a=b\nOWNER_EMAIL=\n' >"$FAKE_HOME/env"
  chmod 600 "$FAKE_HOME/env"
  cp "$FAKE_HOME/env" "$FAKE/before"
  printf '%s\n%s\n' "$ID" "$SECRET" >"$FAKE/client"
  printf 'https://shop.test/api/%s/callback\n' login/google backup/drive >"$FAKE/uris"
  check "another secret: Google refuses it and nothing changes" \
    "$(keys "$ID\notro-secreto-de-prueba\na@b.com\na@b.com\n") $(said 'Google no reconoce') $(cmp -s "$FAKE/before" "$FAKE_HOME/env" && echo same)" "1 1 same"
  touch "$FAKE/silent"
  check "Google does not answer: nothing changes" "$(keys "$ID\n$SECRET\na@b.com\na@b.com\n") $(cmp -s "$FAKE/before" "$FAKE_HOME/env" && echo same)" "1 same"
  rm "$FAKE/silent"
  check "two emails that differ, or no id: nothing changes" \
    "$(keys "$ID\n$SECRET\na@b.com\nc@b.com\n") $(keys "x\n$SECRET\n") $(cmp -s "$FAKE/before" "$FAKE_HOME/env" && echo same)" "1 1 same"
  check "the good ones: kept in their lines, the rest as it was, 600, and the app starts again" \
    "$(keys "$ID\n$SECRET\nDueno@b.com\ndueno@b.com\n") $(env_has "GOOGLE_CLIENT_ID=$ID") $(env_has "GOOGLE_CLIENT_SECRET=$SECRET") $(env_has OWNER_EMAIL=dueno@b.com) $(env_has CONTACT_EMAIL=a=b) $(wc -l <"$FAKE_HOME/env") $(stat -c %a "$FAKE_HOME/env") $(grep -c "restart $APP_NAME.service" "$FAKE/calls")" \
    "0 1 1 1 1 4 600 1"
  check "both return addresses, as Google sees them" "$(said ': bien')" 2
  check "the secret is never said nor in a command" "$(cat "$FAKE/said" "$FAKE/calls" | grep -c "$SECRET" || true)" 0
  check "again with Enter: the same" "$(keys "\n\n") $(env_has "GOOGLE_CLIENT_SECRET=$SECRET") $(wc -l <"$FAKE_HOME/env")" "0 1 4"
}

run_tests google_test.sh
