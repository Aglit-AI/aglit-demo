#!/bin/sh
set -eu

android_dir="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
root="$(dirname "$android_dir")"
site="${1:-$root/site}"
output="${2:-$root/dist/android}"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
tools="$sdk/build-tools/36.0.0"
android_jar="$sdk/platforms/android-36/android.jar"
key="${AGLIT_WORLD_ANDROID_DEBUG_KEYSTORE:-$HOME/.android/debug.keystore}"

for program in aapt2 d8 zipalign apksigner; do
  test -x "$tools/$program" || { printf 'Missing Android SDK Build Tools 36.0.0: %s\n' "$program" >&2; exit 1; }
done
test -r "$android_jar" || { printf 'Missing Android SDK Platform 36.\n' >&2; exit 1; }

mkdir -p "$output" "$(dirname "$key")"
work="$(mktemp -d "$output/.build.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT HUP INT TERM
mkdir "$work/assets" "$work/classes" "$work/dex"
for asset in index.html styles.css game.js dev-preview.js art.js levels.js records.js lucas.png lucas-sprites.png; do
  test -s "$site/$asset" || { printf 'Missing game asset: %s\n' "$asset" >&2; exit 1; }
  cp "$site/$asset" "$work/assets/"
done

if [ ! -e "$key" ]; then
  (umask 077
   keytool -genkeypair -keystore "$key" -alias androiddebugkey -storepass android -keypass android \
      -dname 'CN=Android Debug,O=Android,C=US' -keyalg RSA -keysize 2048 -validity 10000)
fi

"$tools/aapt2" link -I "$android_jar" --manifest "$android_dir/AndroidManifest.xml" \
  --min-sdk-version 30 --target-sdk-version 34 -A "$work/assets" -o "$work/game.apk"
javac --release 11 -cp "$android_jar" -d "$work/classes" "$android_dir/AglitWorldActivity.java"
(cd "$work/classes" && jar cf "$work/classes.jar" .)
"$tools/d8" --release --lib "$android_jar" --min-api 30 --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && zip -q -0 "$work/game.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/game.apk" "$work/aligned.apk"
"$tools/apksigner" sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android \
  --key-pass pass:android --out "$work/AglitWorld.apk" "$work/aligned.apk"
"$tools/apksigner" verify "$work/AglitWorld.apk"
mv "$work/AglitWorld.apk" "$output/AglitWorld.apk"
printf 'Built %s\n' "$output/AglitWorld.apk"
