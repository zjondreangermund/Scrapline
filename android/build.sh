#!/usr/bin/env bash
set -euo pipefail
# Requires JDK 17+, Android SDK platform 35 and build-tools 35.0.0.
# Signing key must be kept outside the public repository and backed up privately.
cd "$(dirname "$0")/.."
sdk="${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT}"
key="${CRANK_KEYSTORE:?Set CRANK_KEYSTORE to the private release key}"
passfile="${CRANK_KEYSTORE_PASSWORD_FILE:?Set CRANK_KEYSTORE_PASSWORD_FILE}"
bt="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
out="builds/android"
mkdir -p "$out/classes" "$out/dex"
cp web/icon-192.png android/res/drawable/crank_icon.png
"$bt/aapt2" compile --dir android/res -o "$out/resources.zip"
"$bt/aapt2" link -o "$out/unsigned.apk" -I "$platform" --manifest android/AndroidManifest.xml --java "$out/generated" "$out/resources.zip"
javac --release 17 -classpath "$platform" -d "$out/classes" android/src/com/prism/crank/MainActivity.java
jar cf "$out/classes.jar" -C "$out/classes" .
"$bt/d8" --release --min-api 26 --lib "$platform" --output "$out/dex" "$out/classes.jar"
python3 - "$out" <<'PY'
import sys, zipfile
from pathlib import Path
out=Path(sys.argv[1])
with zipfile.ZipFile(out/'unsigned.apk','a',compression=zipfile.ZIP_DEFLATED) as apk:
    for dex in sorted((out/'dex').glob('*.dex')): apk.write(dex,dex.name)
PY
"$bt/zipalign" -f -p 4 "$out/unsigned.apk" "$out/aligned.apk"
"$bt/apksigner" sign --v4-signing-enabled false --ks "$key" --ks-key-alias crank --ks-pass "file:$passfile" --out web/downloads/crank.apk "$out/aligned.apk"
"$bt/apksigner" verify --verbose web/downloads/crank.apk
sha256sum web/downloads/crank.apk
