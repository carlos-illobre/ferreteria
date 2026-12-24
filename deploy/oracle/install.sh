#!/usr/bin/env bash
# Installs or restores the app of deploy/app.conf on an Oracle Ampere VPS (ADR-0032 §1, §6), generic: Oracle's
# own step (the firewall of its Ubuntu image), run by the common steps once every option and the machine passed their
# checks (S7 DEP-10), with the same parameters. Idempotent. From
# a clone of the repository (every option: install-common.sh, plus those of app-setup.sh if the app has one):
#   sudo deploy/oracle/install.sh --domain <subdomain> [--ambiente produccion|pruebas|preproduccion] [--commit <sha>] \
#     [--caddy-sites-dir <folder the main Caddyfile imports>] [<options of app-setup.sh>]
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)

[[ $EUID -eq 0 ]] || { echo "Correlo con sudo." >&2; exit 1; }
PROVIDER_STEP=$here/firewall.sh exec "$here/../install-common.sh" "$@"
