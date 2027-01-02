#!/usr/bin/env bash
# Tests of deploy/switch.sh (ADR-0032 §5, ADR-0041 §2, §4 and §6) with fake podman, systemctl, git, curl and
# cosign and a real SQLite database, for this app and another one (test-kit.sh): an image's digest is
# sha256:<its commit>; the tag :main is the commit in main (none if the file is empty), its label that commit or
# the one in label; ghcr-down makes every pull fail and offline git. cosign finds a signature for a digest and a
# commit in each line of signed, «<digest> <commit> <certificate identity>», and matches the identity with
# signature.sh's own pattern (grep -P, the same syntax as Go's). The instance «runs» the commit of the digest in the Quadlet's
# Image= line and answers only at app.conf's health endpoint; it fails its health if that commit is in broken,
# reports it with the suffix in suffix (commit and suffix), and «migrates» the database (a new table) when the
# commit in migrates starts. Run: bash deploy/switch_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"
REPO=ghcr.io/owner/ferreteria
OLD=$(printf 'a%.0s' {1..40})
MAIN=$(printf 'b%.0s' {1..40})
OTHER=$(printf 'c%.0s' {1..40})
IDENTITY=https://github.com/owner/ferreteria/.github/workflows/deploy.yml@refs/heads/main

# The fakes read and write the state of the fake machine in $FAKE.
fakes() {
  mkdir -p "$FAKE/bin"
  cat >"$FAKE/bin/id" <<'EOF'
#!/usr/bin/env bash
if [[ $1 == -un ]]; then echo "$FAKE_APP"; else echo 1001; fi
EOF
  cat >"$FAKE/bin/git" <<EOF
#!/usr/bin/env bash
echo "git \$*" >>"\$FAKE/calls"
[[ ! -f \$FAKE/offline ]] || exit 128
printf '%s\trefs/heads/main\n' "$MAIN"
EOF
  cat >"$FAKE/bin/curl" <<'EOF'
#!/usr/bin/env bash
# Only the health endpoint on the app's socket (ADR-0043 §3).
[[ $* == *"--unix-socket /run/$FAKE_APP-web/http.sock http://localhost$FAKE_HEALTH" ]] || exit 22
running=$(cat "$FAKE/running")
[[ -n $running ]] || exit 7
grep -qx "$running" "$FAKE/broken" 2>/dev/null && exit 22
read -r commit suffix 2>/dev/null <"$FAKE/suffix" || true
[[ $running == "${commit:-}" ]] || suffix=""
printf '{"other":"x","%s":"%s%s"}' "$FAKE_FIELD" "$running" "$suffix"
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo "systemctl $*" >>"$FAKE/calls"
case $* in
  *restart* | *start*)
    sed -n 's/^Image=.*@sha256:\(.\{40\}\).*/\1/p' "$HOME/.config/containers/systemd/$FAKE_APP.container" >"$FAKE/running"
    if grep -qxF "$(cat "$FAKE/running")" "$FAKE/migrates" 2>/dev/null; then
      python3 -I -c 'import sqlite3, sys; sqlite3.connect(sys.argv[1]).execute("create table migrated (x integer)")' "$FAKE_DB"
    fi
    ;;
  *stop*) : >"$FAKE/running" ;;
esac
exit 0
EOF
  cat >"$FAKE/bin/podman" <<'EOF'
#!/usr/bin/env bash
echo "podman $*" >>"$FAKE/calls"
tag=${*: -1:1}
tag=${tag##*:}
[[ $tag != main && $tag != estable ]] || tag=$(cat "$FAKE/$tag" 2>/dev/null)
case $1 in
  pull) [[ ! -f $FAKE/ghcr-down && -n $tag ]] && grep -qx "$tag" "$FAKE/published" ;;
  image) if [[ $* == *Labels* ]]; then cat "$FAKE/label" 2>/dev/null || echo "$tag"; else echo "sha256:$tag"; fi ;;
  images) cat "$FAKE/images" ;;
  *) exit 0 ;;
esac
EOF
  cat >"$FAKE/bin/cosign" <<'EOF'
#!/usr/bin/env bash
echo "cosign $*" >>"$FAKE/calls"
[[ $1 == verify ]] || exit 1
image=${*: -1:1} commit="" identity="" issuer=""
while [[ $# -gt 0 ]]; do
  case $1 in
    -a) case $2 in commit=*) commit=${2#commit=} ;; *) canal=$2 ;; esac ;;
    --certificate-identity-regexp) identity=$2 ;;
    --certificate-oidc-issuer) issuer=$2 ;;
  esac
  shift
done
[[ $issuer == https://token.actions.githubusercontent.com ]] || exit 1
found=""
while read -r digest signed san when; do
  [[ $digest == "${image#*@}" && $signed == "$commit" ]] && grep -qP "$identity" <<<"$san" || continue
  found+="{\"optional\":{\"canal\":\"estable\",\"commit\":\"$signed\",\"orden\":\"$when\"}}"
done <"$FAKE/signed"
[[ -z $found ]] || { [[ ${canal:-canal=estable} == canal=estable ]] && echo "[$found]" && exit 0; }
echo "Error: no matching signatures" >&2
exit 10
EOF
  printf '#!/usr/bin/env bash\n' >"$FAKE/bin/sleep"
  chmod +x "$FAKE/bin/"*
}

# deploy.yml on main of this repository signed that commit's image.
sign() { printf 'sha256:%s %s %s\n' "$1" "${2:-$1}" "${3:-$IDENTITY}" >>"$FAKE/signed"; }

setup() {
  FAKE=$(mktemp -d)
  export FAKE HOME=$FAKE/home PATH=$FAKE/bin:$PATH FAKE_APP=$APP_NAME FAKE_HEALTH=$APP_HEALTH_PATH \
    FAKE_FIELD=$APP_VERSION_FIELD FAKE_DB=$FAKE/home/data/$APP_DB_FILE
  mkdir -p "$HOME/.config/containers/systemd"
  printf 'Image=%s@sha256:%s\nVolume=/run/%s-web:/run/web\n' "$REPO" "$OLD" "$APP_NAME" >"$(quadlet)"
  echo "$OLD" >"$FAKE/running"
  printf '%s\n%s\n' "$OLD" "$MAIN" >"$FAKE/published"
  echo "$MAIN" >"$FAKE/main"
  printf 'id1 sha256:%s\nid2 sha256:%s\nid3 sha256:%s\n' "$OTHER" "$OLD" "$MAIN" >"$FAKE/images"
  : >"$FAKE/calls"
  : >"$FAKE/signed"
  sign "$OLD"
  sign "$MAIN"
  mkdir -p "$(dirname "$FAKE_DB")"
  python3 -I -c 'import sqlite3, sys
db = sqlite3.connect(sys.argv[1])
db.execute("create table sale (x integer)")
db.execute("insert into sale values (1)")
db.commit()' "$FAKE_DB"
  fakes
}

tables() { python3 -I -c 'import sqlite3, sys; print(" ".join(r[0] for r in sqlite3.connect(sys.argv[1]).execute("select name from sqlite_master where type = \"table\" order by name")))' "$1"; }
backups() { find "$HOME/backups" -name '*.db' -printf '%f %m\n' 2>/dev/null | sort; }

quadlet() { echo "$HOME/.config/containers/systemd/$APP_NAME.container"; }
image_line() { sed -n 's/^Image=//p' "$(quadlet)"; }

test_deploys_the_image_of_main_and_keeps_two_images() {
  setup
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "deploys the image :main (ADR-0032 §5)" "$status $(image_line)" "0 $REPO@sha256:$MAIN"
  check "pulls :main, pins its digest, asks GitHub nothing" "$(grep -c "pull -q $REPO:main" "$FAKE/calls") $(grep -c '^git' "$FAKE/calls" || true)" "1 0"
  check "removes only the image that is neither current nor previous" "$(grep -E 'rmi' "$FAKE/calls")" "podman rmi id1"
}

test_does_nothing_when_main_is_the_running_image() {
  setup
  echo "$OLD" >"$FAKE/main"
  echo BACKUP_ENVIRONMENT=pruebas >"$HOME/env"
  local out
  out=$(bash "$DIR/switch.sh" 2>&1)
  check "same digest (a docs-only merge, a boot): nothing, once it said its installation (ADR-0057 §2)" "$out" \
    "Instalación: $APP_NAME (pruebas)
Ya está desplegado $OLD."
  check "same digest: no restart, no database copy" "$(grep -c systemctl "$FAKE/calls" || true) $(backups | wc -l)" "0 0"
}

test_health_must_report_the_commit_of_the_label() {
  setup
  echo "$OTHER" >"$FAKE/label"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "health reports another commit than the label: rolls back" "$status $(image_line)" "1 $REPO@sha256:$OLD"
  rm -rf "$FAKE"
  setup
  echo "dev" >"$FAKE/label"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "a :main without a commit label: fails, nothing restarted" "$status $(grep -c systemctl "$FAKE/calls" || true) $(image_line)" "1 0 $REPO@sha256:$OLD"
}

test_without_the_main_tag_it_deploys_the_last_commit_of_main() {
  setup
  : >"$FAKE/main"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "no :main yet: the last commit of main, as before" "$status $(image_line) $(grep -c 'ls-remote' "$FAKE/calls")" "0 $REPO@sha256:$MAIN 1"
  rm -rf "$FAKE"
  setup
  : >"$FAKE/main"
  printf '%s\n' "$OLD" >"$FAKE/published"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "no :main and main's commit has no image: exit 0, same image" "$status $(image_line)" "0 $REPO@sha256:$OLD"
}

test_rolls_back_when_the_new_version_is_not_healthy() {
  setup
  echo "$MAIN" >"$FAKE/broken"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "unhealthy: back to the previous digest and fails (ADR-0041 §2)" "$status $(image_line) $(cat "$FAKE/running")" "1 $REPO@sha256:$OLD $OLD"
  check "unhealthy: no image removed" "$(grep -c rmi "$FAKE/calls" || true)" 0
}

test_goes_back_to_a_given_commit() {
  setup
  echo "$MAIN" >"$FAKE/running"
  sed -i "s/sha256:$OLD/sha256:$MAIN/" "$(quadlet)"
  local status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$OLD" >/dev/null 2>&1 || status=$?
  check "switch.sh <commit> goes back (ADR-0041 §4)" "$status $(image_line)" "0 $REPO@sha256:$OLD"
}

test_refuses_a_second_switch_within_a_minute() {
  setup
  bash "$DIR/switch.sh" >/dev/null 2>&1
  local status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$OLD" >/dev/null 2>&1 || status=$?
  check "a second switch within 60 s fails and changes nothing" "$status $(image_line)" "1 $REPO@sha256:$MAIN"
}

test_refuses_bad_targets() {
  setup
  local status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" abc >/dev/null 2>&1 || status=$?
  check "a short commit is refused" "$status $(grep -c pull "$FAKE/calls" || true)" "1 0"
  status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$OTHER" >/dev/null 2>&1 || status=$?
  check "a commit without an image is refused and nothing changes" "$status $(image_line)" "1 $REPO@sha256:$OLD"
  status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$OLD" "$MAIN" >/dev/null 2>&1 || status=$?
  check "more than one argument is refused" "$status" 1
}

test_a_quadlet_without_the_socket_is_refused() {
  setup
  sed -i 's#^Volume=.*#PublishPort=127.0.0.1:3100:3000#' "$(quadlet)"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "an older Quadlet (a port, no socket): fails before pulling, nothing changes" \
    "$status $(grep -c pull "$FAKE/calls" || true) $(image_line)" "1 0 $REPO@sha256:$OLD"
}

test_copies_the_database_before_switching() {
  setup
  bash "$DIR/switch.sh" >/dev/null 2>&1
  local copy
  copy=$(find "$HOME/backups" -name "*-$OLD.db")
  check "a copy named after the old commit, 600" "$(backups | sed 's/^[0-9TZ]*-//')" "$OLD.db 600"
  check "the copy is the database" "$(tables "$copy")" "sale"
}

test_keeps_the_last_five_copies() {
  setup
  mkdir -p "$HOME/backups"
  for day in 01 02 03 04 05 06; do touch "$HOME/backups/200001${day}T000000Z-old.db"; done
  bash "$DIR/switch.sh" >/dev/null 2>&1
  check "five copies, the oldest ones gone" "$(backups | wc -l) $(backups | head -1 | cut -c1-16)" "5 20000103T000000Z"
  check "the new copy is kept" "$(backups | grep -c "$OLD")" 1
}

test_a_failed_migration_restores_the_database_copy() {
  setup
  echo "$MAIN" >"$FAKE/broken"
  echo "$MAIN" >"$FAKE/migrates"
  touch "$FAKE_DB-wal"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "rolled back: old image, the database as before the switch" "$status $(image_line) $(tables "$FAKE_DB")" "1 $REPO@sha256:$OLD sale"
  check "the WAL of the new version is gone" "$([[ -e $FAKE_DB-wal ]] && echo kept || echo gone)" gone
}

test_only_the_exact_commit_counts_as_deployed() {
  setup
  echo "$MAIN -dirty" >"$FAKE/suffix"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "a version that only starts with the commit rolls back" "$status $(image_line)" "1 $REPO@sha256:$OLD"
}

test_without_ghcr_the_current_version_stays() {
  setup
  touch "$FAKE/ghcr-down" "$FAKE/offline"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "GHCR and GitHub unreachable: exit 0, no restart, same image" "$status $(grep -c systemctl "$FAKE/calls" || true) $(image_line)" "0 0 $REPO@sha256:$OLD"
  rm "$FAKE/offline"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "GHCR unreachable, GitHub up: exit 0, same image" "$status $(image_line)" "0 $REPO@sha256:$OLD"
}

test_without_a_database_it_switches_without_a_copy() {
  setup
  local copy status=0
  copy=$(deploy_copy APP_DB_FILE=)
  bash "$copy/switch.sh" >/dev/null 2>&1 || status=$?
  check "no APP_DB_FILE: deploys :main, no copy" "$status $(image_line) $(backups | wc -l)" "0 $REPO@sha256:$MAIN 0"
  rm -rf "$FAKE"
  setup
  echo "$MAIN" >"$FAKE/broken"
  status=0
  bash "$copy/switch.sh" >/dev/null 2>&1 || status=$?
  check "no APP_DB_FILE, unhealthy: back to the previous image, database untouched" \
    "$status $(image_line) $(tables "$FAKE_DB")" "1 $REPO@sha256:$OLD sale"
  rm -rf "$copy"
}

test_deploys_only_what_deploy_yml_on_main_signed() {
  setup
  : >"$FAKE/signed"
  sign "$OLD"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "an unsigned :main: fails, nothing restarted, no copy (ADR-0041 §6)" \
    "$status $(grep -c systemctl "$FAKE/calls" || true) $(backups | wc -l) $(image_line)" "1 0 0 $REPO@sha256:$OLD"
  local san
  for san in "${IDENTITY%@*}@refs/heads/feature" "${IDENTITY/deploy.yml/other.yml}" \
    "${IDENTITY/ferreteria/ferreteria-copy}" "${IDENTITY/owner/other}" "${IDENTITY%main}MAIN" "$IDENTITY-x"; do
    rm -rf "$FAKE"
    setup
    : >"$FAKE/signed"
    sign "$MAIN" "$MAIN" "$san"
    status=0
    bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
    check "signed by ${san#https://github.com/}: refused" "$status $(image_line)" "1 $REPO@sha256:$OLD"
  done
  rm -rf "$FAKE"
  setup
  : >"$FAKE/signed"
  sign "$MAIN" "$MAIN" "${IDENTITY/owner\/ferreteria/Owner/Ferreteria}"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "the repository's name in GitHub's case: deployed" "$status $(image_line)" "0 $REPO@sha256:$MAIN"
}

test_the_label_counts_only_if_the_signature_names_that_commit() {
  setup
  : >"$FAKE/signed"
  sign "$MAIN" "$OTHER"
  local status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "a signature for another commit than the label: refused" "$status $(image_line)" "1 $REPO@sha256:$OLD"
}

test_a_commit_given_by_hand_must_be_signed_too() {
  setup
  echo "$MAIN" >"$FAKE/running"
  sed -i "s/sha256:$OLD/sha256:$MAIN/" "$(quadlet)"
  : >"$FAKE/signed"
  local status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$OLD" >/dev/null 2>&1 || status=$?
  check "switch.sh <commit> without its signature: refused, nothing restarted" \
    "$status $(grep -c systemctl "$FAKE/calls" || true) $(image_line)" "1 0 $REPO@sha256:$MAIN"
  rm -rf "$FAKE"
  setup
  : >"$FAKE/main"
  : >"$FAKE/signed"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "no :main yet and main's image unsigned: refused" "$status $(image_line)" "1 $REPO@sha256:$OLD"
}

test_the_running_image_is_not_checked_again() {
  setup
  echo "$OLD" >"$FAKE/main"
  bash "$DIR/switch.sh" >/dev/null 2>&1
  check "same digest: no signature check (a boot needs no Sigstore)" "$(grep -c '^cosign' "$FAKE/calls" || true)" 0
}

test_the_copies_stay_out_of_the_container() {
  setup
  echo "$OLD ../../x" >"$FAKE/suffix"
  bash "$DIR/switch.sh" >/dev/null 2>&1
  check "a running version that is not a commit names the copy «unknown», in ~/backups (ADR-0032 §5)" \
    "$(backups | sed 's/^[0-9TZ]*-//') $(find "$HOME" -name 'x.db' | wc -l)" "unknown.db 600 0"
  check "nothing in data/backups, which the container can write" "$([[ -e $HOME/data/backups ]] && echo there || echo none)" none
}

test_a_version_by_hand_names_the_installation() {
  setup
  echo "$MAIN" >"$FAKE/running"
  sed -i "s/sha256:$OLD/sha256:$MAIN/" "$(quadlet)"
  local status name
  for name in "" "otra-$APP_NAME"; do
    status=0
    bash "$DIR/switch.sh" ${name:+--instalacion "$name"} "$OLD" >"$FAKE/said" 2>&1 || status=$?
    check "RF-CF-24, S7 DEP-3: a commit by hand ${name:+named $name}${name:-without a name}: refused before pulling, nothing changes" \
      "$status $(grep -c -e pull -e systemctl "$FAKE/calls" || true) $(image_line) $(grep -c -e 'nombrá la instalación' -e "Esta instalación es $APP_NAME" "$FAKE/said")" \
      "1 0 $REPO@sha256:$MAIN 1"
  done
  status=0
  bash "$DIR/switch.sh" --instalacion >/dev/null 2>&1 || status=$?
  check "S7 DEP-3: --instalacion without its name: refused" "$status $(grep -c pull "$FAKE/calls" || true)" "1 0"
}

test_without_room_for_the_copy_it_does_not_switch() {
  setup
  # shellcheck disable=SC2016 # expanded by the fake
  printf '#!/usr/bin/env bash\nprintf "Avail\\n%%s\\n" "$(cat "$FAKE/free")"\n' >"$FAKE/bin/df"
  chmod +x "$FAKE/bin/df"
  echo $(($(stat -c %s "$FAKE_DB") * 2 - 1)) >"$FAKE/free"
  local status=0
  bash "$DIR/switch.sh" >"$FAKE/said" 2>&1 || status=$?
  check "S7 DEP-5: less free than twice the database: no copy, no switch, it says why" \
    "$status $(backups | wc -l) $(grep -c systemctl "$FAKE/calls" || true) $(image_line) $(grep -c 'No hay lugar' "$FAKE/said")" \
    "1 0 0 $REPO@sha256:$OLD 1"
  echo $(($(stat -c %s "$FAKE_DB") * 2)) >"$FAKE/free"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "S7 DEP-5: with room for it, it switches" "$status $(image_line) $(backups | wc -l)" "0 $REPO@sha256:$MAIN 1"
}

test_a_signature_ghcr_shows_late_is_found() {
  setup
  # cosign finds nothing the first time (GHCR has not shown the signature yet), then finds it.
  # shellcheck disable=SC2016 # expanded by the fake
  sed -i '3i if [[ ! -f $FAKE/seen-once ]]; then touch "$FAKE/seen-once"; echo "Error: no signatures found" >&2; exit 10; fi' "$FAKE/bin/cosign"
  local status=0
  bash "$DIR/switch.sh" >"$FAKE/said" 2>&1 || status=$?
  check "a signature GHCR shows a moment later: deployed, after saying it looks again" \
    "$status $(image_line) $(grep -c '^cosign verify' "$FAKE/calls") $(grep -c 'pruebo de nuevo en 10 s' "$FAKE/said")" \
    "0 $REPO@sha256:$MAIN 2 1"
  rm -rf "$FAKE"
  setup
  : >"$FAKE/signed"
  sign "$OLD"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "ADR-0041 §6: never signed: refused after three looks, nothing restarted, no copy" \
    "$status $(grep -c '^cosign verify' "$FAKE/calls") $(grep -c systemctl "$FAKE/calls" || true) $(backups | wc -l) $(image_line)" \
    "1 3 0 0 $REPO@sha256:$OLD"
}

# A preproduction install (ADR-0057 §2 and §4): its names from deploy/ambiente next to the script, and a version
# only by its commit, signed as always.
test_preproduction_takes_only_a_signed_commit() {
  local copy out status=0
  copy=$(deploy_copy)
  echo preproduccion >"$copy/ambiente"
  DIR=$copy APP_NAME=$APP_NAME-preproduccion
  setup
  out=$(bash "$DIR/switch.sh" 2>&1) || status=$?
  check "RF-CF-25: without a commit it stops once it said its installation, and touches nothing" \
    "$status $(head -1 <<<"$out") $(wc -l <"$FAKE/calls") $(image_line)" \
    "1 Instalación: $APP_NAME (preproduccion) 0 $REPO@sha256:$OLD"
  : >"$FAKE/signed"
  sign "$OLD"
  status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$MAIN" >/dev/null 2>&1 || status=$?
  check "RF-CF-25: a commit deploy.yml on main did not sign: nothing restarted, no copy" \
    "$status $(grep -c systemctl "$FAKE/calls" || true) $(backups | wc -l) $(image_line)" "1 0 0 $REPO@sha256:$OLD"
  sign "$MAIN"
  status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$MAIN" >/dev/null 2>&1 || status=$?
  check "RF-CF-21: a signed commit, in the preproduction user's Quadlet, on its socket" \
    "$status $(image_line) $(backups | wc -l)" "0 $REPO@sha256:$MAIN 1"
  sign "$OTHER"
  status=0
  bash "$DIR/switch.sh" --construida "sha256:$OTHER" "$(image_line)" >"$FAKE/said" 2>&1 || status=$?
  check "RF-CF-25: nor one built here" "$status $(grep -c 'solo acepta imágenes firmadas' "$FAKE/said") $(image_line)" "1 1 $REPO@sha256:$MAIN"
  rm -rf "$copy"
}

APPROVER=https://github.com/owner/ferreteria/.github/workflows/publicar.yml@refs/heads/main
# The owner approved that commit for production then: publicar.yml on main signed it and moved :estable.
approve() {
  echo "$1" >"$FAKE/estable"
  sign "$1" "$1" "${3:-$APPROVER} $2"
}

# A production install, whose version runs since second 1000.
production() {
  copy=$(deploy_copy)
  echo produccion >"$copy/ambiente"
  DIR=$copy APP_NAME=$APP_NAME-produccion
  setup
  mkdir -p "$HOME/.local/state/$APP_NAME-deploy"
  echo 1000 >"$HOME/.local/state/$APP_NAME-deploy/approved"
}
said_status() {
  local status=0
  rm -f "$HOME/.local/state/$APP_NAME-deploy/last-switch"
  bash "$DIR/switch.sh" "$@" >"$FAKE/said" 2>&1 || status=$?
  echo "$status"
}

test_production_takes_only_what_the_owner_approved() {
  local copy
  production
  check "RNF-18: nothing approved yet: the version stays, no error" "$(said_status) $(image_line)" "0 $REPO@sha256:$OLD"
  echo "$MAIN" >"$FAKE/estable"
  check "RNF-18: someone moved the tag to a version of main, signed by deploy.yml but not approved: refused" \
    "$(said_status) $(image_line) $(grep -c 'no tiene la aprobación' "$FAKE/said")" "1 $REPO@sha256:$OLD 1"
  approve "$MAIN" 2000 "https://github.com/owner/ferreteria/.github/workflows/publicar.yml@refs/heads/other"
  check "RNF-18: approved from another branch: refused" "$(said_status) $(image_line)" "1 $REPO@sha256:$OLD"
  approve "$MAIN" 900
  check "RNF-18: an approval from before the last change (a notice sent again): it stays, no restart" \
    "$(said_status) $(image_line) $(grep -c systemctl "$FAKE/calls" || true)" "0 $REPO@sha256:$OLD 0"
  approve "$MAIN" 2000
  check "RNF-18: approved: a copy of the database, and that version; :main is never asked for" \
    "$(said_status) $(image_line) $(backups | wc -l) $(grep -c ":main" "$FAKE/calls" || true)" "0 $REPO@sha256:$MAIN 1 0"
  check "RNF-18: back by hand, the same approval does not put it again" \
    "$(said_status --instalacion "$APP_NAME" "$OLD") $(said_status) $(image_line)" "0 0 $REPO@sha256:$OLD"
  rm -rf "$copy"
}

test_production_goes_back_by_itself_and_does_not_try_again() {
  local copy
  production
  approve "$MAIN" 2000
  echo "$MAIN" >"$FAKE/broken"
  check "RNF-18: an approved version that does not answer: back to the one before" "$(said_status) $(image_line)" "1 $REPO@sha256:$OLD"
  : >"$FAKE/calls"
  check "RNF-18: and another notice does not try it again" "$(said_status) $(image_line) $(grep -c systemctl "$FAKE/calls" || true)" "0 $REPO@sha256:$OLD 0"
  approve "$MAIN" 3000
  # A copy's name has the second: never two in one, with the minute between switches.
  rm -r "$FAKE/broken" "${HOME:?}/backups"
  check "RNF-18: approved again, it does" "$(said_status) $(image_line)" "0 $REPO@sha256:$MAIN"
  rm -rf "$copy"
}

sales() { python3 -I -c 'import sqlite3, sys; print(sqlite3.connect(sys.argv[1]).execute("select count(*) from sale").fetchone()[0])' "$FAKE_DB"; }
sell() { python3 -I -c 'import sqlite3, sys
db = sqlite3.connect(sys.argv[1]); db.execute("insert into sale values (2)"); db.commit()' "$FAKE_DB"; }

test_going_back_to_the_version_before() {
  setup
  check "nothing to go back to: it says so" "$(said_status --instalacion "$APP_NAME" --volver) $(image_line)" "1 $REPO@sha256:$OLD"
  said_status >/dev/null
  sell
  check "ADR-0041 §4: the database has the same shape: back with today's data" \
    "$(said_status --instalacion "$APP_NAME" --volver) $(image_line) $(sales) $(grep -c 'sin perder nada' "$FAKE/said")" "0 $REPO@sha256:$OLD 2 1"
  rm -rf "$FAKE"
  setup
  echo "$MAIN" >"$FAKE/migrates"
  said_status >/dev/null
  sell
  : >"$FAKE/calls"
  check "ADR-0041 §4: the version changed the database: it stops before anything and says what would be lost" \
    "$(said_status --instalacion "$APP_NAME" --volver) $(image_line) $(grep -c 'SE PIERDE TODO LO HECHO DESPUÉS' "$FAKE/said") $(grep -c systemctl "$FAKE/calls" || true) $(sales)" "1 $REPO@sha256:$MAIN 1 0 2"
  check "ADR-0041 §4: with --con-copia, the version before with the database of then; today's stays as a copy" \
    "$(said_status --instalacion "$APP_NAME" --volver --con-copia) $(image_line) $(sales) $(tables "$FAKE_DB") $(backups | wc -l) $(tables "$(find "$HOME/backups" -name "*-$MAIN.db")")" \
    "0 $REPO@sha256:$OLD 1 sale 2 migrated sale"
  rm -rf "$FAKE"
  setup
  echo "$MAIN" >"$FAKE/migrates"
  said_status >/dev/null
  sell
  echo "$OLD" >"$FAKE/broken"
  check "the one before does not answer either: the version and the data of now stay" \
    "$(said_status --instalacion "$APP_NAME" --volver --con-copia) $(image_line) $(sales) $(tables "$FAKE_DB")" "1 $REPO@sha256:$MAIN 2 migrated sale"
  check "it names the installation, like every order that changes the database" "$(said_status --volver) $(image_line)" "1 $REPO@sha256:$MAIN"
}

# An image built here by build-here.sh (ADR-0032 §11), of commit $1 with the history after it, noted by root next to a copy
# of the scripts; sets DIR to that copy.
built_here() {
  DIR=$(deploy_copy)
  mkdir "$DIR/built"
  echo "$REPO" >"$DIR/built/repository"
  printf '%s\n' "$@" >"$DIR/built/$(built_digest "$1")"
}
built_digest() { printf '%s%024d' "$1" 0; }

test_the_automatic_deploy_over_an_image_built_here() {
  local from=$DIR
  setup
  built_here "$OTHER" "$MAIN" "$OLD"
  local status=0 local_image
  local_image=localhost/$APP_NAME@sha256:$(built_digest "$OTHER")
  sed -i "s#^Image=.*#Image=$local_image#" "$(quadlet)"
  echo "$OTHER" >"$FAKE/running"
  bash "$DIR/switch.sh" >"$FAKE/said" 2>&1 || status=$?
  check "ADR-0032 §11: :main is older than the version built here: it stays, nothing restarted, no error" \
    "$status $(image_line) $(grep -c systemctl "$FAKE/calls" || true) $(grep -c 'es más vieja que la versión construida acá' "$FAKE/said")" \
    "0 $local_image 0 1"
  check "and it says it has no signature of GitHub" "$(grep -c "construida en este servidor.*$OTHER" "$FAKE/said")" 1
  status=0
  bash "$DIR/switch.sh" --instalacion "$APP_NAME" "$OLD" >/dev/null 2>&1 || status=$?
  check "going back by hand to a signed one: as always" "$status $(image_line)" "0 $REPO@sha256:$OLD"
  rm -rf "$FAKE" "$DIR"
  DIR=$from
  setup
  built_here "$MAIN" "$OLD"
  local_image=localhost/$APP_NAME@sha256:$(built_digest "$MAIN")
  sed -i "s#^Image=.*#Image=$local_image#" "$(quadlet)"
  echo "$MAIN" >"$FAKE/running"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "the same commit, signed: it takes its place" "$status $(image_line)" "0 $REPO@sha256:$MAIN"
  rm -rf "$FAKE" "$DIR"
  DIR=$from
  setup
  built_here "$OTHER" "$OLD"
  local_image=localhost/$APP_NAME@sha256:$(built_digest "$OTHER")
  sed -i "s#^Image=.*#Image=$local_image#" "$(quadlet)"
  echo "$OTHER" >"$FAKE/running"
  : >"$FAKE/signed"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "ADR-0041 §6: a newer one without signature: refused" "$status $(image_line)" "1 $local_image"
  sign "$MAIN"
  echo "$MAIN" >"$FAKE/broken"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "a newer one, signed but unhealthy: back to the one built here" "$status $(image_line) $(cat "$FAKE/running")" "1 $local_image $OTHER"
  # As if the minute between two deploys had passed: the copy of the database is named by its second, and another one in that
  # same second would find its name taken.
  rm -r "$FAKE/broken" "$HOME/.local/state/$APP_NAME-deploy/last-switch" "$HOME/backups"
  status=0
  bash "$DIR/switch.sh" >/dev/null 2>&1 || status=$?
  check "a newer one, signed: it takes its place" "$status $(image_line)" "0 $REPO@sha256:$MAIN"
  rm -rf "$DIR"
}

test_an_image_with_a_local_name_needs_roots_note() {
  setup
  built_here "$MAIN" "$OLD"
  local status=0 local_image before
  before=$(image_line)
  bash "$DIR/switch.sh" --construida "sha256:$(built_digest "$OTHER")" "$before" >/dev/null 2>&1 || status=$?
  check "ADR-0032 §11: a digest build-here.sh did not note: refused" "$status $(image_line) $(grep -c systemctl "$FAKE/calls" || true)" "1 $before 0"
  status=0
  bash "$DIR/switch.sh" --construida "sha256:$(built_digest "$MAIN")" "$REPO@sha256:$OTHER" >/dev/null 2>&1 || status=$?
  check "another version runs than when the build began: refused" "$status $(image_line)" "1 $before"
  status=0
  bash "$DIR/switch.sh" --construida "sha256:$(built_digest "$MAIN")" "$before" >/dev/null 2>&1 || status=$?
  check "its digest and the same version: deployed, the database copied, no signature asked" \
    "$status $(image_line) $(backups | wc -l) $(grep -c '^cosign' "$FAKE/calls" || true)" \
    "0 localhost/$APP_NAME@sha256:$(built_digest "$MAIN") 1 0"
  local_image=localhost/$APP_NAME@sha256:$(built_digest "$OTHER")
  sed -i "s#^Image=.*#Image=$local_image#" "$(quadlet)"
  rm "$HOME/.local/state/$APP_NAME-deploy/last-switch"
  status=0
  bash "$DIR/switch.sh" >"$FAKE/said" 2>&1 || status=$?
  check "an installed local image without a note: the automatic deploy does not guess, and says so" \
    "$status $(image_line) $(grep -c 'no la construyó deploy/build-here.sh' "$FAKE/said")" "1 $local_image 2"
  rm -rf "$DIR"
}

run_tests switch.sh
