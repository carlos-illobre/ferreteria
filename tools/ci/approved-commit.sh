#!/usr/bin/env bash
# The commit of the last version the owner approved for production (RNF-18): the image of ghcr.io/<repo>:estable, only with
# both signatures, deploy.yml's and the approval of publicar.yml (deploy/signature.sh, with cosign on the PATH). Prints
# nothing only if nothing was ever approved (the tag does not exist). Anything else it cannot tell stops with an error: the
# page the owner reads before approving would say less than what the version brings. Run in a workflow:
#   tools/ci/approved-commit.sh   (GITHUB_REPOSITORY=<owner>/<repo>)
set -euo pipefail

fail() {
  echo "::error::$*" >&2
  exit 1
}
inspect() { docker buildx imagetools inspect "$1" --format "$2" 2>&1; }

repo=ghcr.io/${GITHUB_REPOSITORY,,}
signature=$(dirname "$0")/../../deploy/signature.sh
if ! manifest=$(inspect "$repo:estable" '{{json .Manifest}}'); then
  [[ $manifest != *"$repo:estable: not found"* ]] || exit 0
  fail "No pude leer en GHCR qué versión está aprobada: probá de nuevo en un rato. No se pide la aprobación."
fi
# The digest first, then everything else by that digest: the tag may move meanwhile.
digest=$(jq -r .digest <<<"$manifest")
commit=$(inspect "$repo@$digest" '{{json .Image}}' |
  jq -r '(if has("config") then . else .["linux/arm64"] end).config.Labels["org.opencontainers.image.revision"] // empty')
if [[ ! $digest =~ ^sha256:[0-9a-f]{64}$ || ! $commit =~ ^[0-9a-f]{40}$ ]] ||
  ! "$signature" verify "$repo@$digest" "$commit" >&2 || ! "$signature" approval "$repo@$digest" "$commit" >/dev/null; then
  fail "La etiqueta :estable no está en una versión aprobada: alguien la movió. Producción no la toma, pero no se puede decir qué trae la nueva. Revisá quién publica en GHCR y volvé a poner la etiqueta en la última aprobada."
fi
echo "$commit"
