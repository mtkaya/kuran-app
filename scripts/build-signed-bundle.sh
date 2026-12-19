#!/usr/bin/env bash
# Imzali Play paketini uretir ve imzayi DOGRULAR.
#
# On kosul: android/keystore.properties doldurulmus olmali (storePassword,
# keyAlias, keyPassword). O dosya .gitignore'da; parola depoya girmez.
#
# Kullanim:  ./scripts/build-signed-bundle.sh
set -euo pipefail

KOK="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# Play Console'dan 19 Aralik 2026'da indirilen YUKLEME sertifikasi.
# Bu, uygulama imzalama sertifikasi degildir. Eski anahtar dosyasi korunur.
BEKLENEN_SHA1="1E:80:46:07:D9:B3:FA:CA:68:96:2B:ED:7C:99:DC:29:BC:DE:BC:44"
DERLEME_DIZINI="${QURAN_ANDROID_BUILD_DIR:-$KOK/android/app/build}"
CIKTI="$DERLEME_DIZINI/outputs/bundle/release/app-release.aab"

ozellikler="${QURAN_KEYSTORE_PROPERTIES:-$KOK/android/keystore.properties}"
[ ! -e "$CIKTI" ] || { echo "HATA: onceki bundle korunuyor; yeni bir QURAN_ANDROID_BUILD_DIR secin."; exit 1; }
[ -f "$ozellikler" ] || { echo "HATA: $ozellikler yok."; exit 1; }
for alan in storeFile storePassword keyAlias keyPassword; do
  grep -qE "^${alan}=.+" "$ozellikler" || { echo "HATA: imzalama ozelliklerinde '$alan' bos."; exit 1; }
done

# Hangi surumun paketlendigini basta soyle: yanlis dalda ya da pull yapmadan
# derlemek 1.0.8'i ikinci kez uretir, Play de ayni versionCode'u reddeder.
surum_adi="$(grep -oE 'versionName "[^"]+"' "$KOK/android/app/build.gradle" | head -1 | sed 's/versionName //; s/"//g')"
surum_kodu="$(grep -oE 'versionCode [0-9]+' "$KOK/android/app/build.gradle" | head -1 | grep -oE '[0-9]+')"
dal="$(git -C "$KOK" rev-parse --abbrev-ref HEAD 2>/dev/null || echo '?')"
echo "==> Paketlenecek surum: $surum_adi ($surum_kodu)  ·  dal: $dal"

echo "==> Web katmani derleniyor"
cd "$KOK" && npm run build >/dev/null && npx cap sync android >/dev/null

echo "==> Imzali bundle uretiliyor"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export PATH="$JAVA_HOME/bin:$PATH"
cd "$KOK/android" && ./gradlew :app:bundleRelease -q

echo "==> Imza dogrulaniyor"
jarsigner -verify "$CIKTI" >/dev/null
bulunan="$(keytool -printcert -jarfile "$CIKTI" 2>/dev/null | awk -F'SHA1: ' '/SHA1:/ {print $2; exit}' | tr -d ' \r')"
if [ -z "$bulunan" ]; then
  echo "BASARISIZ: paket imzasiz. keystore.properties okunmamis olabilir."; exit 1
fi
if [ "$bulunan" != "$BEKLENEN_SHA1" ]; then
  echo "BASARISIZ: yanlis imzalama anahtari."
  echo "  beklenen : $BEKLENEN_SHA1"
  echo "  bulunan  : $bulunan"
  echo "  -> Yalniz Play Console'daki guncel yukleme sertifikasina ait anahtar kullanilmali."
  exit 1
fi

echo
echo "TAMAM. Play'e yuklenecek dosya:"
echo "  $CIKTI"
echo "  surum: $surum_adi ($surum_kodu)"
keytool -printcert -jarfile "$CIKTI" 2>/dev/null | grep -E "Owner|SHA1" | head -2
