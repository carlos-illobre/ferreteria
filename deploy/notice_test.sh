#!/usr/bin/env bash
# Tests of deploy/notice.sh (S1f; deploy/README.md, «Avisos al teléfono del dueño»), for this app and another one
# (test-kit.sh), with a fake curl that keeps its arguments, the config it reads on stdin and the body it sends, and
# fails when $FAKE/down exists.
# Run: bash deploy/notice_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"
TOPIC=$(printf '0123456789abcdef%.0s' 1 2 3 4)

setup() {
  FAKE=$(mktemp -d)
  export FAKE HOME=$FAKE/home PATH=$FAKE/bin:$PATH
  mkdir -p "$HOME/data/notices" "$FAKE/bin"
  printf '%s\n' "$TOPIC" >"$HOME/ntfy-topic"
  printf 'GOOGLE_CLIENT_SECRET=secreto\n' >"$HOME/env"
  cat >"$FAKE/bin/curl" <<'SH'
#!/usr/bin/env bash
[[ ! -f $FAKE/down ]] || exit 22
cat >>"$FAKE/curl-config"
while (($#)); do
  [[ $1 != --data-raw ]] || printf '%s\n' "$2" >>"$FAKE/bodies"
  [[ $1 == --data-raw ]] || echo "$1" >>"$FAKE/curl-args"
  shift
done
SH
  chmod +x "$FAKE/bin/curl"
}

notice() { printf '%s' "$2" >"$HOME/data/notices/$1"; }
bodies() { cat "$FAKE/bodies" 2>/dev/null || true; }
left() { find "$HOME/data/notices" "$HOME/.local/state" -mindepth 1 ! -type d -printf '%f ' 2>/dev/null || true; }
run() { bash "$DIR/notice.sh" >/dev/null 2>&1; }

test_each_notice_goes_to_the_topic_with_the_app_name_and_is_deleted() {
  setup
  notice 1.txt "Al arrancar, el servidor le dio SuperAdministrador a la cuenta del dueño."
  notice 2.txt $'Segundo\naviso\a'
  notice 3.tmp "a medio escribir"
  run
  check "each .txt is sent once, control characters out, UTF-8 kept" "$(bodies)" \
    "$(printf '%s\n' "Al arrancar, el servidor le dio SuperAdministrador a la cuenta del dueño." "Segundoaviso")"
  check "over HTTPS to the topic, with the app's name as the title the listener skips" \
    "$(sort -u "$FAKE/curl-config" | tr '\n' '|')" "header = \"Title: $APP_NAME\"|url = \"https://ntfy.sh/$TOPIC\"|"
  check "sent ones are gone; one still being written stays" "$(left)" "3.tmp "
  check "the topic is never in curl's command line" "$(grep -c "$TOPIC" "$FAKE/curl-args" || true)" 0
}

test_a_link_or_a_long_file_is_dropped_unread() {
  setup
  ln -s "$HOME/env" "$HOME/data/notices/link.txt"
  ln -s "$HOME/ntfy-topic" "$HOME/data/notices/topic.txt"
  mkdir "$HOME/data/notices/dir.txt"
  notice long.txt "$(printf 'a%.0s' {1..501})"
  notice "-starts-with-dash.txt" "@$HOME/env"
  run
  check "nothing a link points to, no folder and nothing over 500 bytes; @ is not a file to curl" "$(bodies)" "@$HOME/env"
  check "all of them gone, the files they pointed to kept" \
    "$(left)$(cat "$HOME/env") $(cat "$HOME/ntfy-topic")" "GOOGLE_CLIENT_SECRET=secreto $TOPIC"
}

test_when_ntfy_fails_the_notice_is_logged_and_dropped() {
  setup
  notice 1.txt "aviso"
  touch "$FAKE/down"
  local status=0 out
  out=$(bash "$DIR/notice.sh" 2>&1) || status=$?
  check "it ends well, says so and drops it (no loop of the path unit)" \
    "$status $(grep -c 'ntfy no tomó un aviso' <<<"$out") $(left)" "0 1 "
}

test_without_a_topic_it_fails_and_sends_nothing() {
  setup
  printf 'short\n' >"$HOME/ntfy-topic"
  notice 1.txt "aviso"
  local status=0
  run || status=$?
  check "a bad topic fails before sending; the notice waits" "$status $(bodies) $(left)" "1  1.txt "
}

run_tests notice.sh
