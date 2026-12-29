#!/usr/bin/env bash
# Runs the mail probe (ADR-0062 §7, tools/mail-probe/README.md) on the test server, from the owner's own SSH terminal: with the Node of the app's
# own image, as the app's user, on the machine's network, so the SSH port forward reaches it on 127.0.0.1:<port>. Its files go read-only into the
# container from a copy of root's, removed at the end; what it keeps between days, in a folder of the app's user (700) that «terminar» empties.
# Run: sudo <clone>/tools/mail-probe/run.sh empezar <port> | revisar | terminar
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=../../deploy/app-user.sh
source "$here/../../deploy/app-user.sh"

[[ $(id -u) -eq 0 ]] || fail "Correlo con sudo."
[[ $# -ge 1 ]] || fail "Uso: sudo $0 empezar <puerto> | revisar | terminar"
image=$(as_app podman container inspect --format '{{.Image}}' "$APP_NAME") ||
  fail "No encuentro el contenedor $APP_NAME: ¿está instalada la aplicación?"
as_app mkdir -p -m 700 "$APP_HOME/sonda-correo"

copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
mkdir "$copy/mail-probe" "$copy/drive-probe"
cp "$here"/{main,probe,google,pages}.mjs "$copy/mail-probe/"
cp "$here/../drive-probe/browser.mjs" "$copy/drive-probe/"
chmod -R u=rwX,go=rX "$copy"

as_app podman run --rm --network host --read-only --cap-drop all --security-opt no-new-privileges \
  --userns "keep-id:uid=$APP_IMAGE_UID,gid=$APP_IMAGE_UID" -v "$copy:/probe:ro" \
  -v "$APP_HOME/sonda-correo:/kept" "$image" node /probe/mail-probe/main.mjs "$@"
