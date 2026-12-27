#!/usr/bin/env bash
# حارة — يبني ملف APK من المصدر، من غير أي أسرار.
# يحتاج Android SDK (build-tools + platform) و JDK 17.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$SDK" ] || [ ! -d "$SDK" ]; then
  echo "ANDROID_HOME مش موجود. نزّل Android SDK وحطه في المتغير ده." >&2
  exit 1
fi

BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
PLAT_DIR="$(ls -d "$SDK"/platforms/android-* 2>/dev/null | sort -V | tail -1)"
PLAT="$PLAT_DIR/android.jar"
if [ -z "$BT" ] || [ ! -f "$PLAT" ]; then
  echo "محتاج build-tools و platform في الـ SDK." >&2
  exit 1
fi
echo "build-tools: $BT"
echo "platform:    $PLAT_DIR"

OUT="$ROOT/build"
APP="$ROOT/app"
ASSETS="$APP/assets/www"

# الويب هو مصدر اللعبة: بننسخه جوه الـ assets قبل البناء
rm -rf "$ASSETS"
mkdir -p "$ASSETS"
cp -r "$ROOT/web/." "$ASSETS/"

rm -rf "$OUT"
mkdir -p "$OUT/compiled" "$OUT/gen" "$OUT/classes"

"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/compiled/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" \
  -I "$PLAT" \
  --manifest "$APP/AndroidManifest.xml" \
  -A "$APP/assets" \
  --java "$OUT/gen" \
  "$OUT/compiled/res.zip"

javac -nowarn -source 8 -target 8 -classpath "$PLAT" \
  -d "$OUT/classes" $(find "$APP/src" "$OUT/gen" -name '*.java')

"$BT/d8" --min-api 23 --lib "$PLAT" --output "$OUT" $(find "$OUT/classes" -name '*.class')

cd "$OUT"
cp base.apk unsigned.apk
zip -q -j unsigned.apk classes.dex
"$BT/zipalign" -f -p 4 unsigned.apk aligned.apk

# مفتاح التوقيع: بيتولد لوحده لو مش موجود، عشان البناء يشتغل من غير أسرار
KS="$ROOT/release.keystore"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass hara123 -keypass hara123 \
    -alias hara -dname "CN=Hara Game,O=Hara,C=EG" -keyalg RSA -keysize 2048 -validity 10000 >/dev/null 2>&1
fi

mkdir -p "$ROOT/dist"
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:hara123 --key-pass pass:hara123 \
  --out "$ROOT/dist/hara.apk" aligned.apk
"$BT/apksigner" verify --print-certs "$ROOT/dist/hara.apk" | head -3
ls -la "$ROOT/dist/hara.apk"
