#!/usr/bin/env bash
# The image's signature (ADR-0041 §6, ADR-0032 §5): deploy.yml signs every image it publishes with cosign,
# keyless (Sigstore: a short-lived certificate for the workflow's own GitHub identity, logged in Rekor), with its
# commit as a signed annotation. An image counts only if that signature comes from .github/workflows/deploy.yml
# on refs/heads/main of the image's own repository and names that commit: any other workflow or branch can push
# to GHCR and move a tag, but cannot sign as deploy.yml on main. No key, token or secret anywhere. Generic: the
# repository comes from the image's name (ghcr.io/<owner>/<repository>, lowercase).
#   signature.sh install <folder>             the pinned cosign into <folder>, checked by its SHA-256 (deploy.yml,
#                                             install-common.sh); nothing to do if it is already there
#   signature.sh approval <image@digest> <commit>   the owner's approval for production (RNF-18): a second signature, of
#                                             publicar.yml on main, for that commit and the channel «estable»; prints
#                                             when the last one was given (seconds since 1970, signed with it)
#   signature.sh verify <image@digest> <commit>   exit 0 only for that signature (switch.sh, install-common.sh,
#                                             tools/ci/main-image-commit.sh); says why on stderr otherwise. With the
#                                             cosign the installer left next to it (each installation its own: S7
#                                             DEP-9); without one, the cosign on the PATH (CI)
set -euo pipefail
COSIGN=$(dirname "$0")/cosign
[[ -x $COSIGN ]] || COSIGN=cosign

COSIGN_URL=https://github.com/sigstore/cosign/releases/download/v3.1.7
# The SHA-256 of each build, from the release's cosign_checksums.txt; update with the version.
COSIGN_ARM64=c84ae4e7cf6e53144927a255cc74f160d737d916332d2e78eec681ec33b90977
COSIGN_AMD64=51c91de4d1a42872db0067b48518175e8cb08f6c1d53c21bdc8cb1c552f53afe
ISSUER=https://token.actions.githubusercontent.com
WORKFLOW=.github/workflows/deploy.yml@refs/heads/main
APPROVAL=.github/workflows/publicar.yml@refs/heads/main

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

sha256() {
  sha256sum "$1" | cut -d' ' -f1
}

install_cosign() {
  local dir=$1 arch sum tmp
  case $(uname -m) in
    aarch64 | arm64) arch=arm64 sum=$COSIGN_ARM64 ;;
    x86_64 | amd64) arch=amd64 sum=$COSIGN_AMD64 ;;
    *) fail "No hay cosign fijado para $(uname -m)." ;;
  esac
  [[ -x $dir/cosign && $(sha256 "$dir/cosign") == "$sum" ]] && return 0
  tmp=$(mktemp)
  curl -fsSL --proto =https -o "$tmp" "$COSIGN_URL/cosign-linux-$arch" || {
    rm -f "$tmp"
    fail "No pude bajar cosign de $COSIGN_URL."
  }
  [[ $(sha256 "$tmp") == "$sum" ]] || {
    rm -f "$tmp"
    fail "El cosign bajado no tiene el SHA-256 fijado: no lo instalo."
  }
  install -d "$dir"
  install -m 755 "$tmp" "$dir/cosign"
  rm -f "$tmp"
}

# The owner and repository match case-insensitively (the image name is lowercase, the certificate keeps GitHub's
# case); the workflow and the branch match exactly.
signed_by() {
  local workflow=$1 image=$2 commit=$3 slug out status=0
  [[ $image =~ ^ghcr\.io/([a-z0-9-]+/[a-z0-9._-]+)@sha256:[0-9a-f]+$ ]] || fail "No es una imagen de GHCR fijada por digest: $image"
  slug=${BASH_REMATCH[1]}
  [[ $commit =~ ^[0-9a-f]{40}$ ]] || fail "El commit va completo, con sus 40 caracteres: $commit"
  slug=${slug//./\\.}
  out=$(mktemp)
  "$COSIGN" verify --certificate-oidc-issuer "$ISSUER" \
    --certificate-identity-regexp "^https://github\.com/(?i:$slug)/${workflow//./\\.}\$" \
    -a "commit=$commit" "${@:4}" "$image" 2>"$out" || status=$?
  [[ $status -eq 0 ]] || tail -1 "$out" >&2
  rm -f -- "${out:?}"
  return "$status"
}

verify_image() {
  signed_by "$WORKFLOW" "$1" "$2" >/dev/null || fail "$1 no tiene la firma de $WORKFLOW para el commit $2: no la uso."
}

# Cosign prints what each signature says: a version approved twice has two, and the last one counts.
approval() {
  local said when
  said=$(signed_by "$APPROVAL" "$1" "$2" -a canal=estable) ||
    fail "$1 no tiene la aprobación del responsable ($APPROVAL) para el commit $2: no la uso."
  when=$(grep -oE '"orden":"[0-9]{1,12}"' <<<"$said" | grep -oE '[0-9]+' | sort -n | tail -1)
  [[ -n $when ]] || fail "La aprobación de $2 no dice cuándo se dio: no la uso."
  echo "$when"
}

usage() {
  fail "Uso: $0 install <carpeta> | verify <imagen@digest> <commit> | approval <imagen@digest> <commit>"
}

case ${1:-} in
  install)
    [[ $# -eq 2 ]] || usage
    install_cosign "$2"
    ;;
  verify)
    [[ $# -eq 3 ]] || usage
    verify_image "$2" "$3"
    ;;
  approval)
    [[ $# -eq 3 ]] || usage
    approval "$2" "$3"
    ;;
  *) usage ;;
esac
