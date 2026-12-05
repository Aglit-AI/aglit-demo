#!/bin/sh
set -eu

ios_dir="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
root="$(dirname "$ios_dir")"
web="${1:-$root/dist/ios-web}"
output="$root/dist/ios"
app="$output/AglitWorld.app"

for asset in index.html game.js styles.css lucas.png; do
  if [ ! -s "$web/$asset" ]; then
    printf 'Missing %s. Run node ios/build-web.mjs first.\n' "$web/$asset" >&2
    exit 1
  fi
done

sdk="$(xcrun --sdk iphonesimulator --show-sdk-path)"
mkdir -p "$output"
work="$(mktemp -d "$output/.build.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT HUP INT TERM
bundle="$work/AglitWorld.app"
mkdir -p "$bundle/Game"
cp "$ios_dir/Info.plist" "$bundle/Info.plist"
for asset in index.html game.js styles.css lucas.png; do
  cp "$web/$asset" "$bundle/Game/$asset"
done

xcrun --sdk iphonesimulator swiftc -parse-as-library -module-name AglitWorld \
  -target "$(uname -m)-apple-ios17.0-simulator" -sdk "$sdk" \
  "$ios_dir/AglitWorld.swift" -o "$bundle/AglitWorld"
codesign --sign - "$bundle"

rm -rf "$app"
mv "$bundle" "$app"
printf 'Built %s\n' "$app"
