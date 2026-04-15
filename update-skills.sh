#!/usr/bin/env bash

set -euo pipefail

DEST="./skills"

copy_skills() {
  local repo=$1
  local base_path=$2
  shift 2
  local folders=("$@")
  local tmp

  tmp=$(mktemp -d)
  git clone --depth=1 "$repo" "$tmp"

  for f in "${folders[@]}"; do
    rm -rf "$DEST/$f"
    cp -r "$tmp/$base_path/$f" "$DEST/$f"
  done

  rm -rf "$tmp"
}

copy_skills \
  "https://github.com/mattpocock/skills.git" \
  "." \
  "improve-codebase-architecture" \
  "tdd" \
  "triage-issue" \
  "request-refactor-plan" \
  "write-a-prd" \
  "prd-to-issues" \
  "grill-me"

copy_skills \
  "https://github.com/mitsuhiko/agent-stuff.git" \
  "skills" \
  "commit" \
  "apple-mail" \
  "github" \
  "openscad"

echo "Done. Review changes with: git diff -- ./skills"
