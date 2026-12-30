#!/usr/bin/env bash
# Build the separately installable Android coach edition with its original release key.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
: "${GM_SIGNING_DIR:?Set GM_SIGNING_DIR to the private signing directory outside this repository}"
tools=${GM_BUILD_TOOLS:-"${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0"}
android=${GM_ANDROID_JAR:-"${ANDROID_HOME:?Set ANDROID_HOME}/platforms/android-35/android.jar"}
version=1.1.1
code=10
package=com.guandanmiao.coach
cert=e8062da541fc311ad3437731407086a09f45f6047267a2749ec857a06b0cdedb
out="GuandanMiao-Coach-v$version.apk"
signer=(java -jar "$tools/lib/apksigner.jar")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work"/{assets,classes,dex,res/drawable-nodpi}

node build.cjs
node android/offline.cjs "$work/assets"
cp -R android/res/. "$work/res/"
cp badge.png "$work/res/drawable-nodpi/kitten.png"
sed -i 's|>掼蛋喵</string>|>掼蛋喵·教练版</string>|' "$work/res/values/game.xml"
"$tools/aapt2" compile --dir "$work/res" -o "$work/res.zip"
"$tools/aapt2" link -o "$work/base.apk" -I "$android" --manifest android/AndroidManifest.xml \
  --rename-manifest-package "$package" --rename-resources-package "$package" \
  --replace-version --version-name "$version" --version-code "$code" -A "$work/assets" "$work/res.zip"

java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 \
  -classpath "$android" -d "$work/classes" android/MainActivity.java
java -m jdk.jartool/sun.tools.jar.Main cf "$work/classes.jar" -C "$work/classes" .
java -cp "$tools/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --release \
  --lib "$android" --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && zip -q "$work/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
apk="$work/signed.apk"
"${signer[@]}" sign --ks "$GM_SIGNING_DIR/coach.p12" --ks-key-alias guandanmiao-coach \
  --ks-pass "file:$GM_SIGNING_DIR/password" --v4-signing-enabled false --out "$apk" "$work/aligned.apk"

"${signer[@]}" verify --verbose --print-certs "$apk" | tee "$work/verification"
grep -Fxq "Signer #1 certificate SHA-256 digest: $cert" "$work/verification"
"$tools/zipalign" -c 4 "$apk"
"$tools/aapt2" dump badging "$apk" > "$work/badging"
grep -F "package: name='$package' versionCode='$code' versionName='$version'" "$work/badging"
grep -F "application-label:'掼蛋喵·教练版'" "$work/badging"
grep -F "launchable-activity: name='com.guandanmiao.offline.MainActivity'" "$work/badging"
"$tools/aapt2" dump permissions "$apk" > "$work/permissions"
if grep 'uses-permission' "$work/permissions"; then exit 1; fi
unzip -p "$apk" assets/game.html | cmp - "$work/assets/game.html"
cp "$apk" "$out"
sha256sum "$out"
