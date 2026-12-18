#!/usr/bin/env bash
# Tests of deploy/ntfy-listen.sh (ADR-0032 §4) with fake curl (prints the stream in $FAKE/stream and keeps its
# arguments) and systemctl (keeps each start). Run: bash deploy/ntfy-listen_test.sh
set -euo pipefail
LISTEN=$(cd "$(dirname "$0")" && pwd)/ntfy-listen.sh
TOPIC=$(printf '0123456789abcdef%.0s' 1 2 3 4)
failures=0
failed=0

setup() {
  FAKE=$(mktemp -d)
  export FAKE HOME=$FAKE/home PATH=$FAKE/bin:$PATH
  mkdir -p "$HOME" "$FAKE/bin"
  printf 'GOOGLE_CLIENT_SECRET=other\nDEPLOY_NTFY_TOPIC=%s\n' "$TOPIC" >"$HOME/env"
  : >"$FAKE/stream"
  cat >"$FAKE/bin/curl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/curl-args"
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
last_id() { cat "$HOME/.local/state/ferrebress-listen/last-id" 2>/dev/null || true; }
url() { tail -1 "$FAKE/curl-args" | awk '{ print $NF }'; }

check() {
  if [[ $2 == "$3" ]]; then echo "ok   $1"; else
    echo "FAIL $1: expected «$3», got «$2»"
    failures=$((failures + 1))
  fi
}

test_each_message_starts_the_deploy_and_keeps_its_id() {
  setup
  stream '{"id":"open1","time":1,"event":"open","topic":"t"}' \
    '{"id":"msgA","time":2,"expires":9,"event":"message","topic":"t","message":"triggered"}' \
    '{"id":"keep1","time":3,"event":"keepalive","topic":"t"}' \
    '{"id":"msgB","time":4,"expires":9,"event":"message","topic":"t","message":"triggered"}'
  bash "$LISTEN" 2>/dev/null
  check "first connection asks for the last 12 h, over HTTPS" "$(url)" "https://ntfy.sh/$TOPIC/json?since=12h"
  check "one start per message, none for open or keepalive" "$(starts) $(head -1 "$FAKE/starts")" \
    "2 --user start --no-block ferrebress-deploy.service"
  check "keeps the last message id" "$(last_id)" msgB
}

test_reconnecting_asks_since_the_last_id() {
  setup
  stream '{"id":"msgA","time":2,"event":"message","topic":"t"}'
  bash "$LISTEN" 2>/dev/null
  stream '{"id":"open2","time":5,"event":"open","topic":"t"}'
  bash "$LISTEN" 2>/dev/null
  check "a new connection asks since the last id" "$(url)" "https://ntfy.sh/$TOPIC/json?since=msgA"
  check "an open event does not change the kept id" "$(last_id)" msgA
}

test_a_kept_id_that_is_not_an_id_is_ignored() {
  setup
  mkdir -p "$HOME/.local/state/ferrebress-listen"
  echo 'x&since=all' >"$HOME/.local/state/ferrebress-listen/last-id"
  bash "$LISTEN" 2>/dev/null
  check "a bad kept id falls back to 12 h" "$(url)" "https://ntfy.sh/$TOPIC/json?since=12h"
}

test_the_content_cannot_forge_a_message() {
  setup
  stream '{"id":"k","time":1,"event":"keepalive","message":"x\",\"event\":\"message\",\"y"}' \
    'garbage {"id":"g","time":1,"event":"message"}' \
    '{"id":"bad id!","time":1,"event":"message","topic":"t"}' \
    '{"id":"n","time":1,"event":"poll_request","topic":"t"}' \
    'not json at all'
  bash "$LISTEN" 2>/dev/null
  check "escaped quotes, garbage and bad ids start nothing" "$(starts) $(last_id)" "0 "
}

test_an_oversized_line_is_dropped_whole() {
  setup
  stream "$(printf 'A%.0s' {1..4096})"'{"id":"forged","time":1,"event":"message","topic":"t"}' \
    '{"id":"real","time":2,"event":"message","topic":"t"}'
  bash "$LISTEN" 2>/dev/null
  check "no piece of an oversized line counts; the next line does" "$(starts) $(last_id)" "1 real"
}

test_without_a_topic_it_fails_and_reads_nothing() {
  setup
  printf 'DEPLOY_NTFY_TOPIC=short\n' >"$HOME/env"
  local status=0
  bash "$LISTEN" 2>/dev/null || status=$?
  check "a missing or short topic fails before connecting" "$status $(count "$FAKE/curl-args")" "1 0"
}

for test in $(declare -F | awk '$3 ~ /^test_/ { print $3 }'); do
  (
    "$test"
    rm -rf "$FAKE"
    exit "$failures"
  ) || failed=$((failed + 1))
done
[[ $failed -eq 0 ]] || {
  echo "$failed prueba(s) de ntfy-listen.sh fallaron." >&2
  exit 1
}
