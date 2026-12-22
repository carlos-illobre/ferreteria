#!/usr/bin/env bash
# Runs the Drive probe (ADR-0048 §13, tools/drive-probe/README.md) on the test server, from the owner's own SSH
# terminal: with the Node of the app's own image (the machine needs no Node), as the app's user, with the Google
# client of its env and on the machine's network, so the SSH port forward reaches it on 127.0.0.1:<port>. The
# probe's files go read-only into the container from a copy of root's (the app's user may not read the clone);
# nothing else is written and the copy is removed at the end. Run: sudo <clone>/tools/drive-probe/run.sh <port>
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=../../deploy/app-user.sh
source "$here/../../deploy/app-user.sh"

[[ $(id -u) -eq 0 ]] || fail "Correlo con sudo."
[[ $# -eq 1 ]] || fail "Uso: sudo $0 <puerto>"
image=$(as_app podman container inspect --format '{{.Image}}' "$APP_NAME") ||
  fail "No encuentro el contenedor $APP_NAME: ¿está instalada la aplicación?"

copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
cp "$here"/{main,probe,google,browser,pages,results}.mjs "$copy/"
chmod 755 "$copy"
chmod 644 "$copy"/*.mjs

as_app podman run --rm --network host --env-file "$APP_HOME/env" --read-only --cap-drop all \
  --security-opt no-new-privileges -v "$copy:/probe:ro" "$image" node /probe/main.mjs "$1"
