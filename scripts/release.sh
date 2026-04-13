#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: $0 <patch|minor|major|version>" >&2
  exit 1
fi

version_arg="$1"

npm pack --dry-run
npm version "$version_arg"

echo

echo "Next:"
echo "  git push && git push --tags"
echo "GitHub Actions will publish @albertogg/pi-config if trusted publishing is configured."
