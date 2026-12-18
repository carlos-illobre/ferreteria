#!/usr/bin/env bash
# The machine's firewall on Oracle's Ubuntu image (ADR-0043 §1): opens 80 and 443 (HTTPS and the certificate's
# challenge) if they are closed. It only adds: it never flushes, reorders nor removes a rule, nor touches
# another port. Oracle's image ends INPUT with a REJECT, so each rule goes right before it, both live and in
# /etc/iptables/rules.v4 (what the machine loads when it starts). With ufw active, ufw does it instead.
# Oracle's own network rules (the security list of the VCN) live in its console: deploy/oracle/README.md.
# Generic: only the name of its backup copy comes from app.conf.
# shellcheck source-path=SCRIPTDIR
set -euo pipefail
source "$(dirname "$0")/../app.conf"

RULES=/etc/iptables/rules.v4

open_live() {
  local rule=("$@") position
  iptables -C INPUT "${rule[@]}" 2>/dev/null && return
  position=$(iptables -L INPUT --line-numbers -n | awk '$2 == "REJECT" || $2 == "DROP" { print $1; exit }')
  if [[ -n $position ]]; then iptables -I INPUT "$position" "${rule[@]}"; else iptables -A INPUT "${rule[@]}"; fi
}

# Before the first REJECT or DROP of INPUT in the filter table, or else before its COMMIT.
open_saved() {
  local line="-A INPUT $*" copy
  if [[ ! -f $RULES ]] || grep -qxF -- "$line" "$RULES"; then return 0; fi
  [[ -f $RULES.before-$APP_NAME ]] || cp -p "$RULES" "$RULES.before-$APP_NAME"
  copy=$(mktemp)
  awk -v line="$line" '
    /^\*filter/ { filter = 1 }
    filter && !done && (/^-A INPUT .*-j (REJECT|DROP)/ || /^COMMIT/) { print line; done = 1 }
    /^COMMIT/ { filter = 0 }
    { print }
  ' "$RULES" >"$copy"
  cat "$copy" >"$RULES"
  rm -f "$copy"
}

[[ $EUID -eq 0 ]] || { echo "Correlo con sudo." >&2; exit 1; }
if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then
  ufw allow 80/tcp
  ufw allow 443/tcp
  exit 0
fi
for port in 80 443; do
  rule=(-p tcp -m state --state NEW -m tcp --dport "$port" -j ACCEPT)
  open_live "${rule[@]}"
  open_saved "${rule[@]}"
done
echo "Firewall: 80 y 443 abiertos (no se tocó ninguna otra regla)."
