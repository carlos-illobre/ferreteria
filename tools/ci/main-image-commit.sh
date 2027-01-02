#!/usr/bin/env bash
# The commit of the image ghcr.io/<repo>:main, the one the test server runs (ADR-0032 §5, ADR-0041 §6), or of another tag
# («estable», the last one approved for production: publicar.yml, RNF-18): its label
# org.opencontainers.image.revision, read anonymously (the package is public), and only if deploy.yml on main
# signed that image for that commit (deploy/signature.sh, with cosign on the PATH): any workflow of any branch
# can move the tag and write the label. Prints nothing when the tag does not exist yet, GHCR cannot be reached or
# the signature does not hold; callers treat that as «everything changed». Run in a workflow:
#   tools/ci/main-image-commit.sh [<tag>]   (GITHUB_REPOSITORY=<owner>/<repo>)
set -euo pipefail

repo=ghcr.io/${GITHUB_REPOSITORY,,}
# The digest first, then everything else by that digest: the tag may move meanwhile.
digest=$(docker buildx imagetools inspect "$repo:${1:-main}" --format '{{json .Manifest}}' 2>/dev/null | jq -r .digest) || exit 0
[[ $digest =~ ^sha256:[0-9a-f]{64}$ ]] || exit 0
json=$(docker buildx imagetools inspect "$repo@$digest" --format '{{json .Image}}' 2>/dev/null) || exit 0
# One image's config, or a map of platform to config when the tag is an index.
commit=$(jq -r '(if has("config") then . else .["linux/arm64"] end).config.Labels["org.opencontainers.image.revision"] // empty' \
  <<<"$json" 2>/dev/null) || exit 0
[[ $commit =~ ^[0-9a-f]{40}$ ]] || exit 0
"$(dirname "$0")/../../deploy/signature.sh" verify "$repo@$digest" "$commit" >&2 || exit 0
echo "$commit"
