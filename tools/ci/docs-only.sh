#!/usr/bin/env bash
# Whether a run of «Revisión» or «Recorridos completos» only has documentation to check (ADR-0041 §1): prints
# docs-only=true or docs-only=false for $GITHUB_OUTPUT. A pull request compares its base with the merge commit; a
# push to main compares the previous main (code) and also the commit of the published image :main (image), so a
# docs commit right after an untested code commit still runs everything. Any doubt answers false (changes.mjs).
#   EVENT=<github.event_name> PR_BASE=<base sha> BEFORE=<github.event.before> HEAD_SHA=<github.sha> \
#     tools/ci/docs-only.sh
set -euo pipefail
cd "$(dirname "$0")/../.."

answer() { node tools/ci/changes.mjs "$1" "$2" | sed -n "s/^$3=//p"; }

if [[ $EVENT == pull_request ]]; then
  code=$(answer "${PR_BASE:-}" "$HEAD_SHA" code)
  image=false
else
  code=$(answer "${BEFORE:-}" "$HEAD_SHA" code)
  image=$(answer "$(tools/ci/main-image-commit.sh)" "$HEAD_SHA" image)
fi
if [[ $code == false && $image == false ]]; then echo docs-only=true; else echo docs-only=false; fi
