#!/usr/bin/env bash
# Fetch the latest released module (the release zip is the source of truth).
# Usage: tools/fetch.sh <owner/repo> [dest-dir]     e.g. tools/fetch.sh FGiorgi/khitans-multiverse-ui ~/work
set -euo pipefail
REPO="$1"; ID="${REPO#*/}"; DEST="${2:-$HOME/work}/$ID"
mkdir -p "$DEST"; cd "$DEST"
curl -sfL -o "/tmp/$ID.zip" "https://github.com/$REPO/releases/latest/download/module.zip" || { echo "download failed for $REPO"; exit 1; }
unzip -oq "/tmp/$ID.zip"
echo "$ID $(python3 -c "import json;print(json.load(open('module.json'))['version'])") -> $DEST"
