#!/usr/bin/env bash
# The commit of the image ghcr.io/<repo>:main, the one the server runs (ADR-0032 §5, ADR-0041 §6): its label
# org.opencontainers.image.revision, read anonymously (the package is public). Prints nothing when the tag does
# not exist yet or GHCR cannot be reached; callers treat that as «everything changed». Run in a workflow:
#   tools/ci/main-image-commit.sh   (GITHUB_REPOSITORY=<owner>/<repo>)
set -euo pipefail

image=ghcr.io/${GITHUB_REPOSITORY,,}:main
json=$(docker buildx imagetools inspect "$image" --format '{{json .Image}}' 2>/dev/null) || exit 0
# One image's config, or a map of platform to config when the tag is an index.
commit=$(jq -r '(if has("config") then . else .["linux/arm64"] end).config.Labels["org.opencontainers.image.revision"] // empty' \
  <<<"$json" 2>/dev/null) || exit 0
if [[ $commit =~ ^[0-9a-f]{40}$ ]]; then echo "$commit"; fi
