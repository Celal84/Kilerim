#!/bin/bash
# Projenin tüm kontrolleri. Stop hook ve GitHub Actions aynı dosyayı çalıştırır.
# Projeye özel derleme/test adımlarını en alta ekle.
set -euo pipefail
cd "$(dirname "$0")/.."

# 1. Gizli dosyalar repoya girmemiş olmalı
if git ls-files | grep -Ei '(\.jks|\.keystore|keystore-password\.txt|(^|/)\.env(\..*)?)$'; then
  echo "HATA: Yukarıdaki gizli dosyalar repoda. Kaldır ve secret'a taşı." >&2
  exit 1
fi

# 2. Node projesi: lint, build, test (bağımlılıklar kuruluysa)
if [ -f package.json ] && [ -d node_modules ]; then
  npm run --if-present lint
  npm run --if-present build
  npm run --if-present test
fi

# 3. Android: APK gerçekten derleniyor mu (geçici anahtarla imzalanır, dağıtılmaz)
if [ -d android ] || [ -f gradlew ]; then
  sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
  if [ ! -d "$sdk" ]; then
    echo "UYARI: Android SDK bulunamadı, APK derleme kontrolü atlandı (CI'da çalışır)." >&2
  elif [ -f gradlew ]; then
    bash gradlew --no-daemon -q assembleDebug
  elif [ -f build.sh ]; then
    tmp="$(mktemp -d)"
    trap 'rm -rf "$tmp"' EXIT
    alias="$(grep -o -- '--ks-key-alias [A-Za-z0-9_-]*' build.sh | head -1 | awk '{print $2}')"
    keytool -genkeypair -keystore "$tmp/test.jks" -alias "${alias:-test}" -keyalg RSA -keysize 2048 \
      -validity 1 -storepass testpass -keypass testpass -dname "CN=check" >/dev/null 2>&1
    KS="$tmp/test.jks" KS_PASS=testpass KEYSTORE_FILE="$tmp/test.jks" KEYSTORE_PASSWORD=testpass \
      bash build.sh "$tmp/test.apk"
  fi
fi

# 4. Projeye özel kontroller buraya
# Hesap sunucusu (Cloudflare Worker) sözdizimi
if [ -f sunucu/src/index.js ]; then node --check sunucu/src/index.js; fi

echo "Kontroller geçti."
