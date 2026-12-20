#!/usr/bin/env bash
# The owner's notices (deploy/README.md, «Avisos al teléfono del dueño»): the app leaves a short text, one file
# each, in data/notices/ (OWNER_NOTICES in the Quadlet), and this sends each one to the deploy's ntfy topic with the
# app's name as its title, then deletes it. The owner's phone, subscribed to the topic in the ntfy app, shows it; the
# deploy listener skips a message with a title. Each file first leaves the container's reach (moved to this
# script's state folder), so it can no longer be swapped for a link; a link or anything else that is not a plain
# file is dropped unread, and so is one over 500 bytes; control characters are taken out. A notice ntfy does not take is logged and
# dropped: the app's log keeps its own line. Run by <APP_NAME>-notice.service, which <APP_NAME>-notice.path starts
# when a file appears (no timer), as the app's user, from root's copy next to app.conf (install-common.sh). The
# topic goes to curl in a config it reads from a pipe, never in its command line. Generic.
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/app.conf"

TOPIC_FILE=$HOME/ntfy-topic
NOTICES=$HOME/data/notices
STATE=$HOME/.local/state/$APP_NAME-notice
NTFY=https://ntfy.sh
MAX_BYTES=500

send() {
  local text=$1
  printf 'url = "%s/%s"\nheader = "Title: %s"\n' "$NTFY" "$TOPIC" "$APP_NAME" |
    curl -sS --fail --proto =https --max-time 30 --retry 3 -o /dev/null -K - --data-raw "$text"
}

main() {
  local file taken text
  TOPIC=$(sed -n '/^[0-9a-f]\{32,64\}$/p' "$TOPIC_FILE" 2>/dev/null || true)
  [[ -n $TOPIC ]] || {
    echo "ERROR: falta el tema de ntfy en $TOPIC_FILE." >&2
    exit 1
  }
  mkdir -p "$STATE"
  chmod 700 "$STATE"
  taken=$STATE/notice
  shopt -s nullglob
  for file in "$NOTICES"/*.txt; do
    rm -rf -- "$taken"
    mv -f -- "$file" "$taken" || continue
    text=""
    if [[ -f $taken && ! -L $taken ]] && (($(stat -c %s -- "$taken") <= MAX_BYTES)); then
      text=$(LC_ALL=C tr -d '\000-\037\177' <"$taken")
    fi
    rm -rf -- "$taken"
    if [[ -z $text ]]; then
      echo "Un aviso vacío, largo o que no es un archivo: no se mandó." >&2
    elif send "$text"; then
      echo "Aviso mandado al teléfono."
    else
      echo "ntfy no tomó un aviso: queda solo en el registro de $APP_NAME." >&2
    fi
  done
}

main
