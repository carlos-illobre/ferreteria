#!/usr/bin/env bash
# Installs or restores Ferrebress on the Oracle Ampere VPS (ADR-0032 §1, §6): Oracle's own step (the firewall of
# its Ubuntu image), then the common steps with the same parameters. Idempotent. From a clone of the repository:
#   sudo deploy/oracle/install.sh --domain <subdomain>.duckdns.org --port <free local port> --email <first email> \
#     [--caddy-sites-dir <folder the main Caddyfile imports>]   (every option: install-common.sh)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)

[[ $EUID -eq 0 ]] || { echo "Correlo con sudo." >&2; exit 1; }
"$here/firewall.sh"
exec "$here/../install-common.sh" "$@"
