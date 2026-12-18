# The Ferrebress site on the shared Caddy (ADR-0032 §6, ADR-0043 §3), sourced by install-common.sh: writes
# ferrebress.caddy next to the main Caddyfile and appends one import line to it; validates the whole
# configuration and reloads Caddy (no cut for the other sites). If Caddy rejects it, both files go back to how
# they were. Then checks HTTPS, health, the security headers and that the deploy webhook refuses an unsigned
# request.
# shellcheck shell=bash

install_caddy_site() {
  local site line rendered main_copy site_copy="" log
  site=$(dirname "$CADDYFILE")/ferrebress.caddy
  line="import $site"
  main_copy=$(mktemp) rendered=$(mktemp) log=$(mktemp)
  cp -p "$CADDYFILE" "$main_copy"
  if [[ -f $site ]]; then site_copy=$(mktemp) && cp -p "$site" "$site_copy"; fi
  sed -e "s#@DOMAIN@#$DOMAIN#g" -e "s#@PORT@#$PORT#g" -e "s#@WEBHOOK_PORT@#$WEBHOOK_PORT#g" "$DEPLOY_DIR/ferrebress.caddy" >"$rendered"
  install -m 644 "$rendered" "$site"
  grep -qxF "$line" "$CADDYFILE" || printf '\n# Ferrebress (deploy/ferrebress.caddy)\n%s\n' "$line" >>"$CADDYFILE"
  if caddy validate --config "$CADDYFILE" --adapter caddyfile >"$log" 2>&1 && systemctl reload caddy; then
    rm -f "$main_copy" "$rendered" "$log" "$site_copy"
    return
  fi
  cp -p "$main_copy" "$CADDYFILE"
  if [[ -n $site_copy ]]; then cp -p "$site_copy" "$site"; else rm -f "$site"; fi
  tail -5 "$log" >&2
  rm -f "$main_copy" "$rendered" "$log" "$site_copy"
  fail "Caddy rechazó la configuración; $CADDYFILE y $site quedaron como estaban."
}

# Through Caddy on this machine (the certificate can take a minute), then through the public address.
verify_site() {
  local url="https://$DOMAIN/api/health" headers="" header
  echo "Esperando el certificado de $DOMAIN…"
  for _ in $(seq 45); do
    headers=$(curl -fsS --max-time 10 -D - -o /dev/null --resolve "$DOMAIN:443:127.0.0.1" "$url" 2>/dev/null) && break
    sleep 4
  done
  [[ -n $headers ]] || fail "Caddy no sirve $url: ¿el subdominio apunta a esta máquina y los puertos 80 y 443 están abiertos? (journalctl -u caddy)"
  for header in strict-transport-security content-security-policy x-content-type-options referrer-policy permissions-policy; do
    grep -qi "^$header:" <<<"$headers" || fail "Falta la cabecera $header en $url"
  done
  echo "HTTPS, salud y cabeceras de seguridad: bien."
  # An unsigned POST reaches the webhook's verifier and is refused: the route and the socket work.
  [[ $(curl -s --max-time 10 -o /dev/null -w '%{http_code}' -X POST --data-binary '' --resolve "$DOMAIN:443:127.0.0.1" \
    "https://$DOMAIN/_deploy") == 401 ]] || fail "El webhook no responde en https://$DOMAIN/_deploy (sudo journalctl --user-unit 'ferrebress-webhook@*')."
  echo "Webhook de despliegue: responde y rechaza un pedido sin firma."
  curl -fsS --max-time 10 -o /dev/null "$url" ||
    echo "AVISO: desde esta máquina no llego a $url por su IP pública; probalo desde afuera (deploy/oracle/README.md)."
}
