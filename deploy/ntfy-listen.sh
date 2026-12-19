#!/usr/bin/env bash
# The deploy notice (ADR-0032 §4): one outgoing connection to the secret ntfy topic in ~/ntfy-topic; for
# each message it starts <APP_NAME>-deploy.service (switch.sh with no arguments, the image :main). The
# server opens no port and the message's content is ignored: only its event, its id and whether it has a title are
# read, with strict patterns, from lines of at most 4 KiB. A message with a title is a notice for the owner's phone
# (notice.sh), not a deploy: it starts nothing. The last id is kept, so that on reconnecting the notices sent meanwhile
# arrive (ntfy keeps them 12 h). It ends when the connection does (no data for 2 minutes: ntfy sends a
# keepalive every 45 s); <APP_NAME>-listen.service starts it again. Run by that unit, as the app's user, from
# root's copy next to app.conf (install-common.sh). The topic goes to curl on stdin, never in its command line,
# which any user of the machine can read. Generic.
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/app.conf"

# Its own file, not env: the container never gets it.
TOPIC_FILE=$HOME/ntfy-topic
STATE=$HOME/.local/state/$APP_NAME-listen
NTFY=https://ntfy.sh
MAX_LINE=4096

topic() {
  sed -n '/^[0-9a-f]\{32,64\}$/p' "$TOPIC_FILE" 2>/dev/null || true
}

# The last id seen, or the 12 h ntfy keeps the first time.
since() {
  local id
  id=$(cat "$STATE/last-id" 2>/dev/null) || true
  if [[ $id =~ ^[A-Za-z0-9]{1,32}$ ]]; then echo "$id"; else echo 12h; fi
}

# A line of ntfy's JSON stream: {"id":"…","time":…,"event":"message",…,"title":"…",…}. A quote inside the
# content is always escaped (\"), so the content cannot forge the id at the start of the line, the event field nor
# a title field.
on_line() {
  local line=$1
  [[ $line =~ ^\{\"id\":\"([A-Za-z0-9]{1,32})\", ]] || return 0
  local id=${BASH_REMATCH[1]}
  [[ $line =~ ,\"event\":\"message\", ]] || return 0
  # Several notices at once start it once: a start while it is queued or running joins that job.
  if [[ ! $line =~ ,\"title\": ]]; then
    systemctl --user start --no-block "$APP_NAME-deploy.service" || echo "No pude arrancar $APP_NAME-deploy.service." >&2
  fi
  echo "$id" >"$STATE/last-id.new"
  mv -f "$STATE/last-id.new" "$STATE/last-id"
}

# Lines longer than MAX_LINE are dropped whole: read -n returns them in pieces, and none of the pieces counts.
read_stream() {
  local line skipping=0
  while IFS= read -r -n "$MAX_LINE" line; do
    if ((${#line} >= MAX_LINE)); then
      skipping=1
    elif ((skipping)); then
      skipping=0
    else
      on_line "$line"
    fi
  done
}

main() {
  local name
  name=$(topic)
  [[ -n $name ]] || {
    echo "ERROR: falta el tema de ntfy en $TOPIC_FILE." >&2
    exit 1
  }
  mkdir -p "$STATE"
  chmod 700 "$STATE"
  printf 'url = "%s/%s/json?since=%s"\n' "$NTFY" "$name" "$(since)" |
    curl -sS --no-buffer --fail --proto =https --speed-limit 1 --speed-time 120 -K - | read_stream
}

main
