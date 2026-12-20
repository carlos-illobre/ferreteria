#!/usr/bin/env bash
# Tests of deploy/ntfy-listen.sh (ADR-0032 §4), for this app and another one (test-kit.sh), with fake curl
# (prints the stream in $FAKE/stream and keeps its arguments and the config it reads on stdin) and systemctl
# (keeps each start).
# Run: bash deploy/ntfy-listen_test.sh
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/test-kit.sh"
TOPIC=$(printf '0123456789abcdef%.0s' 1 2 3 4)

setup() {
  FAKE=$(mktemp -d)
  export FAKE HOME=$FAKE/home PATH=$FAKE/bin:$PATH
  mkdir -p "$HOME" "$FAKE/bin"
  printf 'GOOGLE_CLIENT_SECRET=other\n' >"$HOME/env"
  printf '%s\n' "$TOPIC" >"$HOME/ntfy-topic"
  : >"$FAKE/stream"
  cat >"$FAKE/bin/curl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/curl-args"
[[ " $* " != *" -K - "* ]] || cat >>"$FAKE/curl-config"
cat "$FAKE/stream"
EOF
  cat >"$FAKE/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/starts"
EOF
  chmod +x "$FAKE/bin/"*
}

stream() { printf '%s\n' "$@" >"$FAKE/stream"; }
count() { if [[ -f $1 ]]; then grep -c . "$1"; else echo 0; fi; }
starts() { count "$FAKE/starts"; }
last_id() { cat "$HOME/.local/state/$APP_NAME-listen/last-id" 2>/dev/null || true; }
url() { sed -n 's/^url = "\(.*\)"$/\1/p' "$FAKE/curl-config" | tail -1; }

test_each_message_starts_the_deploy_and_keeps_its_id() {
  setup
  stream '{"id":"open1","time":1,"event":"open","topic":"t"}' \
    '{"id":"msgA","time":2,"expires":9,"event":"message","topic":"t","message":"triggered"}' \
    '{"id":"keep1","time":3,"event":"keepalive","topic":"t"}' \
    '{"id":"msgB","time":4,"expires":9,"event":"message","topic":"t","message":"triggered"}'
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  check "first connection asks for the last 12 h, over HTTPS" "$(url)" "https://ntfy.sh/$TOPIC/json?since=12h"
  check "one start per message, none for open or keepalive" "$(starts) $(head -1 "$FAKE/starts")" \
    "2 --user start --no-block $APP_NAME-deploy.service"
  check "keeps the last message id" "$(last_id)" msgB
}

test_reconnecting_asks_since_the_last_id() {
  setup
  stream '{"id":"msgA","time":2,"event":"message","topic":"t"}'
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  stream '{"id":"open2","time":5,"event":"open","topic":"t"}'
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  check "a new connection asks since the last id" "$(url)" "https://ntfy.sh/$TOPIC/json?since=msgA"
  check "an open event does not change the kept id" "$(last_id)" msgA
}

test_a_kept_id_that_is_not_an_id_is_ignored() {
  setup
  mkdir -p "$HOME/.local/state/$APP_NAME-listen"
  echo 'x&since=all' >"$HOME/.local/state/$APP_NAME-listen/last-id"
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  check "a bad kept id falls back to 12 h" "$(url)" "https://ntfy.sh/$TOPIC/json?since=12h"
}

test_the_content_cannot_forge_a_message() {
  setup
  stream '{"id":"k","time":1,"event":"keepalive","message":"x\",\"event\":\"message\",\"y"}' \
    'garbage {"id":"g","time":1,"event":"message"}' \
    '{"id":"bad id!","time":1,"event":"message","topic":"t"}' \
    '{"id":"n","time":1,"event":"poll_request","topic":"t"}' \
    'not json at all'
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  check "escaped quotes, garbage and bad ids start nothing" "$(starts) $(last_id)" "0 "
}

# S1f: the owner's notices (notice.sh) go to the same topic with a title; they are not deploys.
test_a_notice_with_a_title_starts_no_deploy() {
  setup
  stream '{"id":"note1","time":1,"expires":9,"event":"message","topic":"t","title":"x","message":"Al arrancar"}' \
    '{"id":"fake","time":2,"event":"message","topic":"t","message":"x\",\"title\":\"y"}'
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  check "a titled message starts nothing but is kept as seen; the content cannot forge a title" \
    "$(starts) $(last_id)" "1 fake"
}

test_an_oversized_line_is_dropped_whole() {
  setup
  stream "$(printf 'A%.0s' {1..4096})"'{"id":"forged","time":1,"event":"message","topic":"t"}' \
    '{"id":"real","time":2,"event":"message","topic":"t"}'
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  check "no piece of an oversized line counts; the next line does" "$(starts) $(last_id)" "1 real"
}

test_without_a_topic_it_fails_and_reads_nothing() {
  setup
  printf 'short\n' >"$HOME/ntfy-topic"
  local status=0
  bash "$DIR/ntfy-listen.sh" 2>/dev/null || status=$?
  check "a short topic fails before connecting" "$status $(count "$FAKE/curl-args")" "1 0"
  rm "$HOME/ntfy-topic"
  printf 'DEPLOY_NTFY_TOPIC=%s\n' "$TOPIC" >"$HOME/env"
  status=0
  bash "$DIR/ntfy-listen.sh" 2>/dev/null || status=$?
  check "no topic file: fails, and never reads the topic from env" "$status $(count "$FAKE/curl-args")" "1 0"
}

test_the_topic_is_never_in_the_command_line() {
  setup
  stream '{"id":"msgA","time":2,"event":"message","topic":"t"}'
  bash "$DIR/ntfy-listen.sh" 2>/dev/null
  check "curl gets the topic on stdin, not in its arguments (ADR-0032 §4)" \
    "$(grep -c "$TOPIC" "$FAKE/curl-args" || true) $(grep -c "$TOPIC" "$FAKE/curl-config")" "0 1"
}

run_tests ntfy-listen.sh
